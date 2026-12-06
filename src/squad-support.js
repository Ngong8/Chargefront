/* CP4-D squad support rules. Pure logic: no scene, DOM, audio or storage. Callers inject geometry
   (projection data, terrain height) so every rule is testable in Node.

   1. Aimed squadmate selection (T / H). The crosshair selects the valid squadmate whose visible BODY
      (a feet-to-head screen segment widened by the projected body radius) is closest to the crosshair,
      within a tolerance of 1.75x the previous fixed 34 px (reference 720 px canvas height, scaled with the
      canvas). The 5 m range and line-of-sight eligibility remain the caller's explicit gates.
   2. Transfer eligibility, one cartridge per successful action, and the intentional remote fallback.
   3. Muzzle-to-target terrain authorization for squad fire (sampled, bounded). */
(function (root) {
    'use strict';
    const AIM = Object.freeze({
        legacyTolerancePx: 34,          // previous half-width/height of the square around the chest
        factor: 1.75,                   // evaluated 1.5-2x; tuned with the visual selection tests
        referenceHeight: 720,           // canvas height at which legacyTolerancePx was authored
        range: 5,                       // m, explicit aimed transfers (unchanged)
        bodyRadius: 0.35,               // m, projected into screen pixels
        bodyHeight: 1.9,                // m, feet to head
    });
    const FIRE = Object.freeze({
        step: 1.5,                      // m between terrain samples (the bolt moves ~1.4 m per fixed update)
        maxSamples: 64,
        clearance: 0.18,                // m above terrain; bolts are destroyed below terrain + 0.12
        skipNearMuzzle: 1.0,            // m
        blockedStreakRetarget: 3,       // consecutive blocked attempts before the target is set aside
        retryAfterBlocked: 0.35,        // s before the next attempt after a blocked one
        setAsideFor: 2.0,               // s a fire-blocked target is ignored by acquisition (doubles per repeat)
        setAsideMax: 8.0,
    });
    const tolerancePx = canvasHeight => AIM.legacyTolerancePx * AIM.factor * Math.max(0.5, canvasHeight / AIM.referenceHeight);
    const segmentDistance = (px, py, ax, ay, bx, by) => {
        const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
        return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
    };
    /* candidates: [{ id, d (world distance), feet:{x,y}, head:{x,y}, radiusPx }] already filtered for range,
       line of sight and visibility. Returns the closest to (cx,cy) within `tolerance`, or null. */
    function pickAimed(candidates, cx, cy, tolerance) {
        let best = null, bestScore = Infinity;
        for (const c of candidates) {
            const gap = Math.max(0, segmentDistance(cx, cy, c.feet.x, c.feet.y, c.head.x, c.head.y) - (c.radiusPx || 0));
            if (gap > tolerance) continue;
            // closest to the crosshair wins; equal gaps (overlap) go to the nearer squadmate
            const score = gap + c.d * 1e-3;
            if (score < bestScore) { bestScore = score; best = c; }
        }
        return best;
    }
    /* Eligibility mirrors the action exactly so the prompt can never contradict the result.
       Order: downed, reserve full, no cartridges, eligible. */
    function transferStatus(member, cartridges) {
        const cap = member.cap;
        if (member.downed) return { code: 'downed', ok: false, label: member.name + ' IS DOWN', message: member.name + ' is DOWN' };
        if (member.reserve >= cap) return { code: 'full', ok: false, label: 'RESERVE FULL ' + member.reserve + '/' + cap, message: member.name + ' reserve is full (' + member.reserve + '/' + cap + ')' };
        if (cartridges <= 0) return { code: 'no_cartridges', ok: false, label: 'NO CARTRIDGES', message: 'No reserve cartridges to give' };
        return { code: 'eligible', ok: true, label: '[T] GIVE CARTRIDGE (RES ' + member.reserve + '/' + cap + ')', message: null };
    }
    /* Intentional global fallback when nobody is aimed at: the living squadmate with the fewest reserve
       cartridges that can still accept one (ties keep squad order). Range is intentionally unlimited. */
    function remoteRecipient(members) {
        let best = null;
        for (const m of members) {
            if (m.downed || m.reserve >= m.cap) continue;
            if (!best || m.reserve < best.reserve) best = m;
        }
        return best;
    }
    function remoteFailure(members) {
        if (members.some(m => !m.downed && m.reserve < m.cap)) return null;
        return members.some(m => m.downed && m.reserve < m.cap) ? 'No eligible squadmate (the others are full or down)' : 'Squad reserves are full';
    }
    /* Sampled terrain check of the real muzzle-to-aim segment. Returns null when clear, otherwise the
       blocking sample {x,y,t}. heightAt(x,y) is the world terrain. Bounded: <= FIRE.maxSamples calls. */
    function terrainBlocks(ox, oy, oz, tx, ty, tz, heightAt) {
        const d = Math.hypot(tx - ox, ty - oy);
        if (d < 2) return null;
        const n = Math.min(FIRE.maxSamples, Math.max(2, Math.ceil(d / FIRE.step)));
        for (let i = 1; i < n; i++) {
            const t = i / n;
            if (t * d < FIRE.skipNearMuzzle) continue;
            const x = ox + (tx - ox) * t, y = oy + (ty - oy) * t, z = oz + (tz - oz) * t;
            if (z < heightAt(x, y) + FIRE.clearance) return { x, y, t };
        }
        return null;
    }
    /* Blocked-attempt memory for one squad member (plain data, caller owns the object). */
    const newFireMemory = () => ({ streak: 0, target: null, retryT: 0, asideT: 0, asideTarget: null, blocked: 0, asides: 0 });
    function tickFire(mem, dt) { mem.retryT = Math.max(0, mem.retryT - dt); mem.asideT = Math.max(0, mem.asideT - dt); if (mem.asideT <= 0) mem.asideTarget = null; }
    // countStreak=false: blocked while walking to a firing spot that has a clear lane -> wait, never set aside.
    function noteBlocked(mem, target, countStreak = true) {
        if (mem.target !== target) { mem.target = target; mem.streak = 0; mem.asides = 0; }
        mem.blocked++; mem.retryT = FIRE.retryAfterBlocked;
        if (!countStreak) return false;
        mem.streak++;
        if (mem.streak >= FIRE.blockedStreakRetarget) {
            mem.asideTarget = target; mem.asideT = Math.min(FIRE.setAsideMax, FIRE.setAsideFor * Math.pow(2, mem.asides)); mem.asides++; mem.streak = 0; return true;
        }
        return false;
    }
    const noteClear = mem => { mem.streak = 0; mem.asides = 0; };
    const isSetAside = (mem, target) => mem.asideT > 0 && mem.asideTarget === target;
    /* CP4-M-R4 self-defence. A squadmate may always answer a threat inside its own weapon range, whatever
       the command leash says: anything close, whatever just hit it, and a ranged hostile that has spotted
       the team. Callers still own line of sight, ammunition and movement (a threat never causes a chase). */
    const DEFENSE = Object.freeze({
        closeRange: 12,                 // m: any hostile this near is answered
        retaliate: 4,                   // s a squadmate remembers who hit it
        spotted: 2,                     // s a spotted ranged hostile stays fair game after it loses sight
        bonus: Object.freeze({ close: 30, attacker: 30, ranged: 8 }),   // added to the acquisition score
    });
    const isRangedHostile = enemy => enemy.rangedRange > 0 && enemy.type !== 'support';   // support mends, it does not shoot
    /* `memory` is a Map enemy -> {hit, seen} seconds, owned by the squadmate. */
    function noteHit(memory, enemy) { const row = memory.get(enemy) || { hit: 0, seen: 0 }; row.hit = DEFENSE.retaliate; memory.set(enemy, row); }
    function tickThreats(memory, dt) {
        for (const [enemy, row] of memory) {
            row.hit = Math.max(0, row.hit - dt); row.seen = Math.max(0, row.seen - dt);
            if (enemy.dead || enemy.dying || (!row.hit && !row.seen)) memory.delete(enemy);
        }
    }
    function threatKind(memory, enemy, distance, weaponRange) {
        if (distance > weaponRange) return null;
        if (isRangedHostile(enemy) && enemy.canSeeTarget) { const row = memory.get(enemy) || { hit: 0, seen: 0 }; row.seen = DEFENSE.spotted; memory.set(enemy, row); }
        if (distance <= DEFENSE.closeRange) return 'close';
        const row = memory.get(enemy);
        return row?.hit > 0 ? 'attacker' : row?.seen > 0 ? 'ranged' : null;
    }
    root.ChargefrontSquadSupport = Object.freeze({ AIM, FIRE, DEFENSE, isRangedHostile, noteHit, tickThreats, threatKind, tolerancePx, segmentDistance, pickAimed, transferStatus, remoteRecipient, remoteFailure, terrainBlocks, newFireMemory, tickFire, noteBlocked, noteClear, isSetAside });
})(globalThis);
