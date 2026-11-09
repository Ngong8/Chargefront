// CP4-C source boundary. Reverting exactly the reviewed CP4-C regions of chargefront.html must
// reproduce the pre-CP4-C candidate (the CP4-B-P-reviewed source) byte-for-byte; every pre-existing
// src module must be unchanged. The newer CP4-B-P gate (which itself re-runs the CP4-B navigation and
// CP3-E audio gates) is then re-run, unmodified apart from reading the reverted source, so combat,
// targeting, ammunition, abilities, progression, saves, Director, results, audio and rendering are
// protected exactly as reviewed. No behavioural assertion of any older test is weakened.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const CP='_playtest/m43/cp4/c-20261109/prepatch';
const norm=s=>s.replaceAll('\r\n','\n'),sha=s=>createHash('sha256').update(s).digest('hex');
const pre=norm(readFileSync(CP+'/chargefront.html','utf8'));
let cur=norm(readFileSync('chargefront.html','utf8'));
const once=(s,a)=>{const i=s.indexOf(a);assert(i>=0,'missing: '+a.slice(0,70));assert.equal(s.indexOf(a,i+1),-1,'not unique: '+a.slice(0,70));return i;};
const reviewed=/CP4-C|squad-formation|squadFormation|squadArbiter|\.arb\b|direct|applySquadCommand|formationInfo|rawFormationSpot|pursuitFrom|tacticalElapsed/;
function swap(curFrom,curTo,preFrom=null,preTo=null){            // replace cur[curFrom..curTo) by pre[preFrom..preTo)
 const i=once(cur,curFrom),j=cur.indexOf(curTo,i+curFrom.length>i?i:i);assert(j>=i,'end missing: '+curTo.slice(0,60));
 const text=cur.slice(i,j);assert(reviewed.test(text),'region has no CP4-C content: '+curFrom.slice(0,60));
 let original='';if(preFrom!==null){const a=once(pre,preFrom),b=pre.indexOf(preTo,a);assert(b>=a,'pre end missing: '+preTo.slice(0,60));original=pre.slice(a,b);}
 cur=cur.slice(0,i)+original+cur.slice(j);
}
const replaceExact=(a,b)=>{const i=once(cur,a);assert(reviewed.test(a),'not a CP4-C line');cur=cur.slice(0,i)+b+cur.slice(i+a.length);};
const SQUAD_END='    update() {\n        const dt = LJS.timeDelta;\n        if (this.downed) {';
replaceExact('<script src="src/squad-formation.js"></script>\n','');
replaceExact('    squadFormation.reset();\n','');
replaceExact('        member.squadNav = null; member.arb = squadArbiter.create(); member.tacticalElapsed = 0; member.pursuitFrom = null;\n','        member.squadNav = null;\n');
swap('/* CP4-C: formation geometry, regroup latch','const SQUAD_AI_MODE = Object.freeze(');
replaceExact('        this.arb = squadArbiter.create(); this.tacticalElapsed = 0; this.pursuitFrom = null;   // CP4-C\n','');
swap('    revive() {\n        this.downed = false; this.hp',SQUAD_END,'    revive() { this.downed = false;',SQUAD_END);
swap('        // CP4-C: last-seen pursuit is obsolete','        if (this.breakT > 0) {');
replaceExact(' this.lastSeenT = 2.5; this.pursuitFrom = { x: player.pos.x, y: player.pos.y }; }',' this.lastSeenT = 2.5; }');
swap('                    // CP4-C: preferred range first','                }\n                if (Math.abs(d - preferred) > 3','                    this.combatSpot.x = this.target.pos.x - Math.cos(facing) * preferred','                }\n                if (Math.abs(d - preferred) > 3');
replaceExact('faceMovement = true, direct = false) {','faceMovement = true) {');
swap('        // CP4-C: `direct` is a short','        const distance = Math.hypot(moveTarget.x - this.pos.x','        const portal=mode===\'campaign\'','        const distance = Math.hypot(moveTarget.x - this.pos.x');
swap('    updateEvasion(dt) {','    acquireTarget() {','    updateEvasion(dt) {','    acquireTarget() {');
swap('/* CP4-C command transition','\n\n/* ═══','function issueCommand(cmd) {','\n\n/* ═══');
replaceExact("    commandSquad(command) { if (!['assist', 'spread', 'hold'].includes(command)) return false; applySquadCommand(command); return true; },","    commandSquad(command) { if (!['assist', 'spread', 'hold'].includes(command)) return false; squadCommand = command; if (command === 'hold') for (const member of squadMembers) { member.holdPos.x = member.pos.x; member.holdPos.y = member.pos.y; } return true; },");
swap('    formationInfo() {','    squadInfo() {');
assert(!/CP4-C|squadFormation|squadArbiter/.test(cur),'CP4-C residue outside the reviewed regions');
assert.equal(sha(cur),sha(pre),'Only the reviewed CP4-C regions may differ from the pre-change candidate');
// Existing modules unchanged; the only new module is squad-formation.js.
const before=Object.fromEntries(readFileSync(CP+'/source-sha256.txt','utf8').trim().split('\n').map(l=>{const [h,p]=l.trim().split(/\s+/);return [p,h];}));
const modules=[...readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...readdirSync('src/world').filter(f=>f.endsWith('.js')).map(f=>'src/world/'+f)];
for(const path of modules){if(path==='src/squad-formation.js')continue;assert(before[path],'unexpected new module '+path);assert.equal(sha(readFileSync(path)),before[path],path+' changed');}
for(const path of Object.keys(before).filter(p=>p.startsWith('src/')))assert(modules.includes(path),path+' missing');
console.log('PASS CP4-C boundary: exact revert reproduces the pre-change candidate; all pre-existing src modules (including squad-navigation.js) unchanged');
// Re-run the CP4-B-P boundary gate (and, through it, the CP4-B navigation and CP3-E audio gates) on the reverted source.
let gate=readFileSync('tests/render-performance-preservation.mjs','utf8');
assert(gate.includes("readFileSync('chargefront.html','utf8')")&&gate.includes("if(path==='src/render-visibility.js')continue;"));
gate=gate.replace("readFileSync('chargefront.html','utf8')",'REVERTED_HTML').replace("if(path==='src/render-visibility.js')continue;","if(path==='src/render-visibility.js'||path==='src/squad-formation.js')continue;")
 .replace(/^(import[^\n]+\n)+/m,m=>m+'const REVERTED_HTML='+JSON.stringify(cur)+';\n');
// that gate compares against its own prepatch snapshot hashes, which predate CP4-C only for src modules it lists; none changed.
const r=spawnSync(process.execPath,['--input-type=module','-'],{input:gate,encoding:'utf8',maxBuffer:1<<26,cwd:process.cwd()});
if(r.status!==0)process.stdout.write(r.stdout+r.stderr);
assert.equal(r.status,0,'CP4-B-P boundary gate on the reverted source');process.stdout.write(r.stdout);
console.log('PASS CP4-C preservation: the CP4-B-P boundary gate, CP4-B navigation gate and CP3-E audio gates pass on the reverted source');
