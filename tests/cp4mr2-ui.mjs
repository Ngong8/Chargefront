import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession, arg } from './helpers/cp4d-session.mjs';
import { campaignClick, endlessDeployment } from './menu-helpers.mjs';

const reference = arg('reference','');
const S = await openSession({
    tag:'cp4mr2-ui', sourceHtml:reference ? readFileSync(reference+'/chargefront.html','utf8') : undefined,
    expose:readFileSync('tests/helpers/cp4mr2-ui-scene.js','utf8')
});
const p = S.page;
const shot = async name => { if (S.name==='edge') await p.screenshot({path:S.out+'/'+name+'.png'}); };
const dialog = p.locator('#confirm-panel');
const boot = async () => {
    await S.boot();
    await p.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
    await p.evaluate(()=>document.fonts.ready);
};
async function pause() {
    if (!(await p.evaluate(()=>!!document.pointerLockElement))) {
        await p.mouse.click(640,360);
        await p.waitForFunction(()=>!!document.pointerLockElement);
    }
    await p.evaluate(()=>document.exitPointerLock());
    await p.locator('#pause-screen').waitFor({state:'visible'});
}
async function beginEndless() {
    await endlessDeployment(p);
    await p.selectOption('#endless-player-ability','medic_pulse');
    for (const name of ['rook','vex','kade']) await p.selectOption('#endless-'+name+'-ability','medic_pulse');
    await p.click('#btn-endless-ready');
    await p.click('#btn-sound-start');
    await p.waitForFunction(()=>__cf.phaseName==='ENDLESS');
    await p.evaluate(()=>r2GameFixture());
    await p.waitForFunction(()=>r2Visible());
}
async function typography(ids) {
    return p.evaluate(ids => {
        const canvas = document.createElement('canvas').getContext('2d');
        return ids.map(id=>{
            const button=document.getElementById(id), css=getComputedStyle(button);
            canvas.font=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
            canvas.letterSpacing=css.letterSpacing;
            const width=canvas.measureText(button.textContent).width;
            const range=document.createRange();range.selectNodeContents(button);
            const lines=[...range.getClientRects()].map(rect=>({x:rect.x,y:rect.y,w:rect.width,h:rect.height}));
            return {id,width,lines,client:button.clientWidth,font:[css.fontSize,css.fontWeight,css.lineHeight,css.textAlign,css.padding,css.letterSpacing]};
        });
    },ids);
}
function checkType(rows) {
    for (const r of rows) {
        assert.deepEqual(r.font,rows[0].font);
        assert.equal(r.lines.length,1);
        assert(r.lines.every(line=>line.w<r.client));
        assert(r.lines.every(line=>Math.abs(line.h-r.lines[0].h)<1));
    }
}
function checkRejected(row) {
    assert.equal(row.used,false);
    for (const key of ['medkits','cooldowns','uses','fx','values']) assert.deepEqual(row.after[key],row.before[key]);
}
function checkSuccess(row, recipients, heal = 32) {   // heal follows the CP4-M-R3 tier (Commander: 32)
    assert.equal(row.used,true);
    assert.equal(row.after.medkits,row.before.medkits-1);
    assert.equal(row.after.uses,row.before.uses+1);
    assert(row.after.fx>row.before.fx);
    assert.equal(row.after.cooldowns[row.caster],24);
    for (const [i, before] of row.before.values.entries()) {
        const gained=recipients.includes(i);
        assert.deepEqual(row.after.values[i],gained ? [before[0]+heal,before[1]+18] : before);
    }
}
try {
    await boot();
    S.rec('Main menu typography',await typography(['btn-campaign','btn-endless','btn-guide','btn-credits']),checkType);
    await p.setViewportSize({width:960,height:540});
    await p.click('#btn-guide');
    S.rec('Guide',await p.locator('#guide-panel').innerText(),text=>{
        assert.match(text,/Universal Cartridges/i);
        assert.match(text,/150 banked DNA/);
        assert.match(text,/30% of maximum health/);
        assert.match(text,/at least two sufficiently injured operators/);
        assert.doesNotMatch(text,/\b\d+\s*(?:HP|shield in Campaign)\b/i);
    });
    S.rec('Guide narrow scroll',await p.locator('.cf-guide').evaluate(el=>({
        scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,width:el.clientWidth,scrollWidth:el.scrollWidth,
        back:document.getElementById('btn-guide-back').getBoundingClientRect().bottom
    })),r=>{
        assert(r.scrollHeight>r.clientHeight);assert(r.scrollWidth<=r.width+1);assert(r.back<=540);
    });
    await shot('guide');
    await p.locator('.cf-guide').evaluate(el=>el.scrollTop=el.scrollHeight);
    await shot('guide-scroll');
    await p.click('#btn-guide-back');await p.click('#btn-credits');
    S.rec('Credits',await p.locator('#credits-panel').innerText(),text=>{
        for (const title of ['LittleJS','Three.js','Corrupt Data Stream','Chequered Ink','CC BY 3.0','Soundly','ZzFX','concept sheets']) assert(text.includes(title));
    });
    await shot('credits');await p.click('#btn-credits-back');
    await p.setViewportSize({width:1280,height:720});
    await campaignClick(p);await p.click('#btn-sound-start');
    await p.waitForFunction(()=>__cf.intro&&!__cf.intro.prewarmPending,undefined,{timeout:120000});
    await p.keyboard.press('Enter');
    await p.evaluate(()=>r2GameFixture());
    if (!reference) {
        S.rec('Campaign revives',await p.evaluate(()=>r2ReviveMatrix()),rows=>assert(rows.every(r=>r.hp===r.max*.3 && r.shield===r.maxShield)));
        await pause(); await p.click('#btn-restart');await shot('restart-mission');
        assert.match(await dialog.innerText(),/RESTART THIS MISSION|Restart this mission/);
        const before=await p.evaluate(()=>r2Snapshot());
        await p.keyboard.press('Escape');
        assert.equal(await dialog.isVisible(),false);
        assert.deepEqual(await p.evaluate(()=>r2Snapshot()),before);
        await p.click('#btn-restart');
        const navigation=p.waitForNavigation({waitUntil:'domcontentloaded',timeout:120000});
        await p.click('#btn-confirm-new');await navigation;
        await p.waitForFunction(()=>__cf.mode==='campaign'&&__cf.phaseName!=='PREVIEW',undefined,{timeout:120000});
        S.rec('Campaign restart', await p.evaluate(()=>r2Snapshot()),row=>assert.equal(row.mode,'campaign'));
    }
    await boot();await p.click('#btn-campaign');
    S.rec('Campaign typography',await typography(['btn-start','btn-select-mission','btn-continue-campaign']),checkType);
    await shot('campaign-menu');
    if (!reference) {
        const saved=await p.evaluate(()=>r2Storage());
        await p.click('#btn-start');
        assert.equal(await p.locator('#btn-confirm-new').innerText(),'BEGIN NEW CAMPAIGN');await shot('replace-campaign');
        await p.click('#btn-confirm-new');
        assert.deepEqual(await p.evaluate(()=>r2Storage()),saved);
        await p.click('#btn-sound-back');
    } else await p.click('#btn-campaign-back');

    await beginEndless();
    for (const [width,height] of [[960,540],[1280,720],[1366,768],[1920,1080]]) {
        await p.setViewportSize({width,height});await p.waitForTimeout(100);
        S.rec('HUD '+width,await p.evaluate(()=>r2Hud()),row=>{
            assert.deepEqual(row.size,[width,height]);
            assert.equal(row.buttons.length,3);
            assert.equal(row.gaps[0],row.gaps[1]);assert.deepEqual(row.gaps,[9,9,10,10]);
            assert(row.buttons.every(b=>b[1]===row.command[1] && b[0]>=0 && b[0]+b[2]/2<=width));
            assert(row.combat[3]<=219);
            assert(!row.text.some(item=>/\[1\/2\] EQUIP|\[C\] MEDKIT/.test(item.t)));
            for (const key of ['CARTRIDGES','GRENADES','MEDKITS','SCRAP','POWER CELLS']) assert(row.text.some(item=>item.t.includes(key)));
        });
        if (!reference) S.rec('Waypoints '+width,await p.evaluate(()=>r2Waypoint()),rows=>{
            assert(rows.every(({spot,box,status})=>spot && box.x0>=0 && box.x1<=width &&
                (box.x1<status.x0 || box.x0>status.x1 || box.y0>status.y1)));
        });
        await shot('hud-'+width);
    }
    if (!reference) {
        await p.setViewportSize({width:960,height:540});
        await p.waitForFunction(()=>r2CanvasSize()[0]===960 && r2CanvasSize()[1]===540);
        for (const level of [30,50,100]) {
            const row=await p.evaluate(level=>r2Dna(level),level);
            S.rec('DNA '+level,row,r=>{
                assert(r.panel.strains.length>=14);
                assert(r.panel.left>=292 && r.panel.left+r.panel.width<700);
                assert(r.rows.every(t=>t.x>=r.panel.left && t.right<=r.panel.left+r.panel.width && t.y>=r.panel.top && t.y<=r.panel.top+r.panel.height));
                assert(r.rows.some(t=>t.t.includes('NEXT MILESTONE '+(level+1))));
            });
            await shot('dna-'+level);
        }
        await p.evaluate(()=>r2ClearCover());
        await p.setViewportSize({width:1280,height:720});
        S.rec('Upgraded health and shield readout',await p.evaluate(()=>r2AimVitals()),rows=>{
            assert(rows.some(r=>/75% HEALTH.*40% SHIELD/.test(r.t)));
            assert(rows.some(r=>/NO SHIELD/.test(r.t)));
            assert(rows.some(r=>/DOWNED/.test(r.t)));
            assert.deepEqual(rows.filter(r=>r.t.includes('NaN')),[]);
        });
        await shot('vitals');
        for (const [label,health,options] of [
            ['one below',[.2,.9,.9,.9],{}],
            ['one injured among near-healthy',[.2,.6,.6,.6],{}],
            ['exactly at thresholds',[.4,.4,.6,.6],{}],
            ['no Medkit',[.2,.3,.4,.4],{kits:0}],
            ['injured partner outside radius',[.2,.9,.9,.3],{far:3}],
            ['cooldown',[.2,.3,.4,.4],{cooldown:6}],
        ]) S.rec(label,await p.evaluate(([h,o])=>r2Pulse(2,h,o),[health,options]),checkRejected);
        S.rec('feedback rate limit',await p.evaluate(()=>r2Throttle()),count=>assert.equal(count,1));
        for (const caster of [1,2,3]) {
            S.rec('Endless medic slot '+caster,await p.evaluate(c=>r2Pulse(c,[.2,.3,.4,.4]),caster),row=>checkSuccess(row,[0,1,2,3],18));
        }
        for (const excluded of ['downed','dead']) S.rec(excluded,await p.evaluate(kind=>r2Pulse(2,[.2,.3,.4,.9],{[kind]:3}),excluded),row=>checkSuccess(row,[0,1,2],24));
        S.rec('Commander pulse',await p.evaluate(()=>r2Pulse(0,[.2,1,1,1],{fullShield:true})),row=>checkSuccess(row,[0]));
        S.rec('tier counts only operators in range',await p.evaluate(()=>r2Pulse(2,[.2,.3,.4,.4],{far:3})),row=>checkSuccess(row,[0,1,2],24));
        S.rec('Squad pulse at 21–24 m',await p.evaluate(()=>r2Radius(2)),row=>checkSuccess(row,[0,1,2],24));
        S.rec('Commander pulse at 21–24 m',await p.evaluate(()=>r2Radius(0)),row=>checkSuccess(row,[0]));
        S.rec('autonomous gate and activation',await p.evaluate(()=>r2Autonomy()),row=>{
            assert.deepEqual(row.kits,[3,3,2]);assert.equal(row.source,'autonomous');
        });
        await p.evaluate(()=>r2PreparePulse(true));
        if (S.name==='edge') await p.evaluate(()=>r2Record());
        await p.keyboard.press('KeyX');
        await p.waitForFunction(()=>__cp4toast().includes('INSUFFICIENT INJURIES'));
        assert.equal(await p.evaluate(()=>__cf.medkits),3);
        await shot('medic-rejected');
        await p.evaluate(()=>r2PreparePulse(false));
        await p.keyboard.press('KeyX');
        await p.waitForFunction(()=>__cp4toast().includes('MEDIC PULSE DEPLOYED'));
        assert.equal(await p.evaluate(()=>__cf.medkits),2);
        await shot('medic-success');
        if (S.name==='edge') {
            await p.waitForTimeout(750);
            writeFileSync(S.out+'/medic.webm',Buffer.from(await p.evaluate(()=>r2FinishRecording()),'base64'));
        }
        for (const command of ['assist','spread','hold','defend']) {
            S.rec('formation '+command,await p.evaluate(command=>r2Formation(command),command),row=>{
                assert.equal(row.distances.length,4);assert.equal(row.radius,24);
                assert.equal(row.used,true);assert.equal(row.after.medkits,row.before.medkits-1);
                const healed=row.after.values.map((v,i)=>v[0]>row.before.values[i][0]);
                assert.deepEqual(healed,row.distances.map(d=>d<row.radius));
                if(command!=='defend')assert(healed.every(Boolean));
            });
        }
        S.rec('Endless upgraded revives and Medkit',await p.evaluate(()=>r2ReviveMatrix()),rows=>{
            assert(rows.every(r=>r.hp===r.max*.3&&r.shield===r.maxShield&&r.healed===Math.min(r.max,r.hp+60)));
        });
        await p.evaluate(()=>r2ReviveFixture());
        if (S.name==='edge') await p.evaluate(()=>r2Record());
        await p.keyboard.down('KeyE');await p.waitForFunction(()=>!__cf.squad[0].downed);await p.keyboard.up('KeyE');
        await shot('revived');
        if (S.name==='edge') {
            await p.waitForTimeout(750);
            writeFileSync(S.out+'/revive.webm',Buffer.from(await p.evaluate(()=>r2FinishRecording()),'base64'));
        }
        await p.evaluate(()=>r2RestartFixture());await pause();
        const snapshot=await p.evaluate(()=>r2Snapshot());
        await p.click('#btn-restart');await shot('restart-run');
        const bounds=await dialog.boundingBox();
        assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=1280&&bounds.y+bounds.height<=720);
        assert.equal(await p.evaluate(()=>document.activeElement.id),'btn-confirm-back');
        assert.deepEqual(await p.evaluate(()=>r2Snapshot()),snapshot);
        await p.keyboard.press('Escape');assert.equal(await dialog.isVisible(),false);
        assert.equal(await p.evaluate(()=>document.activeElement.id),'btn-restart');
        assert.deepEqual(await p.evaluate(()=>r2Snapshot()),snapshot);
        await p.click('#btn-restart');await p.click('#btn-confirm-back');
        assert.deepEqual(await p.evaluate(()=>r2Snapshot()),snapshot);
        await p.click('#btn-restart');await p.keyboard.press('Tab');
        assert.equal(await p.evaluate(()=>document.activeElement.id),'btn-confirm-new');
        await p.keyboard.down('Enter');await p.keyboard.down('Enter');await p.keyboard.up('Enter');
        await p.waitForFunction(()=>__cf.endless.wave===0);
        S.rec('Endless restart',await p.evaluate(()=>r2Snapshot()),row=>{
            assert.equal(row.arena,snapshot.arena);assert.equal(row.seed,snapshot.seed);
            assert.equal(row.replays,snapshot.replays+1);
            assert.equal(row.scrap,0);assert.equal(row.kills,0);assert.equal(row.shots,0);
        });
        await boot();await p.click('#btn-endless');
        S.rec('Endless typography',await typography(['btn-endless-continue','btn-endless-new']),checkType);
        await shot('endless-resume');await p.click('#btn-endless-new');
        assert.equal(await p.locator('#btn-confirm-new').innerText(),'BEGIN NEW RUN');
        await shot('replace-endless');
        await p.setViewportSize({width:390,height:540});
        const compact=await dialog.boundingBox();
        assert(compact.x>=0&&compact.width+compact.x<=390&&compact.y>=0&&compact.y+compact.height<=540);
        await p.click('#btn-confirm-back');
        assert.equal(await p.locator('#endless-resume-panel').isVisible(),true);
    }
} catch (error) {
    S.report.failure=error.stack;
    console.error(error);
} finally { await S.close(); }
