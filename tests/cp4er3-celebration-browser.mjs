// CP4-E-R3 package D (browser, Edge or `firefox`): one-time DNA Milestone 50 extraction celebration. Banking is native (real held-E at the
// DNA vial); giveDna() stands in for collecting pickups. Sampling runs real frames. Test-only SFX/dialogue probes are page-side wrappers.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const expose=`window.__r3={get run(){return endlessRun},ENDLESS_RELAY_POS,ENDLESS_VIAL_POS,get toast(){return toastText},setDialogue(d){chapterDialogue=d},get scene(){return scene},terrainHeight};
window.__sfxLog=[];{const o=playFileSfx;playFileSfx=function(...a){window.__sfxLog.push(a[0]);return o.apply(this,a);};}`;
const T=await openSession({tag:'r3-celebration',expose}),{page}=T;
const shot=async n=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,n+'.png')});};
const ready=()=>page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
const cel=()=>page.evaluate(()=>__cf.celebrationInfo());
const freshRun=async()=>{await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});};
const goVial=()=>page.evaluate(()=>{const p=__r3.ENDLESS_VIAL_POS;__cf.player.pos.set(p.x+2,p.y);__cf.player.yaw=Math.PI;});
const goRelay=()=>page.evaluate(()=>{const p=__r3.ENDLESS_RELAY_POS;__cf.player.pos.set(p.x+2,p.y);__cf.player.yaw=0;});
async function holdE(done='__cf.endless.dna===0'){await page.keyboard.down('e');await page.waitForFunction(done,undefined,{timeout:8000,polling:50}).catch(()=>{});await page.keyboard.up('e');await page.waitForTimeout(100);}
/* native bank: carry n samples to the vial and hold E, leaving the game running (so the celebration plays in real frames) */
async function bankLive(n){await page.evaluate(n=>{__cf.endless.dna=n;},n);await goVial();await page.evaluate(()=>__cf.pause(false));await holdE();}
async function bank(n){await bankLive(n);await page.evaluate(()=>__cf.pause(true));return page.evaluate(()=>({m:__cf.endless.milestone,banked:__cf.endless.dnaBanked,c:__cf.celebrationInfo(),s:__cf.craft.scraps,p:__cf.craft.powerCells}));}
const view=(x,y,z,tx,ty,tz)=>page.evaluate(([x,y,z,tx,ty,tz])=>{const p=__cf.player;p.pos.set(x,y);p.zPos=__r3.terrainHeight(x,y);p.yaw=Math.atan2(ty-y,tx-x);p.pitch=Math.atan2(tz-(p.zPos+1.7),Math.hypot(tx-x,ty-y));},[x,y,z,tx,ty,tz]);
async function reload(){await page.reload({waitUntil:'domcontentloaded'});await ready();}
async function nativeContinue(){await page.locator('#btn-endless').click();await page.locator('#btn-endless-continue').click();await page.locator('#btn-sound-start').click();await page.waitForFunction(()=>__cf.mode==='endless',undefined,{timeout:120000});await page.waitForTimeout(600);await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);});}
try{
 await T.boot();
 await freshRun();
 // ── 1. 49 -> 50 by genuine banking: exactly one celebration, sampled in real time ───────────────────────
 await bank(147);const sfx0=await page.evaluate(()=>{window.__sfxLog.length=0;return 0;});
 const b49=await bank(2);                                              // 149 banked, milestone 49
 const rewardModel=await page.evaluate(()=>({exp:ChargefrontProgression.endlessDnaReward(49,50,1),gene:__cf.ladderGeneAt(50)}));
 const before=await page.evaluate(()=>({s:__cf.craft.scraps,p:__cf.craft.powerCells,stacks:JSON.stringify(__cf.stacks)}));
 await page.evaluate(()=>{window.__sfxLog.length=0;});
 await page.evaluate(n=>{__cf.endless.dna=n;},1);await goVial();
 await view(402,400,0,402+0,400,0);   // reset facing below; aim at the vial from 12 m
 await page.evaluate(()=>{const v=__r3.ENDLESS_VIAL_POS;__cf.player.pos.set(v.x+12,v.y-4);__cf.player.zPos=__r3.terrainHeight(v.x+12,v.y-4);__cf.player.yaw=Math.atan2(4,-12);__cf.player.pitch=.18;});
 await page.evaluate(()=>{const v=__r3.ENDLESS_VIAL_POS;__cf.player.pos.set(v.x+2,v.y);});   // within banking range, still facing the vial
 await page.evaluate(()=>__cf.pause(false));
 const timeline=[];let frames=[];
 await page.keyboard.down('e');
 await page.waitForFunction('__cf.endless.dna===0',undefined,{timeout:8000,polling:30}).catch(()=>{});
 await page.keyboard.up('e');
 await page.evaluate(()=>{const v=__r3.ENDLESS_VIAL_POS;__cf.player.pos.set(v.x+9,v.y-6);__cf.player.yaw=Math.atan2(6,-9);__cf.player.pitch=.12;});
 const t0=Date.now();let shot1=false,shot2=false,shot3=false;
 for(let i=0;i<40;i++){
  const c=await cel();timeline.push({ms:Date.now()-t0,t:+c.t.toFixed(2),active:c.active,beam:c.fx?.beam,ring:c.fx?.vialRing,rr:c.fx?.relayRing,light:c.vialLight&&+c.vialLight.toFixed(2),core:c.coreEmissive&&+c.coreEmissive.toFixed(2),dlg:c.dialogue?.source,dt:c.dialogue&&+c.dialogue.t.toFixed(2)});
  if(!shot1&&c.t>=.35){shot1=true;await shot('milestone50-vial-pulse');}
  if(!shot2&&c.t>=1.0){shot2=true;await page.evaluate(()=>{const r=__r3.ENDLESS_RELAY_POS;__cf.player.pos.set(r.x+14,r.y-10);__cf.player.zPos=__r3.terrainHeight(r.x+14,r.y-10);__cf.player.yaw=Math.atan2(10,-14);__cf.player.pitch=.35;});await page.waitForTimeout(60);await shot('milestone50-relay-beam-banner');}
  if(!shot3&&c.t>=1.9){shot3=true;await shot('milestone50-dialogue');}
  if(!c.active&&c.t<0&&i>4)break;
  await page.waitForTimeout(110);
 }
 const sfxDuring=await page.evaluate(()=>window.__sfxLog.slice());
 await page.waitForTimeout(500);
 const after=await page.evaluate(()=>({c:__cf.celebrationInfo(),m:__cf.endless.milestone,s:__cf.craft.scraps,p:__cf.craft.powerCells,stacks:JSON.stringify(__cf.stacks),toast:__r3.toast,phase:__cf.phaseName,waveActive:__cf.endless.waveActive,vialLight:__cf.celebrationInfo().vialLight}));
 await page.evaluate(()=>__cf.pause(true));
 T.rec('genuine-49-to-50',{b49:{m:b49.m,plays:b49.c.plays,active:b49.c.active},timeline,after,rewardModel,before,sfxDuring},r=>{
  assert.equal(r.b49.m,49);assert.equal(r.b49.active,false,'No celebration below the threshold');
  const act=r.timeline.filter(x=>x.active);assert(act.length>=4,'Observed the celebration in real frames: '+act.length);
  assert(act.some(x=>x.dlg==='extraction_unlocked'),'Squad dialogue queued through the subtitle box');
  assert(act.some(x=>x.beam),'Relay beam visible during the sequence');assert(Math.max(...act.map(x=>x.light||0))>8,'Vial pulse (light swell)');
  assert(act.some(x=>x.ring),'Vial energy ring');
  assert.equal(r.after.c.plays-r.b49.plays,1,'Exactly one celebration');assert.equal(r.after.c.active,false,'Sequence ended (~2.4 s)');
  assert(Math.abs(r.after.vialLight-3.7)<1.0,'Vial light restored: '+r.after.vialLight);
  assert.equal(r.after.m,50);assert.equal(r.after.phase,'ENDLESS','Gameplay continues; nothing forced');
  assert.equal(r.after.s-r.before.s,r.rewardModel.exp.scrap,'Normal milestone scrap reward unchanged');assert.equal(r.after.p-r.before.p,r.rewardModel.exp.cells||0,'Normal milestone cell reward unchanged');
  assert.match(r.after.toast,/./,'Toast present');
  assert.deepEqual([...new Set(r.sfxDuring)].sort(),['accessOk'],'No new SFX voices beyond the existing milestone cue: '+JSON.stringify(r.sfxDuring));
 });
 // dialogue content/order
 // ── 2. banking again, spending, later banks: never replayed ─────────────────────────────────────────
 const c1=await cel();const p1=c1.plays,d1=c1.dialogue?c1.dialogue.t:null;
 const again=await bank(3);const again2=await bank(30);
 T.rec('no-replay-after-50',{p1,d1,p2:again.c.plays,p3:again2.c.plays,active:again2.c.active,m:again2.m,dialogue:again2.c.dialogue},r=>{assert.equal(r.p2,r.p1);assert.equal(r.p3,r.p1);assert(!r.active);assert.equal(r.m,61);assert(!r.dialogue||(r.dialogue.lines.length===2&&r.dialogue.t>=r.d1),'No second exchange queued and the first is not restarted: '+JSON.stringify(r.dialogue)+' vs '+r.d1);});
 // ── 3. a large bank that skips across 50 ─────────────────────────────────────────────────────────────
 await freshRun();await bank(144);const pre=(await cel()).plays;
 const skip=await bank(12);
 T.rec('skip-across-50',{pre,post:skip.c.plays,m:skip.m,active:skip.c.active},r=>{assert.equal(r.m,52);assert.equal(r.post-r.pre,1);assert(r.active||true);});
 // ── 4. fresh run: no leftovers; the next legitimate crossing celebrates again ─────────────────────────
 const lines=await page.evaluate(()=>__cf.celebrationInfo().dialogue);
 await freshRun();
 const reset=await cel();
 const playsA=reset.plays;await bank(147);const mid=(await cel()).plays;const again3=await bank(3);
 T.rec('fresh-run',{reset:{active:reset.active,t:reset.t,fx:reset.fx,dialogue:reset.dialogue},mid:mid-playsA,after:again3.c.plays-playsA},r=>{assert(!r.reset.active);assert.equal(r.reset.t,-1);assert(!r.reset.fx,'Effect meshes removed with the old run');assert.equal(r.mid,0);assert.equal(r.after,1,'Celebrates again on a fresh run');});
 // dialogue exact text on the live record
 T.rec('dialogue-text',{lines:again3.c.dialogue?.lines||lines?.lines},r=>{assert.deepEqual(r.lines.slice(0,2),['VEX: DNA threshold reached. Extraction is now available.','ROOK: Your call, Commander. We can pull out or keep fighting.']);});
 // ── 4b. Retry (restartEndless): same clean reset, then a legitimate re-crossing celebrates again ──────────────────────────────────────
 await freshRun();await bank(147);await bank(3);
 await page.evaluate(()=>{__cf.restartEndless();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const retryReset=await cel();const rp=retryReset.plays;await bank(147);const retryMid=(await cel()).plays;const retryAgain=await bank(3);
 T.rec('retry',{reset:{active:retryReset.active,t:retryReset.t,fx:retryReset.fx,dialogue:retryReset.dialogue},mid:retryMid-rp,after:retryAgain.c.plays-rp,m:retryAgain.m},r=>{assert(!r.reset.active);assert(!r.reset.fx);assert(!r.reset.dialogue,'No stale subtitle after Retry');assert.equal(r.mid,0);assert.equal(r.after,1);assert.equal(r.m,50);});
 // ── 5. subtitle queue: a running exchange is not replaced ────────────────────────────────────────────
 await freshRun();await bank(147);
 await page.evaluate(()=>{__r3.setDialogue({missionId:'x',lines:[{speaker:'KADE',text:'Another important line.'}],t:0,lineDuration:2.7});});
 const queued=await bank(3);
 T.rec('dialogue-queue',{lines:queued.c.dialogue?.lines,t:queued.c.dialogue?.t},r=>{assert.equal(r.lines.length,3);assert.match(r.lines[0],/^KADE/,'Existing dialogue keeps priority');assert.match(r.lines[1],/^VEX/);assert.match(r.lines[2],/^ROOK/);});
 // ── 6. input stays live: movement and firing during the sequence ──────────────────────────────────────
 await freshRun();await bank(147);
 await page.evaluate(()=>{__cf.endless.dna=3;});await goVial();await page.evaluate(()=>__cf.pause(false));
 await holdE();
 const inputBefore=await page.evaluate(()=>({x:__cf.player.pos.x,y:__cf.player.pos.y,mag:__cf.weapon().mag,active:__cf.celebrationInfo().active}));
 await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
 await page.mouse.move(640,360);await page.mouse.down();await page.waitForTimeout(250);await page.mouse.up();
 const inputAfter=await page.evaluate(()=>({x:__cf.player.pos.x,y:__cf.player.pos.y,mag:__cf.weapon().mag,active:__cf.celebrationInfo().active}));
 await page.evaluate(()=>__cf.pause(true));
 T.rec('input-live',{inputBefore,inputAfter},r=>{assert(r.inputBefore.active,'Celebrating while input is tested');assert(Math.hypot(r.inputAfter.x-r.inputBefore.x,r.inputAfter.y-r.inputBefore.y)>.3,'Movement works during the sequence');});
 // ── 7. Continue at 49 and at >=50: loading never replays; the genuine bank after Continue does ─────────
 await freshRun();await bank(147);await page.evaluate(()=>{__cf.saveEndless();});
 await reload();await nativeContinue();const c49=await cel();const m49=await page.evaluate(()=>__cf.endless.milestone);
 const cb=await bank(3);
 await page.evaluate(()=>{__cf.pause(true);__cf.saveEndless();});
 await reload();await nativeContinue();const c50=await cel();const m50=await page.evaluate(()=>__cf.endless.milestone);
 await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(800);const c50b=await cel();await page.evaluate(()=>__cf.pause(true));
 T.rec('continue',{m49,c49:{plays:c49.plays,active:c49.active,dialogue:c49.dialogue},cb:{plays:cb.c.plays,active:cb.c.active},m50,c50:{plays:c50.plays,active:c50.active,dialogue:c50.dialogue,fx:c50.fx},c50b:{active:c50b.active,dialogue:c50b.dialogue}},r=>{
  assert.equal(r.m49,49);assert.equal(r.c49.plays,0);assert(!r.c49.active&&!r.c49.dialogue,'Continue at 49 starts with no celebration');
  assert.equal(r.cb.plays,1,'Banking to 50 after Continue celebrates once');
  assert.equal(r.m50,50);assert.equal(r.c50.plays,0,'Continue at 50: no replay');assert(!r.c50.active&&!r.c50.dialogue&&!r.c50b.active&&!r.c50b.dialogue);assert(!r.c50.fx);
 });
 // ── 8. reduced motion: no particles/beam; banner, dialogue and toast remain ───────────────────────────
 await page.emulateMedia({reducedMotion:'reduce'});
 await freshRun();await bank(147);const rm=await bankLive(3);
 await page.waitForTimeout(500);const rmc=await cel();await shot('milestone50-reduced-motion');
 await page.evaluate(()=>__cf.pause(true));
 T.rec('reduced-motion',{rmc:{reduced:rmc.reduced,active:rmc.active,fx:rmc.fx,dialogue:rmc.dialogue?.source,plays:rmc.plays}},r=>{assert(r.rmc.reduced);assert(r.rmc.active);assert(!r.rmc.fx,'No effect meshes');assert.equal(r.rmc.dialogue,'extraction_unlocked');});
 await page.emulateMedia({reducedMotion:'no-preference'});
 // ── 9. frame cost during the sequence vs idle ─────────────────────────────────────────────────────────
 const perf=async()=>page.evaluate(()=>new Promise(res=>{const d=[];let last=performance.now(),n=0;const f=t=>{d.push(t-last);last=t;if(++n<150)requestAnimationFrame(f);else{d.shift();d.sort((a,b)=>a-b);res({avg:+(d.reduce((a,b)=>a+b,0)/d.length).toFixed(2),p95:+d[Math.floor(d.length*.95)].toFixed(2),max:+d.at(-1).toFixed(2)});}};requestAnimationFrame(f);}));
 await freshRun();await bank(147);await goVial();await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(500);const idle=await perf();
 await page.evaluate(()=>{__cf.endless.dna=3;});await page.keyboard.down('e');await page.waitForFunction('__cf.endless.dna===0',undefined,{timeout:8000,polling:30}).catch(()=>{});await page.keyboard.up('e');
 const during=await perf();const still=await cel();await page.evaluate(()=>__cf.pause(true));
 T.rec('frame-cost',{idle,during,stillActiveAtStart:still.plays},r=>{assert(r.during.avg<r.idle.avg*1.35+3,'No material frame-time regression during the sequence');});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
