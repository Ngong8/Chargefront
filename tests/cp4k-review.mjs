import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';

const S = await openSession({tag:'cp4k-review', expose: `
${readFileSync('tests/helpers/cp4h-endings.js','utf8')}
window.__kM3 = () => {
    campaignProfile.missions.sample_zero.unlocked = true;
    __cf.startMission('sample_zero','mission_select');
    __cf.skipIntro();
    __cf.clearTestEnemies();
    __cf.setNoSpawn(true);
    __cf.setNoAggro(true);
    __cf.setInvulnerable(true);
    __cf.suppressAbilityAutonomy(1e6);
    __cf.setHud(false);
    __cf.hideViewmodel(true);
    scene.add(new THREE.HemisphereLight(0xaecbf1,0x504052,1.1));
    const lab = campaignContent.lab;
    player.pos.set(373,718);
    phase = P.M3_OVERRIDE;
    heldInteract = 2;
    updateInteract(0);
    player.pos.set(364,774);
    squadMembers.forEach((m,i)=>m.pos.set(350+i*10,770));
    for(let i=0;i<120;i++) updateFacilityDoors(1/60);
    const snapshot = createCampaignCheckpointSnapshot();
    snapshot.worldState.securityPortalSealed = true;
    const restored = applyCampaignCheckpointSnapshot(snapshot);
    __cf.clearTestEnemies();
    const sealedAccess = lab.accessDoor.locked;
    return {restored, sealedAccess, override:campaignRun.worldState.labOverride};
};
window.__kDoor = (near, transfer = false) => {
    if (transfer) {
        phase = P.M3_STABILIZE;
        campaignRun.encounter = {active:true,state:'transfer',t:90,transferT:0};
    }
    player.pos.set(360,near?737:751);
    for(let i=0;i<120;i++) updateFacilityDoors(1/60);
    __cf.setCoverPose([356,745,3.5,360,735,2.3]);
    const door = campaignContent.lab.securityDoor;
    return {locked:door.locked,forced:door.forceOpen,clear:door.solid.disabled,openness:door.openT};
};
window.__kDefence = () => {
    player.pos.set(364,774);
    phase = P.M3_REACH_SAMPLE;
    campaignRun.worldState.sampleOperationStarted = false;
    startMission3Stabilization();
    campaignRun.encounter.state = 'defence';
    __cf.restoreLabTurret();
    __cf.setCoverPose([362,789,7.5,362,765,1.7]);
    __cf.pause(false);
};
window.__kPosture = () => ({
    slots:relayDefense.info(), squad:squadMembers.map(m=>[m.pos.x,m.pos.y,m.angle]),
    turrets:labTurrets().map(t=>[t.pos.x,t.pos.y]),
});
window.__kSquadClose = () => {
    const m = squadMembers[1];
    __cf.setCoverPose([m.pos.x-2.6,m.pos.y-3.7,2.55,m.pos.x,m.pos.y,1.05]);
};
window.__kPressure = () => {
    __cf.setNoSpawn(false);
    __cf.setNoAggro(false);
    __cf.setHud(true);
    __cf.setCoverPose([377,777,6.5,359,749,2.3]);
};
window.__kPressureState = () => ({
    drones:enemies.filter(e=>!e.dead&&!e.bayLaunch&&e.encounterSource==='m3_stabilization'&&e.pos.y>735).length,
    shots:enemyShots.length, time:campaignRun.encounter.t
});
window.__kPark = () => {
    const model = endingResources.ship, p = model.position;
    __cf.setHud(false);
    __cf.hideViewmodel(true);
    __cf.setCoverPose([p.x-16,p.y-11,p.z+2.4,p.x,p.y,p.z-.20]);
    model.updateMatrixWorld(true);
    const gaps = model.userData.landingGear.map(gear=>{
        const skid=gear.children[1], {width,height,depth}=skid.geometry.parameters;
        const values=[];
        for(let x=-4;x<=4;x++)for(let y=-2;y<=2;y++){
            const point=skid.localToWorld(new THREE.Vector3(x*width/8,-height/2,y*depth/4));
            values.push(point.z-terrainHeight(point.x,point.y));
        }
        return {min:Math.min(...values),max:Math.max(...values)};
    });
    return {arena:endlessRun.arena.id,seed:endlessRun.worldSeed,visible:model.visible,uuid:model.uuid,position:p.toArray(),
        gaps,solid:!model.userData.hullSolid.disabled,glow:model.userData.engineGlows.some(glow=>glow.visible)};
};
window.__kFlora = () => {
    const tree=scene.children.find(o=>o.name.startsWith('EndlessTree'));
    const rock=scene.children.filter(o=>o.name==='StratifiedRock').sort((a,b)=>a.position.distanceTo(tree.position)-b.position.distanceTo(tree.position))[0];
    const bulbs=scene.getObjectByName('AlienBulbs');
    const matrix=new THREE.Matrix4(), p=new THREE.Vector3(), nearest=new THREE.Vector3();
    let best=Infinity;
    for(let i=0;i<bulbs.count;i++){
        bulbs.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix);
        if(p.distanceToSquared(tree.position)<best){nearest.copy(p);best=p.distanceToSquared(tree.position);}
    }
    const target=tree.position.clone().lerp(nearest,.42);
    const x=target.x-7,y=target.y-10;
    __cf.setCoverPose([x,y,terrainHeight(x,y)+4.5,target.x,target.y,target.z+2.1]);
    return {bulbs:bulbs.count,trees:scene.children.filter(o=>o.name.startsWith('EndlessTree')).length,rock:!!rock,
        spores:scene.getObjectByName('SporeGroundCover').count,draws:threeJS.renderer.info.render.calls};
};
window.__kLoadout = (ids) => {
    campaignProfile.campaignComplete = true;
    startEndless({player:{slot1:ids[0],slot2:ids[1]}});
    __cf.setNoSpawn(true);
    __cf.setNoAggro(true);
    __cf.setInvulnerable(true);
    playerCombat.cartridges=5;
    player.yaw = .73;
    player.pitch = .015;
    __cf.setCoverPose(null);
};
window.__kWeapon = () => {
    const w = player.weapon, active = viewModel.userData.weaponModels[w.id];
    const rig = active.userData;
    return {id:w.id,mag:w.mag,spare:playerCombat.cartridges,phase:player.reloadPhase,reloading:w.reloading,
        swap:player.swapT,kick:player.weaponKick,visible:active.visible,hand:armsRig.userData.rightArm.userData.hand.visible,
        cartridge:rig.reloadPart.position.toArray()};
};
window.__kFire = () => {playerCombat.fireT = 0; fireWeapon(); return __kWeapon();};
window.__kEmergency = () => {
    const parked=endingResources.ship;
    __cf.setCoverPose(null);
    const result=__triggerEnding('emergency');
    return {kind:result.kind,same:endingTransition.model===parked,payload:result.payload};
};
window.__kBoards = () => {
    const renderer = new THREE.WebGLRenderer({alpha:false,antialias:true,preserveDrawingBuffer:true});
    const stage = new THREE.Scene(), camera = new THREE.OrthographicCamera();
    const light = new THREE.DirectionalLight(0xffffff,3);
    light.position.set(-3,6,-4);
    stage.add(new THREE.HemisphereLight(0xe8f7ff,0x999da5,2),light);
    const board=document.createElement('canvas');
    board.width=1240;board.height=900;
    const ctx=board.getContext('2d');
    const silhouettes=new THREE.MeshBasicMaterial({color:0x252d38});
    const descriptors=[
        ['rifle','BUL-117','PRECISION LASER','Long receiver, inset cell and a single cyan emitter.'],
        ['scatter','CRW-8','CLOSE-RANGE SCATTERGUN','Wide muzzle with eight emitters and three cooling slots.'],
        ['arc','ARC-9','CHAIN-LIGHTNING RIFLE','Open stock, exposed arc channel and a detachable cyan cell.'],
        ['plasma','PX-4','PLASMA LAUNCHER','Broad muzzle, low rail and an amber plasma window.'],
    ];
    const output=[];
    for(const [id,name,role,description] of descriptors){
        const model=viewModel.userData.weaponModels[id].clone();
        model.position.set(0,0,0);model.rotation.set(0,0,0);model.visible=true;
        stage.add(model);
        const bounds=new THREE.Box3().setFromObject(model);
        const center=bounds.getCenter(new THREE.Vector3());
        const draw=(x,y,w,h,side,background)=>{
            renderer.setSize(w,h,false);
            stage.background=new THREE.Color(background);
            camera.position.copy(center).add(side?new THREE.Vector3(-3,0,0):new THREE.Vector3(-2.7,1.02,-1.55));
            camera.lookAt(center);camera.updateMatrixWorld();
            const p=new THREE.Vector3();
            let extent=0;
            for(const cx of [bounds.min.x,bounds.max.x])for(const cy of [bounds.min.y,bounds.max.y])for(const cz of [bounds.min.z,bounds.max.z]){
                p.set(cx,cy,cz).applyMatrix4(camera.matrixWorldInverse);
                extent=Math.max(extent,Math.abs(p.x),Math.abs(p.y)*w/h);
            }
            extent *= 1.09;
            camera.left=-extent;camera.right=extent;camera.top=extent*h/w;camera.bottom=-camera.top;
            camera.near=.01;camera.far=10;camera.updateProjectionMatrix();
            renderer.render(stage,camera);ctx.drawImage(renderer.domElement,x,y);
        };
        ctx.fillStyle='#eff1f0';ctx.fillRect(0,0,1240,900);
        ctx.fillStyle='#152031';ctx.font='bold 63px system-ui';ctx.fillText(name,44,89);
        ctx.fillStyle='#415567';ctx.font='600 19px system-ui';ctx.fillText(role,48,127);
        ctx.fillStyle='#334052';ctx.font='20px system-ui';ctx.fillText(description,48,162);
        draw(42,183,1156,420,false,0xd8dfdf);
        draw(42,657,570,202,true,0xe1e6e4);
        model.traverse(o=>{if(o.isMesh)o.material=silhouettes;});
        draw(628,657,570,202,true,0xe1e6e4);
        ctx.fillStyle='#334052';ctx.font='600 17px system-ui';
        ctx.fillText('SIDE PROFILE',46,638);ctx.fillText('SILHOUETTE',632,638);
        stage.remove(model);output.push([name,board.toDataURL().split(',')[1]]);
    }
    renderer.dispose();
    return output;
};
`});

const shot = name => S.page.screenshot({path:S.out+'/'+name+'.png',timeout:20000});
const hideDiagnostics = () => S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
async function reboot() { await S.boot(); await hideDiagnostics(); }

async function reviewGameplay() {
    S.rec('legacy M3 reload',await S.page.evaluate(()=>__kM3()),r=>assert(r.restored&&r.override&&r.sealedAccess));
    for (const [key,near,transfer] of [['closed',false,false],['open',true,false],['transfer',true,true]]) {
        S.rec('containment '+key,await S.page.evaluate(([near,transfer])=>__kDoor(near,transfer),[near,transfer]),r=>{
            assert(!r.locked&&!r.forced);
            assert.equal(r.clear,near);
            assert(near?r.openness>.95:r.openness<.05);
        });
        await S.page.waitForTimeout(550);
        await shot('m3-door-'+key);
    }
    await S.page.evaluate(()=>__kDefence());
    await S.page.waitForFunction(()=>{
        const {slots,squad}=__kPosture();
        return slots.length===3&&slots.every((s,i)=>s&&Math.hypot(s.x-squad[i][0],s.y-squad[i][1])<2);
    },undefined,{timeout:22000});
    S.rec('rear formation',await S.page.evaluate(()=>__kPosture()),r=>{
        assert(r.slots.every(s=>s.y>Math.max(...r.turrets.map(t=>t[1]))+2));
        assert(r.slots[0].x<r.slots[1].x&&r.slots[1].x<r.slots[2].x);
        assert(r.slots[2].x-r.slots[0].x<=42);
        for(let i=0;i<3;i++)assert(Math.hypot(r.slots[i].x-r.squad[i][0],r.slots[i].y-r.squad[i][1])<2);
    });
    await shot('m3-formation');
    await S.page.evaluate(()=>__kSquadClose());
    await S.page.waitForTimeout(550);
    await shot('squad-carry');
    await S.page.evaluate(()=>__kPressure());
    await S.page.waitForFunction(()=>{const r=__kPressureState();return r.shots>0&&r.drones>0;},undefined,{timeout:65000});
    S.rec('live pressure',await S.page.evaluate(()=>__kPressureState()),r=>assert(r.shots>0&&r.drones>0&&r.time<85));
    await shot('m3-pressure');

    for (const arena of ['valley','crater','ridges']) {
        await reboot();
        await S.page.evaluate(arena=>__setupEnding('emergency',arena),arena);
        S.rec(arena+' grounding',await S.page.evaluate(()=>__kPark()),r=>{
            assert.equal(r.arena,arena);
            assert(r.visible&&r.solid&&!r.glow);
            assert.equal(r.gaps.length,4);
            for(const foot of r.gaps)assert(foot.min>=-.035&&foot.min<.055&&foot.max<.55,JSON.stringify(foot));
        });
        await S.page.waitForTimeout(1800);
        await shot('ship-'+arena);
        if(arena==='valley'){
            S.rec('flora',await S.page.evaluate(()=>__kFlora()),r=>assert(r.bulbs>0&&r.trees>0&&r.spores>0&&r.rock));
            await S.page.waitForTimeout(550);await shot('alien-flora');
        }
        if(arena==='crater'){
            const result=await S.page.evaluate(()=>__kEmergency());
            S.rec('emergency result',result,r=>{
                assert(r.same&&r.payload.recovered&&!r.payload.success);
                assert.equal(r.kind,'emergency_recovery');
                assert.equal(r.payload.summary,'DNA OBJECTIVE ACHIEVED — COMMANDER LOST');
            });
            await S.page.waitForFunction(()=>__endingSample().revealed,undefined,{timeout:30000});
            await S.page.locator('[data-outcome=recovery]').waitFor({state:'visible'});
            await shot('emergency-debrief');
        }
    }

    for(const ids of [['rifle','scatter'],['arc','plasma']]){
        await reboot();
        await S.page.evaluate(ids=>__kLoadout(ids),ids);
        await S.page.waitForTimeout(2000);
        for(const [index,id] of ids.entries()){
            if(index)await S.page.keyboard.press('Digit2');
            await S.page.waitForFunction(id=>{const w=__kWeapon();return w.id===id&&w.visible&&w.swap<=0;},id);
            const before=await S.page.evaluate(()=>__kWeapon());
            await shot('fps-'+id);
            S.rec(id+' shot',await S.page.evaluate(()=>__kFire()),r=>assert(r.mag===before.mag-1&&r.kick>0&&r.hand));
            await S.page.keyboard.press('KeyR');
            await S.page.waitForFunction(()=>{const w=__kWeapon();return w.reloading&&w.phase!=='COMPLETE';});
            if(id==='arc')await shot('fps-arc-reload');
            await S.page.waitForFunction(()=>!__kWeapon().reloading);
            S.rec(id+' reload',await S.page.evaluate(()=>__kWeapon()),r=>{
                assert.equal(r.mag,before.mag);
                assert.equal(r.spare,before.spare-1);
                r.cartridge.forEach((value,i)=>assert(Math.abs(value-before.cartridge[i])<1e-6));
            });
        }
    }
}

try {
    await reboot();
    if(S.name==='edge'){
        const boards=await S.page.evaluate(()=>__kBoards());
        for(const [name,png] of boards)writeFileSync(S.out+'/'+name+'-model-board.png',Buffer.from(png,'base64'));
    }
    if(!process.argv.includes('--boards-only')) await reviewGameplay();
} catch(error) {
    S.report.failure=error.stack;console.error(error);
} finally {
    await S.close();
}
