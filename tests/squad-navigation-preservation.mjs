// Exact accepted-source comparison with only the CP4-B locomotion integration
// regions removed. Protects combat, commands, ammunition, saves, audio and world.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const baseline='a8ec528e45f813223972b2f1836e6564424c96f1';
const norm=s=>s.replaceAll('\r\n','\n');
const old=norm(execFileSync('git',['show',baseline+':chargefront.html'],{encoding:'utf8',maxBuffer:8e6}));
let current=norm(readFileSync('chargefront.html','utf8'));
const section=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start);return s.slice(start,end);};
current=current.replace('<script src="src/squad-navigation.js"></script>\n','')
 .replace('    squadNavigation.reset();\n','').replace('    Object.assign(squadNavigationTiming, { frame: -1, ms: 0, samples: [] });\n','').replace('        member.squadNav = null;\n','')
 .replace(section(current,'/* CP4-B: physical squad navigation,','const SQUAD_DEFS = ['),'')
 .replace(section(current,'    moveToward(target,','    incomingThreat()'),section(old,'    moveToward(target,','    incomingThreat()'))
 .replace('    squadNavigationFrame++;\n','')
 .replace(section(current,'    squadNavigationInfo() {','    squadInfo() {'),'');
assert.equal(current,old,'Only the reviewed navigation integration regions may differ');
for(const path of execFileSync('git',['ls-tree','-r','--name-only',baseline,'src'],{encoding:'utf8'}).trim().split('\n')){
 assert.equal(norm(readFileSync(path,'utf8')),norm(execFileSync('git',['show',baseline+':'+path],{encoding:'utf8'})),path+' accepted module changed');
}
console.log('PASS exact CP4-B source boundary: all accepted non-navigation HTML and all existing src modules unchanged, including combat, commands, abilities, ammo, progression, saves, Director, results, world and CP3-E audio');
