/* CP4-B-P conservative cell/portal render visibility. Loaded as a classic script.
   This is a rendering-only visibility graph. It is deliberately separate from
   the CP4-B-R navigation rooms: navigation connectivity is not visibility.

   Cells are enclosed rooms (walls on every side and a roof). A cell is drawn
   when the camera is inside it, or when a chain of openings leading to it is
   open (as reported by the caller's isOpen; Charge Front treats a doorway as
   closed only while its leaves sit exactly at their closed positions) and every
   opening in that chain intersects the camera frustum. Any sightline into an
   enclosed room must pass through one of its openings, so this never culls
   geometry that could be seen.

   Only static renderables whose world bounding box lies entirely inside a cell
   interior (0.3 m inside the wall centre lines, i.e. never reaching a wall's
   far face; below the roof) belong to that cell; only those
   entirely clear of every room footprint (plus margin) belong to the exterior.
   An InstancedMesh may belong to several cells when each instance does.
   Everything else (walls, roofs, door leaves, facade dressing, terrain, sky,
   actors, effects, anything created later) is always submitted. Tracked
   objects whose world matrix, geometry or instances change are released to
   always-drawn.

   Culling is transient: in scene.onBeforeRender a culled object's layer mask is
   moved to CULL_LAYER, so it is left out of the main render list; the shadow
   pass enables that layer, so shadows are identical; onAfterRender restores
   the original mask. Gameplay never observes a changed .visible/layer value. */
(function (global) {
    'use strict';
    const CULL_LAYER = 30;
    const CULL_MASK = 1 << CULL_LAYER;

    function create({ THREE, renderer, getScene, cells, openings, isOpen, excludedRoots, enabled, wallMargin = 0.3, exteriorMargin = 1.5, roofZ = 8.95, cameraMargin = 1.2, classifyBudgetMs = 2 }) {
        const records = [];
        let classified = false, culledNow = [], lastVisible = 'none', disabledReason = null;
        const stats = { tracked: 0, interior: {}, exterior: 0, released: 0, culledLast: 0, visibleLast: '', frames: 0, cullFrames: 0, classifyMs: 0, frameMs: 0 };
        const frustum = new THREE.Frustum(), projScreen = new THREE.Matrix4();
        const openingBoxes = openings.map(o => new THREE.Box3(new THREE.Vector3(o.box[0], o.box[2], o.box[4]), new THREE.Vector3(o.box[1], o.box[3], o.box[5])));
        const allRects = cells.flatMap(c => c.rects);

        function inRect(x, y, r, m) { return x >= r[0] + m && x <= r[1] - m && y >= r[2] + m && y <= r[3] - m; }
        // World-space axis-aligned boxes: tight for wall-mounted panels. Tracked
        // objects are released on any world-matrix change, so a box captured at
        // classification stays valid while the object is tracked.
        function cellOfBox(bx) {
            const n = bx.min, x = bx.max;
            if (!Number.isFinite(n.x) || !Number.isFinite(x.x)) return null;
            if (x.z <= roofZ && n.z >= -2) {
                for (const cell of cells) for (const rect of cell.rects) {
                    if (n.x >= rect[0] + wallMargin && x.x <= rect[1] - wallMargin && n.y >= rect[2] + wallMargin && x.y <= rect[3] - wallMargin) return cell.id;
                }
            }
            for (const rect of allRects) {
                if (x.x > rect[0] - exteriorMargin && n.x < rect[1] + exteriorMargin && x.y > rect[2] - exteriorMargin && n.y < rect[3] + exteriorMargin) return null; // touches a room footprint: always drawn
            }
            return 'outside';
        }
        const tmpBox = new THREE.Box3(), instanceMatrix = new THREE.Matrix4(), instanceWorld = new THREE.Matrix4();
        function geometryBox(g) { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; }
        function cellOfObject(o) {
            const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return null;
            if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); return cellOfBox(tmpBox.copy(o.boundingBox).applyMatrix4(o.matrixWorld)); }
            return cellOfBox(tmpBox.copy(geometryBox(g)).applyMatrix4(o.matrixWorld));
        }
        // Cells an object may be seen in. An InstancedMesh whose overall bounds
        // span rooms is classified per instance: every instance must lie inside
        // some room interior (or fully outside); it is drawn while any is visible.
        function cellsOfObject(o) {
            const single = cellOfObject(o);
            if (single) return [single];
            if (!o.isInstancedMesh || !o.geometry) return null;
            const box = geometryBox(o.geometry), set = new Set();
            for (let i = 0; i < o.count; i++) {
                o.getMatrixAt(i, instanceMatrix);
                const cell = cellOfBox(tmpBox.copy(box).applyMatrix4(instanceWorld.multiplyMatrices(o.matrixWorld, instanceMatrix)));
                if (!cell) return null;
                set.add(cell);
            }
            return set.size ? [...set] : null;
        }
        // A camera on or within cameraMargin of a room footprint (for example a
        // cinematic camera embedded in a wall slab) counts as inside that room
        // as well as outside, so back-face views through walls stay drawn.
        function cameraCells(p) {
            const list = [];
            let inside = false;
            for (const cell of cells) for (const rect of cell.rects) {
                if (p.z > roofZ + 1.6) continue;
                if (inRect(p.x, p.y, rect, -cameraMargin)) { if (!list.includes(cell.id)) list.push(cell.id); if (inRect(p.x, p.y, rect, cameraMargin) && p.z <= roofZ - 0.5) inside = true; }
            }
            if (!inside) list.push('outside');
            return list;
        }

        // Incremental: the renderable list is gathered once, then classified within
        // a small per-frame budget. Objects not yet classified are always drawn.
        let pending = null, pendingIndex = 0;
        function gather() {
            const scene = getScene(), excluded = new Set((excludedRoots && excludedRoots()) || []);
            records.length = 0; stats.interior = {}; stats.exterior = 0; stats.released = 0; stats.classifyMs = 0; stats.multiCell = 0;
            pending = []; pendingIndex = 0;
            const visit = (o, skip) => {
                skip = skip || excluded.has(o) || o.isCamera;
                if (!skip && (o.isMesh || o.isLine || o.isPoints)) pending.push(o);
                for (const c of o.children) visit(c, skip);
            };
            visit(scene, false);
        }
        function classifyStep(budgetMs) {
            const t0 = performance.now();
            if (!pending) gather();
            while (pendingIndex < pending.length) {
                const o = pending[pendingIndex++];
                const cellsOf = o.parent ? cellsOfObject(o) : null;
                if (cellsOf) {
                    const e = o.matrixWorld.elements, g = o.geometry, pa = g && g.attributes.position, im = o.isInstancedMesh ? o.instanceMatrix : null;
                    records.push({ o, cells: cellsOf, m: Float64Array.from(e), g, pa, pv: pa ? pa.version : -1, im, iv: im ? im.version : -1, count: o.count });
                    for (const cell of cellsOf) if (cell === 'outside') stats.exterior++; else stats.interior[cell] = (stats.interior[cell] || 0) + 1;
                    if (cellsOf.length > 1) stats.multiCell = (stats.multiCell || 0) + 1;
                }
                if ((pendingIndex & 31) === 0 && performance.now() - t0 > budgetMs) break;
            }
            if (pendingIndex >= pending.length) { pending = null; classified = true; }
            stats.tracked = records.length; stats.classifyMs += performance.now() - t0;
        }

        function visibleCells(camera) {
            projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
            frustum.setFromProjectionMatrix(projScreen);
            const e = camera.matrixWorld.elements, start = cameraCells({ x: e[12], y: e[13], z: e[14] });
            const visible = new Set(start), stack = start.slice();
            while (stack.length) {
                const cell = stack.pop();
                for (let i = 0; i < openings.length; i++) {
                    const o = openings[i], other = o.a === cell ? o.b : o.b === cell ? o.a : null;
                    if (!other || visible.has(other)) continue;
                    if (!isOpen(o) || !frustum.intersectsBox(openingBoxes[i])) continue;
                    visible.add(other); stack.push(other);
                }
            }
            return visible;
        }

        function before(rendererArg, scene, camera) {
            culledNow.length = 0;
            if (!enabled()) { disabledReason = 'disabled'; return; }
            disabledReason = null;
            const t0 = performance.now();
            if (!classified) classifyStep(classifyBudgetMs);
            stats.frames++;
            const visible = visibleCells(camera);
            const key = [...visible].sort().join('+'); stats.visibleLast = key; lastVisible = key;
            if (visible.size > cells.length) { stats.culledLast = 0; stats.frameMs = performance.now() - t0; return; } // every cell visible
            for (let i = records.length - 1; i >= 0; i--) {
                const r = records[i], o = r.o, el = o.matrixWorld.elements, m = r.m;
                let moved = false; for (let k = 0; k < 16; k++) if (el[k] !== m[k]) { moved = true; break; }
                if (moved || !o.parent || o.geometry !== r.g || (r.pa && (r.g.attributes.position !== r.pa || r.pa.version !== r.pv)) || (r.im && (o.instanceMatrix !== r.im || r.im.version !== r.iv || o.count !== r.count))) {
                    records.splice(i, 1); stats.released++; continue; // moved, removed or reshaped: always drawn from now on
                }
                if (o.layers.mask !== 1) continue;
                let seen = false; for (const cell of r.cells) if (visible.has(cell)) { seen = true; break; }
                if (seen) continue;
                o.layers.mask = CULL_MASK; culledNow.push(o);
            }
            stats.culledLast = culledNow.length;
            if (culledNow.length) stats.cullFrames++;
            stats.frameMs = performance.now() - t0;
        }
        function after() {
            for (const o of culledNow) if (o.layers.mask === CULL_MASK) o.layers.mask = 1;
            culledNow.length = 0;
        }

        // The shadow pass tests object layers against the main camera; include
        // culled objects there so shadow maps never depend on visibility.
        const shadowRender = renderer.shadowMap.render;
        renderer.shadowMap.render = function (lights, scene, camera) {
            const had = camera.layers.isEnabled(CULL_LAYER);
            if (!had) camera.layers.enable(CULL_LAYER);
            try { return shadowRender.call(this, lights, scene, camera); }
            finally { if (!had) camera.layers.disable(CULL_LAYER); }
        };

        function attach(scene) {
            const prevBefore = scene.onBeforeRender, prevAfter = scene.onAfterRender;
            scene.onBeforeRender = function (...a) { prevBefore.apply(this, a); before(...a); };
            scene.onAfterRender = function (...a) { try { after(); } finally { prevAfter.apply(this, a); } };
        }
        function reset() { after(); records.length = 0; classified = false; pending = null; stats.tracked = 0; }
        function info() { return { ...stats, classified, lastVisible, disabledReason, records: records.length }; }
        return { attach, reset, info, cellOfObject, cellsOfObject, visibleCells, CULL_LAYER };
    }
    global.ChargefrontRenderVisibility = Object.freeze({ create, CULL_LAYER });
})(typeof window !== 'undefined' ? window : globalThis);
