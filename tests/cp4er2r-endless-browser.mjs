// CP4-E-R2-R Endless Horde extraction eligibility: DNA Milestone 50 (Edge or `firefox`; `--baseline` runs the preserved R2 candidate
// to record the old wave-6 behaviour). Native paths wherever practical: real held-E banking at the DNA vial, real K at the relay,
// real wave clears through the Director/encounter systems, and the product's own Continue / New menu buttons.
// Test fixtures (explicit): giveDna() stands in for collecting pickups, advanceEncounterSystems() fast-forwards fixed steps,
// crafted localStorage saves exercise the validators. Eligibility itself is never forced.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const baseline=process.argv.includes('--baseline');
const R2='_playtest/m43/cp4/e-r2-r-20261112/r2-candidate-snapshot/chargefront.html';
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7),run=s=>!only||only.split(',').includes(s);
const expose=`window.__r2n={get relay(){return ENDLESS_RELAY_POS;},get vial(){return ENDLESS_VIAL_POS;},toast:()=>toastText,toastT:()=>toastT,extractionReady:()=>typeof endlessRun!=='undefined'&&endlessRun.extractionReady};`;
const T=await openSession({tag:'r2r-endless',expose,sourceHtml:baseline?readFileSync(R2,'utf8'):undefined}),{page,report}=T;
const shot=async name=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,name+'.png')});};
const ready=()=>page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
const info=async()=>{await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(160);const r=await readInfo();await page.evaluate(()=>__cf.pause(true));return r;};
const readInfo=()=>page.evaluate(()=>{const c=__cf;return {phase:c.phaseName,wave:c.endless.wave,waveActive:c.endless.waveActive,milestone:c.endless.milestone,banked:c.endless.dnaBanked,carrying:c.endless.dna,legacyReady:__r2n.extractionReady(),
 unlocked:c.endlessExtractionInfo?c.endlessExtractionInfo().unlocked:null,hud:(c.objectiveHUDInfo().filter(r=>r.id==='endless_extraction'&&!r.completed).map(r=>r.text)[0])||null,prompt:c.interactionPrompt,toast:__r2n.toast()};});
const goRelay=()=>page.evaluate(()=>{const p=__r2n.relay;__cf.player.pos.set(p.x+2,p.y);__cf.player.yaw=0;});
const goVial=()=>page.evaluate(()=>{const p=__r2n.vial;__cf.player.pos.set(p.x+2,p.y);__cf.player.yaw=Math.PI;});
const goFar=()=>page.evaluate(()=>{const p=__r2n.relay;__cf.player.pos.set(p.x+30,p.y+30);});
async function holdE(done='__cf.endless.dna===0'){await page.keyboard.down('e');await page.waitForFunction(done,undefined,{timeout:8000,polling:50}).catch(()=>{});await page.keyboard.up('e');await page.waitForTimeout(150);}   // held for the product's 1.0 s of game time, whatever the frame pace
async function bank(n){   // native: carry n DNA samples to the vial and hold E (the real bankDna path)
 await page.evaluate(n=>{__cf.endless.dna=n;},n);await goVial();await page.evaluate(()=>__cf.pause(false));if(n>0)await holdE();else await holdE('false');await page.waitForTimeout(100);await page.evaluate(()=>__cf.pause(true));return info();
}
async function clearWave(){return page.evaluate(()=>{const c=__cf;c.pause(true);c.clearTestEnemies();c.advanceEncounterSystems(12);c.startWave();c.endless.budgetLeft=0;c.clearTestEnemies();c.advanceEncounterSystems(0);c.advanceEncounterSystems(0);return {wave:c.endless.wave,active:c.endless.waveActive};});}
async function pressK(){await goRelay();await page.evaluate(()=>__cf.pause(false));await page.keyboard.press('k');await page.waitForTimeout(250);const r=await info();await page.evaluate(()=>__cf.pause(true));return r;}
async function freshRun(){await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});}
const savedRaw=()=>page.evaluate(()=>localStorage.cf_endless_v1);
async function reload(){await page.reload({waitUntil:'domcontentloaded'});await ready();}
async function nativeContinue(){await page.locator('#btn-endless').click();await page.locator('#btn-endless-continue').click();await page.locator('#btn-sound-start').click();await page.waitForFunction(()=>__cf.mode==='endless',undefined,{timeout:120000});await page.waitForTimeout(600);await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);});}
async function nativeNew(){await page.locator('#btn-endless').click();if(await page.locator('#endless-resume-panel').isVisible()){await page.locator('#btn-endless-new').click();await page.locator('#btn-confirm-new').click();}await page.locator('#btn-endless-ready').click();await page.locator('#btn-sound-start').click();await page.waitForFunction(()=>__cf.mode==='endless',undefined,{timeout:120000});await page.waitForTimeout(600);await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);});}

try{
 await T.boot();
 await freshRun();
 // ───────── baseline: old behaviour ─────────
 if(baseline){
  const rows=[];
  for(let w=1;w<=7;w++){await clearWave();const i=await info();rows.push({wave:w,legacyReady:i.legacyReady,milestone:i.milestone});}
  const k=await pressK();T.rec('old-wave-based-unlock',{rows,afterK:k.phase});
 }
 // ───────── 1. milestone 0 / high wave: locked ─────────
 if(!baseline&&run('locked')){
  const rows=[];
  for(let w=1;w<=7;w++){await clearWave();rows.push({wave:w,...await info()});}     // wave 6 was the old unlock
  const afterW6=rows[5],k6=await pressK();await shot('locked-wave7-relay');
  await page.evaluate(()=>{__cf.pause(false);});await goRelay();await page.waitForTimeout(300);const prompt=await info();await page.evaluate(()=>__cf.pause(true));
  await page.evaluate(()=>__cf.setWave(30));await page.evaluate(()=>{__cf.endless.waveActive=false;});const high=await pressK();
  // K far from the relay: silent, and no extraction.
  await goFar();await page.evaluate(()=>__cf.pause(false));await page.keyboard.press('k');await page.waitForTimeout(200);const far=await info();await page.evaluate(()=>__cf.pause(true));
  T.rec('locked-without-milestone',{rows:rows.map(r=>({wave:r.wave,milestone:r.milestone,hud:r.hud,phase:r.phase})),k6:{phase:k6.phase,toast:k6.toast,hud:k6.hud},prompt:prompt.prompt,high:{wave:high.wave,phase:high.phase,toast:high.toast,hud:high.hud},far:{phase:far.phase}},r=>{
   assert(r.rows.every(x=>x.milestone===0&&x.phase==='ENDLESS'&&/EXTRACTION LOCKED — DNA MILESTONE 50\s+\(0\/50\)/.test(x.hud)),'Locked, HUD states the requirement, through the old wave-6 unlock');
   assert.equal(r.k6.phase,'ENDLESS');assert.match(r.k6.toast,/EXTRACTION LOCKED — DNA MILESTONE 50 \(0\/50\)/);assert(!/\[K\]/.test(r.prompt||''),'No usable extraction prompt while locked: '+r.prompt);
   assert.equal(r.high.wave,30);assert.equal(r.high.phase,'ENDLESS','Wave 30 without the milestone stays locked');assert.equal(r.far.phase,'ENDLESS');
  });
 }
 // ───────── 2. boundary 49 → 50 → 60, native banking, no auto-extract, announcement once ─────────
 if(!baseline&&run('boundary')){
  await freshRun();
  const b0=await bank(147);const k49=await pressK();                               // milestone 49
  const b1=await bank(2);                                                          // 149 banked → still 49
  const b2=await bank(1);await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(3500);const idle=await info();   // 150 banked → 50
  await goVial();await shot('milestone50-vial');await goRelay();await page.waitForTimeout(300);const prompt=await info();await shot('milestone50-relay-prompt');await page.evaluate(()=>__cf.pause(true));
  const b3=await bank(30);                                                          // milestone 60
  T.rec('milestone-boundary',{b0:{m:b0.milestone,banked:b0.banked,hud:b0.hud},k49:k49.phase,b1:{m:b1.milestone,banked:b1.banked,hud:b1.hud},b2:{m:b2.milestone,banked:b2.banked,hud:b2.hud,toast:b2.toast},idle:{phase:idle.phase,hud:idle.hud},prompt:prompt.prompt,b3:{m:b3.milestone,hud:b3.hud,toast:b3.toast}},r=>{
   assert.equal(r.b0.m,49);assert.match(r.b0.hud,/LOCKED.*\(49\/50\)/);assert.equal(r.k49,'ENDLESS','Milestone 49: K does nothing');
   assert.equal(r.b1.m,49);assert.equal(r.b1.banked,149);assert.match(r.b1.hud,/LOCKED/);
   assert.equal(r.b2.m,50);assert.equal(r.b2.banked,150);assert.match(r.b2.hud,/EXTRACTION AVAILABLE/);assert.match(r.b2.toast,/DNA MILESTONE 50 — EXTRACTION AVAILABLE/);
   assert.equal(r.idle.phase,'ENDLESS','Reaching the milestone never extracts by itself (3.5 s later still playing)');assert.match(r.prompt,/\[K\] EXTRACT/);
   assert.equal(r.b3.m,60);assert.match(r.b3.hud,/EXTRACTION AVAILABLE/);assert(!/EXTRACTION AVAILABLE AT THE RELAY/.test(r.b3.toast),'Unlock is not announced again: '+r.b3.toast);
  });
 }
 // ───────── 3. early wave unlock, spending, continue playing, extraction ─────────
 if(!baseline&&run('early-extract')){
  await freshRun();
  const w1=await clearWave();const ms=await bank(150);                              // wave 1 cleared, milestone 50 earned on wave 1
  // Spending: carrying DNA is spent into the vial and scrap into upgrades; nothing relocks.
  await page.evaluate(()=>{__cf.endless.dna=0;__cf.giveScrap(100);const o=__cf.offers[0];if(o)__cf.buyUpgrade(0);});const spent=await info();
  await bank(0);const zero=await info();
  // Mid-wave K: refused (safety rule kept), then the player chooses to keep playing.
  await page.evaluate(()=>{__cf.pause(true);__cf.endless.intermissionT=0;});await goRelay();await page.evaluate(()=>{__cf.pause(false);});await holdE('__cf.endless.waveActive');   // native: hold E at the relay starts wave 2
  const started=await info();await page.keyboard.press('k');await page.waitForTimeout(250);const midWave=await info();await page.evaluate(()=>__cf.pause(true));
  await page.evaluate(()=>{const c=__cf;c.endless.budgetLeft=0;c.clearTestEnemies();c.advanceEncounterSystems(0);c.advanceEncounterSystems(0);});const cleared2=await info();
  const w3=await clearWave();const still=await info();
  const k=await pressK();await page.waitForTimeout(300);
  const result=await page.evaluate(()=>({phase:__cf.phaseName,res:(__cf.resultInfo&&__cf.resultInfo())||null}));
  T.rec('early-unlock-extract',{w1,ms:{m:ms.milestone,hud:ms.hud},spent:{m:spent.milestone,hud:spent.hud},zero:{m:zero.milestone,hud:zero.hud},started:{wave:started.wave,active:started.waveActive},midWave:midWave.phase,cleared2:{wave:cleared2.wave,m:cleared2.milestone,phase:cleared2.phase},still:{wave:still.wave,m:still.milestone,hud:still.hud},afterK:k.phase,result},r=>{
   assert.equal(r.w1.wave,1);assert.equal(r.ms.m,50,'Milestone 50 reached on wave 1');assert.match(r.ms.hud,/AVAILABLE/);
   assert.match(r.spent.hud,/AVAILABLE/,'Spending/using DNA and scrap never relocks');assert.match(r.zero.hud,/AVAILABLE/);
   assert.equal(r.started.wave,2);assert(r.started.active,'Player chose to continue');assert.equal(r.midWave,'ENDLESS','K refused during a wave');
   assert.equal(r.cleared2.phase,'ENDLESS');assert.equal(r.still.wave,3);assert.match(r.still.hud,/AVAILABLE/);
   assert.equal(r.afterK,'DONE','K between waves extracts through the existing flow');
   assert(r.result.res,'Results screen state exists');
  });
 }
 // ───────── 4. Continue before / after the milestone ─────────
 if(!baseline&&run('continue')){
  await freshRun();await clearWave();await bank(147);await page.evaluate(()=>{__cf.saveEndless();});
  const saved49=await page.evaluate(()=>{const s=JSON.parse(localStorage.cf_endless_v1);return {wave:s.run.wave,milestone:s.run.milestone,banked:s.run.dnaBanked,hasLegacy:'extractionReady' in s.run};});
  await reload();await nativeContinue();const c49=await info();const k49=await pressK();
  const b=await bank(3);await page.evaluate(()=>{__cf.pause(true);__cf.saveEndless();});const saved50=await page.evaluate(()=>{const s=JSON.parse(localStorage.cf_endless_v1);return {milestone:s.run.milestone,banked:s.run.dnaBanked,hasLegacy:'extractionReady' in s.run};});
  await reload();await nativeContinue();const c50=await info();await shot('continue-after-50');const kk=await pressK();
  T.rec('continue',{saved49,c49:{m:c49.milestone,hud:c49.hud,wave:c49.wave},k49:k49.phase,b:{m:b.milestone,hud:b.hud},saved50,c50:{m:c50.milestone,hud:c50.hud,toast:c50.toast},afterK:kk.phase},r=>{
   assert.equal(r.saved49.milestone,49);assert(!r.saved49.hasLegacy,'The wave-based flag is no longer written');
   assert.equal(r.c49.m,49);assert.match(r.c49.hud,/LOCKED.*\(49\/50\)/);assert.equal(r.k49,'ENDLESS');assert.equal(r.b.m,50);assert.match(r.b.hud,/AVAILABLE/);
   assert.equal(r.saved50.milestone,50);assert.equal(r.c50.m,50,'DNA progress restores');assert.match(r.c50.hud,/AVAILABLE/,'Unlocked stays unlocked after Continue');
   assert(!/EXTRACTION AVAILABLE AT THE RELAY/.test(r.c50.toast||''),'No re-announcement on Continue');assert.equal(r.afterK,'DONE');
  });
 }
 // ───────── 5. Fresh run, retry/defeat ─────────
 if(!baseline&&run('fresh')){
  await freshRun();await bank(150);await page.evaluate(()=>{__cf.saveEndless();});const before=await info();
  await reload();await nativeNew();const fresh=await info();
  const stale=await page.evaluate(()=>({save:JSON.parse(localStorage.cf_endless_v1||'null')?.run?.milestone}));
  // Defeat then Retry (the product's Retry starts a fresh run).
  await bank(150);await page.evaluate(()=>{__cf.setInvulnerable(false);__cf.player.shield=0;__cf.damagePlayer(10000);});
  await page.waitForFunction(()=>__cf.phaseName==='DEAD'||document.querySelector('#btn-result-retry'),undefined,{timeout:20000});
  await page.locator('#btn-result-retry').click();await page.waitForFunction(()=>__cf.phaseName==='ENDLESS'&&!__cf.player.dead,undefined,{timeout:120000});await page.waitForTimeout(400);
  await page.evaluate(()=>{__cf.pause(true);});const retried=await info();
  T.rec('fresh-run-and-retry',{before:{m:before.milestone,hud:before.hud},fresh:{m:fresh.milestone,banked:fresh.banked,hud:fresh.hud},stale,retried:{m:retried.milestone,banked:retried.banked,hud:retried.hud}},r=>{
   assert.equal(r.before.m,50);assert.equal(r.fresh.m,0);assert.equal(r.fresh.banked,0);assert.match(r.fresh.hud,/LOCKED.*\(0\/50\)/,'A fresh run does not inherit extraction permission');
   assert.equal(r.retried.m,0);assert.match(r.retried.hud,/LOCKED.*\(0\/50\)/,'Retry after defeat creates no stale unlock');
  });
 }
 // ───────── 6. Legacy / invalid saves ─────────
 if(!baseline&&run('legacy')){
  const cases=[];
  async function attempt(label,mutate){
   await freshRun();await clearWave();await page.evaluate(()=>{__cf.saveEndless();});
   await page.evaluate(m=>{const s=JSON.parse(localStorage.cf_endless_v1);m.split(';').forEach(x=>{if(x.trim())new Function('s',x)(s);});localStorage.cf_endless_v1=JSON.stringify(s);},mutate);
   const ok=await page.evaluate(()=>{const saved=__cf.endlessSaveInfo();return saved?__cf.continueEndless():'rejected';});
   await page.evaluate(()=>{__cf.pause(true);});const i=await info();cases.push({label,ok,phase:i.phase,wave:i.wave,m:i.milestone,banked:i.banked,hud:i.hud,legacyReady:i.legacyReady});
  }
  await attempt('legacy-wave6-flag','s.run.wave=6;s.run.extractionReady=true;s.run.milestone=0;s.run.dnaBanked=0');
  await attempt('legacy-wave12-flag','s.run.wave=12;s.run.extractionReady=true');
  await attempt('forged-milestone-no-dna','s.run.milestone=60;s.run.dnaBanked=0');
  await attempt('forged-milestone-49-dna','s.run.milestone=50;s.run.dnaBanked=149');
  await attempt('stale-low-milestone-150-dna','s.run.milestone=0;s.run.dnaBanked=150');
  await attempt('fractional','s.run.dnaBanked=150.9;s.run.milestone=50.7;s.run.dna=2.5');
  await attempt('negative','s.run.dnaBanked=-5;s.run.milestone=-1');
  await attempt('strings','s.run.dnaBanked="999";s.run.milestone="60";s.run.extractionReady="true"');
  await attempt('huge','s.run.dnaBanked=1e12;s.run.milestone=1e12');
  T.rec('legacy-saves',{cases},r=>{
   const by=l=>r.cases.find(c=>c.label===l);
   for(const l of ['legacy-wave6-flag','legacy-wave12-flag','forged-milestone-no-dna','forged-milestone-49-dna','negative','strings'])assert(/LOCKED/.test(by(l).hud),l+' stays locked: '+JSON.stringify(by(l)));
   assert.equal(by('forged-milestone-49-dna').m,49);assert(/AVAILABLE/.test(by('stale-low-milestone-150-dna').hud),'Unlock only from verified banked DNA');assert.equal(by('stale-low-milestone-150-dna').m,50);
   assert.equal(by('fractional').banked,150);assert(/AVAILABLE/.test(by('fractional').hud));
   for(const c of r.cases){assert(c.ok===true||c.ok==='rejected','Loads or is rejected safely: '+JSON.stringify(c));assert.equal(c.legacyReady,undefined,'No legacy flag: '+c.label);}
  });
 }
}catch(e){console.log('FAIL',e.stack);report.failure=e.message;}
finally{await T.close();}
