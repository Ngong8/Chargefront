// CP4-E-R3-R Node gate: exact R3-R boundary, protected regions, Runner arming audio contract, squad-ammo 5 m contract and the wave-gated turret / upgrade
// schedule on the real source. (Browser suites exercise the behaviour; this pins the rules.)
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {boundary5,sha,norm,revertToR3} from './helpers/cp4er3r-source.mjs';
const html=readFileSync('chargefront.html','utf8'),text=norm(html);
const region=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Nonempty region '+a);return s.slice(i,j);};
const check=spawnSync(process.execPath,['--check','--input-type=module'],{input:html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(check.status,0,check.stderr);
// 1. Exact boundary and scope.
const back=revertToR3();
const r3=JSON.parse(readFileSync('tests/fixtures/m43/cp4er3-candidate-manifest.json','utf8'));
assert.equal(boundary5.baseSha256,r3.files['chargefront.html'],'Boundary base is the reviewed R3 manifest hash');
const snap='_playtest/m43/cp4/e-r3-r-20261113/r3-candidate-snapshot/chargefront.html';
if(existsSync(snap))assert.equal(back,norm(readFileSync(snap,'utf8')),'Reverted source equals the preserved R3 snapshot');
assert.equal(sha(text),boundary5.resultSha256,'Current source is the reviewed R3-R result');
const ALLOWED=['transition-audio','squad-ammo','turret-waves','upgrade-waves','shop-ui','test-hook'];
for(const e of boundary5.edits)for(const c of e.category.split('+'))assert(ALLOWED.includes(c),'Edit '+e.id+' is inside the authorised scope: '+e.category);
const old=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json','utf8')).files;
for(const [p,h] of Object.entries(old).filter(([p])=>p!=='chargefront.html'))assert.equal(sha(norm(readFileSync(p,'utf8'))),h,p+' unchanged from RC (incl. src/squad-support.js and src/combat.js)');
// 2. Protected regions byte-identical to R3 (accepted systems: audio mixer, enemy stats, ESG/ARC status, evasion, relay defence, Director wave code, DNA, M4 ambush,
//    extraction, Endless turret actors, weapon-stat sync, the Milestone 50 celebration).
for(const [a,b] of [['const ENEMY_STATS =','/* Kamikaze runner tuning'],['const ARC_STATUS = Object.freeze({','function tickArcStatus('],['function createFlyingEvasion(','/* End CP4-E-R1 enemy policies. */'],['function createRelayDefense(','const relayDefense ='],
  ['const RELAY_SPAWN_LANES =','function findEndlessSpawnPoint'],['function updateRelays(dt)','function scatterHorde()'],['const SFX_MAX_ACTIVE =','/* distance-based volume'],['function ensureSfxBus(','/* distance-based volume'],
  ['function sfxGainFrom(','function ensureSfxCtx('],['function spawnEndlessGroup(','function auditEndlessStragglers'],['const ENDLESS_DNA_LADDER = [','function dnaLadderStacks('],
  ['function startEndlessWave()','function spawnEndlessGroup('],['function triggerHarvesterAmbush(','function resolveHarvesterAmbush'],['const TURRET_MIN_SEPARATION','/* fresh random offers appear once per intermission'],
  ['const EXTRACTION_CELEBRATION =','/* per-frame endless update'],['function endlessTurretStats()','/* Derive the player'],['function syncEndlessWeaponUpgrades()','const TURRET_MIN_SEPARATION']].filter(([a,b])=>text.includes(a)&&back.includes(a)&&text.includes(b)&&back.includes(b)))
 assert.equal(region(text,a,b),region(back,a,b),'Protected region '+a);
// 3. Runner arming audio: a local cue (full within 20 m, silent from 50 m); nothing else about the Runner changed.
const arming=region(text,'    updateArming(dt) {','    hoverHeight(dt) {');
assert(arming.includes('const beepGain = runnerBeepGain(this.pos.x, this.pos.y);')&&arming.includes("if (beepGain > 0 && this.armBeep === 0) playFileSfx(this.type === 'tunneler' ? 'tunnelerArm' : 'runnerArm', 0.7 * beepGain, 1);")&&arming.includes('this.armBeep++;'),'Beeps are positional; the beep schedule still advances');
assert(arming.includes("if (this.armT <= 0) this.detonate();"),'Detonation unchanged');
assert.equal(text.split("'tunnelerArm' : 'runnerArm'").length-1,1,'One arming-cue call site');
assert.equal(region(text,'    detonate() {','    updateArming(dt) {'),region(back,'    detonate() {','    updateArming(dt) {'),'Detonation (incl. its positional explode cue) unchanged');
const gain=vm.runInNewContext(region(text,'function runnerBeepGain(','// CP4-E-R3-R')+'\n;(x)=>runnerBeepGain(x,0)',{player:{pos:{x:0,y:0}},Math});
for(const [d,g] of [[0,1],[20,1],[35,.5],[50,0],[71,0],[400,0]])assert(Math.abs(gain(d)-g)<1e-9,'beep gain at '+d+' m = '+g);
// 4. Squad ammo: 5 m inclusive for every direct transfer path; no unfiltered fallback; support module untouched.
assert(text.includes('const SQUAD_AMMO_RANGE = ChargefrontSquadSupport.AIM.range;')&&vm.runInNewContext(readFileSync('src/squad-support.js','utf8')+';ChargefrontSquadSupport.AIM.range',{})===5,'5 m');
assert(text.includes('const squadAmmoInRange = (m) => squadAmmoDistance(m) <= SQUAD_AMMO_RANGE;'),'Inclusive world-space distance');
const give=region(text,'function giveSquadAmmo(m, remote = false) {','function shareAmmo()');
assert(give.indexOf('squadAmmoReachable(m)')>=0&&give.indexOf('squadAmmoReachable(m)')<give.indexOf('playerCombat.cartridges--'),'Range/LOS check precedes any consumption');
const share=region(text,'function shareAmmo() {','/* CP4-E-R3-R: contextual out-of-ammo indicator');
assert(share.includes('squadMembers.filter(squadAmmoReachable)')&&!/remoteRecipient\(squadMembers\.map/.test(share),'Fallback considers only reachable squadmates');
assert(!/remoteRecipient\(squadMembers\.map\(squadAmmoView\)\)/.test(text),'No unfiltered global recipient selection remains');
assert(text.includes('const squadOutOfAmmo = (m) => !m.downed && m.mag <= 0 && m.reserve <= 0;'),'Truly out of ammunition: empty magazine and no reserve');
assert(text.includes('drawSquadAmmoAlert(W, H);')&&text.includes("m.def.name + ' — OUT OF AMMO'")&&text.includes("'[T] GIVE CARTRIDGE TO '"),'HUD wording');
assert.equal(region(text,'function squadAimInfo() {','/* floating nameplate'),region(back,'function squadAimInfo() {','/* floating nameplate'),'Aimed selection (full-body T/H) unchanged');
// 5. Turret schedule and the wave-gated upgrade table (the real table evaluated with the shop helpers stubbed).
const tableSrc=region(text,'const ENDLESS_TURRET_MAX = 3;','/* rarity dice weights');
const ctx={upgradeCount:()=>0,playerCombat:{weapons:{}},endlessTurrets:[],planEndlessTurretSlot:()=>({}),deployEndlessTurret:()=>true,endlessRun:{}};
vm.runInNewContext(tableSrc+';this.T={ENDLESS_TURRET_MAX,ENDLESS_TURRET_COSTS,ENDLESS_TURRET_WAVES,ENDLESS_RELAY_UPGRADES};',ctx);
const {ENDLESS_TURRET_COSTS:COSTS,ENDLESS_TURRET_WAVES:WAVES,ENDLESS_RELAY_UPGRADES:UP}=ctx.T;
assert.deepEqual(JSON.parse(JSON.stringify(WAVES)),[10,18,30],'Turret unlock waves');
assert.deepEqual(JSON.parse(JSON.stringify(COSTS)),[{s:24,p:0},{s:50,p:3},{s:80,p:5}],'Turret prices (first = the pre-R3 price)');
const turret=UP.find(u=>u.id==='r_turret');assert.deepEqual(JSON.parse(JSON.stringify(turret.waves)),[10,18,30]);assert.equal(turret.maxStacks,3);assert.equal(turret.featured,true);
// every R3 weapon / ESG / turret entry has a strictly increasing wave schedule and costs that dominate the R3 prices
const r3table=(()=>{const c={upgradeCount:()=>0,playerCombat:{weapons:{}},endlessTurrets:[],planEndlessTurretSlot:()=>({}),deployEndlessTurret:()=>true,endlessRun:{}};const src=norm(readFileSync(snap,'utf8'));vm.runInNewContext(region(src,'const ENDLESS_TURRET_MAX = 3;','/* rarity dice weights')+';this.U=ENDLESS_RELAY_UPGRADES;',c);return c.U;})();
const R3IDS=['r_scmag','r_arcmag','r_pxmag','r_pellet','r_arcchain','r_arcrange','r_pxblast','r_esgblast','r_esgdur','r_tdmg','r_trate','r_trange'];
for(const id of R3IDS){
 const u=UP.find(x=>x.id===id),o=r3table.find(x=>x.id===id);
 assert(u.waves&&u.costs&&u.waves.length===u.costs.length&&u.waves.length===u.maxStacks,id+' has a schedule per tier');
 assert(u.waves.every((w,i)=>i===0||w>u.waves[i-1]),id+' tiers unlock strictly later');
 assert.deepEqual(JSON.parse(JSON.stringify(u.cost)),JSON.parse(JSON.stringify(u.costs[0])),id+' base price = tier-1 price');
 u.costs.forEach((c,i)=>{const r=o.cost;assert((c.s||0)>=(r.s||0)&&(c.p||0)>=(r.p||0)&&((c.s||0)>(r.s||0)||(c.p||0)>(r.p||0)),id+' tier '+(i+1)+' costs more than R3 ('+JSON.stringify(r)+')');});
 assert.equal(JSON.stringify(u.costs[1].s?{s:1}:{}),JSON.stringify({s:1}),id+' tier 2 still charges scrap');
 assert(u.costs[1].p>=1,id+' tier 2 needs Power Cells');
 assert(u.waves[0]>=8,id+' is not an early-game purchase (R3 offered it from wave 1-10)');
}
// accepted older entries keep their tier gate and price exactly (only GRENADE FAB gained a second tier)
const entry=(s,id)=>{const i=s.indexOf("{ id: '"+id+"'");assert(i>=0,id);return s.slice(i,s.indexOf('\n',i));};
const OLD=['r_dmg','r_rate','r_vit','r_shield','r_mag','r_field','r_player','r_crit','r_stam','r_mob','r_reload','r_bal','r_ammo','r_supply','r_ap','r_sarray','r_regen','r_leech','r_jump','r_cell','r_super','r_uplink','r_dnasync','r_craft','r_bastion','r_haste','r_lucky','r_heal','r_vacuum','r_twin'];
const srcOld=norm(readFileSync(snap,'utf8'));
for(const id of OLD)assert.equal(entry(text,id),entry(srcOld,id),'Accepted upgrade unchanged: '+id);
assert.equal(entry(text,'r_gren').replace(' waves: [5, 18], costs: [{ p: 1 }, { p: 2 }],',''),entry(srcOld,'r_gren'),'GRENADE FAB: same entry, second tier gated on wave 18 at 2 cells');
// the price actually charged follows the per-tier schedule (upgradeCost is what the card shows and what buyEndlessUpgrade deducts)
assert(text.includes('function upgradeCost(u) { const c = u.costs ? u.costs[Math.min(upgradeCount(u), u.costs.length - 1)]'),'upgradeCost reads the tier schedule');
// gate semantics in the source: purchases, saved/stale cards and the refresh all use the same predicate
const buy=region(text,'function buyEndlessUpgrade(i) {','/* ── waves ── */');
assert(buy.indexOf('upgradeWaveUnlocked(u)')>=0&&buy.indexOf('upgradeWaveUnlocked(u)')<buy.indexOf('craft.scraps -= c.s'),'The wave gate is checked before any charge');
assert(buy.includes('if (u.keepOffered && upgradeBuyable(u)) endlessUpgradeOffers[i] = u;'),'The next turret card is only kept while its gate is open');
assert(text.includes('function upgradeBuyable(u) {')&&text.includes('&& upgradeWaveUnlocked(u); }'),'Refresh draws only gate-open cards, so a locked featured turret returns its slot to the normal draw');
assert(text.includes('endlessUpgradeOffers = endlessUpgradeOffers.filter(upgradeBuyable);')&&text.includes('.filter(Boolean).filter(upgradeBuyable);'),'Stale and restored cards are filtered');
assert(text.includes("function upgradeWaveUnlocked(u) { return mode === 'endless' && endlessRun.wave >= upgradeWaveReq(u); }"),'Wave convention: the same Endless counter as the relay tiers (wave >= N)');
// economy untouched
for(const line of ['rewardRandom() < 0.14','Math.floor(endlessRun.dnaBanked / 3)','ChargefrontProgression.endlessDnaReward(','powerChance'])assert.equal(text.split(line).length,back.split(line).length,'Economy line unchanged: '+line);
assert.equal(region(text,'function endlessExtractionUnlocked()','let endlessRelay'),region(back,'function endlessExtractionUnlocked()','let endlessRelay'),'Extraction eligibility unchanged (no wave requirement)');
console.log('PASS CP4-E-R3-R exact boundary ('+boundary5.edits.length+' edits), protected regions, Runner cue, squad-ammo range, turret and upgrade wave schedule');
