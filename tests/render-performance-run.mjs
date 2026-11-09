// CP4-B-P serialized suite runner for tests/render-performance.mjs. One browser at a time;
// versions are interleaved inside every repeat so slow drift affects all cohorts alike.
//   node tests/render-performance-run.mjs --suite=bench|shots|baseline --out=FRESH_DIR
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,openSync,closeSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const suite=arg('suite','bench'),root=resolve(arg('out','_playtest/m43/cp4/b-p-20261108/'+suite));
if(existsSync(root))throw Error('Fresh output directory required');mkdirSync(root,{recursive:true});
const tasks=[];
const stages=b=>b==='edge'?'live,frozen,frozen-gpu,frozen-no3d':'live,frozen,frozen-no3d';
if(suite==='bench'){
 const reps=+arg('reps','3');
 for(let rep=1;rep<=reps;rep++)for(const browser of ['firefox','edge'])for(const scene of ['m2','m3','m4','exterior','endless']){
  if(rep>2&&!['m2','m3'].includes(scene))continue;
  for(const version of rep%2?['prepatch','candidate']:['candidate','prepatch'])tasks.push({name:`r${rep}-${browser}-${version}-${scene}`,args:['--action=profile','--browser='+browser,'--version='+version,'--scene='+scene,'--seconds=5','--warmup=2','--stages='+stages(browser)]});
 }
}else if(suite==='baseline'){
 for(const browser of ['firefox','edge'])for(const scene of ['m2','m3','endless'])for(const version of ['accepted','cp4b'])tasks.push({name:`${browser}-${version}-${scene}`,args:['--action=profile','--browser='+browser,'--version='+version,'--scene='+scene,'--seconds=5','--warmup=2','--stages='+stages(browser)]});
}else if(suite==='shots'){
 for(const browser of (arg('browsers','edge,firefox')).split(','))for(const scene of ['m2','m3','m4','exterior','endless'])for(const version of ['prepatch','prepatch-repeat','candidate'])
  tasks.push({name:`${browser}-${version}-${scene}`,args:['--action=shots','--browser='+browser,'--version='+version.replace('-repeat',''),'--scene='+scene]});
}else if(suite==='long'){
 // Longer normal-speed samples of the heaviest Campaign views, interleaved, plus a no-3D pacing control.
 for(const browser of ['firefox','edge'])for(const [scene,pose] of [['m2','1'],['m3','2']])for(const version of ['prepatch','candidate','prepatch','candidate'])
  tasks.push({name:`${browser}-${version}-${scene}-p${pose}-${tasks.filter(t=>t.name.startsWith(browser+'-'+version+'-'+scene)).length+1}`,args:['--action=profile','--browser='+browser,'--version='+version,'--scene='+scene,'--poses='+pose,'--seconds=30','--warmup=3','--stages=live,frozen-no3d']});
}else if(suite==='walk'){
 for(const browser of ['edge','firefox'])for(const scene of ['m2','m3'])tasks.push({name:`${browser}-${scene}`,args:['--action=walk','--browser='+browser,'--version=candidate','--scene='+scene,'--poses=0','--actors=0']});
}else if(suite==='leak'){
 for(const browser of ['edge','firefox'])for(const scene of ['m2','m3','m4'])tasks.push({name:`${browser}-${scene}`,args:['--action=leak','--browser='+browser,'--version=candidate','--scene='+scene,'--poses=0','--doors=natural,open,closed']});
}else if(suite==='minimap'){
 for(const browser of ['edge','firefox'])for(const scene of ['m2','endless'])tasks.push({name:`${browser}-${scene}`,args:['--action=minimap','--browser='+browser,'--version=candidate','--scene='+scene,'--poses=0']});
}else if(suite==='inventory'){
 for(const scene of ['m2','m3','m4','exterior','endless'])for(const version of ['prepatch','candidate'])tasks.push({name:`edge-${version}-${scene}`,args:['--action=inventory','--browser=edge','--version='+version,'--scene='+scene]});
}else throw Error('Unknown suite');
const rows=[];
for(const t of tasks){const fd=openSync(resolve(root,t.name+'.log'),'wx'),started=Date.now();console.log('START',t.name);
 const code=await new Promise((done,reject)=>{const p=spawn(process.execPath,['tests/render-performance.mjs',...t.args,'--out='+resolve(root,t.name)],{stdio:['ignore',fd,fd],windowsHide:true});p.on('error',reject);p.on('close',done);});
 closeSync(fd);rows.push({...t,code,seconds:(Date.now()-started)/1000});writeFileSync(resolve(root,'runs.json'),JSON.stringify(rows,null,2));console.log(code===0?'PASS':'FAIL',t.name,rows.at(-1).seconds+'s');}
if(rows.some(r=>r.code!==0))process.exitCode=1;
