window.r1Setup=f=>{
    mSetFov(f);__cf.clearTestEnemies();__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);
    player.yaw=.73;player.pitch=.015;
};
window.r1Arc=()=>{
    const model=viewModel.userData.weaponModels.arc;
    const bolt=model.userData.channelBolts[0];
    viewModel.updateWorldMatrix(true,true);camera.updateMatrixWorld();
    const cameraInModel=model.worldToLocal(camera.getWorldPosition(new THREE.Vector3()));
    const origin=camera.getWorldPosition(new THREE.Vector3());
    const targets=model.children.filter(o=>o.isMesh&&o!==bolt&&o.material?.depthWrite&&!o.material.transparent);
    const ray=new THREE.Raycaster();
    const center=new THREE.Vector3(),p=bolt.geometry.attributes.position;
    const samples=[];
    // Triangle centroids on both caps. The near cap tests the authored lightning silhouette.
    const index=bolt.geometry.index;
    for(let i=0;i<(index?.count??p.count);i+=3){
        const [a,b,c]=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
        const x=p.getX(a);
        if(x!==p.getX(b)||x!==p.getX(c)||x+bolt.position.x>0)continue;
        center.set(x,(p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3);
        bolt.localToWorld(center);
        const direction=center.sub(origin),distance=direction.length();
        ray.set(origin,direction.normalize());ray.far=distance-.00005;
        samples.push(ray.intersectObjects(targets,false).length===0);
    }
    return {visible:model.visible&&bolt.visible,geometry:p.count>0,clear:samples.filter(Boolean).length,probes:samples.length,
        camera:cameraInModel.toArray(),privateMaterial:!Object.values(viewModel.userData.weaponModels).some(o=>o!==model&&o.children.some(mesh=>mesh.material===bolt.material)),
        bothOpaque:(model.userData.channelBolts||[]).every(o=>!o.material.transparent&&o.material.depthTest&&o.material.depthWrite),
        intensity:bolt.userData.intensity??bolt.material.opacity,energy:model.userData.reloadEnergy,opacity:bolt.material.opacity,reserve:playerCombat.cartridges,
        seated:model.userData.reloadPart.parent===model&&model.userData.reloadController.info().ownership==='socket'};
};

window.r1Squad=list=>{
    endlessConfiguration=ChargefrontCombat.endlessConfig({squad:Object.fromEntries(['rook','vex','kade'].map((actor,i)=>[actor,{weapon:list[i]}]))});
    resetEndlessRun();
    return mSquad(list);
};
