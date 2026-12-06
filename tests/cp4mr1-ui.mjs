import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
import {campaignClick,endlessDeployment} from './menu-helpers.mjs';
const S=await openSession({tag:'cp4mr1-ui',expose:`
window.r1Text=()=>{
    const W=LJS.mainCanvasSize.x,H=LJS.mainCanvasSize.y,rows=[],original=hudText;
    __cf.setHud(true);
    hudText=function(text,pos,size,color,align='center'){
        const w=hudTextWidth(String(text),size),x=pos.x-(align==='center'?w/2:align==='right'?w:0);
        rows.push({text:String(text),x,y:pos.y,w,size});return original.apply(this,arguments);
    };
    try{updateObjectiveHUD(0);drawHUD(W,H);}finally{hudText=original;}
    return {W,H,rows};
};
window.r1ExitTerminal=()=>{upgradeMenu=false;};
window.r1Terminal=()=>{
    player.pos.copy(ENDLESS_RELAY_POS);endlessRun.wave=20;endlessRun.waveActive=false;
    endlessRun.intermissionT=0;endlessRun.milestone=50;endlessRun.dnaBanked=150;
    endlessUpgradeOffers=['r_turret','r_craft','r_dnasync'].map(id=>ENDLESS_RELAY_UPGRADES.find(u=>u.id===id));
    upgradeMenu=true;
};
window.r1Notebook=()=>{
    const options=CAMPAIGN_MISSIONS.map(m=>({id:m.id,name:m.name,briefing:m.briefingHooks,objectives:m.mainObjectives,optional:m.optionalObjectives.map(o=>o.name)}));
    const cards=ENDLESS_RELAY_UPGRADES.map(u=>({name:u.name,description:u.desc,first:u.next?.()}));
    return {options,cards};
};
window.r1Waypoint=()=>{
    const W=LJS.mainCanvasSize.x,H=LJS.mainCanvasSize.y;
    const rects=hudWaypointExclusions(W,H,270),result=[];
    for(const [x,y] of [[10,28],[10,H-65],[W-24,48],[W-20,H-55],[W*.5,H*.5]]){
        const label='AUXILIARY FIELD CELL 24m';
        const before=rects.length,spot=hudWaypointSpot(W,H,x,y,label,13,rects);
        result.push({spot,box:rects.length>before?rects.at(-1):null});
    }
    return result;
};
`});
const p=S.page;
async function shot(name){if(S.name==='edge')await p.screenshot({path:S.out+'/'+name+'.png'});}
async function boot(){await S.boot();await p.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});}
const sizes=[[1280,720],[1366,768],[1920,1080],[960,540]];
try{
    await boot();await p.click('#btn-guide');
    const guide=await p.locator('#guide-panel').innerText();
    S.rec('guide',guide,t=>{assert.match(t,/Universal Cartridges/);assert.match(t,/within 5 m and in sight/);assert.match(t,/150 banked DNA/);assert.match(t,/percentages of each operator’s current capacities/);assert.doesNotMatch(t,/\b\d+\s+shield in Campaign/);});
    await shot('guide');await p.click('#btn-guide-back');
    await p.click('#btn-options');await shot('options');await p.click('#btn-options-back');
    await p.click('#btn-campaign');await p.click('#btn-select-mission');await shot('mission-select');
    await p.click('#btn-mission-back');await campaignClick(p);await p.click('#btn-sound-start');
    await p.waitForFunction(()=>__cf.intro&&!__cf.intro.prewarmPending,undefined,{timeout:120000});
    await shot('campaign-intro');await p.keyboard.press('Enter');
    await p.evaluate(()=>{__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);});
    for(const [i,id] of ['dead_signal','power_through','sample_zero','break_contact'].entries()){
        if(i)await p.evaluate(id=>{__cf.startMission(id,'mission_select');__cf.skipIntro();},id);
        S.rec(id,await p.evaluate(()=>r1Text()),r=>assert(r.rows.some(x=>x.text==='MAIN OBJECTIVE')));
        if(i===2)await shot('campaign-objective');
    }
    await p.evaluate(()=>{__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
    await p.locator('#campaign-result-screen').waitFor({state:'visible'});
    assert.match(await p.locator('#campaign-result-summary').innerText(),/COMMANDER DOWN/);
    await shot('campaign-result');
    await p.evaluate(()=>__cf.setInvulnerable(false));
    await boot();await endlessDeployment(p);
    S.rec('deployment',await p.locator('#endless-setup-panel').innerText(),s=>assert.match(s,/6 shared cartridges/));await shot('deployment');
    await p.click('#btn-endless-ready');await p.click('[data-sound-mode="full"]');await p.click('#btn-sound-start');
    await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');
    await p.mouse.click(640,360);await p.waitForFunction(()=>!!document.pointerLockElement);
    await p.waitForTimeout(1250);
    for(const [width,height] of sizes){
        await p.setViewportSize({width,height});await p.waitForTimeout(220);
        S.rec('HUD '+width+'x'+height,await p.evaluate(()=>r1Text()),r=>{
            assert.equal(r.W,width);assert.equal(r.H,height);
            for(const t of ['CARTRIDGES','POWER CELLS','DNA MILESTONE 50'])assert(r.rows.map(row=>row.text).join(' ').includes(t));
            assert(r.rows.filter(row=>/BANK DNA|START WAVE/.test(row.text)).every(row=>row.x>=0&&row.x+row.w<=r.W+1));
        });
        S.rec('waypoints '+width,await p.evaluate(()=>r1Waypoint()),rows=>assert(rows.every(row=>row.spot&&row.box.x0>=0&&row.box.x1<=width)));
        await shot('endless-'+width);
    }
    await p.evaluate(()=>r1Terminal());
    S.rec('relay',await p.evaluate(()=>r1Text()),r=>assert(r.rows.some(x=>x.text==='RELAY UPGRADE TERMINAL')&&r.rows.some(x=>x.text.includes('POWER CELLS'))));
    await shot('relay');await p.evaluate(()=>{r1ExitTerminal();document.exitPointerLock();});
    await p.locator('#pause-screen').waitFor({state:'visible'});assert.equal(await p.locator('#btn-restart').innerText(),'RESTART RUN');await shot('pause');
    await p.click('#btn-resume');
    await p.evaluate(()=>{__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
    await p.locator('#campaign-result-screen').waitFor({state:'visible'});
    assert.equal(await p.locator('#campaign-result-summary').innerText(),'DNA OBJECTIVE ACHIEVED — COMMANDER LOST');await shot('endless-result');
    S.report.inventory=await p.evaluate(()=>r1Notebook());
}catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}
