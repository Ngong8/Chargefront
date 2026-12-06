// CP4-E-R3 Node gate: exact R3 boundary, protected regions, ESG policy, Relay Turret / upgrade table contract and the
// Milestone 50 celebration contract on the real source. (Browser suites exercise the behaviour; this pins the rules.)
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {boundary4,sha,norm,revertToR2R} from './helpers/cp4er3-source.mjs';
const html=readFileSync('chargefront.html','utf8'),text=norm(html);
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Nonempty region '+a);return s.slice(i,j);};
// 1. Syntax.
const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(check.status,0,check.stderr);
// 2. Exact boundary: reversing the enumerated edits reproduces the preserved R2-R candidate; every edit is inside the authorised scope.
const back=revertToR2R();
const r2r=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2r-candidate-manifest.json','utf8'));
assert.equal(boundary4.baseSha256,r2r.files['chargefront.html'],'Boundary base is the reviewed R2-R manifest hash');
const snap='_playtest/m43/cp4/e-r3-20261113/r2r-candidate-snapshot/chargefront.html';
if(existsSync(snap))assert.equal(back,norm(readFileSync(snap,'utf8')),'Reverted source equals the preserved R2-R snapshot');
assert.equal(sha(text),boundary4.resultSha256,'Current source is the reviewed R3 result');
const ALLOWED=['drone-slow','esg-status','arc-chain-range','relay-turret','weapon-upgrades','shop-ui','milestone-celebration','test-hook'];
for(const e of boundary4.edits)for(const c of e.category.split('+'))assert(ALLOWED.includes(c),'Edit '+e.id+' is inside the authorised scope: '+e.category);
// 3. Every other product module equals the RC manifest.
const old=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json','utf8')).files;
for(const [p,h] of Object.entries(old).filter(([p])=>p!=='chargefront.html'))assert.equal(sha(norm(readFileSync(p,'utf8'))),h,p+' unchanged from RC');
// 4. Protected regions byte-identical to R2-R: audio mixer, enemy stats, flying evasion, relay defence/spawn lanes, relay update, Director wave start /
//    group spawn, Harvester roar + ambush, DNA ladder and drop economy, extraction eligibility and extraction.
for(const [a,b] of [['const ENEMY_STATS =','/* Kamikaze runner tuning'],['function createFlyingEvasion(','/* End CP4-E-R1 enemy policies. */'],['function createRelayDefense(','const relayDefense ='],['const RELAY_SPAWN_LANES =','function findEndlessSpawnPoint'],
  ['function updateRelays(dt)','function scatterHorde()'],['const SFX_MAX_ACTIVE =','/* distance-based volume'],['function ensureSfxBus(','/* distance-based volume'],['const harvesterRoarLog = [];','/* every laser bolt'],
  ['function spawnEndlessGroup(','function auditEndlessStragglers'],['const ENDLESS_DNA_LADDER = [','function dnaLadderStacks('],['/* endless roguelike: creatures drop DNA','    detonate() {'],
  ['function startEndlessWave()','function spawnEndlessGroup('],['function triggerHarvesterAmbush(','function resolveHarvesterAmbush'],['function extractEndless(','const player = {']].filter(([a,b])=>text.includes(a)&&back.includes(a)&&text.includes(b)&&back.includes(b)))
 assert.equal(region(text,a,b),region(back,a,b),'Protected region '+a);
const tableOf=s=>region(s,'const ARC_STATUS = Object.freeze({','});')+'});';
assert.equal(tableOf(text),tableOf(back),'ARC status table unchanged');
for(const line of ['rewardRandom() < 0.14','Math.floor(endlessRun.dnaBanked / 3)','ChargefrontProgression.endlessDnaReward('])assert.equal(text.split(line).length,back.split(line).length,'Economy line unchanged: '+line);
assert.equal(region(text,'function endlessExtractionUnlocked()','let endlessRelay'),region(back,'function endlessExtractionUnlocked()','let endlessRelay'),'Extraction eligibility rule unchanged');
// 5. ESG status policy (own gate, deterministic).
{const r=spawnSync(process.execPath,['tests/cp4er3-esg-state.mjs'],{encoding:'utf8'});assert.equal(r.status,0,r.stdout+r.stderr);}
// 6. Turret and upgrade table contract (the real table evaluated with the shop helpers stubbed).
const tableSrc=region(text,'const ENDLESS_TURRET_MAX = 3;','/* rarity dice weights');
const ctx={upgradeCount:()=>0,playerCombat:{weapons:{}},endlessTurrets:[],planEndlessTurretSlot:()=>({}),deployEndlessTurret:()=>true,endlessRun:{}};
vm.runInNewContext(tableSrc+';this.T={ENDLESS_TURRET_MAX,ENDLESS_TURRET_COSTS,ENDLESS_TURRET_BASE,ENDLESS_RELAY_UPGRADES};',ctx);
const {ENDLESS_TURRET_MAX,ENDLESS_TURRET_COSTS,ENDLESS_RELAY_UPGRADES:UP}=ctx.T;
assert.equal(ENDLESS_TURRET_MAX,3);
assert.deepEqual(JSON.parse(JSON.stringify(ENDLESS_TURRET_COSTS)),[{s:24,p:0},{s:34,p:2},{s:46,p:3}],'Turret price curve (first = pre-R3 price)');
assert(ENDLESS_TURRET_COSTS.every((c,i,a)=>!i||c.s>a[i-1].s&&c.p>=a[i-1].p),'Strictly increasing scrap, non-decreasing cells');
const turret=UP.find(u=>u.id==='r_turret');assert.equal(turret.tier,3,'Wave 10 unlock (tier 3) preserved');assert.equal(turret.maxStacks,3);assert([0,1,2,3,9].map(n=>JSON.stringify(turret.costOf(n))).join()===[ENDLESS_TURRET_COSTS[0],ENDLESS_TURRET_COSTS[1],ENDLESS_TURRET_COSTS[2],ENDLESS_TURRET_COSTS[2],ENDLESS_TURRET_COSTS[2]].map(c=>JSON.stringify(c)).join());
assert.equal(new Set(UP.map(u=>u.id)).size,UP.length,'Unique upgrade ids');
const WEAPONS=['rifle','scatter','arc','plasma'];
for(const u of UP){
 assert(u.tier>=1&&u.tier<=3,u.id);assert(['common','rare','epic'].includes(u.rarity),u.id);
 const c=u.costOf?u.costOf(0):u.cost;assert(c&&(c.s>0||c.p>0)&&(c.s||0)>=0&&(c.p||0)>=0,'Priced: '+u.id);
 if(u.stackable)assert(u.maxStacks>=1&&u.maxStacks<=3,'Bounded stacking: '+u.id);
 if(u.requiresWeapon)assert(WEAPONS.includes(u.requiresWeapon),u.id);
}
const R3IDS=['r_scmag','r_arcmag','r_pxmag','r_pellet','r_arcchain','r_arcrange','r_pxblast','r_esgblast','r_esgdur','r_tdmg','r_trate','r_trange'];
for(const id of R3IDS){const u=UP.find(x=>x.id===id);assert(u,id);assert.equal(u.maxStacks,2,id+' has two bounded tiers');assert.equal(typeof u.next,'function',id+' reports its real stat transition');}
assert.deepEqual(['scatter','scatter','arc','arc','arc','plasma','plasma'],['r_scmag','r_pellet','r_arcmag','r_arcchain','r_arcrange','r_pxmag','r_pxblast'].map(id=>UP.find(u=>u.id===id).requiresWeapon),'Weapon-specific upgrades require that weapon');
for(const id of ['r_tdmg','r_trate','r_trange'])assert.equal(typeof UP.find(u=>u.id===id).requires,'function','Turret upgrades require a deployed turret');
// existing accepted upgrades unchanged except GRENADE FAB (now two tiers)
const oldTable=region(back,'const ENDLESS_RELAY_UPGRADES = [','/* rarity dice weights'),newTable=region(text,'const ENDLESS_RELAY_UPGRADES = [','/* rarity dice weights');
const entry=(s,id)=>{const i=s.indexOf("{ id: '"+id+"'");assert(i>=0,id);return s.slice(i,s.indexOf('\n',i));};
for(const id of ['r_dmg','r_rate','r_vit','r_shield','r_mag','r_field','r_player','r_crit','r_stam','r_mob','r_reload','r_bal','r_ammo','r_supply','r_ap','r_sarray','r_regen','r_leech','r_jump','r_cell','r_super','r_uplink','r_dnasync','r_craft','r_bastion','r_haste','r_lucky','r_heal','r_vacuum','r_twin'])assert.equal(entry(newTable,id),entry(oldTable,id),'Accepted upgrade unchanged: '+id);
assert.equal(entry(newTable,'r_gren').replace(' stackable: true, maxStacks: 2,',''),entry(oldTable,'r_gren'),'GRENADE FAB differs only by its second tier');
// featured turret offer: always one of the three cards while buyable (the R2-R draw offered it in ~2% of intermissions), never when maxed
{
 assert.equal(turret.featured,true);
 const refreshSrc=region(text,'function refreshEndlessUpgradeOffers() {','function openEndlessUpgradeMenu');
 for(const turretsOwned of [0,1,2,3]){
  let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  const c={ENDLESS_RELAY_UPGRADES:UP,ENDLESS_RARITY_WEIGHT:{common:9,rare:4,epic:2},upgradeCount:u=>u.id==='r_turret'?turretsOwned:0,upgradeMax:u=>u.stackable?(u.maxStacks||1):1,
   upgradeBuyable:u=>(!u.requiresWeapon||['rifle','scatter'].includes(u.requiresWeapon))&&!u.requires&&(u.id!=='r_turret'||turretsOwned<3),endlessRandom:rnd,endlessUpgradeOffers:null};
  vm.runInNewContext(refreshSrc+';refreshEndlessUpgradeOffers();',c);
  let withTurret=0;
  for(let i=0;i<500;i++){vm.runInNewContext(refreshSrc+';refreshEndlessUpgradeOffers();',c);const ids=c.endlessUpgradeOffers.map(u=>u.id);assert.equal(ids.length,3);assert.equal(new Set(ids).size,3,'No duplicate cards');if(ids.includes('r_turret'))withTurret++;}
  assert.equal(withTurret,turretsOwned<3?500:0,'Featured turret card with '+turretsOwned+' deployed');
 }
}
// transactional purchase: validation, then charge, then apply, refund on a failed creation
const buy=region(text,'function buyEndlessUpgrade(i) {','/* ── waves ── */');
assert(buy.indexOf('u.blocked')<buy.indexOf('craft.scraps -= c.s')&&buy.indexOf('craft.scraps -= c.s')<buy.indexOf('u.apply()'),'Validate -> charge -> apply');
assert(buy.includes('craft.scraps += c.s; craft.powerCells += c.p;'),'Exact refund when creation fails');
assert((buy.match(/craft\.powerCells -= c\.p/g)||[]).length===1,'A power cell is charged once (never again on deployment)');
assert(!region(text,'function deployEndlessTurret(','function syncEndlessTurretSlots').includes('powerCells'),'Deployment never charges resources');
// turret model/actor contract
const tsrc=region(text,'const TURRET_MIN_SEPARATION','/* fresh random offers appear once per intermission');
assert(tsrc.includes('isInsideSolid(x, y, 1.7)')&&tsrc.includes('TURRET_MIN_SEPARATION')&&tsrc.includes('player.pos')&&tsrc.includes('squadMembers'),'Slots avoid solids, other turrets, the player and the squad');
assert(!tsrc.includes('ENDLESS_RELAY_POS.x, ENDLESS_RELAY_POS.y, terrainHeight')&&tsrc.includes('hasLOS(t.pos.x, t.pos.y'),'Each turret fires from its own position with line of sight');
assert(!/\bendlessTurret\b/.test(text),'The single global turret is gone');
assert(text.includes('const ENDLESS_TURRET_BASE = Object.freeze({ dmg: 14, cd: 0.8, range: 45 })'),'Base turret stats (45 m, 14 dmg, 0.8 s) preserved');
// persistence / reset
assert(text.includes('restoreEndlessTurrets(saved.run.turretSlots);')&&text.includes('    clearEndlessTurrets();\n    resetExtractionCelebration();'),'Continue restores turrets; fresh run clears them');
// 7. Weapon upgrade wiring (real combat code reads the upgraded fields).
assert(text.includes("chainRange:options?.chainRange||12")&&text.includes('near = s.chainRange || 12'),'ARC chain jump range is a real parameter (squad ARC keeps 12 m)');
assert(text.includes('for (let i = 0; i < w.pellets; i++)'),'CRW-8 pellets read from the weapon record');
assert(text.includes('splash: options?.splash || 0'),'PX-4 splash read from the weapon record');
// 8. Milestone 50 celebration contract.
const cel=region(text,'const EXTRACTION_CELEBRATION =','/* per-frame endless update');
assert(!/playFileSfx|playSnd|new Audio|AudioContext/.test(cel),'The celebration adds no audio voices');
assert(/VEX.*DNA threshold reached\. Extraction is now available\./.test(cel)&&/ROOK.*Your call, Commander\. We can pull out or keep fighting\./.test(cel),'Requested dialogue, speakers in order');
assert(cel.indexOf("speaker: 'VEX'")<cel.indexOf("speaker: 'ROOK'"));
assert(!/drawRect\(LJS\.vec2\(W \/ 2, H \/ 2\), LJS\.vec2\(W,/.test(cel),'No fullscreen flash');
assert.equal(text.split('startExtractionCelebration()').length-1,2,'Defined once and triggered once');
const bank=region(text,'function bankDna() {','/* CP4-E-R3: one-time DNA Milestone 50 celebration');
assert(bank.includes('oldMilestone < ENDLESS_EXTRACTION_MILESTONE && endlessRun.milestone >= ENDLESS_EXTRACTION_MILESTONE')&&bank.indexOf('startExtractionCelebration()')>bank.indexOf('endlessDnaReward(')&&bank.indexOf('startExtractionCelebration()')>bank.indexOf('craft.scraps += scrapBonus'),'Triggered only on the genuine crossing bank, after the normal reward');
assert(!/startExtractionCelebration/.test(region(text,'function applyEndlessBoundary(','function startEndless(')),'Loading a save never triggers it');
assert(text.includes("c.reduced = !!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);"),'Reduced motion keeps only the HUD emblem, dialogue and toast');
console.log('PASS CP4-E-R3 exact boundary ('+boundary4.edits.length+' edits), protected regions, ESG policy, turret/upgrade contract, celebration contract');
