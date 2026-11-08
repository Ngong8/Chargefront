// CP3-E receipt runner. Existing suites own assertions; each attempt has a fresh
// evidence destination. Runs serially to avoid competing browser/GPU workloads.
import {spawn} from 'node:child_process';
import {mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve('_playtest/m43/cp3/e');
const batch=process.argv[2]||'state';
const groups={
 state:['combat-state','progression-state','objective-hud-state','relay-routing-state','environment-placement-state','campaign-terrain-state','enemy-tactics-state','results-state','cp2r-state','endless-terrain-state','endless-director-state','endless-economy-state','endless-replayability-state'],
 endless:['cp3r','endless-replayability','endless-economy'],
 campaign:['results-flow','endless-unlock','campaign-tactics'],
 matrix:['endless-terrain','endless-terrain firefox','tactical-ai','tactical-ai firefox','enemy-cover','enemy-cover firefox','results-flow firefox','endless-unlock firefox','campaign-tactics firefox'],
 facility:['facility-e-integration','facility-e-integration firefox','facility-regression','facility-regression firefox','facility-persistent-lighting','facility-persistent-lighting firefox'],
 final:['cp3r','cp3r firefox','endless-economy','endless-director --only=lifecycle','results-flow','endless-terrain','endless-terrain firefox','tactical-ai','tactical-ai firefox','enemy-cover','enemy-cover firefox','results-flow firefox','endless-unlock firefox','campaign-tactics firefox','facility-e-integration','facility-e-integration firefox','facility-regression','facility-regression firefox','facility-persistent-lighting','facility-persistent-lighting firefox','cp3e-extended','cp3e-extended firefox','sample-lockdown-live','sample-lockdown-live firefox'],
};
const jobs=groups[batch]||process.argv.slice(3);
const receipt=resolve(root,batch+'-runs.json');
if(existsSync(receipt))throw Error('Use a new batch name; preserve prior receipts');
const rows=[];
for(const job of jobs){
 const [suite,...args]=job.split(' '),id=batch+'-'+job.replaceAll(' ','-'),out=resolve(root,id);
 if(existsSync(out))throw Error('Evidence already exists: '+out);
 if(suite.endsWith('-state'))mkdirSync(out,{recursive:true});
 const started=new Date(),log=[];
 console.log('START',job);
 const result=await new Promise(resolveResult=>{
  const p=spawn(process.execPath,['tests/'+suite+'.mjs',...args],{env:{...process.env,CF_ARTIFACT_DIR:out},stdio:['ignore','pipe','pipe']});
  const timer=setTimeout(()=>{p.kill();},600000);
  p.stdout.on('data',s=>log.push(s.toString()));p.stderr.on('data',s=>log.push(s.toString()));
  p.on('error',e=>log.push(String(e)));p.on('close',(code,signal)=>{clearTimeout(timer);resolveResult({code,signal});});
 });
 writeFileSync(resolve(root,id+'.log'),log.join(''));
 rows.push({job,started:started.toISOString(),seconds:(Date.now()-started)/1000,...result,log:id+'.log'});
 writeFileSync(receipt,JSON.stringify(rows,null,2));
 console.log(result.code===0?'PASS':'FAIL',job,rows.at(-1).seconds+'s');
 if(result.code!==0)console.log(log.join('').slice(-2400));
}
process.exitCode=rows.every(r=>r.code===0)?0:1;
