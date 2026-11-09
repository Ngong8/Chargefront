/* Squad locomotion only. No combat, command, inventory or enemy policy ownership.
   A bounded visibility graph runs only on demand; steering follows cached paths. */
(function (root) {
    'use strict';
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const copy = p => ({ x: p.x, y: p.y, ...(p.wait ? { wait: true } : {}) });
    const LIMITS = Object.freeze({ nodes: 80, edges: 640, expanded: 64, blockers: 12, retry: .65, validate: .25 });
    // Connectivity only: the caller supplies authored room membership, portal
    // endpoints and lock restrictions. Local clear()/collision still authorizes
    // every movement segment, including closed-but-unlocked automatic doors.
    function createPortalRouter({ region, links, blocked }) {
        const paths = new Map();
        let gates = null;
        return {
            waypoint(origin, destination) {
                const from = region(origin), to = region(destination);
                if (from === to) return null;
                let state = 0;
                for(let i=0;i<links.length;i++)if(blocked(links[i]))state|=1<<i;
                if (state !== gates) { gates = state; paths.clear(); }
                const key = from + ':' + to;
                if (!paths.has(key)) {
                    const queue = [{ room: from, path: [] }], seen = new Set([from]);
                    let result = null;
                    for (let i=0;i<queue.length;i++) {
                        const current=queue[i];
                        if(current.room===to){result=current.path;break;}
                        for(let j=0;j<links.length;j++) {
                            const edge=links[j];if(state&(1<<j))continue;
                            const forward=edge.from===current.room,next=forward?edge.to:edge.to===current.room?edge.from:null;
                            if(next===null||seen.has(next))continue;
                            seen.add(next);queue.push({room:next,path:[...current.path,{edge,forward}]});
                        }
                    }
                    paths.set(key,result?{steps:result,chain:result.map(p=>p.edge.id)}:null);
                }
                const cached=paths.get(key),path=cached?.steps;
                if(!path?.length)return {from,to,blocked:true,point:origin,portal:null,chain:[]};
                const {edge,forward}=path[0],before=forward?edge.before:edge.after,after=forward?edge.after:edge.before;
                const dx=after.x-before.x,dy=after.y-before.y,length=Math.hypot(dx,dy);
                const along=((origin.x-before.x)*dx+(origin.y-before.y)*dy)/length;
                const lateral=Math.abs((origin.x-before.x)*dy-(origin.y-before.y)*dx)/length;
                // A half-space test retains crossing progress after the approach
                // point; a distance-only switch would oscillate back to it.
                const point=along>=-.8&&lateral<=edge.half-1?after:before;
                return {from,to,blocked:false,point,portal:edge.id,chain:cached.chain};
            },
            reset() { paths.clear();gates=null; },
        };
    }
    function create({ free, clear, blockers, anchors = () => [], revision = () => 0, clock = () => performance.now() }) {
        let planningFrame = -1;
        const totals = { plans: 0, failedPlans: 0, partialPlans: 0, queued: 0, blocked: 0, projections: 0, invalidations: 0, edges: 0, maxEdges: 0, maxNodes: 0, maxExpanded: 0, planMs: 0, maxPlanMs: 0 };
        function plan(origin, request, slot) {
            const nodes = [copy(origin)], candidates = [];
            const add = p => {
                if (nodes.length >= LIMITS.nodes || !free(p) || nodes.some(q => distance(p, q) < .2)) return;
                nodes.push(copy(p));
            };
            let goal = copy(request), projected = !free(goal);
            if (projected) {
                // Nearest free replacement stays local. Slot bias breaks equal-cost ties.
                for (const radius of [.8, 1.6, 3.2, 5, 8]) {
                    for (let i = 0; i < 12; i++) {
                        const angle = i * Math.PI / 6 + slot * .31;
                        const p = { x: request.x + Math.cos(angle) * radius, y: request.y + Math.sin(angle) * radius };
                        if (free(p)) candidates.push(p);
                    }
                    if (candidates.length) break;
                }
                candidates.sort((a, b) => distance(a, origin) - distance(b, origin));
                if (!candidates.length) return { path: [], goal: copy(origin), projected, edges: 0, nodes: 1, expanded: 0 };
                goal = candidates[0];
            }
            nodes.push(copy(goal));
            let edges = 1, expanded = 0;
            if (clear(origin, goal)) return { path: [copy(goal)], goal, projected, edges, nodes: 2, expanded };
            // Authored portal/bypass points contain no tactical policy. All edges
            // still require live collision/terrain authorization, including doors.
            for (const p of anchors(origin, goal)) add(p);
            for (const b of blockers(origin, goal).slice(0, LIMITS.blockers)) {
                for (const x of [b.x0 - .7, b.x1 + .7]) for (const y of [b.y0 - .7, b.y1 + .7]) add({ x, y });
            }
            for (const radius of [4, 8]) for (let i = 0; i < 8; i++) {
                const angle = i * Math.PI / 4;
                add({ x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius });
            }
            const scores = new Float64Array(nodes.length).fill(Infinity), parents = new Int16Array(nodes.length).fill(-1), closed = new Uint8Array(nodes.length);
            const cache = new Map();
            scores[0] = 0;
            while (expanded < LIMITS.expanded && edges < LIMITS.edges) {
                let id = -1, best = Infinity;
                for (let i = 0; i < nodes.length; i++) {
                    const f = scores[i] + distance(nodes[i], goal);
                    if (!closed[i] && f < best) { id = i; best = f; }
                }
                if (id < 0) break;
                if (id === 1) {
                    const path = [];
                    for (let i = 1; i > 0; i = parents[i]) path.push(copy(nodes[i]));
                    return { path: path.reverse(), goal, projected, edges, nodes: nodes.length, expanded };
                }
                closed[id] = 1; expanded++;
                const neighbours = nodes.map((p, i) => ({ i, d: distance(nodes[id], p) }))
                    .filter(n => n.i !== id && !closed[n.i]).sort((a, b) => a.d - b.d).slice(0, 12);
                if (!neighbours.some(n => n.i === 1)) neighbours.unshift({ i: 1, d: distance(nodes[id], goal) });
                for (const n of neighbours) {
                    if (edges >= LIMITS.edges) break;
                    const score = scores[id] + n.d;
                    if (score >= scores[n.i]) continue;
                    // Edges are directional: uphill step legality need not be symmetric.
                    const key = id * LIMITS.nodes + n.i;
                    if (!cache.has(key)) { edges++; cache.set(key, clear(nodes[id], nodes[n.i])); }
                    if (cache.get(key)) { scores[n.i] = score; parents[n.i] = id; }
                }
            }
            // A closed door must not freeze an actor outside its activation
            // radius. Approach the closest physically reachable graph point,
            // then retry; never authorize an edge through that door.
            let nearest = 0;
            for (let i=2;i<nodes.length;i++) if (nodes[i].wait && Number.isFinite(scores[i]) &&
                distance(nodes[i],goal) < distance(nodes[nearest],goal)-.5) nearest=i;
            const waiting = nearest !== 0;
            for (let i=2;i<nodes.length;i++) if (Number.isFinite(scores[i]) &&
                !waiting && distance(nodes[i],goal) < distance(nodes[nearest],goal)-.5) nearest=i;
            const partial=[];
            for(let i=nearest;i>0;i=parents[i])partial.push(copy(nodes[i]));
            return { path: partial.reverse(), goal, projected, partial: true, edges, nodes: nodes.length, expanded };
        }
        function steer(actor, request, time, frame, dt) {
            let s = actor.squadNav;
            if (!s) s = actor.squadNav = { path: [], request: null, goal: null, nextPlan: time + actor.slot * .025,
                validateAt: 0, revision: revision(), status: 'queued', stalled: 0, blockedFor: 0,
                sampleAt: time, sampleDistance: Infinity, samplePos: copy(actor.pos), plans: 0, recoveries: 0, projected: false };
            const changed = !s.request || distance(request, s.request) > 1.5;
            const version = revision();
            if (changed || version !== s.revision) {
                s.path.length = 0; s.request = copy(request); s.revision = version;
                s.nextPlan = Math.min(s.nextPlan, time); s.sampleAt = time; s.sampleDistance = Infinity; s.samplePos=copy(actor.pos); s.stalled = 0;
                totals.invalidations++;
            }
            while (s.path.length > 1 && distance(actor.pos, s.path[0]) < .35 && clear(actor.pos,s.path[1])) {
                s.path.shift(); s.sampleAt = time; s.sampleDistance = Infinity; s.samplePos=copy(actor.pos);
            }
            if (s.partial && s.path.length === 1 && distance(actor.pos,s.path[0]) < .35) s.path.length=0;
            const waypoint = s.path[0];
            if (waypoint && time >= s.validateAt) {
                s.validateAt = time + LIMITS.validate;
                // Follow small formation changes without a graph search or a
                // stale final slot. A projected slot is retried when it opens.
                if (s.projected && free(request)) { s.path.length=0; s.nextPlan=time; totals.invalidations++; }
                else if (!s.projected && !s.partial && s.path.length===1 && distance(request,s.request)>.05) {
                    if (free(request) && clear(actor.pos,request)) { s.goal=copy(request);s.request=copy(request);s.path[0]=copy(request); }
                    else { s.path.length=0;s.nextPlan=time;totals.invalidations++; }
                } else if (!free(s.goal) || !clear(actor.pos, waypoint)) { s.path.length = 0; s.nextPlan = time; totals.invalidations++; }
            }
            if (s.path.length && distance(actor.pos, s.path[0]) > .8) {
                const d = distance(actor.pos, s.path[0]);
                if (s.sampleDistance === Infinity) s.sampleDistance = d;
                if (time - s.sampleAt >= .8) {
                    if (s.sampleDistance - d < .2 && distance(actor.pos,s.samplePos) < .2) {
                        s.stalled += time - s.sampleAt; s.recoveries++; s.path.length = 0; s.nextPlan = time; totals.blocked++;
                    } else s.stalled = 0;
                    s.sampleAt = time; s.sampleDistance = d; s.samplePos=copy(actor.pos);
                }
            }
            if (!s.path.length && time >= s.nextPlan && planningFrame !== frame) {
                planningFrame = frame;
                const start = clock(), result = plan(actor.pos, request, actor.slot), ms = clock() - start;
                Object.assign(s, { path: result.path, goal: result.goal, request: copy(request), projected: result.projected, partial:!!result.partial,
                    nextPlan: time + LIMITS.retry + actor.slot * .025, validateAt: time + LIMITS.validate,
                    sampleAt: time, sampleDistance: Infinity, samplePos:copy(actor.pos) });
                s.plans++; totals.plans++; totals.edges += result.edges; totals.planMs += ms;
                if(!result.path.length)totals.failedPlans++;
                if(result.partial)totals.partialPlans++;
                s.lastPlan={nodes:result.nodes,edges:result.edges,expanded:result.expanded,ms,partial:!!result.partial,complete:!!result.path.length&&!result.partial};
                totals.maxEdges = Math.max(totals.maxEdges, result.edges); totals.maxNodes = Math.max(totals.maxNodes, result.nodes);
                totals.maxExpanded = Math.max(totals.maxExpanded, result.expanded); totals.maxPlanMs = Math.max(totals.maxPlanMs, ms);
                if (result.projected) totals.projections++;
            }
            if (!s.path.length) {
                s.status = time < s.nextPlan ? 'blocked' : 'queued'; s.blockedFor += dt; totals.queued++;
                return actor.pos;
            }
            s.blockedFor = 0;
            s.status = distance(actor.pos, s.goal) < .8 ? 'arrived' : s.partial ? 'approach' : s.projected ? 'projected' : s.path.length > 1 ? 'detour' : 'direct';
            return s.path[0];
        }
        return { steer, plan, stats: () => ({ ...totals }), reset() { planningFrame = -1; for (const key in totals) totals[key] = 0; } };
    }
    root.ChargefrontSquadNavigation = Object.freeze({ create, createPortalRouter, LIMITS });
})(globalThis);
