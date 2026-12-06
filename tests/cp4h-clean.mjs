import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
const root='_playtest/m43/cp4/h-20261115',deadline=Date.now()+3600000;
while(true){let ready=false;try{ready=JSON.parse(readFileSync(root+'/followup.json')).length===6}catch{}if(ready)break;if(Date.now()>deadline)throw Error('Followup timeout');await new Promise(r=>setTimeout(r,1000));}
const jobs=[
 ...['edge','firefox'].flatMap(browser=>[true,false].map(before=>['cp4h-perf',[...(browser==='firefox'?['firefox']:[]),'--endless',...(before?['--before']:[])],'matched-endless-'+browser+'-'+(before?'before':'after')])),
 ['cp4h-endings',['--matrix','--video','--retry'],'presentation-clean-edge'],
 ['cp4h-endings',['firefox','--matrix','--retry'],'presentation-clean-firefox'],
 ['cp4h-review',[],'motion-clean-edge'],
];
const rows=[];
for(const [test,args,name] of jobs){const out=root+'/'+name,r=spawnSync(process.execPath,['tests/'+test+'.mjs',...args],{env:{...process.env,CF_ARTIFACT_DIR:out},encoding:'utf8',maxBuffer:24*1024*1024,timeout:1200000});writeFileSync(out+'.log',(r.stdout||'')+(r.stderr||''));rows.push({test,args,out,status:r.status,error:r.error?.message});writeFileSync(root+'/clean-validation.json',JSON.stringify(rows,null,2));console.log(name,r.status);}
if(rows.some(r=>r.status!==0))process.exitCode=1;
