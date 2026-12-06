import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession, arg } from './helpers/cp4d-session.mjs';

const reference = arg('reference', '');
const sourceHtml = reference ? readFileSync(reference + '/chargefront.html', 'utf8')
    .replace(/src\/(weapon-models|fps-reload)\.js/g, (_, module) => reference + '/src/' + module + '.js') : undefined;
const gameHelpers = ['cp4l-review-scene', 'cp4m-review-scene', 'cp4mr1-weapon-scene']
    .map(name => readFileSync('tests/helpers/' + name + '.js', 'utf8')).join('\n');
const S = await openSession({ tag:'cp4mr2-weapons', sourceHtml, expose:gameHelpers + `
window.r2WeaponPose=()=>{
    const {nearest,clip}=__lDepth(), gun=viewModel.userData.weaponModels[player.weapon.id];
    const left=armsRig.userData.leftArm.userData.hand.getWorldPosition(new THREE.Vector3());
    const grip=(player.weapon.reloading && armsRig.userData.reloadBlend===1 ? gun.userData.reloadHandTarget : gun.userData.leftHandGrip).getWorldPosition(new THREE.Vector3());
    return { nearest,clip, id:player.weapon.id, staged:gun.userData.reloadController.info(), aim:player.adsBlend,
        gap:left.distanceTo(grip), left:left.project(camera).toArray(), visible:Object.values(viewModel.userData.weaponModels).filter(model=>model.visible).length };
};
window.r2WeaponInspect=(t,fov)=>__lAlignment(t,fov);
window.r2ContactAudit=()=>{
    const model=viewModel.userData.weaponModels[player.weapon.id], point=new THREE.Vector3();
    const ray=new THREE.Raycaster(), a=new THREE.Vector3(), b=new THREE.Vector3(), dir=new THREE.Vector3();
    const fixed=model.children.filter(o=>o.isMesh && o.material.isMeshStandardMaterial);
    const cuts=(mesh,targets)=>{
        const p=mesh.geometry.attributes.position,idx=mesh.geometry.index;
        let crossings=0;
        for(let i=0;i<(idx?.count??p.count);i+=3){
            for(let edge=0;edge<3;edge++){
                const j=i+edge,k=i+(edge+1)%3;
                a.fromBufferAttribute(p,idx?idx.getX(j):j).applyMatrix4(mesh.matrixWorld);
                b.fromBufferAttribute(p,idx?idx.getX(k):k).applyMatrix4(mesh.matrixWorld);
                dir.subVectors(b,a);
                const length=dir.length();
                if(length<.001)continue;
                ray.set(a,dir.multiplyScalar(1/length));ray.near=.0004;ray.far=length-.0004;
                if(ray.intersectObjects(targets,false).length)crossings++;
            }
        }
        return crossings;
    };
    __cf.pause(true);
    try {
        return [.08,.16,.20,.25,.32,.68,.76,.82,.90,1].map(progress=>{
            __cf.sampleReloadPose(progress,75);
            const contact=armsRig.userData.leftArm.userData;
            const cell=model.userData.reloadPart.children.filter(o=>o.isMesh && o.material.isMeshStandardMaterial);
            const inverse=model.matrixWorld.clone().invert();
            const cartridge=model.userData.reloadPart.getWorldPosition(point).applyMatrix4(inverse).toArray();
            return {progress, cartridge, cellEdges:cell.reduce((n,m)=>n+cuts(m,fixed),0),
                palmEdges:cuts(contact.hand.children[0],fixed),
                wristEdges:cuts(contact.cuff,fixed), sleeveEdges:cuts(contact.forearm,fixed)};
        });
    } finally {
        __cf.sampleReloadPose(1,75);__cf.pause(false);
    }
};
` });
const p = S.page;
const evidence = !process.argv.includes('--no-media');
const shot = async name => { if (evidence) await p.screenshot({ path:S.out + '/' + name + '.png' }); };
try {
    for (const fov of [65,75,85]) {
        for (const pair of [['rifle','scatter'],['arc','plasma']]) {
            await S.boot();
            await p.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
            await p.evaluate(ids => { __lLoad(ids); __cf.setHud(false); }, pair);
            await p.evaluate(fov => mSetFov(fov), fov);
            await p.waitForFunction(() => __cf.phaseName==='ENDLESS' && __lReady(), undefined, {timeout:90000});
            if (evidence && !reference) await p.evaluate(() => mRecord());
            for (const [i,id] of pair.entries()) {
                await p.keyboard.press('Digit'+(i+1));
                await p.waitForFunction(id => __lStatus().id===id && __lStatus().swap===0,id);
                const key = id+'-'+fov;
                const ready = await p.evaluate(() => r2WeaponPose());
                if (!reference || fov===75) await shot(key+'-ready');
                await p.mouse.down({button:'right'});
                await p.waitForFunction(() => __lStatus().aim>.96);
                const aimed = await p.evaluate(() => r2WeaponPose());
                if (id==='arc') {
                    const window = await p.evaluate(() => r1Arc());
                    S.rec(key+' window', window, r => assert(r.visible && r.bothOpaque && r.clear===r.probes && r.probes>0));
                }
                if (fov===65 || (!reference && fov===85)) await shot(key+'-ads');
                const {mag,spare,duration} = await p.evaluate(() => __lStatus());
                await p.mouse.down();
                await p.waitForFunction(mag => __lStatus().mag<mag,mag);
                await p.mouse.up();
                await p.mouse.up({button:'right'});
                await p.keyboard.press('KeyR');
                await p.waitForFunction(() => __lStatus().reloading);
                await p.waitForFunction(() => r2WeaponPose().staged.stage==='WITHDRAW');
                const pull = await p.evaluate(() => r2WeaponPose());
                if (fov===75) await shot(key+'-withdraw');
                await p.waitForFunction(() => !__lStatus().reloading);
                const reloaded = await p.evaluate(() => __lStatus());
                await p.keyboard.down('KeyW');
                await p.keyboard.down('ShiftLeft');
                await p.waitForFunction(() => __cf.viewmodelState==='SPRINT');
                const sprint = await p.evaluate(() => r2WeaponPose());
                await p.keyboard.up('ShiftLeft');
                await p.keyboard.up('KeyW');
                S.rec(key, {ready,aimed,pull,sprint,reloaded,duration}, row => {
                    assert([row.ready,row.aimed,row.pull,row.sprint].every(pose => pose.visible===1 && pose.nearest>pose.clip));
                    assert(row.ready.gap<1e-6 && row.aimed.gap<1e-6 && row.pull.gap<1e-6);
                    assert(row.ready.left[1]>-1 && row.aimed.left[1]>-1);
                    assert.equal(row.reloaded.spare,spare-1);
                    assert.equal(row.reloaded.mag,mag);
                    assert.equal(duration,{rifle:1.7,scatter:2.05,arc:1.9,plasma:2.2}[id]);
                });
                if(fov===75){
                    await p.waitForFunction(()=>__cf.viewmodelState==='IDLE');
                    S.rec(id+' contact samples',await p.evaluate(()=>r2ContactAudit()),rows=>{
                        const withdrawn=rows.find(r=>r.progress===.32);
                        assert.equal(withdrawn.cellEdges,0);
                        assert.equal(withdrawn.wristEdges,0);
                        assert.equal(withdrawn.sleeveEdges,0);
                    });
                    if(evidence){
                        await p.evaluate(()=>{__cf.pause(true);r2WeaponInspect(.76,75);});
                        await shot(key+'-insert');
                        await p.evaluate(()=>{r2WeaponInspect(1,75);__cf.pause(false);});
                    }
                }
            }
            if (evidence && !reference) {
                const recording = await p.evaluate(() => mFinishRecording());
                writeFileSync(S.out + '/' + pair.join('-') + '-' + fov + '.webm', Buffer.from(recording,'base64'));
            }
            await p.waitForFunction(()=>__cf.viewmodelState==='IDLE');
            await p.evaluate(()=>{__lShot();});
            await p.keyboard.press('KeyR');
            await p.waitForFunction(()=>__lStatus().reloading);
            const spare = await p.evaluate(()=>__lStatus().spare);
            await p.keyboard.press('Digit1');
            await p.waitForFunction(()=>__lStatus().swap===0 && !__lStatus().reloading);
            S.rec(pair.join('/')+' cancel '+fov,await p.evaluate(()=>__lStatus()), row=>assert.equal(row.spare,spare));
        }
    }
} catch (error) {
    S.report.failure = error.stack;
    console.error(error);
} finally {
    await S.close();
}
