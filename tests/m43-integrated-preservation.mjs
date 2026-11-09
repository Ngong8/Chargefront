// Milestone 4.3 integrated source-preservation test (CP4-E).
//
// Why this exists: the CP4-B, CP4-B-P, CP4-C and CP4-D source gates each compared chargefront.html with the
// previous checkpoint's snapshot. After a *later* checkpoint legitimately changes the file, an earlier gate
// can only pass on a source with the later changes reverted, so run directly against the final integrated
// source they fail by design. This test states the whole authorized change set once and proves it:
//
//  1. Source inventory  : every tracked src module is byte-identical to the baseline commit; the only new
//                         modules are the four authorized ones (no other file may appear in src/).
//  2. HTML change set   : the CP4-D boundary test (which reverts the reviewed CP4-D regions, then re-runs the
//                         CP4-C gate, which re-runs the CP4-B-P gate, which re-runs the CP4-B gate against the
//                         baseline commit) must pass. Together they prove  final = baseline + exactly the
//                         reviewed CP4-B / CP4-B-P / CP4-C / CP4-D regions, and nothing else.
//  3. Layer anchoring   : each intermediate snapshot used by that chain equals the source that the preceding
//                         checkpoint's own final browser receipts were recorded against.
//  4. CP4-D module edit : src/squad-formation.js differs from its pre-CP4-D snapshot by exactly the two
//                         reviewed lines.
//  5. CP3-E audio       : the audio admission / playback code is byte-identical to the baseline commit, and the
//                         behavioural audio assertions run directly on the FINAL source (their historical
//                         whole-file equality line is replaced by 2, not removed).
//  6. Release manifest  : final LF-normalized hashes equal tests/fixtures/m43/cp4e-source-manifest.json.
//                         A mismatch with sections 1-5 passing means "authorized layers intact but the source
//                         moved since the release candidate": re-review, then regenerate with --write-manifest.
//
//   node tests/m43-integrated-preservation.mjs [--write-manifest]
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createView,srcModules} from './helpers/m43-line-ending-view.mjs';
const BASELINE='a8ec528e45f813223972b2f1836e6564424c96f1';
const AUTHORIZED_NEW_MODULES=['src/render-visibility.js','src/squad-formation.js','src/squad-navigation.js','src/squad-support.js'];
const MANIFEST='tests/fixtures/m43/cp4e-source-manifest.json';
const E='_playtest/m43/cp4/';
const norm=s=>s.replaceAll('\r\n','\n'),sha=s=>createHash('sha256').update(s).digest('hex');
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1<<28});
const results=[];const pass=(name,detail='')=>{results.push(name);console.log('PASS '+name+(detail?' — '+detail:''));};

// 1 ── source inventory ────────────────────────────────────────────────────────────────────────────────────
const tracked=git('ls-tree','-r','--name-only',BASELINE,'src').trim().split('\n');
for(const path of tracked)assert.equal(norm(readFileSync(path,'utf8')),norm(git('show',BASELINE+':'+path)),path+' (tracked at the baseline) must be byte-identical');
const expectedSet=[...tracked,...AUTHORIZED_NEW_MODULES].sort(),actualSet=srcModules();
assert.deepEqual(actualSet,expectedSet,'src/ contains exactly the baseline modules plus the four authorized new modules');
pass('source inventory',tracked.length+' baseline modules unchanged; new modules = '+AUTHORIZED_NEW_MODULES.map(p=>p.slice(4)).join(', '));

// 2 ── HTML change set via the nested boundary chain ────────────────────────────────────────────────────────
// The chain's gates pin raw-byte hashes of src modules recorded from the original working copy (mixed line endings).
// In that working copy they run unmodified ('native'); in any other checkout the temporary view falls back to LF-normalized
// pins (see tests/helpers/m43-line-ending-view.mjs) so line endings alone cannot fail it.
const view=createView();
try{
 const chain=spawnSync(process.execPath,['tests/squad-support-preservation.mjs'],{cwd:view.dir,encoding:'utf8',maxBuffer:1<<26,env:view.env});
 if(chain.status!==0)process.stdout.write(chain.stdout+chain.stderr);
 assert.equal(chain.status,0,'CP4-D -> CP4-C -> CP4-B-P -> CP4-B boundary chain must pass');
 for(const marker of ['PASS exact CP4-B source boundary','PASS CP4-B-P boundary','PASS CP4-C boundary','PASS CP4-D boundary','PASS CP4-D preservation'])
  assert(chain.stdout.includes(marker),'chain did not report: '+marker);
}finally{view.cleanup();}
pass('HTML change set','final chargefront.html = baseline + reviewed CP4-B/B-P/C/D regions only (chain of 4 exact-revert gates; gate mode: '+view.mode+(view.mode==='native'?' = gates unmodified':' = raw-hash pins replaced by LF-normalized pins in temporary copies, because this checkout cannot reproduce the recorded raw bytes')+')');

// 3 ── layer anchoring: each intermediate snapshot is what the previous checkpoint's receipts validated ───────
const receipt=p=>JSON.parse(readFileSync(E+p,'utf8')).sourceHashes;
// RC portability: these four receipt inputs were recorded with uniform CRLF. Reconstruct
// those exact receipt-time bytes from either checkout style; keep the original hash pins.
// The boundary chain and release manifest independently pin LF-normalized source content.
const snapHtml=p=>sha(norm(readFileSync(E+p,'utf8')).replaceAll('\n','\r\n'));
const cFinal=receipt('c-20261109/facility-repeat/edge-after-1/report.json'),bpFinal=receipt('b-p-20261108/final/bench/r1-edge-candidate-endless/report.json'),b4Final=receipt('b-r-20261108/followup/edge-endless-native/report.json');
assert.equal(snapHtml('d-20261109/prepatch/chargefront.html'),cFinal.html,'CP4-D pre-change HTML == CP4-C final receipt source');
assert.equal(snapHtml('d-20261109/prepatch/squad-formation.js'),cFinal.formation,'CP4-D pre-change formation module == CP4-C final receipt source');
assert.equal(snapHtml('c-20261109/prepatch/chargefront.html'),bpFinal.html,'CP4-C pre-change HTML == CP4-B-P final receipt source');
assert.equal(snapHtml('b-p-20261108/prepatch/chargefront.html'),b4Final.html,'CP4-B-P pre-change HTML == CP4-B/B-R final receipt source');
pass('layer anchoring','CP4-D/C/B-P pre-change snapshots equal the sources of the preceding checkpoint receipts');

// 4 ── CP4-D authorized edit of src/squad-formation.js ────────────────────────────────────────────────────────
const pre=norm(readFileSync(E+'d-20261109/prepatch/squad-formation.js','utf8')).split('\n'),cur=norm(readFileSync('src/squad-formation.js','utf8')).split('\n');
const removed=pre.filter(l=>!cur.includes(l)),added=cur.filter(l=>!pre.includes(l));
assert.equal(cur.length-pre.length,1,'exactly one net added line');
assert.deepEqual(removed.map(s=>s.trim()),['if (los(p)) return p;'],'one pre-existing line replaced');
assert.deepEqual(added.map(s=>s.trim()),['if (los(p)) { p.clear = true; return p; }','if (firstValid) firstValid.clear = false;'],'the two reviewed lines');
pass('CP4-D squad-formation.js','two-line fire-lane `clear` flag change only ('+removed.length+' line replaced, '+added.length+' added)');

// 5 ── CP3-E audio ───────────────────────────────────────────────────────────────────────────────────────────
const base=norm(git('show',BASELINE+':chargefront.html')),final=norm(readFileSync('chargefront.html','utf8'));
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'audio region '+a);return s.slice(i,j);};
for(const [a,b] of [['const SFX_MAX_ACTIVE =','/* distance-based volume'],['function playFileSfxAudio(','function playFileSfx('],['function playSnd(','function playFileSfx(']])
 assert.equal(region(final,a,b),region(base,a,b),'audio region unchanged: '+a);
for(const [file,gateLine] of [['cp3ea-state.mjs','assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));'],['cp3ea2-state.mjs','assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));']]){
 let code=readFileSync('tests/'+file,'utf8');assert(code.includes(gateLine),'historical gate line still present in '+file);
 code=code.replace("from './helpers/","from './tests/helpers/").replace(gateLine,'// Whole-source equality for CP3-E is proven by sections 1-2 and the audio-region equality above.');
 const r=spawnSync(process.execPath,['--input-type=module','-'],{input:code,encoding:'utf8'});
 if(r.status!==0)process.stdout.write(r.stdout+r.stderr);
 assert.equal(r.status,0,'behavioural audio assertions of '+file+' on the final source');
}
pass('CP3-E audio','audio admission/playback regions byte-identical to the baseline; behavioural assertions of cp3ea-state and cp3ea2-state pass on the final source');

// 6 ── release-candidate manifest ────────────────────────────────────────────────────────────────────────────
const files=['chargefront.html',...srcModules()],current=Object.fromEntries(files.map(p=>[p,sha(norm(readFileSync(p,'utf8')))]));
if(process.argv.includes('--write-manifest')){
 writeFileSync(MANIFEST,JSON.stringify({baseline:BASELINE,note:'LF-normalized sha256 of the CP4-E release-candidate source. Regenerate with tests/m43-integrated-preservation.mjs --write-manifest only after re-reviewing a source change.',files:current},null,1)+'\n');
 console.log('manifest written: '+MANIFEST);
}else{
 assert(existsSync(MANIFEST),'manifest missing: run with --write-manifest');
 const want=JSON.parse(readFileSync(MANIFEST,'utf8')).files;
 const diff=[...new Set([...Object.keys(want),...Object.keys(current)])].filter(p=>want[p]!==current[p]);
 assert.deepEqual(diff,[],'source differs from the CP4-E release-candidate manifest (authorized layers above are intact; re-review and regenerate the manifest): '+diff.join(', '));
 pass('release manifest',files.length+' files match the CP4-E manifest');
}
console.log('PASS M4.3 integrated preservation ('+results.length+' sections)');
