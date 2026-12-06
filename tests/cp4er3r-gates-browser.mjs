// CP4-E-R3-R packages C/D (Edge or `firefox`): turret wave gates (10 / 18 / 30), featured card only while eligible, stale/restored cards cannot bypass,
// transactional purchases, and the wave-gated upgrade schedule. `wave` is the Endless counter (setWave(N) => shop after wave N is cleared, "WAVE N+1 READY").
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const T=await openSession({tag:'r3r-gates'}),{page}=T;
const shot=async n=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,n+'.png')});};
const fresh=async cfg=>{await page.evaluate(cfg=>{const c=__cf;c.startEndlessMode(cfg);c.pause(true);c.setNoAggro(true);c.setInvulnerable(true);c.setNoSpawn(true);c.clearTestEnemies();},cfg);};
const res=(s,p)=>page.evaluate(([s,p])=>{__cf.craft.scraps=s;__cf.craft.powerCells=p;},[s,p]);
const turrets=n=>page.evaluate(n=>{while(__cf.turretInfo().length<n)__cf.grantUpgrade('r_turret');return __cf.turretInfo().length;},n);
/* does a turret card appear in the offers at `wave` with `n` deployed, over 200 refreshes? */
const featured=(wave,n)=>page.evaluate(([wave,n])=>{const c=__cf;let hits=0,total=0,sizes=new Set();for(let i=0;i<200;i++){c.setWave(wave);total++;const o=c.offers;sizes.add(o.length);if(o.some(s=>s.startsWith('r_turret:')))hits++;}return {wave,n,hits,total,sizes:[...sizes],buyable:c.buyableIds().includes('r_turret')};},[wave,n]);
const tryBuy=async(wave,costs)=>page.evaluate(([wave,costs])=>{const c=__cf;c.setWave(wave);c.craft.scraps=costs[0];c.craft.powerCells=costs[1];c.testSetOffers(['r_turret']);const before={s:c.craft.scraps,p:c.craft.powerCells,n:c.turretInfo().length};c.buyUpgrade(0);return {before,after:{s:c.craft.scraps,p:c.craft.powerCells,n:c.turretInfo().length},toast:window.__cp4toast?window.__cp4toast():null};},[wave,costs]);
try{
 await T.boot();await fresh();
 // ── 1. availability by wave and count ───────────────────────────────────────────────────────────────────
 const avail=[];
 for(const [n,waves] of [[0,[9,10]],[1,[17,18]],[2,[29,30]]]){
  await fresh();await turrets(n);
  for(const w of waves){await page.evaluate(w=>__cf.setWave(w),w);avail.push({count:n,wave:w,buyable:await page.evaluate(()=>__cf.buyableIds().includes('r_turret')),nextUnlock:await page.evaluate(()=>__cf.nextUnlockWave())});}
 }
 T.rec('availability',{avail},r=>{const m=Object.fromEntries(r.avail.map(x=>[x.count+'@'+x.wave,x.buyable]));assert.deepEqual(m,{'0@9':false,'0@10':true,'1@17':false,'1@18':true,'2@29':false,'2@30':true});});
 // ── 2. blocked purchases with enough resources and a stale card: nothing charged, nothing built ─────────────
 const blocked=[];
 for(const [n,w] of [[0,9],[1,17],[2,29]]){await fresh();await turrets(n);blocked.push({count:n,wave:w,...await tryBuy(w,[500,50])});}
 T.rec('blocked-before-wave',{blocked},r=>{for(const b of r.blocked){assert.deepEqual(b.after,b.before,'Locked at wave '+b.wave+' with '+b.before.n+' turrets: no deduction, no turret');assert.match(b.toast||'',/locked until wave/i);}});
 // ── 3. exact prices at the gates; each missing resource alone fails without a charge ────────────────────────
 const buys=[];
 for(const [n,w,need] of [[0,10,[24,0]],[1,18,[50,3]],[2,30,[80,5]]]){
  await fresh();await turrets(n);
  const noScrap=await tryBuy(w,[need[0]-1,50]);
  const noCell=need[1]?await tryBuy(w,[500,need[1]-1]):null;
  const ok=await tryBuy(w,need);
  buys.push({count:n,wave:w,need,noScrap,noCell,ok});
 }
 T.rec('prices',{buys},r=>{for(const b of r.buys){assert.deepEqual(b.noScrap.after,b.noScrap.before,'Short of scrap: nothing charged');if(b.noCell)assert.deepEqual(b.noCell.after,b.noCell.before,'Short of cells: nothing charged');assert.deepEqual(b.ok.after,{s:0,p:0,n:b.count+1},'Exact charge '+b.need);}});
 // ── 4. featured card only while the next turret is eligible; a locked slot returns to the normal draw ───────
 const feat=[];
 for(const [n,w] of [[0,10],[1,15],[1,18],[2,25],[2,30],[3,40],[0,9]]){await fresh();await turrets(n);feat.push(await featured(w,n));}
 T.rec('featured-card',{feat},r=>{
  const m=Object.fromEntries(r.feat.map(f=>[f.n+'@'+f.wave,f]));
  for(const k of ['0@10','1@18','2@30'])assert.equal(m[k].hits,m[k].total,k+' featured every intermission');
  for(const k of ['1@15','2@25','3@40','0@9'])assert.equal(m[k].hits,0,k+' not offered while locked/maxed');
  for(const f of r.feat)assert(f.sizes.every(x=>x===3),'Still three real cards at wave '+f.wave+': '+f.sizes);
 });
 // ── 5. Save/Continue at 17, 18, 29, 30 and a stale card carried in a save ───────────────────────────────────
 const conts=[];
 for(const [n,w] of [[1,17],[1,18],[2,29],[2,30]]){
  await fresh();await turrets(n);
  await page.evaluate(w=>{__cf.setWave(w);__cf.saveEndless();},w);
  // hand-craft a stale card into the save (what an older build / edited save could carry)
  await page.evaluate(()=>{const s=JSON.parse(localStorage.cf_endless_v1);s.offers=['r_turret','r_arcchain','r_dmg'];localStorage.cf_endless_v1=JSON.stringify(s);});
  await page.evaluate(()=>__cf.continueEndless());await page.evaluate(()=>{__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
  conts.push({count:n,wave:w,restored:await page.evaluate(()=>({turrets:__cf.turretInfo().length,wave:__cf.endless.wave,offers:__cf.offers.map(s=>s.split(':')[0]),buyable:__cf.buyableIds().includes('r_turret')}))});
 }
 T.rec('continue-gates',{conts},r=>{for(const c of r.conts){assert.equal(c.restored.turrets,c.count);assert.equal(c.restored.wave,c.wave);const open=(c.count===1&&c.wave>=18)||(c.count===2&&c.wave>=30);assert.equal(c.restored.buyable,open,JSON.stringify(c));if(!open)assert(!c.restored.offers.includes('r_turret'),'Stale turret card dropped on Continue at '+c.wave);}});
 // ── 6. Retry / shop reopening / no fourth turret ─────────────────────────────────────────────────────────
 await fresh();await turrets(3);
 const fourth=await tryBuy(60,[999,99]);
 await page.evaluate(()=>{__cf.restartEndless();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);});
 const afterRetry=await page.evaluate(()=>({turrets:__cf.turretInfo().length,wave:__cf.endless.wave,buyable:__cf.buyableIds().includes('r_turret')}));
 await page.evaluate(()=>__cf.setWave(10));const priceRetry=await page.evaluate(()=>{const c=__cf;c.openUpgrades();return c.shopInfo().offers.find(o=>o.id==='r_turret')?.costText||null;});
 T.rec('fourth-and-retry',{fourth,afterRetry,priceRetry},r=>{assert.deepEqual(r.fourth.after,r.fourth.before,'No fourth turret, nothing charged');assert.equal(r.afterRetry.turrets,0);assert.equal(r.priceRetry,'24 SCRAP','Retry restarts at the first price');});
 // terminal text + stills at the three gates
 await fresh();await turrets(1);await res(100,10);await page.evaluate(()=>{__cf.setWave(15);__cf.openUpgrades();__cf.pause(false);});await page.waitForTimeout(400);await shot('terminal-wave15-next-turret-wave18');
 await page.evaluate(()=>{__cf.setWave(18);__cf.openUpgrades();});await page.waitForTimeout(300);await shot('terminal-wave18-second-turret-eligible');
 await page.evaluate(()=>{__cf.pause(true);});
 // ── 7. the wave-gated upgrade table: everything purchasable per wave, schedule and prices (evidence) ───────────
 await fresh({player:{slot1:'arc',slot2:'plasma'}});
 const table=await page.evaluate(()=>__cf.upgradeTable());
 const byWave={};
 for(const w of [1,5,9,10,15,18,20,25,30,34,40]){byWave[w]=await page.evaluate(w=>{__cf.setWave(w);return __cf.buyableIds();},w);}
 writeFileSync(resolve(T.out,'upgrade-table.json'),JSON.stringify({table,byWave},null,1));
 T.rec('wave-gated-upgrades',{byWave:Object.fromEntries(Object.entries(byWave).map(([w,ids])=>[w,ids.length]))},r=>{
  const gated=table.filter(u=>u.waves&&u.id!=='r_turret');
  for(const u of gated){assert(u.waves.every((w,i)=>i===0||w>u.waves[i-1]),u.id+' tiers strictly later');}
  // each R3 weapon/ESG/turret entry is unavailable before its first wave and available at it (given the loadout / a turret)
  for(const [id,w] of [['r_pellet',15],['r_arcchain',16],['r_arcrange',17],['r_pxblast',17],['r_esgblast',15],['r_esgdur',19]]){const first=table.find(u=>u.id===id).waves[0];assert.equal(first,w,id);}
  assert(r.byWave['10']>=r.byWave['5'],'More choices arrive with waves');
 });
 // per-entry boundary check: buyable exactly from its wave
 const edges=[];
 for(const u of table.filter(u=>u.waves&&!['r_turret','r_pellet'].includes(u.id)&&!u.requiresTurret)){
  const first=u.waves[0];
  const row=await page.evaluate(([id,first])=>{const c=__cf;c.setWave(first-1);const a=c.buyableIds().includes(id);c.setWave(first);const b=c.buyableIds().includes(id);return {id,before:a,at:b};},[u.id,first]);edges.push({...row,first});
 }
 T.rec('upgrade-wave-edges',{edges},r=>{for(const e of r.edges){if(e.id==='r_scmag')continue;assert.equal(e.before,false,e.id+' locked at wave '+(e.first-1));assert.equal(e.at,true,e.id+' open at wave '+e.first);}});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
