import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const root=process.env.CF_H_ROOT||'_playtest/m43/cp4/h-20261115/verified';mkdirSync(root,{recursive:true});
const group=process.argv.find(a=>a.startsWith('--group='))?.slice(8)||'combat',rows=[];
const node=['combat-state','progression-state','results-state','enemy-tactics-state','squad-navigation-state','squad-formation-state','squad-support-state','endless-director-state','endless-replayability-state','objective-hud-state','relay-routing-state','cp4h-economy','cp4h-ending-state','cp4h-economy-preservation'];
const combat=[['cp4h-controls'],['cp4h-turrets'],['cp4h-drone'],['cp4h-defence'],['cp4gr2-aim'],['cp4gr2-arrival-death'],['cp4fr5-combat'],['cp4fr6-cutoff'],['cp4fr5-entry-paths'],['cp4fr5-defence'],['cp4fr3-sectors-vfx'],['cp4gr2-origins'],['cp4gr2-mortar'],['cp4gr2-close-combat'],['cp4gr2-rings'],['cp4gr1-attack-presentation','--r2'],['squad-support-browser','--section=fire']];
const jobs=group==='node'?node.map(test=>({test,args:[],browser:'node'})):group==='endings'?[{test:'cp4h-endings',args:['--matrix','--retry'],browser:'firefox'}]:group==='review'?[{test:'cp4h-endings',args:['--matrix','--video','--retry'],browser:'edge'},{test:'cp4h-review',args:['--incoming'],browser:'edge'},{test:'cp4h-review',args:[],browser:'edge'}]:group==='results'?['edge','firefox'].map(browser=>({test:'cp4h-results-flow',args:[],browser})):group==='performance'?['edge','firefox'].flatMap(browser=>[
 ...[true,false].map(before=>({test:'cp4h-extraction-perf',args:before?['--incoming']:[],browser})),
 ...[false,true].flatMap(endless=>[true,false].map(before=>({test:'cp4h-perf',args:[...(endless?['--endless']:[]),...(before?['--before']:[])],browser})))
]):['edge','firefox'].flatMap(browser=>combat.map(([test,...args])=>({test,args,browser})));
for(let i=0;i<jobs.length;i++){
 const j=jobs[i],out=root+'/'+String(i+1).padStart(2,'0')+'-'+j.browser+'-'+j.test;
 if(j.browser==='node')mkdirSync(out,{recursive:true});
 const r=spawnSync(process.execPath,['tests/'+j.test+'.mjs',...(j.browser==='firefox'?['firefox']:[]),...j.args],{env:{...process.env,CF_ARTIFACT_DIR:out},encoding:'utf8',maxBuffer:20*1024*1024,timeout:group==='endings'?1200000:group==='results'?600000:240000});
 writeFileSync(out+'.log',(r.stdout||'')+(r.stderr||''));rows.push({...j,out,status:r.status,error:r.error?.message});writeFileSync(root+'/summary-'+group+'.json',JSON.stringify(rows,null,2));console.log(j.browser,j.test,j.args.join(' '),r.status,r.error?.message||'');
}
if(rows.some(r=>r.status!==0))process.exitCode=1;
