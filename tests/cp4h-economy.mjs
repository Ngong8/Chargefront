import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync} from 'node:fs';
import '../src/endless-director.js';
const root='_playtest/m43/cp4/h-20261115';
const get=file=>{const c=vm.createContext({});vm.runInContext(readFileSync(file,'utf8'),c);return c.ChargefrontProgression};
const before=get(root+'/baseline/progression.js'),after=get('src/progression.js');
const rows=[];
for(const mode of ['campaign','endless'])for(const table of mode==='campaign'?['scrap']:['scrap','lateScrap'])for(const [type,a] of Object.entries(after.economy[mode][table])){
 const b=before.economy[mode][table][type];
 assert.equal(a.min,b.min);assert.equal(a.max,b.max);
 assert(Math.abs(a.chance-Math.min(1,b.chance*(mode==='campaign'?1.15:.85)))<1e-9);
 rows.push({mode,table,type,before:b.chance,after:a.chance,min:a.min,max:a.max});
 for(const [p,expected] of [[a.chance,0],[a.chance-.000001,a.min]])assert.equal(after.scrapReward(type,()=>p< a.chance?0:p,mode,table==='lateScrap'?12:0),expected);
}
assert.equal(after.economy.endless.broodScrap.chance,.17);
for(const mode of ['campaign','endless'])assert.equal(after.economy[mode].powerChance,before.economy[mode].powerChance);
for(let n=0;n<200;n++)assert.equal(JSON.stringify(after.endlessDnaReward(n,n+7)),JSON.stringify(before.endlessDnaReward(n,n+7)));
assert.equal(JSON.stringify(after.reserves),JSON.stringify(before.reserves));
const expected=(p,mode,wave,roster)=>roster.reduce((sum,type)=>{const t=p.economy[mode],r=(mode==='endless'&&wave>=12?t.lateScrap:t.scrap)[type];return sum+r.chance*(r.min+r.max)/2},0);
const encounters=[];
for(const [id,roster] of Object.entries({m1:['skitter','skitter','runner','spitter'],relay:['skitter','runner','shielded','spitter','brute','carrier'],m3:Array(12).fill('drone'),m4:['boss','brute','shielded','spitter','drone','drone']}))encounters.push({id,before:expected(before,'campaign',0,roster),after:expected(after,'campaign',0,roster)});
for(const wave of [1,6,12,20,30,40,60]){let b=0,a=0,count=0;for(let seed=1;seed<=200;seed++){const r=ChargefrontEndlessDirector.plan(wave,seed).queue;b+=expected(before,'endless',wave,r);a+=expected(after,'endless',wave,r);count+=r.length}encounters.push({id:'wave'+wave,meanEnemies:count/200,before:b/200,after:a/200});assert(Math.abs(a/b-.85)<1e-10)}
writeFileSync(root+'/economy.json',JSON.stringify({rows,encounters},null,2));
console.log('PASS CP4-H probability tables, bundles, cells, reserves, dividends; expected income',JSON.stringify(encounters));
