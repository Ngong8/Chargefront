// CP4-B-P source boundary. Removing exactly the reviewed rendering regions from the
// current chargefront.html must reproduce the pre-CP4-B-P candidate byte-for-byte.
// The CP4-B navigation boundary gate and the CP3-E audio gates are then re-run on
// that stripped source, and every pre-existing src module must be unchanged.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const BP='_playtest/m43/cp4/b-p-20261108/prepatch';
const norm=s=>s.replaceAll('\r\n','\n');
const sha=s=>createHash('sha256').update(s).digest('hex');
const prepatch=norm(readFileSync(BP+'/chargefront.html','utf8'));
const current=norm(readFileSync('chargefront.html','utf8'));
const section=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start,'region '+a.slice(0,40));return s.slice(start,end);};
const once=(s,a,b)=>{assert.equal(s.split(a).length-1,1,'expected once: '+a.slice(0,60));return s.replace(a,b);};
let stripped=current;
stripped=once(stripped,'<script src="src/render-visibility.js"></script>\n','');
stripped=once(stripped,'    initRenderVisibility();\n','');
stripped=once(stripped,section(stripped,'/* CP4-B-P rendering-only cell/portal visibility','function ensureLocalLightSlots() {'),'');
assert.equal(stripped.split('    resetRenderVisibility();\n').length-1,3,'three reclassification points');
stripped=stripped.replaceAll('    resetRenderVisibility();\n','');
stripped=once(stripped,'    renderVisibilityInfo() { return renderVisibility ? renderVisibility.info() : null; },\n    setRenderVisibility(on) { renderVisibilitySuspended = !on; return !!renderVisibility; },\n','');
stripped=once(stripped,'let MINIMAP_TERRAIN_STYLES = null;\n','');
stripped=once(stripped,section(stripped,'    /* CP4-B-P: the 900 terrain cells','    const toMini = '),section(prepatch,'    for (let py = 0; py < size; py += cell) {','    const toMini = '));
assert(!/CP4-B-P|renderVisibility|RENDER_VISIBILITY|MINIMAP_TERRAIN_STYLES/.test(stripped),'no CP4-B-P residue outside the reviewed regions');
assert.equal(sha(stripped),sha(prepatch),'Only the reviewed CP4-B-P rendering regions may differ from the pre-change candidate');
// Existing modules: identical to the pre-change snapshot hashes; the only new module is render-visibility.js.
const before=Object.fromEntries(readFileSync(BP+'/source-sha256.txt','utf8').trim().split('\n').map(l=>{const [h,p]=l.trim().split(/\s+\*?/);return [p.replace(/^\*/,''),h];}));
const modules=[...readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...readdirSync('src/world').filter(f=>f.endsWith('.js')).map(f=>'src/world/'+f)];
for(const path of modules){
 if(path==='src/render-visibility.js')continue;
 assert(before[path],'unexpected new module '+path);
 assert.equal(sha(readFileSync(path)),before[path],path+' changed');
}
for(const path of Object.keys(before).filter(p=>p.startsWith('src/')))assert(modules.includes(path),path+' missing');
// Re-run the CP4-B boundary gate and CP3-E audio gates against the stripped HTML.
const swap=code=>code.replace("readFileSync('chargefront.html','utf8')",'STRIPPED_HTML');
const inject='const STRIPPED_HTML='+JSON.stringify(stripped)+';\n';
let gate=readFileSync('tests/squad-navigation-preservation.mjs','utf8');assert(gate.includes("readFileSync('chargefront.html','utf8')"));
const g=spawnSync(process.execPath,['--input-type=module','-'],{input:swap(gate).replace(/^(import[^\n]+\n)+/m,m=>m+inject),encoding:'utf8',maxBuffer:1<<26});
assert.equal(g.status,0,g.stderr);process.stdout.write(g.stdout);
for(const [file,gateLine] of [['cp3ea-state.mjs','assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));'],['cp3ea2-state.mjs','assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));']]){
 let code=readFileSync('tests/'+file,'utf8');assert(code.includes(gateLine));
 code=code.replace("from './helpers/","from './tests/helpers/").replace(gateLine,'// Whole-source preservation: CP4-B gate on the CP4-B-P-stripped source above.');
 const r=spawnSync(process.execPath,['--input-type=module','-'],{input:code,encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);console.log('PASS audio behavioral assertions: '+file);
}
console.log('PASS CP4-B-P boundary: stripping the reviewed rendering regions reproduces the pre-change candidate exactly; existing src modules unchanged; CP4-B navigation and CP3-E audio gates pass on the stripped source');
