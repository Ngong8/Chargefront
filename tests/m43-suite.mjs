// Milestone 4.3 integrated Node suite (CP4-E). Runs every standalone Node test against the FINAL integrated
// source and classifies each result honestly:
//   DIRECT PASS    — the test passes unmodified.
//   SUPERSEDED     — a historical whole-source gate that compares chargefront.html with an older checkpoint's
//                    snapshot. After a later checkpoint changed the file it fails by design. It is still RUN: the
//                    failure must occur exactly at the documented gate statement (so every assertion before it
//                    passed) and the superseding test (tests/m43-integrated-preservation.mjs) must pass.
//                    A superseded test that fails anywhere else, or passes, is reported as such.
//   NOT STANDALONE — helper libraries / browser sub-modules that are exercised by the browser runners.
// Browser (Edge/Firefox) tests are not run here. Every tests/*.mjs file must be classified (guards against
// silently skipped tests).
//   node tests/m43-suite.mjs [--out=DIR]
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createView} from './helpers/m43-line-ending-view.mjs';
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
const SUPERSEDING='tests/m43-integrated-preservation.mjs';
const DIRECT=['campaign-terrain-state','combat-state','cp2r-state','cp3ea4-state','endless-director-state','endless-economy-state','endless-replayability-state','endless-terrain-state',
 'enemy-tactics-state','environment-placement-state','objective-hud-state','progression-state','relay-routing-state','results-state','squad-formation-state','squad-navigation-correction-state',
 'squad-navigation-state','squad-support-state','squad-support-preservation','m43-integrated-preservation','cp3e-economy'];
const SUPERSEDED=[
 {id:'cp3ea-state',gate:"assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));",why:'CP3-E whole-source equality against the pre-CP3-E snapshot; CP4-B..D changed other regions'},
 {id:'cp3ea2-state',gate:"assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));",why:'CP3-E-A2 whole-source equality against the pre-A2 snapshot; CP4-B..D changed other regions'},
 {id:'squad-navigation-preservation',gate:"assert.equal(current,old,'Only the reviewed navigation integration regions may differ');",why:'CP4-B boundary: baseline + navigation regions only; CP4-B-P/C/D added further reviewed regions'},
 {id:'render-performance-preservation',gate:"assert.equal(sha(stripped),sha(prepatch),'Only the reviewed CP4-B-P rendering regions may differ from the pre-change candidate');",why:'CP4-B-P boundary: pre-B-P candidate + rendering regions only; CP4-C/D added further reviewed regions'},
 {id:'squad-formation-preservation',gate:"replaceExact('        member.squadNav = null; member.arb = squadArbiter.create(); member.tacticalElapsed = 0; member.pursuitFrom = null;\\n'",why:'CP4-C boundary reverts a line that CP4-D extended (fireMem); CP4-D test re-runs this gate on the CP4-D-reverted source'},
 {id:'squad-navigation-audio',gate:'assert.equal(preserved.status,0,preserved.stderr);',why:'CP4-B audio wrapper ends by running the CP4-B whole-source gate (superseded above); its audio assertions run directly in the integrated test'},
];
const NOT_STANDALONE=['cp3e-evidence','cp3e-run','m40-regressions','m41-summary','render-performance-run','squad-navigation-corrections-run','squad-navigation-run','m43-suite','menu-helpers','cp3ea2-analyze','squad-formation-checks','squad-support-checks','squad-support-ammo','squad-support-browser','squad-support-combat','squad-support-endless','squad-support-perf','squad-support-select'];
const BROWSER=/PLAYWRIGHT_PACKAGE|playwright|openSession|chromium|firefox\.launch|\blaunch\(/;
const all=readdirSync('tests').filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)).sort();
const known=new Set([...DIRECT,...SUPERSEDED.map(s=>s.id),...NOT_STANDALONE]);
const unclassified=all.filter(f=>!known.has(f)&&!BROWSER.test(readFileSync('tests/'+f+'.mjs','utf8')));
const rows=[];
// Gates that pin raw-byte hashes of src modules run in a line-ending-matched temporary view (see the helper), so the
// result does not depend on the checkout's core.autocrlf. All other tests run in the repository itself.
const view=createView(),SENSITIVE=new Set(['squad-support-preservation',...SUPERSEDED.map(s=>s.id)]);
const run=(id,env={})=>{const t=Date.now(),inView=SENSITIVE.has(id),r=spawnSync(process.execPath,['tests/'+id+'.mjs'],{encoding:'utf8',maxBuffer:1<<26,cwd:inView?view.dir:undefined,env:inView?{...view.env,...env}:{...process.env,...env}});return {status:r.status,text:(r.stdout||'')+(r.stderr||''),seconds:+((Date.now()-t)/1000).toFixed(1)};};
const tmp=out?resolve(out,'cp3e-economy-artifacts'):null;
for(const id of DIRECT){
 const env=id==='cp3e-economy'?{CF_ARTIFACT_DIR:tmp?tmp:resolve('_playtest/m43/cp4/e-20261109/suite-'+Date.now())}:{};
 const r=run(id,env);rows.push({id,class:'DIRECT',ok:r.status===0,result:r.status===0?'DIRECT PASS':'FAIL (exit '+r.status+')',seconds:r.seconds,last:r.text.trim().split('\n').slice(-1)[0].slice(0,200)});
}
const superRow=rows.find(r=>r.id==='m43-integrated-preservation');
for(const s of SUPERSEDED){
 const file=readFileSync('tests/'+s.id+'.mjs','utf8'),idx=file.indexOf(s.gate);
 if(idx<0){rows.push({id:s.id,class:'SUPERSEDED',ok:false,result:'FAIL (documented gate statement no longer found in the test)',why:s.why});continue;}
 const line=file.slice(0,idx).split('\n').length,r=run(s.id);
 let ok,result;
 if(r.status===0){ok=true;result='DIRECT PASS (supersession no longer needed)';}
 else{const atGate=new RegExp(s.id+'\\.mjs:'+line+':').test(r.text);
  ok=atGate&&!!superRow?.ok;result=atGate?(superRow?.ok?'SUPERSEDED — fails only at its documented whole-source gate (line '+line+'); superseded by '+SUPERSEDING:'FAIL (superseding test did not pass)'):'FAIL (unexpected failure location; expected line '+line+')';}
 rows.push({id:s.id,class:'SUPERSEDED',ok,result,gateLine:line,why:s.why,seconds:r.seconds,tail:ok?undefined:r.text.slice(0,400)});
}
for(const id of NOT_STANDALONE)rows.push({id,class:'NOT STANDALONE',ok:true,result:'not run directly (helper/sub-module of a browser runner)'});
if(unclassified.length)rows.push({id:unclassified.join(', '),class:'UNCLASSIFIED',ok:false,result:'FAIL (Node test not classified in tests/m43-suite.mjs)'});
const allOk=rows.every(r=>r.ok);
for(const r of rows)console.log((r.ok?'ok   ':'FAIL ')+r.class.padEnd(14)+r.id.padEnd(36)+r.result);
const summary={direct:rows.filter(r=>r.class==='DIRECT'&&r.ok).length,directTotal:DIRECT.length,superseded:rows.filter(r=>r.class==='SUPERSEDED'&&r.ok&&r.result.startsWith('SUPERSEDED')).length,supersededTotal:SUPERSEDED.length,allOk};
console.log(JSON.stringify(summary));
if(out){mkdirSync(resolve(out),{recursive:true});writeFileSync(resolve(out,'results.json'),JSON.stringify({summary,rows},null,1));}
view.cleanup();
process.exit(allOk?0:1);
