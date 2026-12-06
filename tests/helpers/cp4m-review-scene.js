/* Runs in the production module's scope via the loopback review server. */
window.mSquad = expected => {
    const signature = gun => {
        let hash=2166136261, vertices=0;
        gun.traverse(mesh=>{
            if(!mesh.isMesh)return;
            vertices+=mesh.geometry.attributes.position.count;
            for(const key of ['position','color']){
                for(const value of mesh.geometry.attributes[key]?.array||[])
                    hash=Math.imul(hash^Math.round(value*1e5),16777619);
            }
        });
        return [hash>>>0,vertices].join('/');
    };
    return squadMembers.map((m,i)=>{
        const gun=m.mesh.getObjectByName('squadRifle'),cell=gun.getObjectByName('squadCell');
        return {actor:m.def.name,selected:m.def.weapon||squadVisualId(m.def.role),expected:expected[i],
            installed:signature(gun),reference:signature(makeSquadWeapon(expected[i])),
            unique:m.mesh.getObjectsByProperty('name','squadRifle').length===1,
            bound:m.weaponMesh===gun&&m.cellMesh===cell&&m.muzzleSocket===gun.getObjectByName('squadMuzzle'),
            mag:m.mag,reserve:m.reserve,seat:cell.position.y-cell.userData.seatedY};
    });
};
window.mBounds=()=>{
    const model=viewModel.userData.weaponModels[player.weapon.id];
    viewModel.updateWorldMatrix(true,true);camera.updateMatrixWorld();
    const local=new THREE.Box3(),screen=new THREE.Box3(),v=new THREE.Vector3();
    const inv=model.matrixWorld.clone().invert();
    model.traverseVisible(o=>{
        if(!o.isMesh)return;
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
            v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
            local.expandByPoint(v.clone().applyMatrix4(inv));screen.expandByPoint(v.project(camera));
        }
    });
    const hand=armsRig.userData.leftArm.userData.hand.getWorldPosition(new THREE.Vector3());
    const socket=model.userData.leftHandGrip.getWorldPosition(new THREE.Vector3());
    const extent=k=>(Math.min(1,screen.max[k])-Math.max(-1,screen.min[k]))*50;
    return {size:local.getSize(v).toArray(),width:extent('x'),height:extent('y'),fov:camera.fov,
        camera:camera.position.toArray(),direction:camera.getWorldDirection(new THREE.Vector3()).toArray(),supportError:hand.distanceTo(socket),palm:hand.project(camera).toArray(),depth:__lDepth()};
};
window.mArcGap=t=>{
    __lAlignment(t,75);
    const model=viewModel.userData.weaponModels.arc,cell=model.userData.reloadPart;
    model.updateWorldMatrix(true,true);cell.updateWorldMatrix(true,true);
    const box=new THREE.Box3(),inv=model.matrixWorld.clone().invert(),v=new THREE.Vector3();
    cell.traverse(o=>{
        if(!o.isMesh)return;
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++) box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
    });
    // Identify actual batched rear mounting triangles in model coordinates.
    const fixed=model.children.find(o=>o.isMesh&&o.material.vertexColors&&o.material.isMeshStandardMaterial);
    const p=fixed.geometry.attributes.position, tri=new THREE.Box3();
    const stops=[new THREE.Box3(),new THREE.Box3()], guide=new THREE.Box3();
    const u=.00156;
    for(let i=0;i<p.count;i+=3){
        tri.makeEmpty();for(let j=0;j<3;j++)tri.expandByPoint(v.fromBufferAttribute(p,i+j));
        const sheetMin=tri.min.z/u+514,sheetMax=tri.max.z/u+514;
        if(tri.min.y<(814-813)*u||tri.max.y>(814-763)*u)continue;
        if(sheetMin>484&&sheetMax<498)stops[0].union(tri);
        if(sheetMin>648&&sheetMax<662)stops[1].union(tri);
        if(sheetMin>493&&sheetMax<649&&tri.min.x>24*u)guide.union(tri);
    }
    return [...stops,guide].map(b=>{
        if(b.isEmpty())throw Error('Mount missing from fixed shell');
        return Math.max(b.min.x-box.max.x,box.min.x-b.max.x,b.min.y-box.max.y,box.min.y-b.max.y,b.min.z-box.max.z,box.min.z-b.max.z);
    });
};
window.mRecord=()=>{
    const stream=threeJS.renderer.domElement.captureStream(30),chunks=[];
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000});
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    window.mFinishRecording=()=>new Promise(resolve=>{
        rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};
        rec.stop();
    });
    rec.start();
};
window.mSetFov=f=>opts.fov=f;
window.mFov=()=>camera.fov;
window.mFramePose=()=>{
    const x=ENDLESS_SPAWN.x,y=ENDLESS_SPAWN.y,z=terrainHeight(x,y)+player.eye;
    player.yaw=.73;player.pitch=.015;
    __cf.setCoverPose([x,y,z,x+Math.cos(.73),y+Math.sin(.73),z+Math.tan(.015)]);
};
window.mActive=()=>{
    __cf.setCoverPose(null);player.yaw=0;player.pitch=0;
    __cf.setNoAggro(false);__cf.setNoSpawn(false);__cf.startWave();
    for(const [i,t] of ['spitter','brute','drone','shielded'].entries())__cf.spawnTestEnemy(t,14+i*2,i-2);
    mRecord();
};
window.mPalmPixel=()=>{
    const hand=armsRig.userData.leftArm.userData.hand.getWorldPosition(new THREE.Vector3()).project(camera);
    return [(hand.x+1)*640,(1-hand.y)*360];
};
