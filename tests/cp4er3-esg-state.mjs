// CP4-E-R3 package A: ESG explosive status policy and Drone movement slow (Node, deterministic, source-extracted).
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {policySource} from './helpers/cp4er1-source.mjs';
const h=readFileSync('chargefront.html','utf8').replaceAll('\r\n','\n'),ctx={};
vm.runInNewContext(policySource()+';this.P={ARC_STATUS,ESG_STATUS,ELECTRIC_STUN_TIME,DRONE_SLOW,applyArcStatus,applyEsgStatus,tickArcStatus};',ctx);
const P=ctx.P;
const stats=vm.runInNewContext(h.slice(h.indexOf('const ENEMY_STATS ='),h.indexOf('/* Kamikaze runner tuning'))+';ENEMY_STATS');
const spec={skitter:1,runner:1,spitter:.55,screecher:.55,shielded:.55,tunneler:.55,support:.55,artillery:.55,brute:.1,carrier:.1,boss:.05,drone:0};
// ── policy table: every actual authored archetype, exactly the requested odds ─────────────────────────────
assert.deepEqual(Object.keys(P.ESG_STATUS).sort(),Object.keys(stats).sort(),'Every authored archetype has an ESG policy (and no extras)');
for(const [type,chance] of Object.entries(spec))assert.equal(P.ESG_STATUS[type].chance,chance,type);
// ESG is at least as strong as ARC against ordinary/specialist contacts and never weaker against the heavies' resistance intervals.
for(const type of Object.keys(spec)){
 const arc=P.ARC_STATUS[type],esg=P.ESG_STATUS[type];
 if(arc.tier==='ordinary')assert.equal(esg.chance,arc.chance);
 if(arc.tier==='medium')assert(esg.chance>arc.chance,'ESG stronger than ARC for '+type);
 if(arc.tier==='large')assert(esg.chance>=arc.chance&&esg.chance<=.1,'Heavy odds stay low for '+type);
 if(arc.tier==='drone')assert.equal(esg.chance,0);
}
assert.equal(P.ELECTRIC_STUN_TIME,.65,'Stun duration preserved from ARC');
// ── one roll per blast per actor; stun success and failure; interval locking ────────────────────────────
for(const type of Object.keys(spec)){
 const arc=P.ARC_STATUS[type];
 if(arc.tier==='drone')continue;
 let rolls=0;const e={type,stunT:0};const hit=P.applyEsgStatus(e,()=>{rolls++;return 0;});
 assert.equal(hit,true,type+' success');assert(Math.abs(e.stunT-.65)<1e-9,type+' stun duration');
 assert(rolls<=1,'At most one roll');
 if(arc.interval){const r2=P.applyEsgStatus(e,()=>{rolls++;return 0;});assert.equal(r2,false,type+' resisted inside its interval');assert.equal(rolls,1);}
 const fail={type,stunT:0};const ok=P.applyEsgStatus(fail,()=>.999);
 if(spec[type]<1){assert.equal(ok,false);assert.equal(fail.stunT,0);if(arc.interval)assert.equal(fail.arcResistT,arc.interval,'Failed rolls lock too');}
 // stun never shortens or clears another source
 const other={type,stunT:1.6};P.applyEsgStatus(other,()=>0);assert.equal(other.stunT,1.6);
}
// ── seeded success rates ────────────────────────────────────────────────────────────────────────────────
const lcg=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const rates={};
for(const [type,chance] of Object.entries(spec)){
 if(type==='drone')continue;
 const r=lcg(20261113);let hits=0;const N=20000;
 for(let i=0;i<N;i++){const e={type,stunT:0,arcResistT:0};if(P.applyEsgStatus(e,r))hits++;}
 rates[type]={configured:chance,observed:+(hits/N).toFixed(4),n:N};
 assert(Math.abs(hits/N-chance)<.012,type+' rate '+hits/N);
}
// ── heavy and boss repeated blasts / alternating ARC and ESG cannot stunlock ────────────────────────────
const stunlock={};
for(const type of ['brute','carrier','boss']){
 const iv=P.ARC_STATUS[type].interval;
 // ESG every 0.5 s for 600 s: rolls only when the 3 s resistance has expired.
 for(const mode of ['esg','alternate','arc-only']){
  const e={type,stunT:0,arcResistT:0};let rolls=0,stunTime=0;const dt=.01,r=()=>{rolls++;return 0;};   // worst case: every roll succeeds
  for(let i=0;i<60000;i++){
   P.tickArcStatus(e,dt);
   if(e.stunT>0){stunTime+=Math.min(dt,e.stunT);e.stunT=Math.max(0,e.stunT-dt);}
   if(i%50===0){ if(mode==='esg'||(mode==='alternate'&&i%100===0))P.applyEsgStatus(e,r);else P.applyArcStatus(e,r);}
   if(mode==='alternate'&&i%100===50)P.applyArcStatus(e,r);
  }
  stunlock[type+':'+mode]={rolls,stunSeconds:+stunTime.toFixed(2),ceiling:+(.65/iv).toFixed(3)};
  assert(rolls<=Math.ceil(600/iv)+1,type+' '+mode+' bounded by the interval: '+rolls);
  assert(stunTime/600<=.65/iv+.01,type+' '+mode+' stun duty cycle never exceeds '+(.65/iv));
 }
}
// ── Stun bonus (STATIC LATTICE): non-heavy only ────────────────────────────────────────────────────────
{const a={type:'runner',stunT:0};P.applyEsgStatus(a,()=>0,.4);assert(Math.abs(a.stunT-1.05)<1e-9);
 const b={type:'boss',stunT:0};P.applyEsgStatus(b,()=>0,.4);assert(Math.abs(b.stunT-.65)<1e-9,'Heavies never gain the duration bonus');
 const c={type:'brute',stunT:0};P.applyEsgStatus(c,()=>0,.4);assert(Math.abs(c.stunT-.65)<1e-9);}
// ── Drone: never stunned, slow refreshes without stacking, movement 0.60x, attack timing 0.75x ───────────
{
 assert.deepEqual({...P.DRONE_SLOW},{time:2,move:.6,attack:.75});
 for(const source of ['arc','esg']){
  const d={type:'drone',stunT:0,speed:8,attackCd:.72};
  for(let i=0;i<50;i++)(source==='arc'?P.applyArcStatus:P.applyEsgStatus)(d,()=>0);
  assert.equal(d.stunT,0,source+' never stuns a Drone');assert.equal(d.arcSlowT,2,source+' slow duration');assert.equal(d.speed,8);assert.equal(d.attackCd,.72,'Base values never mutated');
 }
 // ARC then ESG then ARC: still a single 2 s slow, one 0.60 multiplier.
 const d={type:'drone',stunT:0};P.applyArcStatus(d);P.tickArcStatus(d,.5);P.applyEsgStatus(d);P.applyArcStatus(d);assert.equal(d.arcSlowT,2,'Refresh, not stack');
 let travelled=0,normal=0,attack=0;const dt=1/60;
 for(let i=0;i<300;i++){const a=P.tickArcStatus(d,dt);travelled+=d.moveScale*dt;normal+=dt;attack+=a;}
 assert(Math.abs(d.moveScale-1)<1e-12&&d.arcSlowT===0,'Clean restoration after expiry');
 // 2 s slowed at .60 + 3 s normal.
 assert(Math.abs(travelled-(2*.6+3))<1e-6,'Movement integrates to 0.60x for exactly the slowed time: '+travelled);
 assert(Math.abs(attack-(2*.75+3))<1e-6,'Attack timing keeps 0.75x: '+attack);
 const x={type:'drone',arcSlowT:1};P.tickArcStatus(x,.1);assert(Math.abs(x.moveScale-.6)<1e-12);
 const crossing={type:'drone',arcSlowT:.02};P.tickArcStatus(crossing,.1);assert(Math.abs(crossing.moveScale-(1-.2*.4))<1e-9,'Expiry-crossing frame integrates partially');
 assert(Math.abs(P.tickArcStatus({type:'drone',arcSlowT:.02},.1)-.095)<1e-9,'ARC attack-time integration unchanged');
 const ground={type:'runner',arcSlowT:2};P.tickArcStatus(ground,.1);assert.equal(ground.moveScale,1,'Non-drones are never slowed');
}
// ── dead / dying actors: no status ─────────────────────────────────────────────────────────────────────
{for(const k of ['dead','dying']){const e={type:'runner',stunT:0,[k]:true};assert.equal(P.applyEsgStatus(e,()=>0),false);assert.equal(e.stunT,0);const d={type:'drone',[k]:true};P.applyEsgStatus(d);assert(!d.arcSlowT);}}
// ── source wiring: movement uses moveScale, the blast rolls once per actor, friendly-fire radius is unchanged ─
assert(h.includes('* (this.moveScale ?? 1);'),'Enemy movement reads the slow scale');
assert(h.includes('applyEsgStatus(e, Math.random, esgStunBonus())'));
assert.equal(h.split('applyEsgStatus(').length-1,2,'One definition and one blast call site (plus none elsewhere)');
const blast=h.slice(h.indexOf('    explode() {\n        const x = this.position.x'),h.indexOf('function updateGrenades'));
assert(blast.includes('const FRIENDLY_DAMAGE = 15;')&&blast.includes('if (pd < RAD) playerTakeDamage(blastDamage(FRIENDLY_DAMAGE, pd), false);')&&blast.includes('if (d < RAD) member.takeDamage(blastDamage(FRIENDLY_DAMAGE, d));'),'Friendly fire keeps the 16 m radius and 15 damage');
assert(blast.includes('const ENEMY_DAMAGE = 400 * (player.grenadeDmgMult || 1)'),'Damage unchanged');
console.log(JSON.stringify({rates,stunlock}));
console.log('PASS CP4-E-R3 ESG status policy');
