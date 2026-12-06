import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('chargefront.html','utf8');
const source=html.slice(html.indexOf('let endlessDebugDna ='),html.indexOf('function resetEndlessRun()'));
let key='',clears=0;
const c={mode:'endless',phase:1,P:{ENDLESS:1},player:{dead:false},resultScreen:null,endingTransition:null,
 LJS:{keyIsDown:k=>k==='AltLeft',keyWasPressed:k=>k===key},notify(){},upgradeMenu:false,
 endlessRun:{wave:0,dnaBanked:12,milestone:4,upgradeStacks:{},turretOwned:false,turretSlots:[]},endlessTurrets:[],ENDLESS_TURRET_MAX:3,
 clearEndlessCombatEntities(){clears++},startEndlessWave(){c.endlessRun.wave++;c.endlessRun.waveActive=true},
 deployEndlessTurret(){c.endlessTurrets.push({});c.endlessRun.turretSlots=c.endlessTurrets.map((_,x)=>({x,y:0}));c.endlessRun.turretOwned=true;return true},
 clearEndlessTurrets(){c.endlessTurrets=[]},restoreEndlessTurrets(slots){c.endlessRun.turretSlots=slots;c.endlessTurrets=slots.map(()=>({}))}};
vm.createContext(c);vm.runInContext(source,c);
for(const [i,wave] of [1,5,10,20,30,50].entries()){key='Digit'+(i+1);assert(c.debugEndlessHotkeys());assert.equal(c.endlessRun.wave,wave)}
assert.equal(clears,6);key='KeyD';c.debugEndlessHotkeys();assert.equal(c.endlessRun.milestone,50);assert.equal(c.endlessRun.dnaBanked,150);c.debugEndlessHotkeys();assert.equal(c.endlessRun.dnaBanked,12);assert.equal(c.endlessRun.milestone,4);
key='KeyT';c.debugEndlessHotkeys();assert.equal(c.endlessTurrets.length,3);c.debugEndlessHotkeys();assert.equal(c.endlessTurrets.length,0);assert.equal(c.endlessRun.turretOwned,false);
c.mode='campaign';assert.equal(c.debugEndlessHotkeys(),false);c.mode='endless';c.player.dead=true;assert.equal(c.debugEndlessHotkeys(),false);c.player.dead=false;c.resultScreen={};assert.equal(c.debugEndlessHotkeys(),false);
console.log('PASS six wave presets, reversible DNA/turret toggles, Campaign/death/results guards');
