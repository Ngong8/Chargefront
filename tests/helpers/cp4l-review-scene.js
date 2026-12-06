window.__lLoad=ids=>{
    campaignProfile.campaignComplete=true;
    const random=Math.random;
    try{Math.random=ChargefrontProgression.seedRandom(430012); startEndless({player:{slot1:ids[0],slot2:ids[1]}});}
    finally{Math.random=random;}
    __cf.clearTestEnemies();__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);
    playerCombat.cartridges=8;player.pitch=.015;player.yaw=.73;
};
window.__lStatus=()=>{
    const w=player.weapon, group=viewModel.userData.weaponModels[w.id];
    return {id:w.id,mag:w.mag,spare:playerCombat.cartridges,swap:player.swapT,aim:player.adsBlend,reloading:w.reloading,
        duration:w.reloadDuration,hand:armsRig.userData.rightArm.visible,visible:group.visible,kick:player.weaponKick,cell:group.userData.reloadPart.position.toArray()};
};
window.__lShot=()=>{playerCombat.fireT=0;fireWeapon();return __lStatus();};
window.__lReady=()=>gameplayFade<.006;
window.__lDepth=()=>{
    viewModel.updateWorldMatrix(true,true);const v=new THREE.Vector3();let nearest=Infinity;
    for(const group of [viewModel.userData.weaponModels[player.weapon.id],armsRig]){
        group.traverseVisible(o=>{if(!o.isMesh)return;
            const p=o.geometry.attributes.position;
            for(let i=0;i<p.count;i++)nearest=Math.min(nearest,-camera.worldToLocal(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)).z);
        });
    }
    return {nearest,clip:camera.near};
};
window.__lAlignment=(t,fov)=>{
    const sample=__cf.sampleReloadPose(t,fov), model=viewModel.userData.weaponModels[player.weapon.id];
    const p=new THREE.Vector3().fromArray(sample.handPosition), target=new THREE.Vector3().fromArray(sample.gripPosition);
    const geometry=new THREE.Box3();
    model.userData.reloadPart.traverse(o=>{if(o.isMesh)geometry.expandByObject(o,true);});
    const world=armsRig.userData.leftArm.userData.hand.getWorldPosition(new THREE.Vector3());
    return {phase:sample.stage,owned:sample.ownership,gap:p.distanceTo(target),palmToCellBounds:geometry.distanceToPoint(world),
        near:sample.minDepth,visible:sample.partVisible,recycled:sample.recycled};
};
window.__lStudio=id=>{
    const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    r.setSize(1120,580,false);
    const scene=new THREE.Scene(),root=new THREE.Group(),cam=new THREE.OrthographicCamera();
    scene.background=new THREE.Color(0xcad0d1);scene.add(root);
    scene.add(new THREE.HemisphereLight(0xf7f7f1,0x9ca6ae,1.65));
    const key=new THREE.DirectionalLight(0xfff4e5,1.82);key.position.set(-3,5,-2);scene.add(key);
    const fill=new THREE.DirectionalLight(0xcddffa,.75);fill.position.set(3,1,3);scene.add(fill);
    let from;
    if(id==='squad'||id==='squad-side'){
        for(const [i,m] of squadMembers.entries()){
            const actor=m.mesh.clone();actor.position.set(0,(i-1)*1.25,0);
            const lamps=[];actor.traverse(o=>{if(o.isLight)lamps.push(o);});lamps.forEach(o=>o.removeFromParent());
            actor.rotation.set(0,0,id==='squad-side'?[.80,.68,.89][i]:[-.85,-.67,-.99][i]);actor.scale.setScalar(1);root.add(actor);
            const gun=actor.getObjectByName('squadRifle');gun.rotation.y=[.38,.24,-.035][i];gun.position.z=[1.06,1.07,1.2][i];
            poseSquadHands(gun,actor.getObjectByName('squadRight'),actor.getObjectByName('squadLeft'),actor.getObjectByName('squadCell'),i===1?.78:0);
        }
        cam.up.set(0,0,1);from=new THREE.Vector3(4,-.35,.65);
    }else{
        const weapon=viewModel.userData.weaponModels[id].clone();weapon.visible=true;weapon.position.set(0,0,0);weapon.rotation.set(0,0,0);
        root.add(weapon);from=new THREE.Vector3(-2.55,.86,-1.6);
    }
    root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(root,true),center=box.getCenter(new THREE.Vector3());
    cam.position.copy(center).add(from);cam.lookAt(center);cam.updateMatrixWorld();
    const viewBounds=new THREE.Box3(),v=new THREE.Vector3();
    root.traverse(mesh=>{if(mesh.isMesh){const pos=mesh.geometry.attributes.position;
        for(let i=0;i<pos.count;i++)viewBounds.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(cam.matrixWorldInverse));}});
    const size=viewBounds.getSize(new THREE.Vector3()),mid=viewBounds.getCenter(new THREE.Vector3());
    const aspect=1120/580,h=Math.max(size.y,size.x/aspect)*.563;
    Object.assign(cam,{left:mid.x-h*aspect,right:mid.x+h*aspect,bottom:mid.y-h,top:mid.y+h,near:.01,far:12});
    cam.updateProjectionMatrix();r.render(scene,cam);
    const image=r.domElement.toDataURL().split(',')[1];r.dispose();r.forceContextLoss();return image;
};
window.__lLandscape=kind=>{
    __cf.setHud(false);__cf.hideViewmodel(true);
    const trees=scene.children.filter(o=>o.name==='SporeCanopy'||o.name.startsWith('EndlessTree'));
    const rocks=scene.children.filter(o=>o.name==='StratifiedRock');
    const bulbs=scene.getObjectByName('AlienBulbs'),spores=scene.getObjectByName('SporeGroundCover');
    const matrix=new THREE.Matrix4(),p=new THREE.Vector3();let best=Infinity,pair;
    for(const t of trees)for(let i=0;i<bulbs.count;i++){
        bulbs.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);
        const d=p.distanceTo(t.position);
        if(d<best&&d>1){best=d;pair=[t.position.clone(),p.clone()];}
    }
    const grade=p=>Math.abs(terrainHeight(p.x+.5,p.y)-terrainHeight(p.x-.5,p.y))+Math.abs(terrainHeight(p.x,p.y+.5)-terrainHeight(p.x,p.y-.5));
    let target=kind==='rock'?rocks.slice().sort((a,b)=>grade(a.position)-grade(b.position))[0].position.clone():pair[0].clone().lerp(pair[1],.15);
    if(kind==='rosette'){
        let best=Infinity;
        for(let i=0;i<spores.count;i++){
            spores.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);
            const score=grade(p)-.18*matrix.getMaxScaleOnAxis();
            if(score<best){best=score;target=p.clone();}
        }
    }
    // Remote-camera detail exposures. Keep the native night lighting on the wider canopy shot.
    if(kind!=='canopy'&&!scene.getObjectByName('ReviewFill')){
        camera.traverse(o=>{if(o.isLight)o.visible=false;});
        const light=new THREE.HemisphereLight(0xd6e2f1,0x98909c,1.8);light.name='ReviewFill';scene.add(light);
        const key=new THREE.DirectionalLight(0xffead9,1.3);key.position.set(-4,-3,7);scene.add(key);
    }
    const dz=kind==='rock'?.43:kind==='rosette'?.10:2.7, distance=kind==='rock'?4:kind==='rosette'?1.5:8.1;
    const x=target.x-distance*.62,y=target.y-distance*.84;
    __cf.setCoverPose([x,y,Math.max(terrainHeight(x,y)+(kind==='rosette'?.70:1.8),target.z+dz+.65),target.x,target.y,target.z+dz]);
    return {mode,trees:trees.length,rocks:rocks.length,bulbs:bulbs.count,rosettes:spores.count,view:[x,y,target.x,target.y]};
};
window.__lCombat=()=>{
    const c=__cf;
    __sim.setup({player:[400,420],squad:[[404,418],[402,420],[404,422]],command:'hold',seed:430012});
    const enemy=c.spawnTestEnemy('brute',16,0);enemy.hp=enemy.maxHp=100000;enemy.speed=0;
    const initial=squadMembers.map(m=>{m.mag=2;return m.reserve;});
    const min=squadMembers.map(()=>2),reloaded=squadMembers.map(()=>false),fired=squadMembers.map(()=>false);
    for(let i=0;i<600;i++){
        __sim.step(1);
        squadMembers.forEach((m,k)=>{min[k]=Math.min(min[k],m.mag);if(m.mag<2)fired[k]=true;if(m.reserve<initial[k]&&m.mag>2)reloaded[k]=true;});
    }
    const result=squadMembers.map((m,i)=>({name:m.def.name,fired:fired[i],reloaded:reloaded[i],minMag:min[i],reserve:m.reserve}));
    const m=squadMembers[0],z=terrainHeight(m.pos.x,m.pos.y);
    __cf.setCoverPose([m.pos.x+1.9,m.pos.y-2.5,z+1.28,m.pos.x+.15,m.pos.y,z+1.05]);
    __sim.end();return result;
};
