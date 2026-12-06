import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession,arg} from './helpers/cp4d-session.mjs';
import {endlessDeployment} from './menu-helpers.mjs';

const reference=arg('reference','');
const S=await openSession({tag:'cp4mr1-weapons',...(reference?{
    sourceHtml:readFileSync(reference+'/chargefront.html','utf8').replace('src/weapon-models.js',reference+'/weapon-models.js')
}:{}),expose:['cp4l-review-scene','cp4m-review-scene','cp4mr1-weapon-scene'].map(name=>readFileSync('tests/helpers/'+name+'.js','utf8')).join('\n')});
const p=S.page,ids=['rifle','scatter','plasma'];
const images=S.name==='edge';
async function capture(name){if(images)await p.screenshot({path:S.out+'/'+name+'.png'});}
async function nativeStart(slots,fov){
    await S.boot();await p.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
    await endlessDeployment(p);
    const temporary=ids.concat('arc').find(id=>!slots.includes(id)&&id!=='rifle');
    await p.selectOption('#endless-slot2',temporary);
    for(const [i,id] of slots.entries())await p.selectOption('#endless-slot'+(i+1),id);
    await p.click('#btn-endless-ready');await p.click('#btn-sound-start');
    await p.waitForFunction(()=>__cf.phaseName==='ENDLESS'&&__lReady(),undefined,{timeout:90000});
    await p.evaluate(f=>r1Setup(f),fov);
}
async function equip(slot,id){
    await p.keyboard.press('Digit'+slot);
    await p.waitForFunction(id=>__lStatus().id===id&&__lStatus().swap===0,id);
}
async function fire(){
    const mag=await p.evaluate(()=>__lStatus().mag);
    await p.mouse.down();
    await p.waitForFunction(mag=>__lStatus().mag<mag,mag);
    await p.mouse.up();
}
async function reload(){
    await p.keyboard.press('KeyR');
    await p.waitForFunction(()=>__lStatus().reloading);
}
async function view(label){
    const row=await p.evaluate(()=>r1Arc());
    S.rec(label,row,r=>{
        assert(r.visible&&r.geometry&&r.privateMaterial&&r.energy>=.99);
        if(!reference){assert(r.bothOpaque&&r.probes>0&&r.intensity>=.57);assert.equal(r.clear,r.probes,label+' must expose the entire near-side bolt');}
    });
}
async function waitForReady(){
    await p.waitForFunction(()=>!__lStatus().reloading&&__lStatus().swap===0);
}
try{
    if(process.argv.includes('--squad')){
        await nativeStart(['rifle','scatter'],75);
        await S.installSim();
        for(const offset of [0,1,2,3]){
            const guns=['rifle','scatter','arc','plasma'];
            const expected=Array.from({length:3},(_,i)=>guns[(offset+i)%guns.length]);
            const row=await p.evaluate(list=>({identity:r1Squad(list),combat:__lCombat()}),expected);
            S.rec('squad '+offset,row,r=>{
                assert(r.identity.every(g=>g.selected===g.expected&&g.installed===g.reference&&g.unique&&g.bound));
                assert(r.combat.every(m=>m.fired&&m.reloaded));
            });
        }
    }else{
        for(const [i,other] of ids.entries()){
            for(const arcSlot of reference?[2]:[1,2]){
                const otherSlot=3-arcSlot, name=other+'-arc-slot-'+arcSlot;
                await nativeStart(arcSlot===1?['arc',other]:[other,'arc'],[65,75,85][i]);
                await equip(arcSlot,'arc');await view(name+'/initial');await capture(name+'-ready');
                if(images&&!reference)await p.evaluate(()=>mRecord());
                for(let cycle=0;cycle<2;cycle++){
                    await equip(otherSlot,other);await fire();
                    if(images&&!reference&&cycle===0){await p.mouse.move(800,390,{steps:4});await p.mouse.move(620,355,{steps:4});}
                    await equip(arcSlot,'arc');await view(name+'/post-fire-'+cycle);
                    if(cycle===0){
                        await capture(name+'-returned');
                        if(reference){
                            await p.waitForFunction(()=>r1Arc().opacity<.405);
                            await view(name+'/pulse-trough');await capture(name+'-trough');
                        }
                    }
                }
                if(reference)continue;
                await p.mouse.down({button:'right'});await p.waitForFunction(()=>__lStatus().aim>.96);
                await view(name+'/ads');await capture(name+'-ads');await fire();await capture(name+'-fire');
                await p.mouse.up({button:'right'});
                await reload();
                const reserve=await p.evaluate(()=>__lStatus().spare);
                await equip(otherSlot,other);await equip(arcSlot,'arc');
                S.rec(name+'/cancel',await p.evaluate(()=>r1Arc()),r=>{assert.equal(r.reserve,reserve);assert(r.seated);});
                await reload();await waitForReady();
                S.rec(name+'/reload',await p.evaluate(()=>r1Arc()),r=>{assert.equal(r.reserve,reserve-1);assert(r.seated);});
                await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');
                await p.waitForFunction(()=>__cf.viewmodelState==='SPRINT');
                await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');
                await p.waitForFunction(()=>__cf.viewmodelState==='IDLE');await view(name+'/sprint-return');
                if(images){
                    const data=await p.evaluate(()=>mFinishRecording());
                    writeFileSync(S.out+'/'+name+'.webm',Buffer.from(data,'base64'));
                }
                if(other==='plasma'&&arcSlot===2){
                    await p.evaluate(()=>document.exitPointerLock());
                    await p.click('#btn-restart');
                    await p.click('#btn-confirm-new');
                    await equip(2,'arc');await view(name+'/retry');
                    await S.boot();await p.click('#btn-endless');await p.click('#btn-endless-continue');
                    await p.click('[data-sound-mode="full"]');await p.click('#btn-sound-start');
                    await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');await equip(2,'arc');await view(name+'/continue');
                }
            }
        }
        await nativeStart(['scatter','rifle'],75);
        if(images)await p.evaluate(()=>mRecord());
        for(const [slot,id] of [[1,'scatter'],[2,'rifle']]){
            await equip(slot,id);
            S.rec(id+'/bounds',await p.evaluate(()=>mBounds()));
            await capture(id+'-ready');
            if(images)writeFileSync(S.out+'/'+id+'-model.png',Buffer.from(await p.evaluate(id=>__lStudio(id),id),'base64'));
            await p.mouse.down({button:'right'});await p.waitForFunction(()=>__lStatus().aim>.96);await capture(id+'-ads');await fire();await p.mouse.up({button:'right'});
            await reload();await p.waitForTimeout(680);await capture(id+'-reload');await waitForReady();
            await p.mouse.move(860,298,{steps:4});await p.mouse.move(560,390,{steps:4});
        }
        if(images)writeFileSync(S.out+'/scatter-rifle.webm',Buffer.from(await p.evaluate(()=>mFinishRecording()),'base64'));
    }
}catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}
