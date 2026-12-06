// CP4-E-R3-R (adapted: wave-gated tiers and the final prices) package C (browser, Edge or `firefox`): weapon / ESG / turret upgrade tiers change real combat numbers, cost exactly what the
// shop shows, persist through Save/Continue, reset on a fresh run, and are gated on weapon ownership.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const expose=`window.__r3={THREE,get run(){return endlessRun},get ups(){return ENDLESS_RELAY_UPGRADES},ENDLESS_RELAY_POS,terrainHeight,Grenade,applyEsgStatus,get grenadeCap(){return grenadeCap()},relayTierUnlocked,get shots(){return shots},get stats(){return playerCombat.weapons}};
window.__rand=Math.random;window.__roll=v=>{Math.random=()=>v;};window.__unroll=()=>{Math.random=window.__rand;};`;
const T=await openSession({tag:'r3r-upgrades',expose}),{page}=T;
const ready=()=>page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
const fresh=async(cfg)=>{await page.evaluate(cfg=>{const c=__cf;c.startEndlessMode(cfg);c.pause(true);c.setNoAggro(true);c.setInvulnerable(true);c.setNoSpawn(true);c.clearTestEnemies();c.player.hp=c.player.maxHp;},cfg);await page.evaluate(()=>{__cf.setWave(10);});};
const stats=()=>page.evaluate(()=>__cf.weaponStats());
const give=(id)=>page.evaluate(id=>__cf.grantUpgrade(id),id);
const shopBuy=async(id,res)=>page.evaluate(([id,res])=>{
 const c=__cf;c.craft.scraps=res.s;c.craft.powerCells=res.p;
 const tb=c.upgradeTable().find(u=>u.id===id),w0=tb.waves?tb.waves[Math.min(c.stacks[id]||0,tb.waves.length-1)]:10;for(let i=0;i<400;i++){c.setWave(w0+(i%3));const k=c.offers.findIndex(s=>s.startsWith(id+':'));if(k>=0){const o=c.shopInfo().offers[k];const before={s:c.craft.scraps,p:c.craft.powerCells};c.openUpgrades();c.buyUpgrade(k);return {found:true,price:o.cost,text:o.text,spent:{s:before.s-c.craft.scraps,p:before.p-c.craft.powerCells},count:c.stacks[id]||0};}}
 return {found:false};},[id,res]);
const line=(count,spacing,first=20,type='skitter')=>page.evaluate(([count,spacing,type,first])=>{
 const c=__cf;c.clearTestEnemies();const p=c.player;p.pos.set(340,380);p.zPos=c.terrainHeight(340,380);p.yaw=0;
 const out=[];for(let i=0;i<count;i++){const e=c.spawnTestEnemy(type,first+i*spacing,0);e.skySpawnT=0;e.hp=e.maxHp=1e6;e.shield=e.maxShield=0;e.z=c.terrainHeight(e.pos.x,e.pos.y);e.stunT=0;e.specialT=1e8;out.push(e);}
 const e0=out[0];p.pitch=Math.atan2(e0.z+.8-(p.zPos+p.eye),e0.pos.x-p.pos.x);c.camera.position.set(p.pos.x,p.pos.y,p.zPos+p.eye);window.__line=out;return out.length;},[count,spacing,type,first]);
try{
 await T.boot();
 // ── 0. Inventory: every authored weapon and the final upgrade table ─────────────────────────────────────
 await fresh();
 const inventory=await page.evaluate(()=>({
  weapons:ChargefrontCombat.definitions.map(d=>({id:d.id,name:d.name,kind:d.kind,dmg:d.dmg,cd:d.cd,magSize:d.magSize,range:d.range,pellets:d.pellets||1,chains:d.chains||0,splash:d.splash||0,reloadTime:d.reloadTime})),
  upgrades:__r3.ups.map(u=>({id:u.id,name:u.name,tier:u.tier,rarity:u.rarity,max:u.stackable?(u.maxStacks||1):1,cost:u.costOf?[0,1,2].map(n=>u.costOf(n)):u.cost,requiresWeapon:u.requiresWeapon||null,requiresTurret:!!u.requires,desc:u.desc}))}));
 writeFileSync(resolve(T.out,'upgrade-inventory.json'),JSON.stringify(inventory,null,1));
 T.rec('inventory',{weapons:inventory.weapons.length,upgrades:inventory.upgrades.length},r=>{assert.equal(r.weapons,4);});
 // ── 1. CRW-8 + ARC-9 loadout ────────────────────────────────────────────────────────────────────────────
 await fresh({player:{slot1:'scatter',slot2:'arc'}});
 const base1=await stats();
 const rows={};
 // scatter: magazine and pellets
 const scatter=[];
 await page.evaluate(()=>{__cf.equipWeapon(0);});
 const fireCount=async()=>page.evaluate(()=>{const c=__cf;c.player.swapT=0;c.advanceWeapon(1);c.player.pitch=0;const before=__r3.shots.length;c.fire();return {added:__r3.shots.length-before,mag:c.weapon().mag,dmg:__r3.shots.length?__r3.shots[__r3.shots.length-1].dmg:0};});
 scatter.push({tier:0,...(await stats()).scatter,fire:await fireCount()});
 for(let n=1;n<=2;n++){
  const a=await shopBuy('r_scmag',{s:100,p:10});const b=await shopBuy('r_pellet',{s:100,p:10});
  await page.evaluate(()=>{const w=__cf.weapon();w.mag=w.magSize;});
  scatter.push({tier:n,...(await stats()).scatter,buyMag:a,buyPellet:b,fire:await fireCount()});
 }
 const refuse=await shopBuy('r_pellet',{s:100,p:10});
 T.rec('crw8-upgrades',{base:base1.scatter,scatter,refuse},r=>{
  assert.deepEqual(r.scatter.map(x=>x.pellets),[8,10,12]);assert.deepEqual(r.scatter.map(x=>x.magSize),[20,26,32]);
  assert.deepEqual(r.scatter.map(x=>x.fire.added),[8,10,12],'Real shot count follows the pellet stat');
  assert.deepEqual(r.scatter.slice(1).map(x=>x.buyMag.spent),[{s:12,p:0},{s:20,p:1}]);assert.deepEqual(r.scatter.slice(1).map(x=>x.buyPellet.spent),[{s:20,p:1},{s:32,p:2}],'Charged exactly the displayed price');
  assert.equal(r.refuse.found,false,'Maxed upgrade is no longer offered');
 });
 // ARC-9: chain count, chain range, magazine
 await page.evaluate(()=>{__cf.equipWeapon(1);});
 const arc=[];
 const arcFire=async(spacing,count)=>{await line(count,spacing,8);return page.evaluate(()=>{const c=__cf;c.player.swapT=0;c.advanceWeapon(1);c.player.pitch=Math.atan2(window.__line[0].z+.8-(c.player.zPos+c.player.eye),window.__line[0].pos.x-c.player.pos.x);const w=c.weapon();c.fire();const h=c.arcHitInfo();
  // Expected chain length from the rules: every follow-up must be within the jump range of the previous victim and inside the 72 m weapon range of the shooter.
  const o=c.player.pos,line=window.__line;let chained=0;for(let i=1;i<line.length&&chained<w.chains;i++){const a=line[i-1],b=line[i];if(Math.hypot(b.pos.x-a.pos.x,b.pos.y-a.pos.y)>=w.chainRange||Math.hypot(b.pos.x-o.x,b.pos.y-o.y)>72)break;chained++;}
  return {targets:h?h.chainTargets:null,expected:1+chained,hp:line.map(e=>1e6-e.hp>0)};});};
 const arcTier=async(n)=>{const w=(await stats()).arc;return {tier:n,...w,c10:await arcFire(10,8),c14:await arcFire(14,8),c18:await arcFire(18,8)};};
 arc.push(await arcTier(0));
 for(let n=1;n<=2;n++){
  const a=await shopBuy('r_arcchain',{s:100,p:10}),b=await shopBuy('r_arcrange',{s:100,p:10}),m=await shopBuy('r_arcmag',{s:100,p:10});
  arc.push({...(await arcTier(n)),buy:{chain:a,range:b,mag:m}});
 }
 T.rec('arc9-upgrades',{arc},r=>{
  assert.deepEqual(r.arc.map(x=>x.chains),[3,4,5]);assert.deepEqual(r.arc.map(x=>x.chainRange),[12,16,20]);assert.deepEqual(r.arc.map(x=>x.magSize),[32,40,48]);
  // chainTargets counts the primary contact plus the chained victims; the expectation is computed from the chain rules (jump range and the 72 m weapon range).
  for(const x of r.arc)for(const k of ['c10','c14','c18'])assert.equal(x[k].targets,x[k].expected,'Chain length follows the rules: '+k+' '+JSON.stringify(x[k]));
  assert.deepEqual(r.arc.map(x=>x.c10.targets),[4,5,6],'Chain count: '+JSON.stringify(r.arc.map(x=>x.c10)));
  assert.equal(r.arc[0].c14.targets,1,'Range 12 cannot jump 14 m');assert(r.arc[1].c14.targets>1&&r.arc[2].c14.targets>1,'Range 16/20 can jump 14 m');
  assert.equal(r.arc[0].c18.targets,1);assert.equal(r.arc[1].c18.targets,1,'Range 16 cannot jump 18 m');assert(r.arc[2].c18.targets>1,'Only range 20 reaches 18 m');
  const e1=r.arc[1].buy,e2=r.arc[2].buy;assert.deepEqual([e1.chain.spent,e1.range.spent,e1.mag.spent],[{s:10,p:1},{s:18,p:0},{s:12,p:0}]);assert.deepEqual([e2.chain.spent,e2.range.spent,e2.mag.spent],[{s:24,p:2},{s:30,p:1},{s:20,p:1}]);
 });
 // Save/Continue reproduces every derived stat and the stacks; mag never exceeds the (restored) capacity.
 const preSave=await stats();await page.evaluate(()=>{__cf.pause(true);__cf.saveEndless();});
 await page.evaluate(()=>__cf.continueEndless());await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const postLoad=await stats();const stacks1=await page.evaluate(()=>__cf.stacks);
 T.rec('crw-arc-continue',{preSave,postLoad,stacks1},r=>{
  for(const id of ['scatter','arc']){for(const k of ['magSize','pellets','chains','chainRange','splash','dmgMult','rateMult'])assert.equal(r.postLoad[id][k],r.preSave[id][k],id+'.'+k);assert(r.postLoad[id].mag<=r.postLoad[id].magSize);}
  assert.equal(r.stacks1.r_pellet,2);assert.equal(r.stacks1.r_arcchain,2);
 });
 // ── 2. PX-4 + BUL-117 loadout ─────────────────────────────────────────────────────────────────────────
 await fresh({player:{slot1:'plasma',slot2:'rifle'}});
 const base2=await stats();
 const px=[];
 const splashTest=async()=>page.evaluate(()=>{
  const c=__cf;c.clearTestEnemies();const p=c.player;p.pos.set(340,380);p.zPos=c.terrainHeight(340,380);p.yaw=0;
  const mk=(dx,dy)=>{const e=c.spawnTestEnemy('skitter',dx,dy);e.skySpawnT=0;e.hp=e.maxHp=1e6;e.shield=e.maxShield=0;e.z=c.terrainHeight(e.pos.x,e.pos.y);e.stunT=0;e.specialT=1e8;return e;};
  const primary=mk(30,0),a=mk(30,7.2),b=mk(30,8.8),far=mk(30,10.4);
  p.pitch=Math.atan2(primary.z+.8-(p.zPos+p.eye),30);c.camera.position.set(p.pos.x,p.pos.y,p.zPos+p.eye);p.swapT=0;c.advanceWeapon(1);__cf.weapon().mag=__cf.weapon().magSize;c.fire();
  for(let i=0;i<48;i++)c.advanceShots(1/60);
  return {primary:1e6-primary.hp,r72:1e6-a.hp,r88:1e6-b.hp,r104:1e6-far.hp};});
 await page.evaluate(()=>{__cf.equipWeapon(0);});
 px.push({tier:0,...(await stats()).plasma,hits:await splashTest()});
 for(let n=1;n<=2;n++){const a=await shopBuy('r_pxblast',{s:100,p:10}),m=await shopBuy('r_pxmag',{s:100,p:10});px.push({tier:n,...(await stats()).plasma,buy:{blast:a,mag:m},hits:await splashTest()});}
 T.rec('px4-upgrades',{px},r=>{
  assert.deepEqual(r.px.map(x=>x.splash),[6.5,8,9.5]);assert.deepEqual(r.px.map(x=>x.magSize),[15,20,25]);
  assert(r.px[0].hits.primary>0&&r.px[0].hits.r72===0,'Base radius 6.5 does not reach 7.2 m: '+JSON.stringify(r.px[0].hits));
  assert(r.px[1].hits.r72>0&&r.px[1].hits.r88===0,'Radius 8 reaches 7.2 m, not 8.8 m: '+JSON.stringify(r.px[1].hits));
  assert(r.px[2].hits.r88>0&&r.px[2].hits.r104===0,'Radius 9.5 reaches 8.8 m, not 10.4 m: '+JSON.stringify(r.px[2].hits));
  assert.deepEqual([r.px[1].buy.blast.spent,r.px[2].buy.blast.spent],[{s:10,p:1},{s:24,p:2}]);assert.deepEqual([r.px[1].buy.mag.spent,r.px[2].buy.mag.spent],[{s:13,p:0},{s:22,p:1}]);
 });
 // PX-4 magazine persists (its saved size is never read back; it is derived)
 const pxPre=(await stats()).plasma;await page.evaluate(()=>{__cf.pause(true);__cf.saveEndless();});
 await page.evaluate(()=>__cf.continueEndless());await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const pxPost=(await stats()).plasma;
 T.rec('px4-continue',{pxPre,pxPost},r=>{for(const k of ['magSize','splash','mag'])assert.equal(r.pxPost[k],r.pxPre[k],k);assert.equal(r.pxPost.magSize,25);});
 // ── 3. Gating: weapon-specific upgrades only for owned weapons; turret upgrades only with a turret ────
 await fresh({player:{slot1:'rifle',slot2:'scatter'}});
 const seen=new Set();
 for(let i=0;i<300;i++){const o=await page.evaluate(i=>{__cf.setWave(10+(i%25));return __cf.offers.map(s=>s.split(':')[0]);},i);o.forEach(x=>seen.add(x));}
 await page.evaluate(()=>{__cf.setWave(1);});
 T.rec('gating',{seen:[...seen].sort()},r=>{
  for(const id of ['r_arcchain','r_arcrange','r_arcmag','r_pxblast','r_pxmag'])assert(!r.seen.includes(id),id+' must not be offered without that weapon');
  for(const id of ['r_scmag','r_pellet','r_mag','r_player','r_esgblast','r_esgdur','r_turret'])assert(r.seen.includes(id),id+' is offered for this loadout');
  for(const id of ['r_tdmg','r_trate','r_trange'])assert(!r.seen.includes(id),id+' needs a deployed turret');
 });
 // ── 4. ESG upgrades: radius tiers, stun bonus (non-heavy), grenade capacity; friendly fire unchanged ───
 await fresh({player:{slot1:'rifle',slot2:'arc'}});
 const esg=[];
 const blastTest=async()=>page.evaluate(()=>{
  const c=__cf;c.clearTestEnemies();const p=c.player;p.pos.set(340,380);p.zPos=c.terrainHeight(340,380);
  const mk=(type,d)=>{const e=c.spawnTestEnemy(type,d,0);e.skySpawnT=0;e.hp=e.maxHp=1e6;e.shield=e.maxShield=0;e.z=c.terrainHeight(e.pos.x,e.pos.y);e.stunT=0;e.arcResistT=0;e.specialT=1e8;return e;};
  const near=mk('skitter',15.5),mid=mk('skitter',17.5),far=mk('skitter',19.5),out=mk('skitter',21.5),heavy=mk('boss',3);
  const sq0=c.squad[0].hp;c.squad[0].pos.set(p.pos.x+17,p.pos.y);const sqHp=c.squad[0].hp;
  __roll(0);let g;try{g=new __r3.Grenade(p.pos.x,p.pos.y,p.zPos+.5,0,0,0);g.explode();}finally{__unroll();}
  return {near:1e6-near.hp,mid:1e6-mid.hp,far:1e6-far.hp,out:1e6-out.hp,stunSkitter:+near.stunT.toFixed(2),stunBoss:+heavy.stunT.toFixed(2),squadHurt:sqHp-c.squad[0].hp,cap:__r3.grenadeCap};});
 for(let n=0;n<=2;n++){
  let buy=null;if(n>0)buy={blast:await shopBuy('r_esgblast',{s:100,p:10}),dur:await shopBuy('r_esgdur',{s:100,p:10}),fab:await shopBuy('r_gren',{s:100,p:10})};
  esg.push({tier:n,buy,...(await blastTest())});
 }
 T.rec('esg-upgrades',{esg},r=>{
  const [a,b,c]=r.esg;
  assert(a.near>0&&a.mid===0,'Base radius 16: 15.5 m hit, 17.5 m not '+JSON.stringify(a));
  assert(b.mid>0&&b.far===0,'Radius 18 reaches 17.5 m, not 19.5 m');assert(c.far>0&&c.out===0,'Radius 20 reaches 19.5 m, not 21.5 m');
  assert.deepEqual(r.esg.map(x=>x.stunSkitter),[.65,.85,1.05],'Stun +0.2 s per tier on ordinary targets');assert(r.esg.every(x=>x.stunBoss<=.65),'Heavies never gain the duration bonus');
  assert(r.esg.every(x=>x.squadHurt===0),'Friendly-fire radius stays 16 m even with BLAST DIFFUSER: '+JSON.stringify(r.esg.map(x=>x.squadHurt)));
  assert.deepEqual(r.esg.map(x=>x.cap),[5,6,7],'GRENADE FAB stacks to +2 capacity');
  assert.deepEqual([r.esg[1].buy.blast.spent,r.esg[2].buy.blast.spent],[{s:10,p:1},{s:22,p:2}]);assert.deepEqual([r.esg[1].buy.dur.spent,r.esg[2].buy.dur.spent],[{s:12,p:1},{s:28,p:2}]);assert.deepEqual([r.esg[1].buy.fab.spent,r.esg[2].buy.fab.spent],[{s:0,p:1},{s:0,p:2}]);
 });
 // ── 5. Relay turret upgrades: damage, fire rate, range (real shots) ───────────────────────────────────
 await page.evaluate(()=>{__cf.setWave(10);__cf.grantUpgrade('r_turret');});
 const turretTest=async(dist)=>page.evaluate(async(dist)=>{
  const c=__cf;c.clearTestEnemies();c.setNoSpawn(true);c.startWave();c.endless.budgetLeft=0;c.clearTestEnemies();c.setNoSpawn(true);
  const t=c.turretInfo()[0],a=Math.atan2(t.y-400,t.x-400);
  const e=c.spawnTestEnemy('skitter',0,0);e.pos.set(t.x+Math.cos(a)*dist,t.y+Math.sin(a)*dist);e.skySpawnT=0;e.hp=e.maxHp=1e6;e.z=c.terrainHeight(e.pos.x,e.pos.y);e.stunT=0;e.specialT=1e8;
  const hp0=e.hp,s0=c.turretInfo()[0].shots;
  c.pause(false);await new Promise(r=>setTimeout(r,4200));c.pause(true);
  const s1=c.turretInfo()[0].shots;
  return {dist,stats:c.turretStats(),shots:s1-s0,hit:Math.round(hp0-e.hp)};},dist);
 const turret=[{near:await turretTest(30),far:await turretTest(50)}];
 for(let n=1;n<=2;n++){const buy={d:await shopBuy('r_tdmg',{s:100,p:10}),r:await shopBuy('r_trate',{s:100,p:10}),o:await shopBuy('r_trange',{s:100,p:10})};turret.push({buy,near:await turretTest(30),far:await turretTest(50)});}
 T.rec('turret-upgrades',{turret},r=>{
  assert.deepEqual(r.turret.map(x=>+x.near.stats.dmg.toFixed(3)),[14,19.6,25.2]);assert.deepEqual(r.turret.map(x=>+x.near.stats.cd.toFixed(3)),[.8,.64,.533]);assert.deepEqual(r.turret.map(x=>x.near.stats.range),[45,55,65]);
  assert.equal(r.turret[0].far.shots,0,'Base range 45 m: a lone 50 m target is ignored');assert(r.turret[1].far.shots>0&&r.turret[1].far.hit>0,'Range 55 m engages the 50 m target');
  assert(r.turret[2].near.shots>r.turret[0].near.shots,'Faster fire rate fires more shots in the same time: '+r.turret.map(x=>x.near.shots));
  for(const x of r.turret){const k=x.near.hit/x.near.stats.dmg;assert(x.near.hit>0&&Math.abs(k-Math.round(k))<.06,'Damage dealt is a whole number of upgraded shots ('+x.near.stats.dmg.toFixed(1)+' each): '+x.near.hit);}
  assert.deepEqual([r.turret[1].buy.d.spent,r.turret[2].buy.d.spent],[{s:26,p:1},{s:44,p:2}]);assert.deepEqual([r.turret[1].buy.r.spent,r.turret[2].buy.r.spent],[{s:26,p:1},{s:44,p:2}]);assert.deepEqual([r.turret[1].buy.o.spent,r.turret[2].buy.o.spent],[{s:12,p:1},{s:26,p:2}]);
 });
 // ── 6. Insufficient funds: nothing charged ───────────────────────────────────────────────────────────
 await fresh({player:{slot1:'rifle',slot2:'arc'}});
 const poor=await page.evaluate(()=>{const c=__cf;c.craft.scraps=500;c.craft.powerCells=0;for(let i=0;i<400;i++){c.setWave(16+(i%3));const k=c.offers.findIndex(s=>s.startsWith('r_arcchain:'));if(k>=0){c.openUpgrades();c.buyUpgrade(k);return {s:c.craft.scraps,p:c.craft.powerCells,stack:c.stacks.r_arcchain||0};}}return null;});
 T.rec('affordability',{poor},r=>{assert.deepEqual(r.poor,{s:500,p:0,stack:0},'Power-cell upgrade without a cell: nothing charged, nothing installed');});
 // ── 7. Fresh run resets everything ───────────────────────────────────────────────────────────────────
 await fresh({player:{slot1:'scatter',slot2:'arc'}});
 const reset=await stats();const resetStacks=await page.evaluate(()=>__cf.stacks);
 T.rec('fresh-run-reset',{reset,resetStacks},r=>{assert.equal(r.reset.arc.chains,3);assert.equal(r.reset.arc.magSize,32);assert.equal(r.reset.scatter.pellets,8);assert.equal(r.reset.scatter.magSize,20);assert.deepEqual(r.resetStacks,{});});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
