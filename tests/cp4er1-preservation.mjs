// Candidate-only exact reversal: old RC manifest/gates remain untouched.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {candidateView,hashes,norm,boundary} from './helpers/cp4er1-source.mjs';
const files=hashes(),old=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json')).files;
assert.deepEqual(Object.keys(files).sort(),Object.keys(old).sort(),'No added/missing product source');
for(const p of Object.keys(files).filter(p=>p!=='chargefront.html'))assert.equal(files[p],old[p],p+' unchanged from RC');
const v=candidateView();
try{
 const r=spawnSync(process.execPath,['tests/m43-integrated-preservation.mjs'],{cwd:v.dir,env:v.env,encoding:'utf8',maxBuffer:1<<26});
 process.stdout.write(r.stdout+r.stderr);assert.equal(r.status,0,'Original six-section integrated gate on exact-reverted RC');
}finally{v.cleanup();}
// Preserve audio/rendering, stats, Director and economy by exact reversal of the enumerated R1 edits.
const h=norm(readFileSync('chargefront.html','utf8')),base=norm(execFileSync('git',['show',boundary.parent+':chargefront.html'],{encoding:'utf8',maxBuffer:1<<27}));
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Nonempty protected region '+a);return s.slice(i,j);};
for(const [a,b] of [['const ENEMY_STATS =','/* Kamikaze runner tuning'],['const RELAY_SPAWN_LANES =','function findEndlessSpawnPoint'],['function updateRelays(dt)','function scatterHorde()'],['const SFX_MAX_ACTIVE =','/* distance-based volume']]){
 assert.equal(region(h,a,b),region(base,a,b),'Protected region '+a);
}
const file='tests/fixtures/m43/cp4er1-candidate-manifest.json';
if(process.argv.includes('--write-candidate'))writeFileSync(file,JSON.stringify({parent:boundary.parent,note:'R1 candidate for manual review; CP4-E RC manifest is preserved.',files},null,1)+'\n');
else assert.deepEqual(files,JSON.parse(readFileSync(file)).files,'Reviewed R1 candidate source hashes');
console.log('PASS R1 exact boundary, all 18 source modules unchanged, original RC gates, candidate manifest');
