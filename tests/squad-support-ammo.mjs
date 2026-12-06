// CP4-D ammunition lifecycle: eligibility/action agreement, rapid native input, remote fallback ordering,
// reload and transfer interaction, down/revive, crafting, no automatic refill, Save/Continue integrity.
import assert from 'node:assert/strict';
import {campaignClick} from './menu-helpers.mjs';
const sum=a=>a.reduce((x,y)=>x+y,0);
export async function runAmmo(T,only){
 const {page,baseline,press}=T;
 await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);});
 // ---- 1 eligibility matrix: prompt rule == action result ------------------------------------------------------------
 const matrix=await page.evaluate(()=>{
  const c=__cf,out=[];window.__sim.setup({boxes:[],player:[400,420],yaw:0,squad:[[402,420],[300,300],[300,310]],command:'hold'});
  const m=c.squad[0],cap=m.def.reserve;
  for(const downed of [false,true])for(const r of [0,1,3,4])for(const cart of [0,1,5]){
   m.downed=downed;m.reserve=r;c.combat.cartridges=cart;const n0=window.__notes.length;
   window.__cp4give(m);
   const status=window.ChargefrontSquadSupport?.transferStatus({name:m.def.name,downed,reserve:r,cap,ref:m},cart)||null;
   out.push({downed,reserve:r,cap,cartridges:cart,dCart:cart-c.combat.cartridges,dReserve:m.reserve-r,notes:window.__notes.slice(n0).join('|'),promptOk:status?status.ok:null,promptCode:status?status.code:null,promptLabel:status?status.label:null});
  }
  m.downed=false;window.__sim.end();return out;
 });
 T.rec('ammoEligibilityMatrix',{rows:matrix.length,failures:matrix.filter(x=>{const ok=!x.downed&&x.reserve<x.cap&&x.cartridges>0;return x.dCart!==(ok?1:0)||x.dReserve!==(ok?1:0)||(x.promptOk!==null&&x.promptOk!==ok);}).length,sample:matrix.slice(0,3)},baseline?null:r=>{
  assert.equal(r.failures,0,'prompt eligibility equals action result for every combination');
  assert(matrix.every(x=>!/FULL/.test(x.promptLabel||'')||x.reserve>=x.cap),'no FULL prompt while a cartridge can still be accepted');
 });
 if(baseline){ // pre-change contradiction: the old prompt said FULLY LOADED from magazine state alone
  T.rec('ammoOldPromptContradiction',{rule:'needsAmmo = mag < 50% || reserve === 0 else FULLY LOADED',example:{reserve:2,cap:4,mag:'full',oldLabel:'FULLY LOADED',actionAccepts:true}});
 }
 // ---- 2 native rapid presses: nearest-in-range fallback (within 5 m and in sight since CP4-M-R1), finite, conserving -----------------------------------------------------
 await page.evaluate(()=>{const c=__cf,S=__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[402,421],[401,424],[398,421]],command:'hold'});S.live();c.squad.forEach((m,i)=>{m.reserve=[1,2,0][i];m.holdPos.set(m.pos.x,m.pos.y);});c.combat.cartridges=6;window.__notes.length=0;c.pause(false);});
 await page.waitForTimeout(200);
 for(let i=0;i<20;i++){await page.keyboard.down('t');await page.waitForTimeout(10);await page.keyboard.up('t');await page.waitForTimeout(10);}
 await page.waitForTimeout(250);
 const rapid=await page.evaluate(()=>({res:__cf.squad.map(m=>m.reserve),cart:__cf.combat.cartridges,caps:__cf.squad.map(m=>m.def.reserve),notes:window.__notes.filter(n=>/Gave/.test(n))}));
 T.rec('ammoRapidRemote',rapid,baseline?null:r=>{
  assert.equal(r.cart,0);assert.deepEqual(r.res,[3,3,3],'20 presses transfer exactly the 6 cartridges the player had, always to the lowest reserve');
  assert.equal(sum(r.res)+r.cart,3+6,'cartridges conserved');assert(r.res.every((v,i)=>v>=0&&v<=r.caps[i]));assert.equal(r.notes.length,6,'one transfer per successful action');
 });
 // fewest-reserve order: remote fallback always serves the lowest reserve, ties in squad order
 await page.evaluate(()=>{const c=__cf;c.squad.forEach((m,i)=>{m.reserve=[2,2,1][i];});c.combat.cartridges=4;window.__notes.length=0;});
 for(let i=0;i<4;i++){await press('t',40);await page.waitForTimeout(60);}
 const order=await page.evaluate(()=>({res:__cf.squad.map(m=>m.reserve),cart:__cf.combat.cartridges,notes:window.__notes.filter(n=>/Gave/.test(n)).map(n=>n.match(/to (\w+)/)[1])}));
 T.rec('ammoRemoteOrder',order,baseline?null:r=>{assert.deepEqual(r.notes,['KADE','ROOK','VEX','KADE'],'lowest reserve first, ties in squad order: '+r.notes);assert.equal(r.cart,0);});
 // ---- 3 aimed + full reserve: no silent redirect, no change over repeated presses --------------------------------------
 // (covered with the selection suite; repeated here with 10 presses for the conservation invariant)
 await page.evaluate(()=>{const c=__cf,S=__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[403,420],[300,300],[300,310]],command:'hold'});S.live();c.squad.forEach((m,i)=>{m.reserve=[m.def.reserve,0,1][i];m.holdPos.set(m.pos.x,m.pos.y);});c.combat.cartridges=5;c.pause(false);});
 await page.waitForTimeout(500);
 for(let i=0;i<10;i++){await press('t',30);await page.waitForTimeout(30);}
 const aimedFull=await page.evaluate(()=>({res:__cf.squad.map(m=>m.reserve),cart:__cf.combat.cartridges,aim:__cf.squadAimInfo?.()?.index??null}));
 T.rec('ammoAimedFullRepeat',aimedFull,baseline?null:r=>{assert.equal(r.aim,0);assert.equal(r.cart,5);assert.deepEqual(r.res.slice(1),[0,1],'nothing redirected to other squadmates');});
 // ---- 4 reload / transfer / down / revive (deterministic stepping) -----------------------------------------------------------
 const reload=await page.evaluate(()=>{
  const c=__cf,S=__sim,R=(v)=>+v.toFixed(3),res={};
  const setup=()=>{S.setup({boxes:[],player:[400,420],yaw:0,squad:[[398,420],[396,418],[396,422]],command:'hold'});c.setNoAggro(true);};
  // R1 transfer during a reload; completion consumes exactly one reserve cartridge
  setup();let m=c.squad[2];m.mag=0;m.reserve=1;m.reloading=true;m.reloadT=2.0;c.combat.cartridges=3;
  S.step(60,null);__cp4give(m);const mid={reserve:m.reserve,cart:c.combat.cartridges};S.step(130,null);
  res.transferDuringReload={mid,after:{mag:m.mag,reserve:m.reserve,reloading:m.reloading,cart:c.combat.cartridges},magSize:m.magSize};
  // R2 downed mid-reload: nothing consumed while down; one reserve consumed after revive
  setup();m=c.squad[1];m.mag=0;m.reserve=2;m.reloading=true;m.reloadT=1.0;S.step(30,null);m.hp=0;m.downed=true;const downBefore=m.reserve;S.step(300,null);const downAfter={reserve:m.reserve,mag:m.mag,reloading:m.reloading};
  m.revive();S.step(150,null);res.downedMidReload={downBefore,downAfter,afterRevive:{mag:m.mag,reserve:m.reserve,reloading:m.reloading},magSize:m.magSize};
  // R3 revive never changes ammunition
  setup();m=c.squad[0];m.mag=17;m.reserve=3;m.hp=0;m.downed=true;S.step(60,null);m.revive();res.reviveKeepsAmmo={mag:m.mag,reserve:m.reserve};
  // R4 combat: total rounds fired == magazine rounds consumed; each completed reload consumed exactly one reserve cartridge
  setup();c.setNoAggro(false);m=c.squad[2];const e=c.spawnTestEnemy('brute',22,0);e.hp=e.maxHp=1e9;e.speed=0;e.attackT=e.spitT=e.specialT=1e9;
  m.reserve=2;m.mag=m.magSize;let reloadsDone=0,fired=0,lastMag=m.mag,lastRes=m.reserve,emptyTicks=0,badDelta=0;
  const shoot0=m.shoot.bind(m);m.shoot=()=>{const b=m.mag;shoot0();fired+=b-m.mag;};
  S.step(60*30,()=>{window.__cp4updShots(1/60);if(m.reserve<lastRes){if(lastRes-m.reserve!==1||m.mag<m.magSize-1)badDelta++;   /* a round may be fired on the completion tick */reloadsDone++;}
   if(m.mag<=0&&m.reserve<=0)emptyTicks++;lastMag=m.mag;lastRes=m.reserve;},null);
  res.combatReloads={reloadsDone,fired,finalMag:m.mag,finalReserve:m.reserve,magSize:m.magSize,badDelta,emptyTicks,expectedFired:m.magSize*(1+reloadsDone)-m.mag};
  c.clearTestEnemies();S.end();return res;
 });
 T.rec('ammoReloadLifecycle',reload,baseline?null:r=>{
  const a=r.transferDuringReload;assert.equal(a.mid.reserve,2);assert.equal(a.mid.cart,2);assert.equal(a.after.reserve,1,'reload consumed exactly one of the two reserve cartridges');assert.equal(a.after.mag,r.transferDuringReload.magSize);assert.equal(a.after.reloading,false);
  const d=r.downedMidReload;assert.equal(d.downAfter.reserve,d.downBefore,'nothing consumed while down');assert.equal(d.afterRevive.reserve,d.downBefore-1,'exactly one cartridge after revive');assert.equal(d.afterRevive.mag,d.magSize);
  assert.deepEqual(r.reviveKeepsAmmo,{mag:17,reserve:3});
  const k=r.combatReloads;assert.equal(k.badDelta,0);assert.equal(k.fired,k.expectedFired,'rounds fired == magazine rounds consumed');assert(k.reloadsDone<=2,'at most the 2 reserve cartridges were loaded');
 });
 // ---- 5 crafting + rapid V presses; no automatic refill loops ---------------------------------------------------------------
 await page.evaluate(()=>{const c=__cf,S=__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[402,420],[404,420],[406,420]],command:'assist'});S.live();c.craft.scraps=100;c.combat.cartridges=8;c.squad.forEach(m=>{m.reserve=0;});window.__cap0=c.craft.scraps;c.pause(false);});
 for(let i=0;i<10;i++){await page.keyboard.down('v');await page.waitForTimeout(12);await page.keyboard.up('v');await page.waitForTimeout(12);}
 await page.waitForTimeout(200);
 const craft=await page.evaluate(()=>({cart:__cf.combat.cartridges,scraps:__cf.craft.scraps,crafted:__cf.craft.scraps}));
 const idle0=await page.evaluate(()=>({cart:__cf.combat.cartridges,res:__cf.squad.map(m=>m.reserve)}));await page.waitForTimeout(8000);
 const idle1=await page.evaluate(()=>({cart:__cf.combat.cartridges,res:__cf.squad.map(m=>m.reserve)}));
 T.rec('ammoCraftAndNoRefill',{craft,idle0,idle1},baseline?null:r=>{assert.equal(r.craft.cart,12,'crafting stops at the cap');assert.equal(r.craft.scraps,100-4*4,'only the 4 accepted cartridges cost scrap (4 each)');assert.deepEqual(r.idle1,r.idle0,'no proximity or timed refill');});
 await page.evaluate(()=>{__sim.end();});
 // ---- 6 Save / Continue inventory integrity ---------------------------------------------------------------------------
 const saved=await page.evaluate(()=>{const c=__cf;c.startMission('sample_zero','new_campaign');c.skipIntro();c.setNoSpawn(true);c.setNoAggro(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.combat.cartridges=3;c.squad.forEach((m,i)=>{m.mag=[17,0,31][i];m.reserve=[1,3,0][i];m.hp=m.maxHp;m.shield=m.maxShield;});c.squad[1].reloading=true;c.squad[1].reloadT=1.2;c.squad[2].downed=true;c.squad[2].hp=0;
  c.pause(false);if(!c.checkpoint())throw Error('checkpoint rejected');return {cart:c.combat.cartridges,squad:c.squad.map(m=>({mag:m.mag,reserve:m.reserve,downed:m.downed}))};});
 await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});await campaignClick(page,'btn-continue-campaign');await page.locator('#btn-sound-start').click();
 await page.waitForFunction(()=>__cf.missionId==='sample_zero'&&__cf.runOrigin==='continue_campaign',undefined,{timeout:120000});
 const restored=await page.evaluate(()=>({cart:__cf.combat.cartridges,squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve,downed:m.downed})),reloading:__cf.squad.map(m=>m.reloading)}));
 T.rec('ammoContinueIntegrity',{saved,restored},baseline?null:r=>{assert.deepEqual(r.restored.cart,r.saved.cart);assert.deepEqual(r.restored.squad,r.saved.squad,'magazines, reserves and down state survive Continue exactly');assert(r.restored.reloading.every(v=>v===false),'an interrupted reload is not completed or duplicated by Continue');});
 // a hand-edited / inconsistent save can never produce negative or over-capacity inventories
 const tamper=await page.evaluate(()=>{const raw=JSON.parse(localStorage.cf_campaign_v1);let hit=0;const walk=o=>{if(o&&typeof o==='object'){if(Array.isArray(o.squad)&&o.squad.length===3&&o.squad.every(x=>x&&'reserve' in x)){o.squad[0].reserve=99;o.squad[1].reserve=-4;o.squad[2].reserve=2.7;o.squad[0].mag=9999;o.squad[1].mag=-5;hit++;}for(const k of Object.keys(o))walk(o[k]);}};walk(raw);localStorage.cf_campaign_v1=JSON.stringify(raw);return hit;});
 await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});await campaignClick(page,'btn-continue-campaign');await page.locator('#btn-sound-start').click();
 await page.waitForFunction(()=>__cf.missionId==='sample_zero'&&__cf.runOrigin==='continue_campaign',undefined,{timeout:120000});
 const bounded=await page.evaluate(()=>__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve,magSize:m.magSize,cap:m.def.reserve})));
 T.rec('ammoTamperedSaveBounds',{tamper,bounded},baseline?null:r=>{assert(r.tamper>=1);for(const m of r.bounded){assert(Number.isInteger(m.mag)&&m.mag>=0&&m.mag<=m.magSize);assert(Number.isInteger(m.reserve)&&m.reserve>=0&&m.reserve<=m.cap);}});
 // ---- 7 Endless Continue: legitimate inventories survive exactly; inconsistent ones are bounded -----------------------------
 await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);});
 const endlessSave=await page.evaluate(()=>__cf.endlessSaveInfo());
 const endlessRound=async(values)=>{
  await page.reload();await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});
  const save=JSON.parse(JSON.stringify(endlessSave));save.squad.forEach((m,i)=>{m.mag=values.mag[i];m.reserve=values.reserve[i];});save.player.combat.cartridges=values.cart;
  await page.evaluate(s=>{localStorage.cf_endless_v1=JSON.stringify(s);},save);
  await page.locator('#btn-endless').click();await page.locator('#btn-endless-continue').click();await page.locator('#btn-sound-start').click();
  await page.waitForFunction(()=>__cf.mode==='endless',undefined,{timeout:120000});await page.evaluate(()=>__cf.waitCombatPreparation());
  return page.evaluate(()=>({cart:__cf.combat.cartridges,squad:__cf.squad.map(m=>({mag:m.mag,reserve:m.reserve,magSize:m.magSize,cap:m.def.reserve}))}));
 };
 const endlessLegit=await endlessRound({mag:[17,3,31],reserve:[1,3,0],cart:5});
 const endlessTamper=await endlessRound({mag:[9999,-5,31.7],reserve:[99,-4,2.7],cart:99});
 T.rec('ammoEndlessContinue',{endlessLegit,endlessTamper},baseline?null:r=>{
  assert.equal(r.endlessLegit.cart,5);assert.deepEqual(r.endlessLegit.squad.map(m=>[m.mag,m.reserve]),[[17,1],[3,3],[31,0]],'Endless Continue preserves inventories exactly');
  for(const m of r.endlessTamper.squad){assert(Number.isInteger(m.mag)&&m.mag>=0&&m.mag<=m.magSize);assert(Number.isInteger(m.reserve)&&m.reserve>=0&&m.reserve<=m.cap);}
  assert(r.endlessTamper.cart<=12+60,'player cartridges bounded by the existing reserve cap logic');
 });
}
