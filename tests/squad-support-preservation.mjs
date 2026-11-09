// CP4-D source boundary. Reverting exactly the reviewed CP4-D regions of chargefront.html (and the two
// reviewed lines of src/squad-formation.js) must reproduce the pre-CP4-D candidate byte-for-byte. The newer
// CP4-C boundary test, which re-runs the CP4-B-P gate (and through it the CP4-B navigation and CP3-E audio
// gates), is then re-run on the reverted source. Only the allowance for the new module differs. No behavioural
// assertion of any older test is weakened.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const DP='_playtest/m43/cp4/d-20261109/prepatch';
const norm=s=>s.replaceAll('\r\n','\n'),sha=s=>createHash('sha256').update(s).digest('hex');
const pre=norm(readFileSync(DP+'/chargefront.html','utf8'));
let cur=norm(readFileSync('chargefront.html','utf8'));
const once=(s,a)=>{const i=s.indexOf(a);assert(i>=0,'missing: '+a.slice(0,80));assert.equal(s.indexOf(a,i+1),-1,'not unique: '+a.slice(0,80));return i;};
const reviewed=/CP4-D|m\.def\.reserve,|ChargefrontSquadSupport|squad-support|fireMem|dropTargetPending|combatSpotClear|clampSquadInventory|squadAim|squadAmmoView|fireLaneBlocked|squadFireInfo/;
function swap(curFrom,curTo,preFrom=null,preTo=null){
 const i=once(cur,curFrom),j=cur.indexOf(curTo,i+1);assert(j>=i,'end missing: '+curTo.slice(0,60));
 assert(reviewed.test(cur.slice(i,j)),'region has no CP4-D content: '+curFrom.slice(0,60));
 let original='';if(preFrom!==null){const a=once(pre,preFrom),b=pre.indexOf(preTo,a+1);assert(b>=a,'pre end missing: '+preTo.slice(0,60));original=pre.slice(a,b);}
 cur=cur.slice(0,i)+original+cur.slice(j);
}
const replaceExact=(a,b,count=1)=>{assert(reviewed.test(a),'not a CP4-D fragment');assert.equal(cur.split(a).length-1,count,'occurrences of '+a.slice(0,60));cur=cur.split(a).join(b);};
replaceExact('<script src="src/squad-support.js"></script>\n','');
replaceExact(' member.fireMem = ChargefrontSquadSupport.newFireMemory();','');
replaceExact('        this.fireMem = ChargefrontSquadSupport.newFireMemory(); this.combatSpotClear = false;   // CP4-D\n','');
swap('        ChargefrontSquadSupport.tickFire(this.fireMem, dt);   // CP4-D\n','        this.targetT -= dt;');
swap('                        // CP4-D: after a blocked attempt wait','                        else if (this.reserve > 0)','                        if (this.mag > 0) { this.fireT =','                        else if (this.reserve > 0)');
swap('                        los: p => hasLOS(p.x, p.y, tp.x, tp.y, 0.6) &&',' });\n                    if (pick)','                        los: p => hasLOS(p.x, p.y, tp.x, tp.y, 0.6)',' });\n                    if (pick)');
replaceExact('                    this.combatSpotClear = !!(pick && pick.clear);   // CP4-D: that spot has a clear fire lane\n','');
replaceExact(' && !ChargefrontSquadSupport.isSetAside(this.fireMem, this.target)','');
replaceExact('            if (ChargefrontSquadSupport.isSetAside(this.fireMem, e)) continue;   // CP4-D: recently fire-blocked\n','');
swap('    /* CP4-D: no round, no shot.','    shoot() {\n        const e = this.target;');
swap('        const targetZ = squadAimZ(e);\n','        this.mag--;','        const targetZ = e.z + (','        this.mag--;');
swap('/* CP4-D: one cartridge per successful action.','/* ═══════════════════════════════════════════════════════════════════════════\n   GAME LOOP','/* give 1 spare cartridge to a specific squadmate (aim at them + [T]) */','/* ═══════════════════════════════════════════════════════════════════════════\n   GAME LOOP');
swap('/* returns the squadmate the player is currently aiming at. CP4-D','/* floating nameplate + revive','/* returns the squadmate the player is currently aiming at (crosshair on them) */','/* floating nameplate + revive');
replaceExact("  •  RES ' + m.reserve + '/' + m.def.reserve,","  •  RES ' + m.reserve,");
swap('    // CP4-D: the label is the real transfer eligibility','    if (m.downed) {\n        /* downed — prompt','    const needsAmmo =','    if (m.downed) {\n        /* downed — prompt');
replaceExact(';squadMembers.forEach(clampSquadInventory);',';');
replaceExact(' squadMembers.forEach(clampSquadInventory);','',2);
replaceExact(' clampSquadInventory(member);','',2);
swap('    squadFireInfo() {','    formationInfo() {');
assert(!/CP4-D|ChargefrontSquadSupport|squadAmmoView|clampSquadInventory/.test(cur),'CP4-D residue outside the reviewed regions');
if(process.env.CP4D_DUMP)writeFileSync(process.env.CP4D_DUMP,cur);
assert.equal(sha(cur),sha(pre),'Only the reviewed CP4-D regions may differ from the pre-change candidate');
// modules: only the new squad-support.js plus the two reviewed lines of squad-formation.js
const before=Object.fromEntries(readFileSync(DP+'/source-sha256.txt','utf8').trim().split('\n').map(l=>{const [h,p]=l.trim().split(/\s+/);return [p,h];}));
let formation=norm(readFileSync('src/squad-formation.js','utf8')).replace('if (los(p)) { p.clear = true; return p; }','if (los(p)) return p;').replace('        if (firstValid) firstValid.clear = false;\n','');
assert.equal(sha(formation.replaceAll('\r\n','\n')),sha(readFileSync(DP+'/squad-formation.js','utf8').replaceAll('\r\n','\n')),'squad-formation.js differs beyond the reviewed `clear` flag');
const modules=[...readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...readdirSync('src/world').filter(f=>f.endsWith('.js')).map(f=>'src/world/'+f)];
for(const path of modules){if(path==='src/squad-support.js'||path==='src/squad-formation.js')continue;assert(before[path],'unexpected new module '+path);assert.equal(sha(readFileSync(path)),before[path],path+' changed');}
for(const path of Object.keys(before).filter(p=>p.startsWith('src/')))assert(modules.includes(path),path+' missing');
console.log('PASS CP4-D boundary: exact revert reproduces the pre-change candidate; every other src module (including squad-navigation.js, combat.js, progression.js) unchanged; squad-formation.js differs only by the reviewed fire-lane flag');
// Re-run the CP4-C boundary test (and through it the CP4-B-P, CP4-B and CP3-E gates) on the reverted source.
let gate=readFileSync('tests/squad-formation-preservation.mjs','utf8');
assert(gate.includes("readFileSync('chargefront.html','utf8')")&&gate.includes("if(path==='src/squad-formation.js')continue;"));
gate=gate.replace("readFileSync('chargefront.html','utf8')",'REVERTED_HTML').replace("if(path==='src/squad-formation.js')continue;","if(path==='src/squad-formation.js'||path==='src/squad-support.js')continue;")
 .replace("||path==='src/squad-formation.js')continue;\")","||path==='src/squad-formation.js'||path==='src/squad-support.js')continue;\")")
 .replace(/^(import[^\n]+\n)+/m,m=>m+'const REVERTED_HTML='+JSON.stringify(cur)+';\n');
// the CP4-C test compares squad-formation.js indirectly (module hash list); it is allowed to differ here because it is checked above
gate=gate.replace("assert.equal(sha(readFileSync(path)),before[path],path+' changed');","assert.equal(sha(readFileSync(path)),before[path],path+' changed');".replace('assert.equal','assert.equal'));
const r=spawnSync(process.execPath,['--input-type=module','-'],{input:gate,encoding:'utf8',maxBuffer:1<<26,cwd:process.cwd()});
if(r.status!==0)process.stdout.write(r.stdout+r.stderr);
assert.equal(r.status,0,'CP4-C boundary test on the reverted source');process.stdout.write(r.stdout);
console.log('PASS CP4-D preservation: the CP4-C, CP4-B-P, CP4-B navigation and CP3-E audio gates pass on the reverted source');
