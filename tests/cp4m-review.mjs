import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession,arg} from './helpers/cp4d-session.mjs';
import {endlessDeployment} from './menu-helpers.mjs';

const baseline=arg('reference',''),matched=process.argv.includes('--framing');
const S=await openSession({tag:'cp4m-review',expose:['cp4l-review-scene','cp4m-review-scene'].map(x=>readFileSync('tests/helpers/'+x+'.js','utf8')).join('\n'),
    ...(baseline?{sourceHtml:readFileSync(baseline+'/chargefront.html','utf8').replace('src/weapon-models.js',baseline+'/weapon-models.js').replace('src/faceted-geometry.js',baseline+'/faceted-geometry.js')}:{})});
const p=S.page,ids=['rifle','scatter','arc','plasma'];
const capture=async name=>{if(S.name==='edge'){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:S.out+'/'+name+'.png'});}};
const boot=async()=>{await S.boot();await p.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});};
const writeVideo=async name=>writeFileSync(S.out+'/'+name+'.webm',Buffer.from(await p.evaluate(()=>mFinishRecording()),'base64'));
const squad=async(label,expected)=>{
    S.rec(label,await p.evaluate(list=>mSquad(list),expected),rows=>{
        for(const r of rows){assert.equal(r.selected,r.expected);assert.equal(r.installed,r.reference);assert(r.unique&&r.bound);assert.equal(r.seat,0);}
    });
};
async function loadouts(){
    const combatOnly=process.argv.includes('--squad-combat');
    for(let i=0;i<4;i++){
        const list=[ids[i],ids[(i+1)%4],ids[(i+2)%4]];
        await boot();await endlessDeployment(p);
        for(const [j,actor] of ['rook','vex','kade'].entries())await p.selectOption('#endless-'+actor+'-weapon',list[j]);
        await p.click('#btn-endless-ready');await p.click('[data-sound-mode="full"]');await p.click('#btn-sound-start');
        await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');
        await squad('deploy-'+i,list);
        if(S.name==='edge')writeFileSync(S.out+'/squad-'+i+'.png',Buffer.from(await p.evaluate(()=>__lStudio('squad-side')),'base64'));
        if(combatOnly){
            await S.installSim();
            S.rec('engagement-'+i,await p.evaluate(()=>__lCombat()),rows=>assert(rows.length===3&&rows.every(r=>r.fired&&r.reloaded)));
            continue;
        }
        if(i===3){
            await p.evaluate(()=>{__cf.squad[0].mag=7;__cf.saveEndless();});
            await boot();await p.click('#btn-endless');await p.click('#btn-endless-continue');await p.click('#btn-sound-start');
            await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');await squad('continue',list);
            assert.equal(S.report.data.continue[0].mag,7);
            await p.evaluate(()=>{__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
            await p.locator('#btn-result-retry').click();await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');await squad('play-again',list);
            await p.mouse.click(640,360);
            await p.waitForFunction(()=>!!document.pointerLockElement);
            await p.evaluate(()=>document.exitPointerLock());
            await p.click('#btn-restart');await p.click('#btn-confirm-new');await squad('retry',list);
            await p.evaluate(()=>{__cf.startMission('dead_signal','new_campaign');__cf.skipIntro();});await squad('campaign',['scatter','compact','rifle']);
        }
    }
    assert.equal(new Set(ids.map((_,i)=>S.report.data['deploy-'+i][0].installed)).size,4);
}
async function handling(){
    for(const pair of [ids.slice(0,2),ids.slice(2)]){
        await boot();await p.evaluate(pair=>__lLoad(pair),pair);await p.waitForFunction(()=>__lReady(),undefined,{timeout:90000});
        if(matched)await p.evaluate(()=>mFramePose());
        for(const [slot,id] of pair.entries()){
            if(slot)await p.keyboard.press('Digit2');
            await p.waitForFunction(id=>__lStatus().id===id&&__lStatus().visible&&__lStatus().swap===0,id);
            for(const f of [65,75,85]){
                await p.evaluate(f=>mSetFov(f),f);
                await p.waitForFunction(f=>Math.abs(mFov()-f)<.1&&__lStatus().aim<.01,f);
                const check=r=>{assert(r.depth.nearest>r.depth.clip);assert(r.width>12&&r.width<65&&r.height>15&&r.height<85);
                    if(!baseline){assert(r.supportError<.0001);assert(Math.abs(r.palm[0])<1&&Math.abs(r.palm[1])<1);}};
                S.rec(id+' ready '+f,await p.evaluate(()=>mBounds()),check);
                await capture(id+'-ready-'+f);
                await p.mouse.down({button:'right'});await p.waitForFunction(f=>Math.abs(mFov()-f*.6)<.15,f);
                S.rec(id+' aim '+f,await p.evaluate(()=>mBounds()),check);await capture(id+'-aim-'+f);
                await p.mouse.up({button:'right'});
            }
            if(matched){
                await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');
                await p.waitForFunction(()=>__cf.viewmodelState==='SPRINT');
                S.rec(id+' sprint',await p.evaluate(()=>mBounds()),r=>assert(r.depth.nearest>r.depth.clip));
                await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');await p.waitForTimeout(550);
            }
            if(baseline)continue;
            await p.evaluate(()=>mSetFov(75));await p.waitForFunction(()=>Math.abs(mFov()-75)<.1);
            const record=S.name==='edge'&&['arc','plasma'].includes(id);
            if(record){await p.evaluate(()=>mRecord());await p.waitForTimeout(550);}
            await p.mouse.down({button:'right'});await p.waitForFunction(()=>__lStatus().aim>.9);
            await p.evaluate(()=>__lShot());await p.mouse.up({button:'right'});
            await p.keyboard.press('KeyR');await p.waitForFunction(()=>__lStatus().reloading);await p.waitForFunction(()=>!__lStatus().reloading);
            if(record){await p.waitForTimeout(450);await writeVideo(id+'-handling');}
            await p.evaluate(()=>__lShot());await p.waitForTimeout(1350);
            await p.evaluate(()=>{__cf.reload();__cf.pause(true);});
            if(id==='arc'){
                const steps=await p.evaluate(()=>Array.from({length:63},(_,i)=>mArcGap(.2+i*.01)));
                S.rec('arc minimum mount gaps',steps[0].map((_,i)=>Math.min(...steps.map(row=>row[i]))),r=>assert(r.every(x=>x>0)));
            }
            for(const [label,t] of [['contact',.2],['withdraw',.32],['bay',.49],['insert',.76],['seat',.82],['return',1]]){
                await p.evaluate(t=>__lAlignment(t,75),t);
                if(label==='contact')S.report.data[id+' contact pixel']=await p.evaluate(()=>mPalmPixel());
                if(id==='arc'||label==='contact')await capture(id+'-'+label);
            }
            await p.evaluate(()=>__cf.pause(false));
        }
    }
    if(!baseline&&S.name==='edge'){
        await p.evaluate(()=>mActive());
        for(let i=0;i<6;i++){await p.mouse.down();await p.waitForTimeout(350);await p.mouse.up();await p.waitForTimeout(450);}
        await writeVideo('active-combat');
    }
}
try{
    if(!baseline&&!matched)await loadouts();
    if(!process.argv.includes('--squad-combat'))await handling();
}catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}
