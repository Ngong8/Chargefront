// CP4-E focused supply checks (CP4-D risk G): the Mission-1 supply locker, world pickups -> crafting -> T transfer,
// the authored Mission-4 emergency cache and the Mission-4 Continue sanitizer. All interactions use native key
// input (hold E / V / T); only teleports and state fixtures are scripted. Cartridge conservation is checked
// across the player pool and the three squad reserves.
//   node tests/m43-integrated-supply.mjs [firefox]      (CF_ARTIFACT_DIR = fresh directory)
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
import {campaignClick} from './menu-helpers.mjs';
const T=await openSession({tag:'e-supply'});
const {page,press}=T;
const total=()=>page.evaluate(()=>__cf.combat.cartridges+__cf.squad.reduce((a,m)=>a+m.reserve,0));
const snap=()=>page.evaluate(()=>({cart:__cf.combat.cartridges,gren:__cf.player.grenades,scrap:__cf.craft.scraps,squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve,downed:m.downed})),notes:window.__notes.slice(-4)}));
const hold=async(k,ms)=>{await page.keyboard.down(k);await page.waitForTimeout(ms);await page.keyboard.up(k);await page.waitForTimeout(120);};
const relocate=(x,y)=>page.evaluate(([x,y])=>{const c=__cf;c.move(x-c.player.pos.x,y-c.player.pos.y);c.squad.forEach((m,i)=>{m.pos.set(x-3+i*2,y-4);m.z=c.terrainHeight(m.pos.x,m.pos.y);m.squadNav=null;m.holdPos.set(m.pos.x,m.pos.y);});},[x,y]);
const continueCampaign=async(mission)=>{
 await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});
 await campaignClick(page,'btn-continue-campaign');await page.locator('#btn-sound-start').click();
 await page.waitForFunction(m=>__cf.missionId===m&&__cf.runOrigin==='continue_campaign',mission,{timeout:120000});
 await page.evaluate(()=>{window.__notes=[];__cf.pause(true);});
};
const check=(key,row,fn)=>T.rec(key,row,fn);
try{
 await T.boot();await T.startCampaign();
 // ---- 1 Mission-1 supply locker: native hold-E, capacity, one-shot supply, conservation, Continue -------------------------
 await page.evaluate(()=>{const c=__cf;c.resetCampaignProgress();c.startMission('dead_signal','new_campaign');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.squad.forEach((m,i)=>{m.reserve=[1,2,0][i];});c.combat.cartridges=5;c.player.grenades=2;window.__notes=[];});
 const lockerPos=await page.evaluate(()=>({console:[__cf.campaignContent.supplyConsole.pos.x,__cf.campaignContent.supplyConsole.pos.y],pickups:__cf.additionalInfo().locker.map(l=>({kind:l.kind,pos:l.pos}))}));
 // the product opens the locker by carrying the Auxiliary Field Cell to the console (scripted: carry), then hold E there
 await page.evaluate(()=>{__cf.campaignContent.cellCarried=true;});
 await relocate(lockerPos.console[0],lockerPos.console[1]+2);
 await page.evaluate(()=>__cf.pause(false));
 const before1=await snap(),t1=await total();
 await hold('e',1500);
 const opened=await page.evaluate(()=>({locker:__cf.additionalInfo().locker,notes:window.__notes.slice(-3)}));
 check('lockerOpens',opened,r=>assert(r.locker.every(l=>l.visible&&l.remaining>0),'supply locker opens natively: '+JSON.stringify(r)));
 const cartridgePickup=opened.locker.find(l=>l.kind==='cartridges'),grenadePickup=opened.locker.find(l=>l.kind==='grenade');
 // capacity first: a full player pool (12) cannot take locker cartridges and the supply stays in the locker
 await page.evaluate(()=>{__cf.combat.cartridges=12;window.__notes=[];});
 await relocate(cartridgePickup.pos[0],cartridgePickup.pos[1]+1);await hold('e',1100);
 const full=await page.evaluate(()=>({cart:__cf.combat.cartridges,remaining:__cf.additionalInfo().locker.find(l=>l.kind==='cartridges').remaining,notes:window.__notes.slice(-3)}));
 check('lockerFull',full,r=>{assert.equal(r.cart,12,'pool unchanged');assert.equal(r.remaining,3,'supply remains in the locker');assert(r.notes.some(n=>/INVENTORY FULL/.test(n)),'player is told why');});
 await page.evaluate(()=>{__cf.combat.cartridges=5;window.__notes=[];});
 await hold('e',1100);
 const afterCart=await snap();
 check('lockerCartridges',{before:before1,after:afterCart,remaining:await page.evaluate(()=>__cf.additionalInfo().locker)},r=>{
  assert.equal(r.after.cart,8,'3 locker cartridges granted to the PLAYER pool (cap 12)');assert.deepEqual(r.after.squad.map(m=>m.reserve),r.before.squad.map(m=>m.reserve),'locker never changes squad reserves');
  assert.equal(r.remaining.find(l=>l.kind==='cartridges').remaining,0);});
 await hold('e',1100);   // second hold: one-shot, nothing left
 check('lockerOneShot',await snap(),r=>assert.equal(r.cart,afterCart.cart,'locker cannot be farmed'));
 await relocate(grenadePickup.pos[0],grenadePickup.pos[1]+1);await hold('e',1100);
 check('lockerGrenades',await snap(),r=>assert.equal(r.gren,4,'2 electric grenades granted'));
 // transfer chain: the 8 cartridges now in the player pool go to the squad through T, one each, conserved
 await page.evaluate(()=>{__cf.combat.cartridges=8;__cf.squad.forEach((m,i)=>{m.reserve=[1,2,0][i];});window.__notes=[];});
 await relocate(400,440);const t2=await total();
 for(let i=0;i<14;i++){await press('t',30);await page.waitForTimeout(60);}
 check('lockerThenTransfer',{after:await snap(),total0:t2,total1:await total()},r=>{assert.equal(r.total1,r.total0,'T moves cartridges, never creates or destroys them');assert(r.after.squad.every(m=>m.reserve<=4));assert.equal(r.after.cart,Math.max(0,8-(12-3)),'squad accepted every cartridge it had room for');});
 // checkpoint + Continue after pickups
 await page.evaluate(()=>{__cf.combat.cartridges=7;__cf.squad.forEach((m,i)=>{m.reserve=[2,3,4][i];});__cf.checkpoint();});
 const savedM1=await snap();
 await continueCampaign('dead_signal');
 check('lockerContinue',{saved:savedM1,restored:await snap()},r=>{assert.equal(r.restored.cart,r.saved.cart);assert.deepEqual(r.restored.squad.map(m=>m.reserve),r.saved.squad.map(m=>m.reserve));assert.equal(r.restored.gren,r.saved.gren);});
 // ---- 2 world pickups -> native V craft -> native T --------------------------------------------------------------------
 await page.evaluate(()=>{const c=__cf;c.resetCampaignProgress();c.startMission('dead_signal','new_campaign');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.squad.forEach((m,i)=>{m.reserve=[0,0,0][i];});c.combat.cartridges=0;c.craft.scraps=0;window.__notes=[];c.pause(false);});
 const world=await page.evaluate(()=>__cf.additionalInfo().pickups.filter(p=>p.kind==='scrap').slice(0,2));
 const s0=await snap(),total0=await total();
 for(const p of world){await relocate(p.x,p.y+0.5);await page.waitForTimeout(900);}
 const s1=await snap();
 check('worldScrapCollected',{s0,s1,world},r=>assert(r.s1.scrap>r.s0.scrap,'native pickup collection adds scrap'));
 for(let i=0;i<10;i++){await press('v',40);await page.waitForTimeout(80);}
 const s2=await snap();
 check('craftFromScrap',{s1,s2},r=>{const made=r.s2.cart-0;assert.equal(r.s1.scrap-r.s2.scrap,4*made,'each crafted cartridge costs exactly 4 scrap');assert(made>=1);});
 for(let i=0;i<12;i++){await press('t',30);await page.waitForTimeout(60);}
 const s3=await snap();
 check('scrapCartridgesToSquad',{s2,s3,total:await total()},r=>{assert.equal(r.s3.cart,0,'every crafted cartridge went to a squadmate');assert.equal(r.s3.squad.reduce((a,m)=>a+m.reserve,0),r.s2.cart,'one reserve cartridge per crafted cartridge');});
 // ---- 3 Mission-4 emergency cache (HOLD E) ---------------------------------------------------------------------------------
 await page.evaluate(()=>{const c=__cf;for(const m of Object.values(c.campaignProfile.missions))m.unlocked=true;c.startMission('break_contact','mission_select');c.skipIntro();c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);
  const s=c.createMission4Snapshot();s.extraction.phase=25;s.extraction.mainIndex=1;s.securityPortalRecovery=true;s.securityPortalSealed=false;s.player.position={x:438,y:96};for(const m of s.squad)m.position={x:360,y:720};c.applyMission4Snapshot(s);c.clearTestEnemies();
  c.squad.forEach((m,i)=>{m.reserve=[3,1,2][i];});c.combat.cartridges=2;c.player.grenades=1;window.__notes=[];});
 const cachePos=await page.evaluate(()=>{const p=__cf.campaignContent.extraction.cache.pos;return [p.x,p.y];});
 await page.evaluate(([x,y])=>{const c=__cf;c.move(x-c.player.pos.x,y+1.5-c.player.pos.y);c.clearTestEnemies();c.pause(false);},cachePos);await page.waitForTimeout(400);
 const m0=await snap();
 T.rec('m4Diag',await page.evaluate(()=>{const e=__cf.campaignContent.extraction;return {phase:__cf.phaseName,mission:__cf.missionId,mode:__cf.mode,pos:[__cf.player.pos.x,__cf.player.pos.y],cache:[e.cache.pos.x,e.cache.pos.y,e.cache.used,e.cache.group.visible],dead:__cf.player.dead,focus:document.hasFocus(),prompt:document.querySelector('#interact-prompt')?.textContent||null};}));
 await hold('e',1300);
 const m1=await snap();
 check('m4CacheNative',{m0,m1,used:await page.evaluate(()=>__cf.campaignContent.extraction.cache.used),phase:await page.evaluate(()=>__cf.phaseName)},r=>{assert(r.used,'cache taken natively');assert.equal(r.m1.cart,r.m0.cart+4,'+4 cartridges to the PLAYER pool (capped by reserveCap)');assert.equal(r.m1.gren,r.m0.gren+1);assert.deepEqual(r.m1.squad.map(m=>m.reserve),r.m0.squad.map(m=>m.reserve),'cache never touches squad reserves');});
 await hold('e',1300);
 check('m4CacheOneShot',await snap(),r=>assert.equal(r.cart,m1.cart,'one-shot'));
 // capped: re-arm the cache fixture with the pool at 10 -> +4 is capped to 12
 await page.evaluate(()=>{const e=__cf.campaignContent.extraction;e.cache.used=false;e.cache.group.visible=true;e.cache.lamp.visible=true;e.cache.solid.disabled=false;__cf.combat.cartridges=10;});
 await hold('e',1300);
 check('m4CacheCapped',await snap(),r=>assert.equal(r.cart,12,'player pool is capped at 12'));
 for(let i=0;i<14;i++){await press('t',30);await page.waitForTimeout(60);}
 check('m4CacheThenTransfer',{after:await snap()},r=>{assert(r.after.squad.every(m=>m.reserve<=4));assert.equal(r.after.cart+r.after.squad.reduce((a,m)=>a+m.reserve,0),12+(3+1+2),'cache supply plus squad conserved through T');});
 // ---- 4 Mission-3 -> Mission-4 transition sanitizer (the authored emergency supply) and Continue after it --------------------------
 await page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','new_campaign');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.squad[0].mag=0;c.squad[0].reserve=0;c.squad[1].downed=true;c.squad[1].hp=0;c.squad[1].mag=0;c.squad[1].reserve=2;c.squad[2].mag=10;c.squad[2].reserve=1;c.craft.medkits=0;c.player.grenades=0;});
 const pre=await snap();
 await page.evaluate(()=>{__cf.pause(false);__cf.completeMission();});
 await page.waitForFunction(()=>__cf.missionId==='break_contact',undefined,{timeout:60000});await page.waitForTimeout(1500);
 const post=await page.evaluate(()=>({squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve,downed:m.downed,hp:m.hp,max:m.maxHp})),med:__cf.craft.medkits,gren:__cf.player.grenades,cart:__cf.combat.cartridges}));
 check('m4TransitionSanitizer',{pre,post},r=>{
  assert.equal(r.post.squad[0].reserve,1,'an empty squadmate (magazine and reserve 0) receives exactly 1 emergency cartridge');assert.equal(r.post.squad[1].downed,false);assert.equal(r.post.squad[1].hp,Math.round(r.post.squad[1].max*0.35),'downed squadmate revived at 35 %');
  assert.deepEqual([r.post.squad[1].reserve,r.post.squad[2].reserve],[2,1],'non-empty reserves untouched');assert(r.post.med>=1&&r.post.gren>=1,'minimum 1 medkit and 1 grenade');
  for(const m of r.post.squad)assert(Number.isInteger(m.reserve)&&m.reserve>=0&&m.reserve<=4);});
 await page.evaluate(()=>{__cf.checkpoint();});
 const savedM4=await snap();
 await continueCampaign('break_contact');
 check('m4ContinueAfterSanitizer',{saved:savedM4,restored:await snap()},r=>{assert.deepEqual(r.restored.squad.map(m=>[m.reserve,m.downed]),r.saved.squad.map(m=>[m.reserve,m.downed]),'sanitized supply survives Continue exactly; no second grant');assert.equal(r.restored.cart,r.saved.cart);});
}catch(e){T.report.failure=e.stack;process.exitCode=1;console.log(e.stack);}finally{await T.close();}
