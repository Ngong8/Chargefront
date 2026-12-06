// CP4-D browser validation. Sections: fire (terrain-aware authorization), select (native T), ammo, support, perf.
// `--baseline` serves the pre-CP4-D snapshot and records metrics only. Fresh evidence directory per run.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession,arg} from './helpers/cp4d-session.mjs';
import {checks} from './squad-support-checks.mjs';
const sections=arg('section','fire').split(',');
const T=await openSession({tag:sections.join('+'),sourceHtml:process.argv.includes('--incoming')?readFileSync('_playtest/m43/cp4/gr2-fr6-20261115/baseline/chargefront.html','utf8'):undefined});
const {page,baseline,rec}=T;
const only=k=>!arg('only','')||arg('only','').split(',').includes(k);
try{
 await T.boot();await T.startCampaign();await T.installSim();await page.evaluate(T.helper('squad-support-scenarios.js'));
 if(sections.includes('fire')){
  await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();__cf.pause(true);});
  const scan=await page.evaluate(()=>__scnD.scanLanes(11,3500,400,420,160));
  T.rec('fireLaneScan',{counts:scan.counts,defectSample:scan.lanes.defect.slice(0,3)});
  assert(scan.lanes.defect.length>=3&&scan.lanes.clear.length>=3,'terrain provides defect and clear lanes: '+JSON.stringify(scan.counts));
  const rows={defect:[],clear:[]};
  for(const kind of ['defect','clear'])for(const lane of scan.lanes[kind].slice(0,6))for(const who of [2,0]){
   rows[kind].push({lane,...await page.evaluate(([l,w])=>{try{return __scnD.shootOnce(l,w)}finally{__sim.end()}},[lane,who])});
  }
  T.rec('fireOnce',rows,checks.fireOnce);
  const sustained=[];
  for(const lane of scan.lanes.defect.slice(0,3))for(const command of ['hold','assist'])
   sustained.push({lane,...await page.evaluate(([l,cmd])=>{try{return __scnD.sustained(l,2,cmd,8)}finally{__sim.end()}},[lane,command])});
  T.rec('fireSustained',sustained,checks.fireSustained);
  // walls: authored solid cover keeps its existing behaviour (blocked: no round; low cover: fires)
  const wall=scan.lanes.clear[0];
  const walls=await page.evaluate(([l])=>{const mid={x:(l.ax+l.bx)/2,y:(l.ay+l.by)/2};try{
    const tall=__scnD.shootOnce(l,2,[[mid.x-1.5,mid.y-12,mid.x+1.5,mid.y+12]]);
    return {tall};}finally{__sim.end()}},[wall]);
  T.rec('fireWall',walls,checks.fireWall);
 }
 if(sections.includes('select')){
  const {runSelect}=await import('./squad-support-select.mjs');await runSelect(T,only);
 }
 if(sections.includes('ammo')){
  const {runAmmo}=await import('./squad-support-ammo.mjs');await runAmmo(T,only);
 }
 if(sections.includes('perf')){
  const {runPerf}=await import('./squad-support-perf.mjs');await runPerf(T);
 }
 if(sections.includes('support')){
  // Ammo Continue cases reload the page: restore test-only helpers before the
  // next section. This does not alter product code or any assertion.
  await T.installSim();await page.evaluate(T.helper('squad-support-scenarios.js'));
  const {runSupport}=await import('./squad-support-combat.mjs');await runSupport(T,only);
 }
}catch(e){T.report.failure=e.stack;process.exitCode=1;console.log(e.stack);}finally{await T.close();}
