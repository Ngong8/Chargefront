import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {simulate,scenarios} from './helpers/endless-economy-model.mjs';
const root='_playtest/m43/cp4/h-20261115',html=readFileSync('chargefront.html','utf8');
const variants={before:readFileSync(root+'/baseline/progression.js','utf8'),after:readFileSync('src/progression.js','utf8')},result={};
for(const [name,progression] of Object.entries(variants)){
 const runs=[];for(const scenario of scenarios)for(let i=0;i<16;i++){
  const r=simulate(html,progression,430012+i,scenario,40,{current:true});
  runs.push({scenario:scenario.id,seed:r.seed,shortfall:r.sum.shortfallScrap,generated:r.sum.generated,bank:r.sum.bankScrap,final:r.final,stock:[6,12,20,30,40].map(w=>({wave:w,...r.rows[w-1].inventory}))});
 }
 const mean=fn=>runs.reduce((s,r)=>s+fn(r),0)/runs.length;
 result[name]={runs,meanGeneratedScrap:mean(r=>r.generated.scrap),meanShortfall:mean(r=>r.shortfall),meanBankScrap:mean(r=>r.bank),meanFinalScrap:mean(r=>r.final.scrap)};
}
assert(result.after.meanGeneratedScrap<result.before.meanGeneratedScrap);
assert(result.after.meanFinalScrap<result.before.meanFinalScrap*1.05);
writeFileSync(root+'/economy-ledger.json',JSON.stringify(result,null,2));
console.log('PASS 80 paired 40-wave economy ledgers',JSON.stringify(Object.fromEntries(Object.entries(result).map(([k,{runs,...v}])=>[k,v]))));
