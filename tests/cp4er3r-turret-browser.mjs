// CP4-E-R3-R (adapted from the R3 suite: wave-gated prices 24 / 50+3 / 80+5) (browser, Edge or `firefox`): Relay Turret purchase -> deployment -> combat, costs, three turrets, layouts,
// Save/Continue, Fresh Run. Real terminal keys for the first purchase; fixtures are explicit (setWave rolls offers, giveScrap/giveCell).
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const expose=`window.__r3={THREE,get scene(){return scene},get camera(){return camera},get relay(){return endlessRelay},setSlotValid(f){turretSlotValid=f},getSlotValid(){return turretSlotValid},get run(){return endlessRun},isInsideSolid,terrainHeight,get toast(){return toastText},ENDLESS_RELAY_POS};`;
const T=await openSession({tag:'r3r-turret',expose}),{page}=T;
const shot=async n=>{await closeMenu();await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,n+'.png')});};
const fresh=async()=>{await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.pause(true);c.setNoAggro(true);c.setInvulnerable(true);c.setNoSpawn(true);c.clearTestEnemies();});};
/* put the turret on offer (real roll: setWave refreshes the offers through the product's decision RNG), return its index */
const offerTurret=async()=>page.evaluate(()=>{const c=__cf;const w0=[10,18,30][Math.min(2,c.turretInfo().length)];for(let i=0;i<400;i++){c.setWave(w0+(i%3));const k=c.offers.findIndex(s=>s.startsWith('r_turret:'));if(k>=0)return k;}return -1;});
const info=()=>page.evaluate(()=>({craft:{s:__cf.craft.scraps,p:__cf.craft.powerCells},turrets:__cf.turretInfo(),shop:__cf.shopInfo(),run:{slots:__r3.run.turretSlots,owned:__r3.run.turretOwned}}));
const setRes=(s,p)=>page.evaluate(([s,p])=>{__cf.craft.scraps=s;__cf.craft.powerCells=p;},[s,p]);
const nearRelay=()=>page.evaluate(()=>{const r=__r3.ENDLESS_RELAY_POS;__cf.player.pos.set(r.x,r.y-6);__cf.player.yaw=Math.PI/2;__cf.player.pitch=-.2;});
const buy=async k=>{await page.evaluate(k=>{__cf.openUpgrades();__cf.buyUpgrade(k);},k);return info();};
const closeShop=()=>page.evaluate(()=>{});
const geometry=()=>page.evaluate(()=>{
 const r=__r3,T3=r.THREE,cam=r.camera,out=[];
 for(const t of __cf.turretInfo()){
  const d=Math.hypot(t.x-r.ENDLESS_RELAY_POS.x,t.y-r.ENDLESS_RELAY_POS.y);
  out.push({x:+t.x.toFixed(2),y:+t.y.toFixed(2),fromRelay:+d.toFixed(2),insideSolid:r.isInsideSolid(t.x,t.y,1.5),visible:t.visible,scale:t.scale,onGround:Math.abs(t.ground-r.terrainHeight(t.x,t.y))<1e-6});
 }
 return out;});
const occlusion=()=>page.evaluate(()=>{
 const r=__r3,T3=r.THREE,cam=r.camera;__cf.pause(true);
 // CPU raycast from the actual camera: does any relay mesh sit between the eye and each turret mesh?
 const rows=[];
 for(const [i,t] of (window.__turretGroups||[]).entries()){}
 const res=[];
 r.scene.traverse(o=>{if(o.isGroup&&o.children.length===2&&o.children[0].geometry&&o.children[0].geometry.type==='CylinderGeometry'&&o.children[1].isGroup&&o.children[1].children.some(c=>c.name==='turretBarrel')){
  let hidden=0,total=0;o.traverse(m=>{if(!m.isMesh)return;total++;const p=new T3.Vector3();m.getWorldPosition(p);const d=p.clone().sub(cam.position);const rc=new T3.Raycaster(cam.position.clone(),d.clone().normalize(),0,Math.max(.01,d.length()-.05));if(rc.intersectObject(r.relay.model.group,true).length)hidden++;});
  res.push({hidden,total});}});
 return res;});
const closeMenu=async()=>{if(await page.evaluate(()=>__cf.upgradeMenu)){await page.evaluate(()=>__cf.pause(false));await page.keyboard.press('u');await page.waitForTimeout(200);await page.evaluate(()=>__cf.pause(true));}};
const aimAtTurrets=()=>page.evaluate(()=>{const c=__cf,ts=c.turretInfo();if(!ts.length)return;const t=ts[0],a=Math.atan2(t.y-400,t.x-400);const p=c.player.pos;p.set(t.x+Math.cos(a)*9,t.y+Math.sin(a)*9+0.01);c.player.yaw=a+Math.PI;c.player.pitch=-.05;c.player.zPos=c.terrainHeight(p.x,p.y);c.camera.position.set(p.x,p.y,c.player.zPos+c.player.eye);});   // view the first turret from outside, relay behind it
try{
 await T.boot();
 await fresh();
 // ── 0. Tiering + base state ────────────────────────────────────────────────────────────────────────────
 const base=await info();
 T.rec('baseline',base,r=>{assert.equal(r.turrets.length,0);assert.equal(r.run.owned,false);});
 // ── 1. Cost gating: scrap without cells, cells without scrap (second and third turret) ──────────────────
 await page.evaluate(()=>{__cf.setWave(10);});
 let idx=await offerTurret();assert(idx>=0,'The turret is offered at wave 10 (tier 3, epic)');
 // ── 2. First purchase via the real terminal keys: 24 scrap, no cells, visible instance ──────────────────
 await setRes(23,10);await nearRelay();
 const poor=await buy(idx);
 await setRes(24,0);
 await page.evaluate(()=>{__cf.pause(false);});await nearRelay();
 if(await page.evaluate(()=>__cf.upgradeMenu)){await page.keyboard.press('u');await page.waitForTimeout(150);}   // the hook purchase above left the terminal open
 await page.keyboard.press('u');await page.waitForTimeout(200);
 const menuOpen=await page.evaluate(()=>__cf.upgradeMenu);
 const idx1=await page.evaluate(()=>__cf.offers.findIndex(s=>s.startsWith('r_turret:')));
 await page.keyboard.press('Digit'+(idx1+1));await page.waitForTimeout(500);
 await page.keyboard.press('u');await page.waitForTimeout(150);
 await page.evaluate(()=>{__cf.pause(true);});
 const first=await info();first.geometry=await geometry();first.menuOpen=menuOpen;first.idx1=idx1;first.poorCount=poor.turrets.length;first.poorCraft=poor.craft;
 await aimAtTurrets();await page.evaluate(()=>{__cf.pause(false);});await page.waitForTimeout(700);await page.evaluate(()=>{__cf.pause(true);});
 first.occlusion=await occlusion();
 await shot('turret-1-deployed');
 T.rec('first-purchase',first,r=>{
  assert(r.menuOpen,'U opened the terminal at the relay');
  assert.equal(r.poorCount,0,'23 scrap cannot buy the 24 scrap turret');assert.deepEqual(r.poorCraft,{s:23,p:10},'Failed purchase did not charge');
  assert.equal(r.turrets.length,1);assert.deepEqual(r.craft,{s:0,p:0},'Exactly 24 scrap, no cells');
  const g=r.geometry[0];assert(g.fromRelay>=6.4&&g.fromRelay<=17.1,'Defensive slot '+g.fromRelay);assert(!g.insideSolid);assert(g.visible);assert(g.onGround);
  assert(r.occlusion.every(o=>o.hidden===0),'No turret mesh is hidden behind the relay from the buyer: '+JSON.stringify(r.occlusion));
  assert.equal(r.shop.stacks.r_turret,1);assert.equal(r.run.slots.length,1);assert.equal(r.run.owned,true);
 });
 // ── 3. HUD counter ────────────────────────────────────────────────────────────────────────────────────
 await page.evaluate(()=>{__cf.pause(false);});await page.waitForTimeout(400);
 const hud=await page.evaluate(()=>__cf.objectiveHUDInfo().filter(r=>!r.completed).map(r=>r.text));await page.evaluate(()=>{__cf.pause(true);});
 T.rec('hud-counter',{hud},r=>assert(r.hud.some(t=>/RELAY TURRETS — 1\/3 DEPLOYED/.test(t)),'HUD: '+JSON.stringify(r.hud)));
 await page.evaluate(()=>{__cf.setWave(18);});   // CP4-E-R3-R: the second turret unlocks at wave 18
 // ── 4. Second turret: price 34 scrap + 2 cells; each half alone fails with no loss ──────────────────────
 idx=await page.evaluate(()=>__cf.offers.findIndex(s=>s.startsWith('r_turret:')));
 const shopText=await page.evaluate(()=>__cf.shopInfo().offers.find(o=>o.id==='r_turret'));
 await setRes(200,2);const noCells=await buy(idx);
 await setRes(49,10);const noScrap=await buy(idx);
 await setRes(50,3);const second=await buy(idx);second.geometry=await geometry();
 T.rec('second-purchase',{shopText,noCells:{n:noCells.turrets.length,craft:noCells.craft},noScrap:{n:noScrap.turrets.length,craft:noScrap.craft},second:{n:second.turrets.length,craft:second.craft,geometry:second.geometry,next:second.shop.offers.find(o=>o.id==='r_turret')}},r=>{
  assert.equal(r.shopText.costText,'50 SCRAP + 3 POWER CELLS');assert.equal(r.shopText.count,1);assert.match(r.shopText.text,/TURRET 2\/3/);
  assert.equal(r.noCells.n,1);assert.deepEqual(r.noCells.craft,{s:200,p:2},'Scrap without cells: nothing charged');
  assert.equal(r.noScrap.n,1);assert.deepEqual(r.noScrap.craft,{s:49,p:10},'Cells without scrap: nothing charged');
  assert.equal(r.second.n,2);assert.deepEqual(r.second.craft,{s:0,p:0},'Exactly 50 scrap + 3 cells');
  assert(r.second.geometry.every(g=>g.visible&&!g.insideSolid&&g.onGround));
  assert(Math.hypot(r.second.geometry[0].x-r.second.geometry[1].x,r.second.geometry[0].y-r.second.geometry[1].y)>=5,'Separate slots');
  assert.equal(r.second.next,undefined,'At wave 18 the third turret is still locked: no card');
 });
 await page.evaluate(()=>{__cf.setWave(30);});   // the third turret unlocks at wave 30
 // ── 5. Failed placement: no valid slot -> nothing charged, nothing created, reason shown ────────────────
 await page.evaluate(()=>{window.__realValid=__r3.getSlotValid();__r3.setSlotValid(()=>false);});
 await setRes(100,10);idx=await page.evaluate(()=>__cf.offers.findIndex(s=>s.startsWith('r_turret:')));
 const blocked=await buy(idx);const blockedToast=await page.evaluate(()=>__r3.toast);
 await page.evaluate(()=>{__r3.setSlotValid(window.__realValid);});
 T.rec('failed-placement',{n:blocked.turrets.length,craft:blocked.craft,stacks:blocked.shop.stacks.r_turret,toast:blockedToast},r=>{assert.equal(r.n,2);assert.deepEqual(r.craft,{s:100,p:10});assert.equal(r.stacks,2);assert.match(r.toast,/NO CLEAR TURRET SLOT/);});
 // ── 6. Cost progression survives reopening the shop and Save/Continue (no discount) ─────────────────
 const reopened=await page.evaluate(()=>{__cf.openUpgrades();return __cf.shopInfo().offers.find(o=>o.id==='r_turret');});
 await page.evaluate(()=>{__cf.pause(true);__cf.saveEndless();});
 const contOk=await page.evaluate(()=>__cf.continueEndless());
 await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const afterContinue=await info();afterContinue.geometry=await geometry();afterContinue.nextOffer=await page.evaluate(()=>{const o=__cf.shopInfo().offers.find(o=>o.id==='r_turret');return o||null;});
 T.rec('continue-two-turrets',{reopened,contOk,afterContinue,before:second.geometry},r=>{
  assert.equal(r.reopened.costText,'80 SCRAP + 5 POWER CELLS');assert(r.contOk);assert.equal(r.afterContinue.turrets.length,2);
  assert.equal(r.afterContinue.shop.stacks.r_turret,2);
  for(const [i,g] of r.afterContinue.geometry.entries()){assert(Math.hypot(g.x-r.before[i].x,g.y-r.before[i].y)<.02,'Same slot restored '+i);assert(g.visible&&g.onGround);}
  assert.equal(r.afterContinue.nextOffer.costText,'80 SCRAP + 5 POWER CELLS','Price after Continue is still the third turret price');
 });
 // ── 7. Third turret and no fourth ───────────────────────────────────────────────────────────────────
 await setRes(80,5);await page.evaluate(()=>{__cf.setWave(30);});
 let idx3=await offerTurret();
 const third=await buy(idx3);third.geometry=await geometry();
 await setRes(300,30);const fourth=await buy(0);
 const direct=await page.evaluate(()=>{__cf.setWave(12);return {offered:__cf.offers.some(s=>s.startsWith('r_turret:')),stacks:__cf.stacks.r_turret,turrets:__cf.turretInfo().length};});
 const seps=[];for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)seps.push(Math.hypot(third.geometry[i].x-third.geometry[j].x,third.geometry[i].y-third.geometry[j].y));
 const bearings=third.geometry.map(g=>Math.atan2(g.y-400,g.x-400)).sort((a,b)=>a-b);
 const gaps=bearings.map((b,i)=>((bearings[(i+1)%3]-b)+2*Math.PI)%(2*Math.PI));
 T.rec('third-and-max',{n:third.turrets.length,craft:third.craft,minSep:Math.min(...seps),gapsDeg:gaps.map(g=>+(g*180/Math.PI).toFixed(1)),direct,fourthCraft:fourth.craft,fourthN:fourth.turrets.length,geometry:third.geometry},r=>{
  assert.equal(r.n,3);assert.deepEqual(r.craft,{s:0,p:0},'Exactly 80 scrap + 5 cells');assert(r.minSep>=5);assert(r.geometry.every(g=>g.visible&&!g.insideSolid&&g.onGround));
  assert.equal(r.fourthN,3,'No fourth turret');assert.equal(r.direct.offered,false,'Maxed turret is no longer offered');
  assert(Math.max(...r.gapsDeg)<=200,'Complementary sectors, largest gap '+Math.max(...r.gapsDeg));
 });
 await aimAtTurrets();await page.evaluate(()=>{__cf.pause(false);});await page.waitForTimeout(500);await page.evaluate(()=>{__cf.pause(true);});
 await shot('turret-3-deployed');
 // ── 8. Three independent combat actors: targets on opposite sides, independent cooldowns ─────────────
 const combat=await page.evaluate(async()=>{
  const c=__cf;c.setNoAggro(true);c.setNoSpawn(true);c.clearTestEnemies();
  c.startWave();c.endless.budgetLeft=0;c.clearTestEnemies();c.setNoSpawn(true);
  const ts=c.turretInfo(),spawn=(dx,dy)=>{const e=c.spawnTestEnemy('skitter',0,0);e.pos.set(dx,dy);e.skySpawnT=0;e.hp=e.maxHp=1e5;e.z=c.terrainHeight(dx,dy);e.stunT=0;e.specialT=1e8;return e;};
  // one hostile on each turret's outward side, 26 m beyond it
  const foes=ts.map(t=>{const a=Math.atan2(t.y-400,t.x-400);return spawn(t.x+Math.cos(a)*26,t.y+Math.sin(a)*26);});
  const hp0=foes.map(f=>f.hp);
  c.pause(false);await new Promise(r=>setTimeout(r,6000));c.pause(true);
  const after=c.turretInfo();
  return {shots:after.map(t=>t.shots),targets:after.map(t=>t.target),dmg:foes.map((f,i)=>Math.round(hp0[i]-f.hp)),fireTs:after.map(t=>+t.fireT.toFixed(2)),stats:c.turretStats(),muzzle:after.map(t=>t.muzzle)};});
 T.rec('three-turret-combat',combat,r=>{
  assert(r.shots.every(n=>n>=3),'Every turret fired on its own target: '+r.shots);
  assert(r.dmg.every(d=>d>=14),'Every hostile took turret damage: '+r.dmg);
  assert(r.muzzle.every(m=>m.z>0.5),'Shots start at the turret muzzle, not at the relay');
 });
 await shot('turret-3-combat');
 // ── 9. Wave transition: turrets survive wave start/clear (count, visibility); price unchanged ──────────
 const waves=await page.evaluate(()=>{const c=__cf;c.clearTestEnemies();c.setNoSpawn(true);c.advanceEncounterSystems(12);c.advanceEncounterSystems(0);const a=c.turretInfo().length;c.startWave();c.endless.budgetLeft=0;c.clearTestEnemies();c.advanceEncounterSystems(0);c.advanceEncounterSystems(0);return {before:a,after:c.turretInfo().length,visible:c.turretInfo().every(t=>t.visible),stacks:c.stacks.r_turret};});
 T.rec('wave-transitions',waves,r=>{assert.equal(r.before,3);assert.equal(r.after,3);assert(r.visible);assert.equal(r.stacks,3);});
 // ── 10. Fresh run / retry reset ───────────────────────────────────────────────────────────────────────
 await fresh();
 const reset=await info();
 T.rec('fresh-run-reset',{turrets:reset.turrets.length,owned:reset.run.owned,slots:reset.run.slots.length,stacks:reset.shop.stacks.r_turret||0},r=>{assert.equal(r.turrets,0);assert.equal(r.owned,false);assert.equal(r.slots,0);assert.equal(r.stacks,0);});
 const priceFresh=await page.evaluate(()=>{__cf.setWave(10);for(let i=0;i<400;i++){__cf.setWave(10+(i%3));const o=__cf.shopInfo().offers.find(x=>x.id==='r_turret');if(o)return o.costText;}return null;});
 T.rec('fresh-run-price',{priceFresh},r=>assert.equal(r.priceFresh,'24 SCRAP'));

 // ── 10b. Retry (restartEndless) resets turrets and the price curve too; a legacy save without turret slots still restores its turrets ──────
 await fresh();await setRes(500,50);await page.evaluate(()=>{__cf.setWave(10);__cf.grantUpgrade('r_turret');__cf.grantUpgrade('r_turret');});
 const preRetry=(await info()).turrets.length;
 await page.evaluate(()=>{__cf.restartEndless();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const retried=await info();
 await setRes(500,50);await page.evaluate(()=>{__cf.setWave(10);__cf.grantUpgrade('r_turret');__cf.grantUpgrade('r_turret');__cf.saveEndless();});
 const legacy=await page.evaluate(()=>{const s=JSON.parse(localStorage.cf_endless_v1);const slots=s.run.turretSlots;delete s.run.turretSlots;s.run.turretOwned=true;localStorage.cf_endless_v1=JSON.stringify(s);return slots.length;});
 await page.evaluate(()=>__cf.continueEndless());await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const legacyInfo=await info();legacyInfo.geometry=await geometry();
 T.rec('retry-and-legacy-save',{preRetry,retried:{n:retried.turrets.length,slots:retried.run.slots.length,stacks:retried.shop.stacks.r_turret||0},legacy:{savedSlots:legacy,restored:legacyInfo.turrets.length,stacks:legacyInfo.shop.stacks.r_turret,geometry:legacyInfo.geometry}},r=>{
  assert.equal(r.preRetry,2);assert.equal(r.retried.n,0);assert.equal(r.retried.slots,0);assert.equal(r.retried.stacks,0);
  assert.equal(r.legacy.restored,2,'Turret count follows the saved purchase count even without saved slots');assert(r.legacy.geometry.every(g=>g.visible&&!g.insideSolid&&g.onGround));
 });
 // ── 11. Terrain layouts: every Endless arena, three turrets, all valid and complementary; occupied-slot avoidance ─────────────
 const arenas={};
 for(let k=0;k<16&&Object.keys(arenas).length<3;k++){
  await fresh();
  const id=await page.evaluate(()=>__r3.run.arena.id);
  if(arenas[id])continue;
  await setRes(500,50);await page.evaluate(()=>{__cf.setWave(10);});
  // Block the ideal slot first: stand the player and two squadmates on the buyer-side candidates.
  const crowd=await page.evaluate(()=>{const r=__r3.ENDLESS_RELAY_POS,c=__cf;c.player.pos.set(r.x,r.y-6);const first=c.planTurretSlot();c.squad[0].pos.set(first.x,first.y);c.squad[1].pos.set(first.x+1.2,first.y+1.2);const again=c.planTurretSlot();return {first,again,sepSquad:Math.hypot(again.x-first.x,again.y-first.y)};});
  await page.evaluate(()=>{const r=__r3.ENDLESS_RELAY_POS,c=__cf;c.squad[0].pos.set(r.x-3,r.y-14);c.squad[1].pos.set(r.x-6,r.y-14);});
  for(let i=0;i<3;i++){const idx=await offerTurret();assert(idx>=0);await buy(idx);}
  const g=await geometry();
  const h=await page.evaluate(()=>__cf.turretInfo().map(t=>({ground:t.ground,rel:t.ground-__r3.terrainHeight(__r3.ENDLESS_RELAY_POS.x,__r3.ENDLESS_RELAY_POS.y)})));
  const b=g.map(t=>Math.atan2(t.y-400,t.x-400)).sort((a,c)=>a-c),gaps=b.map((v,i)=>(((b[(i+1)%3]-v)+2*Math.PI)%(2*Math.PI))*180/Math.PI);
  const sep=[];for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)sep.push(Math.hypot(g[i].x-g[j].x,g[i].y-g[j].y));
  arenas[id]={crowd,n:g.length,geometry:g,rel:h.map(x=>+x.rel.toFixed(2)),gapsDeg:gaps.map(x=>+x.toFixed(0)),minSep:+Math.min(...sep).toFixed(1)};
  await aimAtTurrets();await page.evaluate(()=>{__cf.pause(false);});await page.waitForTimeout(450);await page.evaluate(()=>{__cf.pause(true);});await shot('turrets-'+id);
 }
 T.rec('arena-layouts',arenas,r=>{
  assert.equal(Object.keys(r).length,3,'All three Endless arenas exercised: '+Object.keys(r));
  for(const [id,a] of Object.entries(r)){
   assert.equal(a.n,3,id);assert(a.geometry.every(g=>g.visible&&!g.insideSolid&&g.onGround&&g.fromRelay>=6.4&&g.fromRelay<=17.1),id+' valid slots: '+JSON.stringify(a.geometry));
   assert(a.minSep>=5,id+' separated');assert(Math.max(...a.gapsDeg)<=200,id+' complementary sectors '+a.gapsDeg);assert(a.rel.every(x=>Math.abs(x)<=6),id+' terrain height near the relay');
   assert(a.crowd.sepSquad>=0,'ok');assert(Math.hypot(a.crowd.again.x-a.crowd.first.x,a.crowd.again.y-a.crowd.first.y)>=2.1,id+' replanned away from occupied slot');
  }
 });

 // ── 12. Constrained layouts: a blocked half-plane and a strict-terrain failure still yield three valid, separated turrets (bounded fallback) ─────────
 const constrained={};
 for(const [label,rule] of [['west-half-blocked','(x,y,strict)=>real(x,y,strict)&&x<400'],['strict-terrain-fails','(x,y,strict)=>strict?false:real(x,y,false)']]){
  await fresh();await setRes(500,50);
  await page.evaluate(rule=>{const real=__r3.getSlotValid();window.__realValid=real;__r3.setSlotValid(new Function('real','return '+rule)(real));},rule);
  await page.evaluate(()=>{__cf.setWave(10);});
  const placed=[];
  for(let i=0;i<3;i++){const idx=await offerTurret();assert(idx>=0);await buy(idx);}
  const g=await geometry();
  await page.evaluate(()=>{__r3.setSlotValid(window.__realValid);});
  const sep=[];for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++)sep.push(Math.hypot(g[i].x-g[j].x,g[i].y-g[j].y));
  constrained[label]={n:g.length,geometry:g.map(t=>[t.x,t.y,t.fromRelay]),minSep:+Math.min(...sep).toFixed(1),allValid:g.every(t=>t.visible&&!t.insideSolid&&t.onGround)};
 }
 T.rec('constrained-layouts',constrained,r=>{
  assert.equal(r['west-half-blocked'].n,3);assert(r['west-half-blocked'].geometry.every(t=>t[0]<400),'All three on the open side');
  assert.equal(r['strict-terrain-fails'].n,3,'The relaxed tier still finds slots when strict placement fails');
  for(const v of Object.values(r)){assert(v.allValid);assert(v.minSep>=5);}
 });
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
