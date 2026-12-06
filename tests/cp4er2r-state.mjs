// CP4-E-R2-R Node gate: exact R2-R boundary, protected regions, M4 finale presentation contract (nodes removed, spoiler-free
// text, dialogue, visible spawn selection) and Endless DNA-Milestone-50 extraction eligibility on the real source.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {boundary3,sha,norm} from './helpers/cp4er2r-source.mjs';
const html=readFileSync('chargefront.html','utf8'),text=norm(html);
const report={checks:[]};const ok=(k,v)=>report.checks.push({k,...v});
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Nonempty region '+a);return s.slice(i,j);};
// 1. Syntax.
const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(check.status,0,check.stderr);
// 2. Exact R2-R boundary: reversing the enumerated edits reproduces the reviewed R2 candidate.
let back=text;
for(const {id,before,after} of boundary3.edits.toReversed()){assert.equal(back.split(after).length,2,'Exact R2-R boundary: '+id);back=back.replace(after,before);}
assert.equal(sha(back),boundary3.baseSha256,'R2-R reversion reproduces the R2 candidate');
const r2=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2-candidate-manifest.json','utf8'));
assert.equal(boundary3.baseSha256,r2.files['chargefront.html'],'Boundary base is the reviewed R2 candidate manifest hash');
const snapPath='_playtest/m43/cp4/e-r2-r-20261112/r2-candidate-snapshot/chargefront.html';
if(existsSync(snapPath))assert.equal(back,norm(readFileSync(snapPath,'utf8')),'Reverted source equals the preserved R2 snapshot');
assert.equal(sha(text),boundary3.resultSha256,'Current source is the reviewed R2-R result');
const ALLOWED=['m4-node-removal','m4-pre-ambush-text','m4-dialogue','m4-spawn-visibility','m4-persistence','endless-extraction','test-hook'];
for(const e of boundary3.edits)for(const c of e.category.split('+'))assert(ALLOWED.includes(c),'Edit '+e.id+' is inside the authorised scope: '+c);
// 3. All product modules other than chargefront.html equal the RC (and R1/R2) manifests: no director, progression, economy or audio source touched.
const old=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json','utf8')).files;
for(const [p,h] of Object.entries(old).filter(([p])=>p!=='chargefront.html'))assert.equal(sha(norm(readFileSync(p,'utf8'))),h,p+' unchanged from RC');
// 4. Protected regions byte-identical to the R2 candidate.
for(const [a,b] of [['const ENEMY_STATS =','/* Kamikaze runner tuning'],['const ARC_STATUS =','/* End CP4-E-R1 enemy policies. */'],['function createRelayDefense(','const relayDefense ='],['const RELAY_SPAWN_LANES =','function findEndlessSpawnPoint'],
  ['function updateRelays(dt)','function scatterHorde()'],['const SFX_MAX_ACTIVE =','/* distance-based volume'],['function ensureSfxBus(','/* distance-based volume'],['const harvesterRoarLog = [];','/* every laser bolt'],
  ['function spawnEndlessGroup(','function auditEndlessStragglers'],['const ENDLESS_DNA_LADDER = [','function dnaLadderStacks('],['/* endless roguelike: creatures drop DNA','    detonate() {'],
  ['function startEndlessWave()','function spawnEndlessGroup('],['function triggerHarvesterAmbush(','function resolveHarvesterAmbush']].filter(([a,b])=>text.includes(a)&&back.includes(a)&&text.includes(b))){
 if(a==='function triggerHarvesterAmbush(')continue;   // intentionally edited (dialogue call + visibility flag); covered by section 5
 assert.equal(region(text,a,b),region(back,a,b),'Protected region '+a);
}
ok('boundary',{edits:boundary3.edits.length,categories:[...new Set(boundary3.edits.map(e=>e.category))]});
// 5. Mission 4 presentation contract.
assert(!text.includes('InfestationNode_')&&!text.includes('infestationNodes')&&!text.includes('infestation.nodes')&&!text.includes("objective:purge-"),'Extraction nodes, node state and node placement circles are gone');
assert(text.includes("case P.M4_REACH_LZ: return 'Return to the transport';")&&text.includes("case P.M4_CALL_EXTRACTION: return 'Investigate the blocked transport';"));
const SPOIL=/harvester|ambush|trigger|proximity|boss|hostile signature|approach the ship/i;
{ // everything the player can read before the ambush
 const pre=[region(text,"case P.M4_BREAK_CONTACT: return",'case P.M4_HOLD_LZ'),region(text,"id: 'break_contact', number: 4","nextMission: null"),region(text,"case P.M4_REACH_LZ:\n            if (Math.hypot","case P.M4_CALL_EXTRACTION: case P.M4_HOLD_LZ: case P.M4_BOARD")].join('\n');
 const strings=[...pre.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m=>m[1]).filter(s=>s.length>8&&/\s/.test(s));
 for(const s of strings)assert(!SPOIL.test(s)||/^(Defeat|Board)/.test(s)||/replayStart|Escape/.test(s),'Pre-ambush text does not mention the hidden encounter: '+s);
 assert(/case P\.M4_HOLD_LZ: return 'Defeat The Harvester to break the spore lock';/.test(text),'After the ambush the Harvester and its objective are named');
 ok('m4-text',{strings:strings.length});
}
{ // Dialogue content and once-only latches.
 const dlg=JSON.parse(JSON.stringify(vm.runInNewContext(region(text,'const M4_DIALOGUE = Object.freeze({','function playM4Dialogue').replace(/^const M4_DIALOGUE = /,'(').replace(/;\s*$/,')'))));
 assert.deepEqual(dlg.blockade.map(l=>l.speaker+': '+l.text),['ROOK: What happened to our transport?',"VEX: Those spores weren't here before..."]);
 assert.deepEqual(dlg.ambush.map(l=>l.speaker+': '+l.text),["KADE: Contacts! It's an ambush!",'ROOK: Weapons free! Protect the commander!']);
 const fn=region(text,'function playM4Dialogue(','function triggerHarvesterAmbush(');
 assert(fn.includes('campaignRun.worldState[flag]')&&fn.includes('= true'),'Latched in worldState before playing');
 const trig=region(text,'function triggerHarvesterAmbush(','function resolveHarvesterAmbush');
 assert(trig.indexOf("playM4Dialogue('ambush', true)")>trig.indexOf('spawnAmbushActor(\'boss\'')&&trig.indexOf("playM4Dialogue('ambush', true)")>trig.indexOf('harvesterAmbush.elites'),'Ambush dialogue only after the boss and elites exist');
 assert(trig.indexOf("playM4Dialogue('ambush', true)")<trig.indexOf('checkpointMission4State()'),'Latch is in the same checkpoint as the encounter');
 assert(/m4BlockadeDialogue/.test(region(text,'harvester: { state: harvesterAmbush.state','}'+' },')),'Saved with the Mission 4 snapshot');
 ok('m4-dialogue',{});
}
{ // Visible spawn selection: real functions with stubs for the world.
 const src=region(text,'function ambushSiteValid(','function spawnAmbushActor(');
 const cfg=JSON.parse(JSON.stringify(vm.runInNewContext(region(text,'const M4_AMBUSH = Object.freeze({','const harvesterAmbush =').replace(/^const M4_AMBUSH = /,'(').replace(/;\s*$/,')'))));
 assert.equal(cfg.triggerRadius,15,'15 m proximity trigger preserved');assert.equal(cfg.armRadius,38);
 assert.deepEqual(cfg.eliteTypes,['brute','shielded','brute'],'Encounter composition preserved');
 for(const [x,y] of cfg.bossSites)assert(Math.hypot(x-450,y-80)>=20&&Math.hypot(x-450,y-80)<=45,'Authored boss site hugs the landing zone');
 // A 2-D world: the ship hull is a 15x4.5 m, 12 m tall box at (450,74); the player looks at the pad.
 const hull={x0:443.5,x1:458.5,y0:71.75,y1:76.25};
 const segHits=(ax,ay,bx,by)=>{let t0=0,t1=1;const dx=bx-ax,dy=by-ay;for(const [p,q] of [[-dx,ax-hull.x0],[dx,hull.x1-ax],[-dy,ay-hull.y0],[dy,hull.y1-ay]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;t0=Math.max(t0,r);}else{if(r<t0)return false;t1=Math.min(t1,r);}}}return t0<=t1;};
 const world=(px,py,yaw)=>{const ctx={TAU:Math.PI*2,clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),camera:{fov:75,aspect:16/9},player:{pos:{x:px,y:py},yaw,dead:false},squadMembers:[],enemies:[],EXTRACTION_BOARD:{x:450,y:80},PARKED_SHIP:{x:450,y:74},WORLD:1000,
  worldMaxY:()=>1000,isInsideSolid:(x,y,r)=>x+r>hull.x0&&x-r<hull.x1&&y+r>hull.y0&&y-r<hull.y1,terrainHeight:()=>0,hasLOS:(x0,y0,x1,y1)=>!segHits(x0,y0,x1,y1),M4_AMBUSH:cfg};
  vm.runInNewContext(src+';this.api={chooseAmbushSite,ambushViewScore,ambushSiteValid};',ctx);return ctx;};
 const rows=[];
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6,x=450+Math.cos(a)*15,y=80+Math.sin(a)*15,w=world(x,y,Math.atan2(80-y,450-x)),s=w.api.chooseAmbushSite(cfg.bossSites,cfg.bossRadius,[],true);
  assert(s,'Site exists at bearing '+k*30);assert(w.api.ambushSiteValid(s.x,s.y,cfg.bossRadius,[],3));
  assert(!segHits(x,y,s.x,s.y),'Line to the boss site is not blocked by the hull, bearing '+k*30);assert(Math.hypot(s.x-x,s.y-y)>=cfg.partyClearance+cfg.bossRadius-1e-6);
  rows.push({bearing:k*30,site:[+s.x.toFixed(1),+s.y.toFixed(1)],view:s.view,authored:s.authored,distance:+Math.hypot(s.x-x,s.y-y).toFixed(1)});
 }
 assert(rows.every(r=>r.view==='visible'||r.view==='partial'),'Never a hidden/fallback site when a line of sight exists');
 // North approach (the main route): behind-the-hull sites are rejected in favour of a flank site in view.
 const north=world(450,95,-Math.PI/2),ns=north.api.chooseAmbushSite(cfg.bossSites,cfg.bossRadius,[],true);assert(ns.y<=100&&ns.view==='visible'&&!segHits(450,95,ns.x,ns.y));
 assert(![[450,46],[450,38]].some(([x,y])=>ns.x===x&&ns.y===y),'The two sites directly behind the hull are not chosen from the north');
 // When nothing visible/valid exists the CP4-E-R2 safe fallback still answers (or null; never a throw).
 const w=world(450,95,-Math.PI/2),taken=[];for(let a=0;a<360;a+=3)for(const r of [22,24,26,28,30,32,34,36,40])taken.push({x:450+Math.cos(a*Math.PI/180)*r,y:80+Math.sin(a*Math.PI/180)*r,r:.1});
 const none=w.api.chooseAmbushSite(cfg.bossSites,cfg.bossRadius,taken,true);assert(none===null||none.view==='fallback');
 assert.equal(w.api.chooseAmbushSite([[450,46],[424,58]],cfg.bossRadius,[],false).view,'fallback','Legacy order retained for non-boss (elite) selection');
 ok('m4-visible-spawn',{rows});
}
// 6. Endless: DNA Milestone 50, derived from the existing cumulative ladder; no wave dependency, no stored unlock flag.
assert(!/extractionReady/.test(text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'').replace("'extractionReady' in endlessRun",'')),'Fixed-wave flag is neither written nor read (the test hook only asserts its absence)');
assert(!/wave % 6/.test(region(text,'function updateEndlessWaves(','/* ── interact (E)')),'No wave-6 unlock in the wave-clear path');
assert(text.includes('const ENDLESS_EXTRACTION_MILESTONE = 50;'));
{
 const ctx={ChargefrontProgression:null};vm.runInNewContext(readFileSync('src/progression.js','utf8'),ctx);
 const run=(sandbox)=>vm.runInNewContext(region(text,'const ENDLESS_EXTRACTION_MILESTONE = 50;','let endlessRelay =')+';'+region(text,'function bankDna() {','/* per-frame endless update')+';this.api={endlessExtractionUnlocked,bankDna};',sandbox);
 const notes=[],sandbox={ChargefrontProgression:ctx.ChargefrontProgression,notify:m=>notes.push(m),playFileSfx(){},playSnd(){},sfx:{vial:0},dnaLadderGene:()=>({name:'g',apply(){}}),craft:{scraps:0,powerCells:0},
  endlessRun:{wave:0,dna:0,dnaBanked:0,milestone:0,dnaSyncMult:1}};
 run(sandbox);const api=sandbox.api,R=sandbox.endlessRun;
 // Truth table: milestone x wave. Wave never matters.
 const table=[];for(const m of [0,1,49,50,51,60,500])for(const wave of [0,1,6,12,30,10000]){R.milestone=m;R.wave=wave;const u=api.endlessExtractionUnlocked();table.push({m,wave,u});assert.equal(u,m>=50,`milestone ${m} at wave ${wave}`);}
 // Real banking path: 149 -> 49 (locked), 150 -> 50 (unlocked), announced exactly once, spending cannot relock.
 Object.assign(R,{wave:1,dna:0,dnaBanked:0,milestone:0});notes.length=0;
 R.dna=149;api.bankDna();assert.equal(R.milestone,49);assert(!api.endlessExtractionUnlocked());assert(!notes.some(n=>/EXTRACTION AVAILABLE/.test(n)));
 R.dna=1;api.bankDna();assert.equal(R.dnaBanked,150);assert.equal(R.milestone,50);assert(api.endlessExtractionUnlocked(),'Exactly 150 banked DNA = Milestone 50');
 assert.equal(notes.filter(n=>/EXTRACTION AVAILABLE/.test(n)).length,1,'Announced on the crossing bank');
 R.dna=0;api.bankDna();R.dna=30;api.bankDna();assert.equal(R.milestone,60);assert(api.endlessExtractionUnlocked());assert.equal(notes.filter(n=>/EXTRACTION AVAILABLE/.test(n)).length,1,'Never announced again');
 R.wave=1;assert(api.endlessExtractionUnlocked(),'Early wave with the milestone: unlocked');R.milestone=10;R.wave=40;assert(!api.endlessExtractionUnlocked(),'High wave without it: locked');
 // One large bank crossing 0 -> 50 also announces once; 3 DNA per milestone is the existing ladder.
 Object.assign(R,{dna:150,dnaBanked:0,milestone:0});notes.length=0;api.bankDna();assert.equal(R.milestone,50);assert.equal(notes.filter(n=>/EXTRACTION AVAILABLE/.test(n)).length,1);
 ok('endless-eligibility',{table:table.length});
}
// DNA economy untouched: the 14 % drop, 3 DNA per milestone and the milestone rewards are source-identical to R2 (src/progression.js hash-pinned above).
for(const needle of ['rewardRandom() < 0.14','endlessRun.milestone = Math.floor(endlessRun.dnaBanked / 3);','ChargefrontProgression.endlessDnaReward(oldMilestone,endlessRun.milestone,endlessRun.dnaSyncMult || 1)'])assert(text.includes(needle)&&back.includes(needle),'Economy line unchanged: '+needle);
// Restore re-derives the milestone from banked DNA, so a stale/forged milestone or the legacy flag cannot unlock.
assert(region(text,'function applyEndlessBoundary(','function startEndless(').includes('endlessRun.milestone = Math.floor(endlessRun.dnaBanked / 3);'));
// 7. Reachability under the existing economy (report only; nothing is tuned).
{
 const dctx={};vm.runInNewContext(readFileSync('src/endless-director.js','utf8'),dctx);const D=dctx.ChargefrontEndlessDirector,p=.14,need=150;let cum=0,hit=null;const checkpoints={};
 for(let w=1;w<=120;w++){cum+=D.plan(w,12345,2).queue.length;if([5,10,15,20,25,30].includes(w))checkpoints[w]={kills:cum,expectedDna:+(cum*p).toFixed(1),milestone:Math.floor(cum*p/3)};if(!hit&&cum*p>=need)hit={wave:w,kills:cum};}
 ok('reachability',{dropChance:p,dnaForMilestone50:need,expectedWave:hit,checkpoints,meanKills:Math.ceil(need/p)});
 assert(hit&&hit.wave<=40,'Milestone 50 is reachable through the existing drop economy');
 report.reachability={expectedWave:hit,checkpoints};
}
mkdirSync('_playtest/m43/cp4/e-r2-r-20261112',{recursive:true});
if(process.env.CF_R2R_REPORT)writeFileSync(process.env.CF_R2R_REPORT,JSON.stringify({...report,hashes:{r2:boundary3.baseSha256,r2r:boundary3.resultSha256}},null,1));
console.log('PASS R2-R exact boundary, protected regions, M4 presentation contract, visible spawn selection, Endless DNA Milestone 50 eligibility');
