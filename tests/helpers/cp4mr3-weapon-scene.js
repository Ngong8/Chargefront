/* CP4-M-R3 support-hand measurements. Runs in the production module's scope via the loopback review server. */
window.r3Wrist = () => {
    const w = player.weapon, model = viewModel.userData.weaponModels[w.id], arm = armsRig.userData.leftArm.userData;
    viewModel.updateWorldMatrix(true, true);
    const inv = viewModel.matrixWorld.clone().invert(), rootQ = viewModel.getWorldQuaternion(new THREE.Quaternion()).invert();
    const handQ = arm.hand.getWorldQuaternion(new THREE.Quaternion()).premultiply(rootQ);
    const local = o => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const hand = local(arm.hand);
    const wrist = new THREE.Vector3(0, -.090, .017).applyQuaternion(handQ).add(hand);
    const fingers = new THREE.Vector3(0, 1, 0).applyQuaternion(handQ);
    const palm = new THREE.Vector3(0, 0, -1).applyQuaternion(handQ);
    const forearm = wrist.clone().sub(local(arm.elbow)).normalize();
    const degrees = v => v * 180 / Math.PI;
    const mitten = arm.hand.children[0], thumb = arm.hand.children[1];
    const shell = model.children.filter(o => o.isMesh && o.material.isMeshStandardMaterial);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), ray = new THREE.Raycaster();
    const crossings = mesh => {
        const p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
        let n = 0;
        for (let i = 0; i < (idx?.count ?? p.count); i += 3) for (let e = 0; e < 3; e++) {
            const j = i + e, k = i + (e + 1) % 3;
            a.fromBufferAttribute(p, idx ? idx.getX(j) : j).applyMatrix4(mesh.matrixWorld);
            b.fromBufferAttribute(p, idx ? idx.getX(k) : k).applyMatrix4(mesh.matrixWorld);
            dir.subVectors(b, a);
            const length = dir.length();
            if (length < .001) continue;
            ray.set(a, dir.multiplyScalar(1 / length)); ray.near = .0004; ray.far = length - .0004;
            if (ray.intersectObjects(shell, false).length) n++;
        }
        return n;
    };
    // Palm contact: from every palm-facing vertex of the glove, distance along the palm normal to the shell.
    const palmWorld = new THREE.Vector3(0, 0, -1).applyQuaternion(arm.hand.getWorldQuaternion(new THREE.Quaternion()));
    const p = mitten.geometry.attributes.position, nrm = mitten.geometry.attributes.normal, normalMatrix = new THREE.Matrix3().getNormalMatrix(mitten.matrixWorld);
    const gaps = [];
    for (let i = 0; i < p.count; i++) {
        const n = new THREE.Vector3().fromBufferAttribute(nrm, i).applyMatrix3(normalMatrix).normalize();
        if (n.dot(palmWorld) < .75) continue;
        a.fromBufferAttribute(p, i).applyMatrix4(mitten.matrixWorld);
        // start inside the glove so a shallow penetration reads as a negative gap
        ray.set(a.clone().addScaledVector(palmWorld, -.03), palmWorld); ray.near = 0; ray.far = .25;
        const hit = ray.intersectObjects(shell, false)[0];
        if (hit) gaps.push(hit.distance - .03);
    }
    gaps.sort((x, y) => x - y);
    return {
        id: w.id, reloading: w.reloading,
        bend: degrees(forearm.angleTo(fingers)),
        palm: palm.toArray(), fingers: fingers.toArray(), forearm: forearm.toArray(),
        hand: hand.toArray(), wrist: wrist.toArray(), elbow: local(arm.elbow).toArray(),
        // hand origin and wrist in weapon-model space, and the socket error
        gripError: arm.hand.getWorldPosition(new THREE.Vector3()).distanceTo(model.userData.leftHandGrip.getWorldPosition(new THREE.Vector3())),
        cuffWristError: (() => {
            const end = new THREE.Vector3(0, .5, 0).applyMatrix4(arm.cuff.matrixWorld).applyMatrix4(inv);
            return end.distanceTo(wrist);
        })(),
        contact: { samples: gaps.length, min: gaps[0], median: gaps[gaps.length >> 1], near: gaps.filter(g => g < .012).length },
        crossings: { palm: crossings(mitten), thumb: crossings(thumb), cuff: crossings(arm.cuff), sleeve: crossings(arm.forearm) },
        nearest: __lDepth(),
        screen: arm.hand.getWorldPosition(new THREE.Vector3()).project(camera).toArray(),
    };
};
/* Side and underside studio views of the current first-person assembly (weapon + both arms) in view-model space. */
window.r3Studio = (view = 'left') => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(760, 520, false);
    const stage = new THREE.Scene(), root = new THREE.Group(), cam = new THREE.OrthographicCamera();
    stage.background = new THREE.Color(0xc9cfd3); stage.add(root);
    stage.add(new THREE.HemisphereLight(0xf7f7f1, 0x8d979f, 1.7));
    const key = new THREE.DirectionalLight(0xfff4e5, 1.7); key.position.set(-3, 4, 2); stage.add(key);
    viewModel.updateWorldMatrix(true, true);
    const inv = viewModel.matrixWorld.clone().invert();
    const sources = [viewModel.userData.weaponModels[player.weapon.id], armsRig.userData.leftArm, armsRig.userData.rightArm];
    for (const source of sources) source.traverseVisible(o => {
        if (!o.isMesh) return;
        const copy = new THREE.Mesh(o.geometry, o.material);
        copy.matrixAutoUpdate = false;
        copy.matrix.multiplyMatrices(inv, o.matrixWorld);
        root.add(copy);
    });
    const target = armsRig.userData.leftArm.userData.hand.position.clone().add(new THREE.Vector3(.02, -.04, .03));
    const from = { left: [-1, .06, 0], front: [-.35, .12, -1], under: [-.45, -1, .05], eye: [0, 0, 1] }[view];
    cam.position.copy(target).add(new THREE.Vector3(...from).normalize().multiplyScalar(3));
    cam.up.set(0, 1, 0); if (view === 'under') cam.up.set(0, 0, -1);
    cam.lookAt(target);
    const half = .30;
    Object.assign(cam, { left: -half * 760 / 520, right: half * 760 / 520, top: half, bottom: -half, near: .01, far: 8 });
    cam.updateProjectionMatrix();
    renderer.render(stage, cam);
    const image = renderer.domElement.toDataURL().split(',')[1];
    renderer.dispose(); renderer.forceContextLoss();
    return image;
};
/* Candidate support poses for tuning: position in weapon-model space, hand axes in view-model space. */
window.r3SetGrip = (id, position, fingers, palm) => {
    const model = viewModel.userData.weaponModels[id], grip = model.userData.leftHandGrip;
    const y = new THREE.Vector3(...fingers).normalize();
    const z = new THREE.Vector3(...palm).negate(); z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    grip.position.fromArray(position);
    grip.quaternion.copy(model.quaternion.clone().invert().multiply(q));
    updateFpsArms(player.weapon, 0);
    return { position, rotation: [grip.rotation.x, grip.rotation.y, grip.rotation.z].map(v => +v.toFixed(3)) };
};
