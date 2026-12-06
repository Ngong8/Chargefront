// CP4-E-R3-R affordability and shop availability measurements through the real shop/bank/refresh code (the CP3-E ledger model).
// Compares the preserved R3 candidate (turrets 24 / 34+2 / 46+3, no wave gates on the R3 entries) with R3-R. Read-only; writes JSON.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {simulate,scenarios,economyContext} from './helpers/endless-economy-model.mjs';
const out=resolve(process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp4/e-r3-r-20261113/economy');mkdirSync(out,{recursive:true});
const progression=readFileSync('src/progression.js','utf8');
const builds={r3:readFileSync('_playtest/m43/cp4/e-r3-r-20261113/r3-candidate-snapshot/chargefront.html','utf8'),r3r:readFileSync('chargefront.html','utf8')};
const seeds=[...Array(16).keys()].map(i=>430012+i),waves=[10,18,25,30,40];
const result={};
for(const [name,html] of Object.entries(builds)){
 const per={};const turretWave=[[],[],[]],bought={},stockAt={};for(const w of waves)stockAt[w]={scrap:[],cells:[]};
 let finals=[];
 for(const scenario of scenarios)for(const seed of seeds){
  const first=[null,null,null],spent={s:0,p:0};
  const r=simulate(html,progression,seed,scenario,40,{current:true,observe:(row,m)=>{const n=m.run.upgradeStacks.r_turret||0;for(let i=0;i<n;i++)if(first[i]===null)first[i]=row.wave;
   if(stockAt[row.wave]){stockAt[row.wave].scrap.push(row.inventory.scrap);stockAt[row.wave].cells.push(row.inventory.cells);}
   for(const [id,c] of Object.entries(m.run.upgradeStacks))bought[id]=(bought[id]||0)+(row.wave===40?c:0);}});
  first.forEach((w,i)=>{if(w!==null)turretWave[i].push(w);});finals.push({scrap:r.final.scrap,cells:r.final.cells});
 }
 const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1):null,med=a=>a.length?[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)]:null;
 const runsN=scenarios.length*seeds.length;
 result[name]={runs:runsN,turret:{reachedPct:turretWave.map(a=>+(a.length/runsN*100).toFixed(0)),medianWave:turretWave.map(med),p10p90:turretWave.map(a=>a.length?[[...a].sort((x,y)=>x-y)[Math.floor(a.length*.1)],[...a].sort((x,y)=>x-y)[Math.floor(a.length*.9)]]:null)},
  unspentStock:Object.fromEntries(waves.map(w=>[w,{scrap:avg(stockAt[w].scrap),cells:avg(stockAt[w].cells)}])),final:{scrap:avg(finals.map(f=>f.scrap)),cells:avg(finals.map(f=>f.cells))}};
}
// shop availability: purchasable entries per wave for representative loadouts (real upgradeBuyable)
const html=builds.r3r,avail={};
for(const [label,player] of [['rifle+scatter',{slot1:'rifle',slot2:'scatter'}],['arc+plasma',{slot1:'arc',slot2:'plasma'}]]){
 avail[label]={};
 for(const w of [1,5,8,10,15,18,20,25,30,34,40]){
  const ctx=economyContext(html,progression,430012,{player},{current:true});ctx.m.run.wave=w;
  ctx.c.endlessTurrets.length=0;
  const ids=ctx.m.upgrades.filter(u=>ctx.c.upgradeBuyable(u)).map(u=>u.id);avail[label][w]={count:ids.length,weaponOrTurret:ids.filter(id=>/^r_(scmag|arcmag|pxmag|pellet|arc|px|esg|tdmg|trate|trange|turret|gren)/.test(id)).length,ids};
 }
}
result.shopAvailability=avail;
writeFileSync(resolve(out,'economy.json'),JSON.stringify(result,null,1));
console.log(JSON.stringify({r3:result.r3,r3r:result.r3r}));
console.log('PASS CP4-E-R3-R economy measurements');
