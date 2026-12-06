import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';

const S=await openSession({tag:'cp4l-review',expose:readFileSync(new URL('./helpers/cp4l-review-scene.js',import.meta.url),'utf8')});
const pic=async name=>{
    if(S.name==='edge'){
        await S.page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
        await S.page.screenshot({path:S.out+'/'+name+'.png'});
    }
};
const boot=async()=>{await S.boot();await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});};
try{
    for(const ids of [['rifle','scatter'],['arc','plasma']]){
        await boot();await S.page.evaluate(ids=>__lLoad(ids),ids);await S.page.waitForFunction(()=>__lReady(),undefined,{timeout:45000});
        for(const [slot,id] of ids.entries()){
            if(slot){
                await S.page.evaluate(()=>{
                    window.__lSwitchSample=null;
                    const sample=()=>{
                        const swap=__lStatus().swap;
                        if(swap>0)window.__lSwitchSample={swap,...__lDepth()};
                        else requestAnimationFrame(sample);
                    };
                    requestAnimationFrame(sample);
                });
                await S.page.keyboard.press('Digit2');
                await S.page.waitForFunction(()=>!!window.__lSwitchSample);
                S.rec(id+' switch',await S.page.evaluate(()=>window.__lSwitchSample),r=>assert(r.swap>0&&r.nearest>r.clip));
            }
            await S.page.waitForFunction(id=>{const w=__lStatus();return w.id===id&&w.visible&&w.swap===0;},id);
            const before=await S.page.evaluate(()=>__lStatus());
            await pic('fps-'+id);
            if(S.name==='edge')writeFileSync(S.out+'/model-'+id+'.png',Buffer.from(await S.page.evaluate(id=>__lStudio(id),id),'base64'));
            await S.page.mouse.down({button:'right'});await S.page.waitForFunction(()=>__lStatus().aim>.8);
            S.rec(id+' aim',await S.page.evaluate(()=>({...__lStatus(),...__lDepth()})),w=>assert(w.aim>.8&&w.hand&&w.nearest>w.clip));
            if(id==='rifle')await pic('aim-rifle');
            await S.page.mouse.up({button:'right'});
            S.rec(id+' fire',await S.page.evaluate(()=>({...__lShot(),...__lDepth()})),w=>assert(w.mag===before.mag-1&&w.kick>0&&w.nearest>w.clip));
            await S.page.keyboard.press('KeyR');await S.page.waitForFunction(()=>__lStatus().reloading);
            await S.page.waitForFunction(()=>!__lStatus().reloading);
            S.rec(id+' reload',await S.page.evaluate(()=>__lStatus()),w=>{assert.equal(w.mag,before.mag);assert.equal(w.spare,before.spare-1);assert.deepEqual(w.cell,before.cell);});
            await S.page.evaluate(()=>__lShot());await S.page.waitForFunction(()=>__lStatus().kick<.001);
            await S.page.evaluate(()=>{__cf.reload();__cf.pause(true);});
            const rows=[];
            for(const fov of [65,85])for(const progress of [.20,.32,.49,.68,.82,1]){
                rows.push(await S.page.evaluate(([p,f])=>__lAlignment(p,f),[progress,fov]));
            }
            S.rec(id+' contact',rows,items=>{for(const item of items.filter(r=>r.phase!=='COMPLETE')){
                assert(item.gap<.0001);assert(item.palmToCellBounds<.065);assert(item.near>.05);
            }});
            if(id==='arc')for(const [name,p] of [['grip',.20],['withdraw',.32],['insert',.76]]){
                await S.page.evaluate(p=>__lAlignment(p,75),p);await pic('reload-'+name);
            }
            await S.page.evaluate(()=>{__lAlignment(1,75);__cf.pause(false);});
        }
    }
    if(S.name==='edge')writeFileSync(S.out+'/squad.png',Buffer.from(await S.page.evaluate(()=>__lStudio('squad')),'base64'));
    for(const mode of ['endless','campaign']){
        if(mode==='campaign'){await boot();await S.page.evaluate(()=>{__cf.startMission('dead_signal','new_campaign');__cf.skipIntro();__cf.setNoSpawn(true);__cf.setNoAggro(true);});}
        if(mode==='campaign')await S.page.waitForTimeout(1500);
        for(const type of ['canopy','rock','rosette']){
            S.rec(mode+' '+type,await S.page.evaluate(type=>__lLandscape(type),type),r=>{assert.equal(r.mode,mode);assert(r.trees>0&&r.bulbs>0&&r.rosettes>0&&r.rocks>0);});
            await pic(mode+'-'+type);
        }
    }
    await S.installSim();
    S.rec('squad combat',await S.page.evaluate(()=>__lCombat()),r=>assert(r.length===3&&r.every(m=>m.fired&&m.reloaded)));
    await pic('squad-field');
}catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}

