// Run the existing full results/Continue/menu regression through the cached local
// runtime server. Only its async-ending wait and optional URL are added upstream.
import {spawn} from 'node:child_process';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'h-results-flow'});
try{
 const args=['tests/results-flow.mjs',...(S.name==='firefox'?['firefox']:[])];
 const child=spawn(process.execPath,args,{env:{...process.env,FIREFOX_PATH:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe',CF_RESULTS_URL:S.url,CF_ARTIFACT_DIR:S.out+'/flow'},stdio:['ignore','pipe','pipe']});
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log+=b;process.stdout.write(b)});
 const status=await new Promise(r=>child.on('exit',r));S.rec('existing_results_flow',{status,log},r=>{if(r.status!==0)throw Error('Existing results-flow failed')});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
