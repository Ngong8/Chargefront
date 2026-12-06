import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
const root='_playtest/m43/cp4/h-20261115',deadline=Date.now()+60*60*1000;
while(true){let done=false;try{const r=JSON.parse(readFileSync(root+'/final-presentation.json'));done=r.length===4&&r.at(-1).test==='cp4h-controls'||r.length===5&&r.at(-1).test==='cp4gr2-aim';}catch{}if(done)break;if(Date.now()>deadline)throw Error('Timed out awaiting final presentation');await new Promise(r=>setTimeout(r,1000));}
const jobs=[
 ...['edge','firefox'].flatMap(browser=>[true,false].map(before=>({test:'cp4h-extraction-perf',args:[...(browser==='firefox'?['firefox']:[]),'--persistent',...(before?['--incoming']:[])],name:'persistent-'+browser+'-'+(before?'before':'after')}))),
 {test:'cp4gr2-aim',args:['firefox'],name:'aim-retest-firefox'},
 {test:'cp4h-results-flow',args:['firefox'],name:'results-retest-firefox'},
];
const rows=[];
for(const j of jobs){const out=root+'/'+j.name,r=spawnSync(process.execPath,['tests/'+j.test+'.mjs',...j.args],{env:{...process.env,CF_ARTIFACT_DIR:out},encoding:'utf8',maxBuffer:24*1024*1024,timeout:600000});writeFileSync(out+'.log',(r.stdout||'')+(r.stderr||''));rows.push({...j,out,status:r.status,error:r.error?.message});writeFileSync(root+'/followup.json',JSON.stringify(rows,null,2));console.log(j.name,r.status);}
if(rows.some(r=>r.status!==0))process.exitCode=1;
