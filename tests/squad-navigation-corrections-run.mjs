import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,openSync,closeSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const suite=arg('suite','profile'),root=resolve(arg('out','_playtest/m43/cp4/b-r-20261108/'+suite));
if(existsSync(root))throw Error('Fresh output directory required');mkdirSync(root,{recursive:true});
let tasks=[];
if(suite==='profile'||suite==='final-profile'){
 const versions=suite==='profile'?['accepted','cp4b']:['candidate'];
 for(const browser of ['firefox','edge'])for(const mission of ['sample_zero','power_through'])for(const version of versions){
  tasks.push({name:browser+'-'+version+'-'+mission,args:['--action=profile','--browser='+browser,'--version='+version,'--mission='+mission,'--seconds=5','--stages=frozen-full,frozen-no3d,frozen-noShadows,fixed-nav,live,live-no3d,live-fixedDoors']});
 }
}else if(suite==='geometry-profile'){
 for(const version of ['accepted','candidate'])tasks.push({name:'firefox-'+version+'-geometry',args:['--action=profile','--browser=firefox','--version='+version,'--mission=sample_zero','--seconds=5','--stages=frozen-full,frozen-noFacility,frozen-no3d']});
}else if(suite==='deep-profile'){
 for(const version of ['cp4b','candidate'])tasks.push({name:'firefox-'+version+'-deep',args:['--action=profile','--browser=firefox','--version='+version,'--mission=sample_zero','--seconds=5','--stages=outside-frozen,outside-nav,outside-no3d']});
}else if(suite==='endless-profile'){
 for(const version of ['accepted','cp4b','candidate'])tasks.push({name:'firefox-'+version+'-endless',args:['--action=profile','--browser=firefox','--version='+version,'--mission=endless','--actors=15','--seconds=5','--stages=frozen-full,frozen-no3d,live,live-no3d']});
}else if(suite==='facing'){
 for(const browser of ['edge','firefox'])for(const version of ['cp4b','candidate'])tasks.push({name:browser+'-'+version+'-facing',args:['--action=facing','--browser='+browser,'--version='+version,'--mission=sample_zero']});
}else if(suite==='hold'){
 for(const browser of ['edge','firefox'])for(const mission of ['power_through','sample_zero'])tasks.push({name:browser+'-hold-'+mission,args:['--action=hold','--browser='+browser,'--version=candidate','--mission='+mission,...(mission==='sample_zero'?['--deeper']:[])]});
}else throw Error('Unknown suite');
const rows=[];
for(const t of tasks){const fd=openSync(resolve(root,t.name+'.log'),'wx'),started=Date.now();console.log('START',t.name);const code=await new Promise((done,reject)=>{const p=spawn(process.execPath,['tests/squad-navigation-corrections.mjs',...t.args,'--out='+resolve(root,t.name)],{stdio:['ignore',fd,fd],windowsHide:true});p.on('error',reject);p.on('close',done);});closeSync(fd);rows.push({...t,code,seconds:(Date.now()-started)/1000});writeFileSync(resolve(root,'runs.json'),JSON.stringify(rows,null,2));console.log(code===0?'PASS':'FAIL',t.name,rows.at(-1).seconds+'s');}
if(rows.some(r=>r.code!==0))process.exitCode=1;
