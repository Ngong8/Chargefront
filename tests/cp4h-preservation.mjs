import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root='_playtest/m43/cp4/h-20261115',before=readFileSync(root+'/baseline/chargefront.html','utf8').replaceAll('\r\n','\n'),after=readFileSync('chargefront.html','utf8').replaceAll('\r\n','\n');
const hash=s=>createHash('sha256').update(s).digest('hex');
const span=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
const regions=[
 ['enemy_stats','const ENEMY_STATS =','/* Kamikaze runner'],
 ['bay_layout_config','const DRONE_BAY_LAYOUT =','let droneBayRuntime ='],
 ['bay_launch_route','    const hover = terrainHeight(slot.home.x','/* Per-enemy launch motion'],
 ['drone_burst','const DRONE_BURST','function rollDroneBurst'],
 ['attack_policy','    updateAttack(dt,victim,reach) {','    setSpawnScale('],
 ['upgrade_prices','const ENDLESS_RELAY_UPGRADES =','function endlessRarityColor'],
 ['dna_ladder','const ENDLESS_DNA_LADDER =','/* ═══ RELAY'],
 ['crafting','const CRAFT_COSTS','let deployT ='],
 ['reward_emission','        const rewardRandom =','    detonate()'],
 ['results_layout','    #campaign-result-screen {','</style>'],
];
const rows=regions.map(([id,a,b])=>{const x=span(before,a,b),y=span(after,a,b);assert.equal(y,x,id+' remains unchanged');return {id,sha256:hash(y),bytes:y.length}});
writeFileSync(root+'/preservation.json',JSON.stringify({passed:true,rows,htmlBefore:hash(before),htmlAfter:hash(after)},null,2));console.log('PASS CP4-H protected regions',rows.map(r=>r.id).join(', '));
