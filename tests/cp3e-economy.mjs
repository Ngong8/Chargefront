// Updated CP3-C ledger with CP3-D RNG/eligibility and CP3-R initial reserves.
// Estimates collection/accuracy/medical demand; unfunded reloads are debt, not wins.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {simulate,scenarios} from './helpers/endless-economy-model.mjs';
const out=resolve(process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp3/e/economy-model');
assert(!existsSync(out));mkdirSync(out,{recursive:true});
const html=readFileSync('chargefront.html','utf8'),source=readFileSync('src/progression.js','utf8');
const runs=[];
for(const scenario of scenarios)for(let seed=430012;seed<430028;seed++){
 const row=simulate(html,source,seed,scenario,40,{current:true});
 assert(row.rows.length===40);assert(Number.isFinite(row.final.scrap));
 if(scenario.id==='efficient-scavenger')assert(row.rows.every(r=>r.mutator!=='storm'));
 runs.push(row);
}
const mean=(rows,f)=>rows.reduce((a,r)=>a+f(r),0)/rows.length;
const summary=scenarios.map(s=>{const rows=runs.filter(r=>r.scenario===s.id);return {scenario:s.id,scrap:mean(rows,r=>r.final.scrap),cells:mean(rows,r=>r.final.cells),unfundedReloads:mean(rows,r=>r.sum.unfundedReloads),shortfallScrap:mean(rows,r=>r.sum.shortfallScrap),generatedScrap:mean(rows,r=>r.sum.generated.scrap||0),collectedScrap:mean(rows,r=>r.sum.collected.scrap||0),bankScrap:mean(rows,r=>r.sum.bankScrap)};});
writeFileSync(resolve(out,'ledger.json'),JSON.stringify({scope:'Counterfactual ledger, not a survival playthrough',options:{directorVersion:2,playerReserve:6,squadReserve:3,seededStreams:true},summary,runs},null,2));
console.log('PASS 3200 modeled CP3-D/R wave ledgers',JSON.stringify(summary));
