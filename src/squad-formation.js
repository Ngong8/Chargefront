/* CP4-C squad formation geometry and tactical arbitration. Pure logic: no scene, DOM, audio,
   ammunition, targeting or ability ownership. The caller supplies geometry predicates (free /
   clear / line of sight) so every rule is testable without a browser. Movement itself stays in
   the accepted CP4-B/CP4-B-R squad navigation (src/squad-navigation.js); this module only
   chooses WHERE the squad should stand and WHICH tactical state owns the decision.

   Formation: one squad-level "level" (0 wide, 1, 2 compressed, 3 single file). Compression is
   immediate; expansion needs the wider level to stay valid for EXPAND_DELAY seconds and moves
   one level at a time. Evaluation is cadenced (EVAL_CADENCE) and shares one decision for all
   three squadmates. Between evaluations slots only follow the anchor arithmetically. */
(function (root) {
    'use strict';
    const TAU = Math.PI * 2;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const MODE = Object.freeze({ FOLLOW: 'FOLLOW', ENGAGE: 'ENGAGE', DEFEND_OBJECTIVE: 'DEFEND_OBJECTIVE', RECOVER: 'RECOVER' });
    const FORMATION = Object.freeze({
        cadence: 0.2,                        // s between squad-level evaluations (bounded planning frequency)
        expandDelay: 0.8,                    // s a wider level must stay valid before it is adopted
        yawRate: 2.4,                        // rad/s slew of the formation heading (no 180-degree slot flips)
        lookahead: 6,                        // m, maximum look-ahead along the travel heading
        scales: Object.freeze([1, 0.7, 0.45]), // levels 0-2 shrink the wide offsets toward the anchor
        column: Object.freeze([3.2, 6, 8.8]),  // level 3: metres behind the anchor, single file
        fit: Object.freeze([1, 0.75, 0.5, 0.3, 0]),
        blendTime: 0.5,                      // s over which slot targets glide when EXPANDING; compression is immediate (old slots may be unsafe)
        minGap: 2.0,                         // m between compressed slots
        swapMargin: 2.5,                     // m a rear member must lead before single-file ranks swap
        maxLevel: 3,
    });
    const ARBITRATION = Object.freeze({
        engageHold: 1.0,                     // s ENGAGE persists after the last target/last-seen evidence
        minDwell: 0.6,                       // s between non-director mode transitions
        regroupDistance: 12,                 // m from the formation slot that arms a regroup
        regroupRelease: 5,                   // m from the slot that ends it
        regroupMax: 8,                       // s hard cap on a regroup latch
        regroupCooldown: 1.5,                // s before a new latch can arm
        pursuitPlayerMove: 8,                // m the player may move before last-seen pursuit is obsolete
        evadeTether: 58,                     // m: existing player-distance limit; evasion may not outlast it
        evadeImminent: 2.5,                  // m: a hazard this close is always avoided
        evadeDebtMax: 0.9,                   // s of recent evasion allowed (leaky bucket); imminent hazards may use 1.8x
        evadeDecay: 0.35,                    // s of debt forgiven per second (<= 35 % sustained evasion duty)
    });
    const COMBAT_SCALES = Object.freeze([1, 0.85, 0.7, 0.55]);

    function createFormation({ free, clear }) {
        const st = { level: 0, lastEval: -Infinity, widerSince: null, yaw: null, yawT: null, order: [0, 1, 2], aliveKey: '',
            fit: [1, 1, 1], ax: null, ay: null, at: null, speed: 0, prevLevel: 0, prevFit: [1, 1, 1], prevOrder: [0, 1, 2], blend: 1, blendT: null, evals: 0, checks: 0, maxChecks: 0, levelChanges: 0, columnEntries: 0, degraded: false, frame: -1 };
        let checks = 0;
        const okFree = p => { checks++; return free(p); };
        const okClear = (a, b) => { checks++; return clear(a, b); };
        function yaw(time, raw) {
            if (!Number.isFinite(raw)) return st.yaw === null ? 0 : st.yaw;
            if (st.yaw === null) { st.yaw = raw; st.yawT = time; return raw; }
            if (time === st.yawT) return st.yaw;
            const dt = clamp(time - st.yawT, 0, 0.25); st.yawT = time;
            let d = ((raw - st.yaw) % TAU + TAU) % TAU; if (d > Math.PI) d -= TAU;
            const step = FORMATION.yawRate * dt;
            st.yaw += clamp(d, -step, step);
            return st.yaw;
        }
        // Position of slot i at `level` around `anchor`. `raw` is the wide target for the CURRENT anchor.
        function levelPos(level, anchor, base, raw, i, heading, order = st.order, fit = st.fit) {
            if (level < FORMATION.maxLevel) {
                const s = FORMATION.scales[level];
                return { x: anchor.x + (raw.x - base.x) * s, y: anchor.y + (raw.y - base.y) * s };
            }
            const gap = FORMATION.column[order[i]] * fit[i];
            return { x: anchor.x - Math.cos(heading) * gap, y: anchor.y - Math.sin(heading) * gap };
        }
        function rank(ctx, alive) {
            // Single-file order follows who is already closest to the anchor, so nobody has to pass
            // another squadmate inside a corridor. Re-rank only on membership change or a clear inversion.
            const key = alive.join(',');
            const d = i => dist(ctx.pos(i), ctx.anchor);
            let redo = key !== st.aliveKey;
            if (!redo) for (const i of alive) for (const j of alive) if (st.order[i] < st.order[j] && d(i) > d(j) + FORMATION.swapMargin) redo = true;
            if (!redo) return;
            st.aliveKey = key;
            const sorted = alive.slice().sort((a, b) => d(a) - d(b) || a - b);
            sorted.forEach((slot, r) => { st.order[slot] = r; });
        }
        function validLevel(level, ctx, alive, anchors, heading) {
            for (const anchor of anchors) {
                const placed = [];
                for (const i of alive) {
                    const p = levelPos(level, anchor, ctx.anchor, ctx.raw(i, heading), i, heading);
                    if (!okFree(p) || !okClear(anchor, p)) return false;
                    if (level > 0) for (const q of placed) if (dist(p, q) < FORMATION.minGap) return false;
                    placed.push(p);
                }
            }
            return true;
        }
        function evaluate(time, ctx) {
            if (time - st.lastEval < FORMATION.cadence) return;
            st.lastEval = time; st.evals++; checks = 0;
            const alive = []; for (let i = 0; i < ctx.count; i++) if (ctx.alive(i)) alive.push(i);
            if (!alive.length) return;
            const heading = ctx.yaw, anchors = [ctx.anchor];
            if (st.speed > 0.5) {
                const L = Math.min(FORMATION.lookahead, st.speed * 1.1), ahead = { x: ctx.anchor.x + Math.cos(heading) * L, y: ctx.anchor.y + Math.sin(heading) * L };
                if (free(ahead) && clear(ctx.anchor, ahead)) anchors.push(ahead);
            }
            rank(ctx, alive);
            let want = FORMATION.maxLevel, found = false;
            for (let level = 0; level <= FORMATION.maxLevel; level++) {
                if (level === FORMATION.maxLevel) st.fit = [1, 1, 1];
                if (validLevel(level, ctx, alive, anchors, heading)) { want = level; found = true; break; }
            }
            st.degraded = false;
            if (!found) {
                // Even single file is blocked for some slot: pull only that slot in along the file.
                st.degraded = true;
                for (const i of alive) {
                    st.fit[i] = 0;
                    for (const f of FORMATION.fit) {
                        st.fit[i] = f;
                        const p = levelPos(FORMATION.maxLevel, ctx.anchor, ctx.anchor, ctx.raw(i, heading), i, heading);
                        if (okFree(p) && okClear(ctx.anchor, p)) break;
                    }
                }
            }
            const shift = (to) => { st.prevLevel = st.level; st.prevFit = st.fit.slice(); st.prevOrder = st.order.slice(); st.blend = to < st.level ? 0 : 1; st.blendT = null; st.level = to; st.levelChanges++; };
            if (want > st.level) { shift(want); st.widerSince = null; if (want === FORMATION.maxLevel) st.columnEntries++; }
            else if (want < st.level) {
                if (st.widerSince === null) st.widerSince = time;
                else if (time - st.widerSince >= FORMATION.expandDelay) { shift(st.level - 1); st.widerSince = null; }
            } else st.widerSince = null;
            st.maxChecks = Math.max(st.maxChecks, checks); st.checks += checks;
        }
        // Slot for member `slot`. `ctx.raw(i, yaw)` is the accepted wide target (caller-owned role geometry);
        // ctx.rawYaw is the unsmoothed travel heading, ctx.yaw receives the slewed heading.
        // The anchor's real speed (not the player's nominal walk speed): standing still never anticipates.
        function track(time, anchor) {
            if (st.at === null || time < st.at || time - st.at > 0.5) { st.speed = 0; st.ax = anchor.x; st.ay = anchor.y; st.at = time; return; }
            const dt = time - st.at; if (dt < 1e-4) return;
            const v = Math.min(12, Math.hypot(anchor.x - st.ax, anchor.y - st.ay) / dt);
            st.speed += (v - st.speed) * Math.min(1, dt * 6); st.ax = anchor.x; st.ay = anchor.y; st.at = time;
        }
        function resolve(time, frame, slot, ctx) {
            ctx.yaw = yaw(time, ctx.rawYaw);
            if (!ctx.anchor || !Number.isFinite(ctx.anchor.x)) return ctx.raw(slot, ctx.yaw);
            track(time, ctx.anchor);
            evaluate(time, ctx);
            const raw = ctx.raw(slot, ctx.yaw);
            const now = levelPos(st.level, ctx.anchor, ctx.anchor, raw, slot, ctx.yaw);
            if (st.blend >= 1) return now;
            if (st.blendT === null || time < st.blendT) st.blendT = time;          // a new blend starts at the first resolve after the change
            st.blend = Math.min(1, st.blend + Math.max(0, time - st.blendT) / FORMATION.blendTime); st.blendT = time;
            if (st.blend >= 1) return now;
            const was = levelPos(st.prevLevel, ctx.anchor, ctx.anchor, raw, slot, ctx.yaw, st.prevOrder, st.prevFit);
            return { x: was.x + (now.x - was.x) * st.blend, y: was.y + (now.y - was.y) * st.blend };
        }
        return { resolve, evaluate,
            reset() { Object.assign(st, { level: 0, lastEval: -Infinity, widerSince: null, yaw: null, yawT: null, ax: null, ay: null, at: null, speed: 0, order: [0, 1, 2], aliveKey: '', fit: [1, 1, 1], prevLevel: 0, prevFit: [1, 1, 1], prevOrder: [0, 1, 2], blend: 1, blendT: null, degraded: false }); },
            info() { return { level: st.level, order: st.order.slice(), fit: st.fit.slice(), degraded: st.degraded, speed: st.speed, evals: st.evals, checks: st.checks, maxChecks: st.maxChecks, levelChanges: st.levelChanges, columnEntries: st.columnEntries, yaw: st.yaw }; } };
    }

    // ---- tactical arbitration ------------------------------------------------------------------------
    function createArbiter() {
        const create = () => ({ mode: MODE.FOLLOW, modeT: 9, combatT: 99, regroup: false, regroupT: 0, cooldownT: 0, prevCombat: false, wasDefending: false, leftHold: false, revived: false, evadeDebt: 0, transitions: 0, regroups: 0 });
        // Deterministic priority: director RECOVERY > DEFEND_OBJECTIVE > regroup (RECOVER) > ENGAGE > FOLLOW.
        function step(s, input, dt) {
            s.modeT += dt; s.cooldownT = Math.max(0, s.cooldownT - dt);
            if (input.combat) s.combatT = 0; else s.combatT += dt;
            const combat = input.combat || (s.mode === MODE.ENGAGE && s.combatT < ARBITRATION.engageHold);
            const hold = input.command === 'hold';
            const far = input.distance > ARBITRATION.regroupDistance;
            const arm = (s.prevCombat && !combat) || (s.wasDefending && !input.objective) || s.leftHold || s.revived;
            if (hold || input.objective || input.recovery) { s.regroup = false; s.regroupT = 0; }
            else if (arm && far && !s.regroup && s.cooldownT <= 0) { s.regroup = true; s.regroupT = 0; s.regroups++; }
            if (s.regroup) {
                s.regroupT += dt;
                if (input.distance < ARBITRATION.regroupRelease || s.regroupT > ARBITRATION.regroupMax) { s.regroup = false; s.cooldownT = ARBITRATION.regroupCooldown; }
            }
            s.prevCombat = combat; s.wasDefending = !!input.objective; s.leftHold = false; s.revived = false;
            let want = input.recovery ? MODE.RECOVER : input.objective ? MODE.DEFEND_OBJECTIVE : s.regroup ? MODE.RECOVER : combat ? MODE.ENGAGE : MODE.FOLLOW;
            if (want !== s.mode && !input.recovery && s.modeT < ARBITRATION.minDwell) want = s.mode;
            if (want !== s.mode) { s.mode = want; s.modeT = 0; s.transitions++; }
            return s.mode;
        }
        // Command transition: documented, order-independent bookkeeping for one member.
        function onCommand(s, prev, next) {
            if (next === 'hold') { s.regroup = false; s.regroupT = 0; s.evadeDebt = 0; }
            if (prev === 'hold' && next !== 'hold') s.leftHold = true;
            if (prev !== next) s.modeT = 9;
        }
        // Evasion may not outlast the player-distance limit and has a bounded duty cycle.
        function allowEvasion(s, playerDist, threatDist) {
            if (playerDist > ARBITRATION.evadeTether && !(threatDist <= ARBITRATION.evadeImminent)) return false;
            return s.evadeDebt < ARBITRATION.evadeDebtMax * (threatDist <= ARBITRATION.evadeImminent ? 1.8 : 1);
        }
        const beginEvasion = (s, duration) => { s.evadeDebt += duration; };
        const decayEvasion = (s, dt) => { s.evadeDebt = Math.max(0, s.evadeDebt - ARBITRATION.evadeDecay * dt); };
        return { create, step, onCommand, allowEvasion, beginEvasion, decayEvasion, markRevived(s) { s.revived = true; } };
    }

    // Role-aware firing position: preferred range first, then progressively closer reachable spots with
    // line of sight. Returns null when nothing is valid so the caller keeps its existing fallback.
    function combatSpot({ target, from, preferred, lane, free, withinLeash, los }) {
        const facing = Math.atan2(target.y - from.y, target.x - from.x);
        let firstValid = null;
        for (const s of COMBAT_SCALES) {
            const r = preferred * s, l = lane * s;
            const p = { x: target.x - Math.cos(facing) * r - Math.sin(facing) * l, y: target.y - Math.sin(facing) * r + Math.cos(facing) * l };
            if (!withinLeash(p) || !free(p)) continue;
            if (!firstValid) firstValid = p;
            if (los(p)) { p.clear = true; return p; }
        }
        if (firstValid) firstValid.clear = false;
        return firstValid;
    }

    root.ChargefrontSquadFormation = Object.freeze({ MODE, FORMATION, ARBITRATION, createFormation, createArbiter, combatSpot });
})(globalThis);
