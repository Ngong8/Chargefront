// CP4-E-R2 Node gate: exact boundary, protected regions, M4 finale static contract and Endless roar behaviour
// (the real spawnEndlessGroup/playHarvesterSpawnRoar source and the real Director plan, with stubbed engine edges).
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const norm=s=>s.replaceAll('\r\n','\n'),sha=s=>createHash('sha256').update(s).digest('hex');
const boundary=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2-boundary.json','utf8'));
const html=readFileSync('chargefront.html','utf8'),text=norm(html);
const report={checks:[]};const ok=(k,v)=>report.checks.push({k,...v});
// 1. Syntax
const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(check.status,0,check.stderr);
// 2. Exact R2 boundary: reversing the enumerated edits reproduces the reviewed R1 candidate, which equals the R1 manifest.
let back=text;
for(const {id,before,after} of boundary.edits.toReversed()){assert.equal(back.split(after).length,2,'Exact R2 boundary: '+id);back=back.replace(after,before);}
assert.equal(sha(back),boundary.baseSha256,'R2 reversion reproduces the R1 candidate');
const r1=JSON.parse(readFileSync('tests/fixtures/m43/cp4er1-candidate-manifest.json','utf8'));
assert.equal(boundary.baseSha256,r1.files['chargefront.html'],'Boundary base is the reviewed R1 candidate manifest hash');
const snapPath='_playtest/m43/cp4/e-r2-20261110/r1-candidate-snapshot/chargefront.html';
if(existsSync(snapPath))assert.equal(back,norm(readFileSync(snapPath,'utf8')),'Reverted source equals the preserved R1 snapshot');
assert.equal(sha(text),boundary.resultSha256,'Current source is the reviewed R2 result (re-run r2_edits to regenerate)');
// 3. All product modules other than chargefront.html equal the RC (and R1) manifests.
const old=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json','utf8')).files;
for(const [p,h] of Object.entries(old).filter(([p])=>p!=='chargefront.html'))assert.equal(sha(norm(readFileSync(p,'utf8'))),h,p+' unchanged from RC');
// 4. Protected regions byte-identical to the R1 candidate (audio mixer, stats/ARC/relay policies, spawn lanes, relay update).
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Nonempty region '+a);return s.slice(i,j);};
for(const [a,b] of [['const ENEMY_STATS =','/* Kamikaze runner tuning'],['const ARC_STATUS =','/* End CP4-E-R1 enemy policies. */'],['function createRelayDefense(','const relayDefense ='],['const RELAY_SPAWN_LANES =','function findEndlessSpawnPoint'],['function updateRelays(dt)','function scatterHorde()'],['const SFX_MAX_ACTIVE =','/* distance-based volume'],['function playFileSfx(','    playFileSfxAudio(key,finalVol,pitch,voice);'+String.fromCharCode(10)+'}'],['function ensureSfxBus(','/* distance-based volume'],['const encounterDirector =','function encounterDirectorPhase()'],['function updateEndlessWaves(dt)','/* ── run setup ── */']])
 assert.equal(region(text,a,b),region(back,a,b),'Protected region '+a);
ok('boundary',{edits:boundary.edits.length,ids:boundary.edits.map(e=>e.id)});
// 5. Source contract.
assert(!/function startEndlessWave\(\)[\s\S]*?\n\}/.exec(text)[0].includes('bossRoar'),'startEndlessWave has no roar');
const roarCalls=[...text.matchAll(/playFileSfx\('bossRoar'/g)].length;assert.equal(roarCalls,2,"Only the shared helper and the legacy campaign eruption request 'bossRoar'");
assert(region(text,'function spawnEndlessGroup(','function auditEndlessStragglers').includes("playHarvesterSpawnRoar(e, 'endless_spawn'"));
assert(!/function restorePersistentHostiles[\s\S]*?\n\}/.exec(text)[0].includes('Roar'),'Restoring hostiles never roars');
for(const gone of ['INITIATE PERIMETER PURGE','CLEAR INFESTATION NODES','Clear all infestation nodes','clear all four infestation nodes','INFESTATION PURGE','PURGE INFESTATION NODE','startExtractionHoldout','updateExtractionInfestation'])assert(!text.includes(gone),'Obsolete cleansing gate removed: '+gone);
assert(text.includes("mainObjectives: ['Escape the containment wing', 'Reach the extraction LZ', 'Approach the spore-blocked transport', 'Defeat The Harvester', 'Board the transport']"));
assert(text.includes('triggerRadius: 15')&&text.includes('armRadius: 38'));
assert(/function boardExtraction\(\) \{\n    if \(phase !== P\.M4_BOARD \|\| !campaignRun\.worldState\.extractionInfestationCleared/.test(text),'Boarding still requires the resolved blockade');
{ // M4 ambush authoring: one Harvester, a small elite group of existing archetypes, authored sites on the pad side of the world.
 const cfg=vm.runInNewContext(region(text,'const M4_AMBUSH = Object.freeze({','const harvesterAmbush =').replace(/^const M4_AMBUSH = /,'(').replace(/;\s*$/,')').replace('Object.freeze','Object.freeze'));
 const stats=vm.runInNewContext(region(text,'const ENEMY_STATS =','/* Kamikaze runner tuning')+';ENEMY_STATS');
 assert(cfg.eliteTypes.length>=2&&cfg.eliteTypes.length<=4,'2-4 elites');assert(cfg.eliteTypes.every(t=>stats[t]&&t!=='boss'&&['brute','shielded','carrier','artillery','support'].includes(t)),'existing elite archetypes only');
 assert(cfg.eliteSites.length>=cfg.eliteTypes.length&&cfg.bossSites.length>=2,'Enough authored sites plus deterministic fallback');
 assert(cfg.triggerRadius>=12&&cfg.triggerRadius<=18&&cfg.armRadius>cfg.triggerRadius+15,'Practical radii: cache (20 m out) stays outside the trigger; arming ring precedes it');
 for(const [x,y] of [...cfg.bossSites,...cfg.eliteSites])assert(Math.hypot(x-450,y-80)>=20&&Math.hypot(x-450,y-80)<=45,'Authored site hugs the landing zone, outside the pad');
 ok('m4-authoring',{eliteTypes:cfg.eliteTypes,triggerRadius:cfg.triggerRadius,armRadius:cfg.armRadius});
}
// 6. Endless roar behaviour on the real code.
const helperSrc=region(text,'const harvesterRoarLog = [];','/* every laser bolt'),spawnSrc=region(text,'function spawnEndlessGroup(','function auditEndlessStragglers');
const dirCtx={};vm.runInNewContext(readFileSync('src/endless-director.js','utf8'),dirCtx);const Director=dirCtx.ChargefrontEndlessDirector;
function world({wave,queueOverride}={}){
 const state={started:0,requests:[],log:[],notes:[],audioUp:true,spawned:[]};
 const ctx={sfxMixStats:{get started(){return state.started;}},mode:'endless',endlessRun:{wave:0,waveT:99,budgetLeft:0,bossSpawned:false},
  endlessDirectorState:{failedSpawns:0},ENDLESS_RELAY_POS:{x:400,y:400},squadMembers:[],player:{},performance:{now:()=>Date.now()},
  playFileSfx(key){state.requests.push({key,wave:ctx.endlessRun.wave});if(state.audioUp&&key==='bossRoar')state.started++;},
  endlessPlan:()=>{const p=Director.plan(ctx.endlessRun.wave,12345,2);return queueOverride?{...p,queue:queueOverride(ctx.endlessRun.wave,p.queue)}:p;},
  requestEncounter:()=>true,findEndlessSpawnPoint:()=>({x:410,y:410}),recordEncounterSpawn(){},resolveCircle(){},endlessRandom:()=>1,notify:(m)=>state.notes.push(m),
  Infested:class{constructor(type){this.type=type;this.pos={x:0,y:0};this.tacticalId=state.spawned.length;state.spawned.push(this);}setSpawnScale(){}}};
 vm.runInNewContext(helperSrc+spawnSrc+';this.api={spawnEndlessGroup,harvesterRoarLog,playHarvesterSpawnRoar};',ctx);
 const api=ctx.api;
 const wavePlan=w=>{ctx.endlessRun.wave=w;const p=ctx.endlessPlan();ctx.endlessRun.budgetLeft=p.queue.length;return p;};
 const emit=w=>{const p=wavePlan(w),before=state.requests.length;while(ctx.endlessRun.budgetLeft>0)if(!api.spawnEndlessGroup({x:400,y:400},58,160,3,1))break;return state.requests.slice(before);};
 return {ctx,api,state,emit};
}
const rows=[];
{ // Natural Director: waves 1-40.
 const w=world();
 for(let wave=1;wave<=40;wave++){const reqs=w.emit(wave),plan=Director.plan(wave,12345,2),bosses=plan.queue.filter(t=>t==='boss').length;
  rows.push({wave,bosses,roars:reqs.filter(r=>r.key==='bossRoar').length,elites:plan.queue.filter(t=>['brute','carrier','artillery'].includes(t)).length,mult5:wave%5===0});
  assert.equal(rows.at(-1).roars,bosses,'Wave '+wave+': one roar per real Harvester');}
 for(const wave of [5,10])assert.equal(rows[wave-1].roars,0,'Wave '+wave+' without a Harvester is silent');
 assert.deepEqual(rows.filter(r=>r.roars).map(r=>r.wave),[8,16,24,32,40],'Roars only where the Director authors a Harvester, including wave 40 (a multiple of 5)');
 assert(rows.some(r=>r.elites>0&&r.roars===0),'Elite waves without a Harvester are silent');
 assert.equal(w.api.harvesterRoarLog.length,5);assert(w.api.harvesterRoarLog.every(e=>e.admitted&&e.context==='endless_spawn'));
}
{ // A Harvester spawned outside any five-wave milestone, and a second boss in one wave: two instances, two roars, never a replay.
 const w=world({queueOverride:(wave,q)=>wave===7?['skitter','boss','spitter','boss']:q});
 const reqs=w.emit(7);assert.equal(reqs.filter(r=>r.key==='bossRoar').length,2);
 const again=w.emit(9);assert.equal(again.filter(r=>r.key==='bossRoar').length,0,'A later wave never re-announces');
}
{ // The same instance can never roar twice (per-frame / per-wave replay guard), and non-bosses never do.
 const w=world(),boss={type:'boss',tacticalId:1},brute={type:'brute',tacticalId:2};
 assert.equal(w.api.playHarvesterSpawnRoar(boss,'x',1,0,0),true);for(let i=0;i<600;i++)assert.equal(w.api.playHarvesterSpawnRoar(boss,'x',1,0,0),false);
 assert.equal(w.api.playHarvesterSpawnRoar(brute,'x',1,0,0),false);assert.equal(w.state.requests.length,1);
}
{ // Audio unavailable (before the first gesture / locked): receipt records non-admission, nothing is queued for later.
 const w=world();w.state.audioUp=false;const boss={type:'boss',tacticalId:9};
 assert.equal(w.api.playHarvesterSpawnRoar(boss,'endless_spawn',.75,400,400),true);w.state.audioUp=true;
 for(let i=0;i<100;i++)w.api.playHarvesterSpawnRoar(boss,'endless_spawn',.75,400,400);
 assert.equal(w.state.requests.length,1);assert.equal(w.api.harvesterRoarLog[0].admitted,false);
}
ok('endless-roar',{rows});
mkdirSync('_playtest/m43/cp4/e-r2-20261110',{recursive:true});
if(process.env.CF_R2_REPORT)writeFileSync(process.env.CF_R2_REPORT,JSON.stringify({...report,hashes:{r1:boundary.baseSha256,r2:boundary.resultSha256}},null,1));
console.log('PASS R2 exact boundary, protected regions, M4 contract, Endless roar behaviour (waves 1-40)');
