import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,openSync,closeSync} from 'node:fs';
const root='_playtest/m43/cp4/i-20261126',rows=[];
const browser=process.argv.includes('firefox')?'firefox':'edge';
if(!process.argv.includes('--node')){
 try{closeSync(openSync(root+'/regressions-'+browser+'.running','wx'));}
 catch(e){if(e.code==='EEXIST'){console.log(browser+' regression batch already started');process.exit(0)}throw e;}
}
const jobs=process.argv.includes('--node')
 ? ['cp4h-economy','cp4h-ending-state','progression-state','results-state','squad-navigation-state','squad-formation-state','squad-support-state','endless-director-state','endless-debug-hotkeys']
 : ['cp4fr6-cutoff','cp4fr5-defence','cp4h-defence','cp4h-drone','cp4h-turrets','cp4h-controls','cp4h-results-flow','facility-e0'];
for(const name of jobs){
 const out=root+'/reg-'+browser+'-'+name;
 if(process.argv.includes('--node'))mkdirSync(out,{recursive:true});
 const result=spawnSync(process.execPath,['tests/'+name+'.mjs',...(browser==='firefox'?['firefox']:[])],{
  env:{...process.env,CF_ARTIFACT_DIR:out},encoding:'utf8',timeout:600000,maxBuffer:16*1024*1024
 });
 writeFileSync(out+'.log',(result.stdout||'')+(result.stderr||''));
 rows.push({name,status:result.status,error:result.error?.message,out});
 writeFileSync(root+'/regressions-'+(process.argv.includes('--node')?'node':browser)+'.json',JSON.stringify(rows,null,2));
 console.log(browser,name,result.status);
}
if(rows.some(r=>r.status!==0))process.exitCode=1;
