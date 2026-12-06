// CP4-F-R2 hostile-creature model audit (investigation only; nothing is modified).
// For every enemy type: structural statistics (meshes, triangles, shared geometry/materials, bounding box, hit-radius ratio), floating/disconnected parts,
// cone (spike) orientation vs. the radial direction, and screenshots from 4 angles (front, side, back, high 3/4) on open terrain.
//   CF_ARTIFACT_DIR=<fresh dir> node tests/cp4fr2-creature-audit.mjs [firefox]
import {writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__m={make:makeInfested,THREE,types:Object.keys(ENEMY_STATS)};`;
const S = await openSession({tag: 'fr2-creature-audit', expose}), {page} = S;
const TYPES = ['skitter', 'runner', 'shielded', 'spitter', 'screecher', 'brute', 'carrier', 'tunneler', 'support', 'artillery', 'drone', 'boss'];
try {
    await S.boot(); await S.startCampaign();
    await page.evaluate(() => { const c = __cf; c.startMission('power_through', 'mission_select'); c.skipIntro(); c.pause(true); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies(); c.setHud(false); c.hideViewmodel(true); });
    const audit = await page.evaluate((types) => {
        const {make, THREE} = __m, out = {};
        for (const type of types) {
            const model = make(type); const detail = model.userData.detail; model.updateMatrixWorld(true);
            const meshes = []; detail.traverse((o) => { if (o.isMesh && o.name !== 'threatRing' && o.name !== 'enemyShield') meshes.push(o); });
            const geos = new Set(), mats = new Set(); let tris = 0;
            for (const m of meshes) { geos.add(m.geometry.uuid); mats.add(m.material.uuid); const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; }
            const boxes = meshes.map((m) => new THREE.Box3().setFromObject(m));
            const all = new THREE.Box3(); boxes.forEach((b) => all.union(b));
            const size = all.getSize(new THREE.Vector3()), center = all.getCenter(new THREE.Vector3());
            const floating = []; const pad = 0.03;
            meshes.forEach((m, i) => { const b = boxes[i].clone().expandByScalar(pad); let touch = false; for (let j = 0; j < boxes.length && !touch; j++) if (j !== i && b.intersectsBox(boxes[j])) touch = true; if (!touch) floating.push({geo: m.geometry.type, at: boxes[i].getCenter(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2))}); });
            // groups of mutually touching boxes (connected components)
            const parent = boxes.map((_, i) => i); const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
            boxes.forEach((bi, i) => boxes.forEach((bj, j) => { if (j > i && bi.clone().expandByScalar(pad).intersectsBox(bj)) parent[find(i)] = find(j); }));
            const comps = new Set(boxes.map((_, i) => find(i))).size;
            // spike orientation: cone axis (local +y) in model space vs radial direction from the bounding-box centre (xy)
            const cones = [];
            for (const m of meshes) if (m.geometry.type === 'ConeGeometry') {
                const q = new THREE.Quaternion(); m.getWorldQuaternion(q); const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
                const p = new THREE.Vector3(); m.getWorldPosition(p); const rad = new THREE.Vector3(p.x - center.x, p.y - center.y, 0);
                cones.push({r: +Math.hypot(rad.x, rad.y).toFixed(2), cosRadial: rad.length() > 0.05 ? +(axis.dot(rad.normalize())).toFixed(2) : null, axis: axis.toArray().map((v) => +v.toFixed(2))});
            }
            const legs = model.userData.legs.map((l) => { const p = new THREE.Vector3(); l.getWorldPosition(p); const bb = new THREE.Box3().setFromObject(l); return {x: +p.x.toFixed(2), y: +p.y.toFixed(2), zTop: +bb.max.z.toFixed(2), zBot: +bb.min.z.toFixed(2)}; });
            // body extent: the largest non-leg mesh
            const bodyBox = boxes.reduce((a, b) => (b.getSize(new THREE.Vector3()).length() > a.getSize(new THREE.Vector3()).length() ? b : a));
            const legOutside = model.userData.legs.filter((l) => { const p = new THREE.Vector3(); l.getWorldPosition(p); return p.x < bodyBox.min.x - 0.05 || p.x > bodyBox.max.x + 0.05 || p.y < bodyBox.min.y - 0.05 || p.y > bodyBox.max.y + 0.05; }).length;
            out[type] = {meshes: meshes.length, uniqueGeos: geos.size, uniqueMats: mats.size, tris: Math.round(tris), size: size.toArray().map((v) => +v.toFixed(2)), minZ: +all.min.z.toFixed(2), floating, components: comps, cones: cones.length, coneRadial: cones.map((c) => c.cosRadial).filter((v) => v != null), legs: legs.length, legsOutsideBodyFootprint: legOutside, legSample: legs.slice(0, 6), wings: model.userData.wings.length, bodyBox: bodyBox.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2))};
        }
        return out;
    }, TYPES);
    S.rec('model_audit', audit, () => {});
    const hit = await page.evaluate((types) => { const c = __cf; const o = {}; for (const t of types) { c.clearTestEnemies(); const e = c.spawnTestEnemy(t, 8, 0); o[t] = {hitRadius: e.hitRadius, scale: +e.mesh.scale.x.toFixed(2), finalScale: +(e.finalScale || 0).toFixed(2)}; } c.clearTestEnemies(); return o; }, TYPES);
    S.rec('hit_radii', hit, () => {});
    // screenshots: orbit 4 angles per type on open ground
    for (const t of TYPES) {
        await page.evaluate((type) => { const c = __cf; c.pause(true); c.clearTestEnemies(); c.player.pos.set(200, 560); const e = c.spawnTestEnemy(type, 6, 0); e.skySpawnT = 0; e.unburrowing = false; e.speed = 0; e.attackT = 1e9; e.hp = e.maxHp = 1e9; e.angle = 0; e.mesh.scale.setScalar(e.finalScale || e.mesh.scale.x); window.__e = e; c.pause(false); }, t);
        await page.waitForTimeout(500);
        const size = audit[t].size, R = Math.max(4, Math.max(...size) * 1.9), z = audit[t].size[2] * 0.6 + (t === 'drone' || t === 'screecher' ? 3 : 0);
        for (const [name, ang, high] of [['front', 0, 0], ['side', Math.PI / 2, 0], ['back', Math.PI, 0], ['high34', Math.PI / 4, 1]]) {
            await page.evaluate(({R, z, ang, high}) => { const e = window.__e, c = __cf; const ex = e.pos.x, ey = e.pos.y, ez = e.z + (e.type === 'drone' || e.type === 'screecher' ? 3 : 0); c.pause(true); c.setCoverPose([ex + Math.cos(ang) * R, ey + Math.sin(ang) * R, ez + z + high * R * 0.55, ex, ey, ez + z * 0.7]); c.pause(false); }, {R, z, ang, high});
            await page.waitForTimeout(250);
            await page.screenshot({path: S.out + '/' + t + '-' + name + '.png'});
        }
    }
    writeFileSync(S.out + '/audit.json', JSON.stringify({audit, hit}, null, 1));
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
