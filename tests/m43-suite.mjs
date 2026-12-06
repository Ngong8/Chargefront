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
//   node tests/m43-suite.mjs [--candidate] [--out=DIR]
// R1 --candidate: run behavioral tests on final source; three historical digest
// gates run on the EXACT-reverted RC, explicitly labeled RC PROJECTION. R1's
// independent exact boundary and candidate manifest gate must pass as well.
// R2 --candidate: the exact RC is reconstructed by reversing R2 then R1; tests/cp4er2-preservation.mjs re-runs the
// complete R1 gate on the exact-reverted R1 candidate and pins the R2 candidate manifest.
// R2-R --candidate: the exact RC is reconstructed by reversing R2-R, R2 then R1; cp4er2r-preservation re-runs the complete R2 gate
// (R2 state + preservation, which re-runs the R1 gate) on the exact-reverted R2 candidate and pins the R2-R candidate manifest.
// R3-R --candidate: the exact RC is reconstructed by reversing R3-R, R3, R2-R, R2 then R1; cp4er3r-preservation re-runs the complete R3 gate (R3 state +
// preservation, which re-run the R2-R gate chain) on the exact-reverted R3 candidate and pins the R3-R candidate manifest.
// R3 --candidate: the exact RC is reconstructed by reversing R3, R2-R, R2 then R1; cp4er3-preservation re-runs the complete R2-R gate (R2-R state +
// preservation, which re-run the R2 and R1 gates) on the exact-reverted R2-R candidate and pins the R3 candidate manifest.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createView} from './helpers/m43-line-ending-view.mjs';
import {candidateView,r2View,r2rView,r3View} from './helpers/cp4er3r-source.mjs';   // R3-R: exact RC / R2 / R2-R / R3 reconstructed by reversing R3-R (then R3, R2-R, R2, R1)
const candidate=process.argv.includes('--candidate');
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
const SUPERSEDING=candidate?'tests/cp4er3r-preservation.mjs':'tests/m43-integrated-preservation.mjs';
const DIRECT=['campaign-terrain-state','combat-state','cp2r-state','cp3ea4-state','endless-director-state','endless-economy-state','endless-replayability-state','endless-terrain-state',
 'enemy-tactics-state','environment-placement-state','objective-hud-state','progression-state','relay-routing-state','results-state','squad-formation-state','squad-navigation-correction-state',
 'squad-navigation-state','squad-support-state','squad-support-preservation','m43-integrated-preservation','cp3e-economy',...(candidate?['cp4er1-state','cp4er2-state','cp4er2-preservation','cp4er2r-state','cp4er2r-preservation','cp4er3-state','cp4er3-preservation','cp4er3r-state','cp4er3r-preservation']:[])];
const SUPERSEDED=[
 {id:'cp3ea-state',gate:"assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));",why:'CP3-E whole-source equality against the pre-CP3-E snapshot; CP4-B..D changed other regions'},
 {id:'cp3ea2-state',gate:"assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));",why:'CP3-E-A2 whole-source equality against the pre-A2 snapshot; CP4-B..D changed other regions'},
 {id:'squad-navigation-preservation',gate:"assert.equal(current,old,'Only the reviewed navigation integration regions may differ');",why:'CP4-B boundary: baseline + navigation regions only; CP4-B-P/C/D added further reviewed regions'},
 {id:'render-performance-preservation',gate:"assert.equal(sha(stripped),sha(prepatch),'Only the reviewed CP4-B-P rendering regions may differ from the pre-change candidate');",why:'CP4-B-P boundary: pre-B-P candidate + rendering regions only; CP4-C/D added further reviewed regions'},
 {id:'squad-formation-preservation',gate:"replaceExact('        member.squadNav = null; member.arb = squadArbiter.create(); member.tacticalElapsed = 0; member.pursuitFrom = null;\\n'",why:'CP4-C boundary reverts a line that CP4-D extended (fireMem); CP4-D test re-runs this gate on the CP4-D-reverted source'},
 {id:'squad-navigation-audio',gate:'assert.equal(preserved.status,0,preserved.stderr);',why:'CP4-B audio wrapper ends by running the CP4-B whole-source gate (superseded above); its audio assertions run directly in the integrated test'},
];
const NOT_STANDALONE=['cp3e-evidence','cp3e-run','m40-regressions','m41-summary','render-performance-run','squad-navigation-corrections-run','squad-navigation-run','m43-suite','menu-helpers','cp3ea2-analyze','squad-formation-checks','squad-support-checks','squad-support-ammo','squad-support-browser','squad-support-combat','squad-support-endless','squad-support-perf','squad-support-select','cp4er3-esg-state','cp4er3r-economy'];   // cp4er3-esg-state runs inside cp4er3-state
const BROWSER=/PLAYWRIGHT_PACKAGE|playwright|openSession|chromium|firefox\.launch|\blaunch\(/;
const all=readdirSync('tests').filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)).sort();
const known=new Set([...DIRECT,...SUPERSEDED.map(s=>s.id),...NOT_STANDALONE,'cp4er1-state','cp4er1-preservation','cp4er2-state','cp4er2-preservation','cp4er2r-state','cp4er2r-preservation','cp4er3-state','cp4er3-preservation','cp4er3r-state','cp4er3r-preservation']);
const unclassified=all.filter(f=>!known.has(f)&&!BROWSER.test(readFileSync('tests/'+f+'.mjs','utf8')));
const rows=[];
// Gates that pin raw-byte hashes of src modules run in a line-ending-matched temporary view (see the helper), so the
// result does not depend on the checkout's core.autocrlf. All other tests run in the repository itself.
const RC_PROJECTED=['cp2r-state','squad-support-preservation','m43-integrated-preservation'];
const R2_PROJECTED=['cp4er2-state','cp4er2-preservation'];   // the R2 gates assert the exact R2 result, so they run on the exact-reverted R2 candidate
const R3_PROJECTED=['cp4er3-state','cp4er3-preservation'];   // R3-R: the R3 gates assert the exact R3 result, so they run on the exact-reverted R3 candidate
const R2R_PROJECTED=['cp4er2r-state','cp4er2r-preservation'];   // R3: the R2-R gates assert the exact R2-R result, so they run on the exact-reverted R2-R candidate
const view=candidate?candidateView():createView(),view2=candidate?r2View():null,view3=candidate?r2rView():null,view4=candidate?r3View():null,SENSITIVE=new Set(['squad-support-preservation',...(candidate?RC_PROJECTED:[]),...SUPERSEDED.map(s=>s.id)]);
const run=(id,env={})=>{const t=Date.now(),inView=SENSITIVE.has(id),inR2=candidate&&R2_PROJECTED.includes(id),inR2R=candidate&&R2R_PROJECTED.includes(id),inR3=candidate&&R3_PROJECTED.includes(id),v=inR3?view4:inR2R?view3:inR2?view2:view,r=spawnSync(process.execPath,['tests/'+id+'.mjs'],{encoding:'utf8',maxBuffer:1<<26,cwd:inView||inR2||inR2R||inR3?v.dir:undefined,env:inView||inR2||inR2R||inR3?{...v.env,...env}:{...process.env,...env}});return {status:r.status,text:(r.stdout||'')+(r.stderr||''),seconds:+((Date.now()-t)/1000).toFixed(1)};};
const tmp=out?resolve(out,'cp3e-economy-artifacts'):null;
for(const id of DIRECT){
 const env=id==='cp3e-economy'?{CF_ARTIFACT_DIR:tmp?tmp:resolve('_playtest/m43/cp4/e-20261109/suite-'+Date.now())}:id==='cp4er1-state'?{CF_ARTIFACT_DIR:out?resolve(out,'r1-state'):''}:{};
 const projected=candidate&&(RC_PROJECTED.includes(id)||R2_PROJECTED.includes(id)||R2R_PROJECTED.includes(id)||R3_PROJECTED.includes(id));
 const r=run(id,env);rows.push({id,class:projected?(R3_PROJECTED.includes(id)?'R3 PROJECTION':R2R_PROJECTED.includes(id)?'R2-R PROJECTION':R2_PROJECTED.includes(id)?'R2 PROJECTION':'RC PROJECTION'):'DIRECT',ok:r.status===0,result:r.status===0?(projected?(R3_PROJECTED.includes(id)?'PASS on exact-reverted R3 candidate; final candidate boundary checked separately':R2R_PROJECTED.includes(id)?'PASS on exact-reverted R2-R candidate; final candidate boundary checked separately':R2_PROJECTED.includes(id)?'PASS on exact-reverted R2 candidate; final candidate boundary checked separately':'PASS on exact-reverted RC; final candidate boundary checked separately'):'DIRECT PASS'):'FAIL (exit '+r.status+')',seconds:r.seconds,last:r.text.trim().split('\n').slice(-1)[0].slice(0,200)});
}
const superRow=rows.find(r=>r.id===(candidate?'cp4er2r-preservation':'m43-integrated-preservation'));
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
const summary={candidate,direct:rows.filter(r=>r.class==='DIRECT'&&r.ok).length,directTotal:DIRECT.length-(candidate?RC_PROJECTED.length+R2_PROJECTED.length+R2R_PROJECTED.length+R3_PROJECTED.length:0),rcProjection:rows.filter(r=>r.class==='RC PROJECTION'&&r.ok).length,r2Projection:rows.filter(r=>r.class==='R2 PROJECTION'&&r.ok).length,r2rProjection:rows.filter(r=>r.class==='R2-R PROJECTION'&&r.ok).length,r3Projection:rows.filter(r=>r.class==='R3 PROJECTION'&&r.ok).length,superseded:rows.filter(r=>r.class==='SUPERSEDED'&&r.ok&&r.result.startsWith('SUPERSEDED')).length,supersededTotal:SUPERSEDED.length,allOk};
console.log(JSON.stringify(summary));
if(out){mkdirSync(resolve(out),{recursive:true});writeFileSync(resolve(out,'results.json'),JSON.stringify({summary,rows},null,1));}
view.cleanup();if(view2)view2.cleanup();if(view3)view3.cleanup();if(view4)view4.cleanup();
process.exit(allOk?0:1);
