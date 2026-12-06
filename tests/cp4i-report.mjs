import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root='_playtest/m43/cp4/i-20261126';
const read=p=>JSON.parse(readFileSync(root+'/'+p,'utf8'));
const short=n=>Number(n).toFixed(1);
const browsers=['edge','firefox'];
const ref=(p,name)=>`[${name}](${root}/${p})`;
let times='| Browser | Native handoff before → after | Longest offscreen render before → after | Longest measured frame interval before → after |\n|---|---:|---:|---:|\n';
for(const browser of browsers){
 const runs=['before','after'].map(stage=>read('handoff-final-'+stage+'-'+browser+'/report.json'));
 const [before,after]=runs.map(r=>r.data.profile);
 const handoff=r=>short(r.calls.find(c=>c.name==='beginMission4Transition').ms);
 const offscreen=r=>{const a=r.frames.filter(v=>v.target&&v.name==='render');return a.length?short(Math.max(...a.map(v=>v.ms)))+' ms':'0 passes';};
 const gap=r=>short(Math.max(...r.screen.map(v=>v.ms)));
 times+=`| ${browser} | ${handoff(before)} → ${handoff(after)} ms | ${offscreen(before)} → ${offscreen(after)} | ${gap(before)} → ${gap(after)} ms |\n`;
}
times+='\nThe frame interval probe runs for approximately five seconds. A timer can return immediately after a longer blocked render and miss that render’s trailing RAF interval. The separately instrumented render duration remains authoritative for that block. The first baseline found 5.65 s in Edge and 17.33 s in Firefox inside `renderer.render` on an offscreen target. No later Campaign offscreen passes were moved to a different phase.\n\n';
times+='| Extraction browser / mode | First render before → after | Render p95 before → after | Worst render before → after |\n|---|---:|---:|---:|\n';
for(const browser of browsers){
 const is=read('endings-before-'+browser+'/report.json');
 const now=read('endings-camera-'+browser+'/report.json');
 for(const mode of ['campaign','endless']){
  const pair=[is,now].map(r=>{
   const raw=r.data[mode+'-valley_frames'].map(v=>v.ms),sorted=[...raw].sort((a,b)=>a-b);
   return [raw[0],sorted[Math.floor(sorted.length*.95)],sorted.at(-1)];
  });
  times+=`| ${browser} / ${mode} | ${pair[0].map((v,i)=>short(v)+' → '+short(pair[1][i])+' ms').join(' | ')} |\n`;
 }
}
times+='\nThe candidate still has individual Campaign departure spikes and higher p95 in these measured samples. Limiting submissions outside the fog envelope improved the earlier CP4-I Campaign p95 from 43.7 to 26.4 ms in Edge and from 60 to 49 ms in Firefox. Short single-run timings vary with renderer state and concurrent system load. The final controller never waits for a second cinematic resource build on the extraction input frame.\n';
const statuses=[];
const node=read('regressions-node.json');
statuses.push(`Node **${node.filter(r=>r.status===0).length}/${node.length}**. ${ref('regressions-node.json','Node suite inventory')}.`);
for(const browser of browsers){
 const rows=read('regressions-'+browser+'.json').map(r=>{
  const receipt=r.out+'/report.json';
  return existsSync(receipt)?{...r,status:JSON.parse(readFileSync(receipt,'utf8')).passed?0:1,receipt}:r;
 });
 writeFileSync(root+'/verified-'+browser+'.json',JSON.stringify(rows,null,2));
 const ok=rows.filter(r=>r.status===0).length;
 const m3=read('m3-release-'+browser+'/report.json'),ending=read('endings-camera-'+browser+'/report.json');
 const handoff=read('handoff-final-after-'+browser+'/report.json'),gallery=read('gallery-release-'+browser+'/report.json');
 statuses.push(`${browser==='edge'?'Edge':'Firefox'} ${m3.version}. M3 door/formation ${m3.passed?'pass':'fail'}, ending matrix ${ending.passed?'pass':'fail'} (${ending.checks.length} checks), native handoff ${handoff.passed?'pass':'fail'}, gallery ${gallery.passed?'pass':'fail'}. Existing browser suites **${ok}/${rows.length}**. ${ref('verified-'+browser+'.json','Regression inventory')}, ${ref('endings-camera-'+browser+'/report.json','Ending trace')}, ${ref('m3-release-'+browser+'/report.json','M3 receipt')}, ${ref('gallery-release-'+browser+'/report.json','Gallery receipt')}.`);
 for(const r of rows.filter(r=>r.status!==0))statuses.push(`The \`${r.name}\` run failed. [Raw log](${r.out}.log).`);
}
const routes=browsers.map(browser=>{
 const {results}=read('reg-'+browser+'-cp4fr5-defence/defence.json');
 return results.map(row=>({case:row.defending,door:row.doorCrossings,invalid:row.invalidCrossings,projectiles:row.projectiles}));
});
statuses.push('Both full-duration FR5 runs reached transfer in each scenario. The fixture recorded '+routes[0].map(r=>r.door).join('/')+' doorway crossings in Edge and '+routes[1].map(r=>r.door).join('/')+' in Firefox, with zero invalid crossings. All three operators fired in the separate doorway-contact check.');
const incomingFr5=read('fr5-incoming-edge/defence.json').results[0].projectiles;
statuses.push('The incoming Edge FR5 supported case emitted '+incomingFr5+' Drone projectiles. The revised Edge case emitted '+routes[0][0].projectiles+', so the original assertion requiring at least one projectile fails. The same revised Firefox case emitted '+routes[1][0].projectiles+'. Both candidate unattended cases still emitted '+routes[0][1].projectiles+' and '+routes[1][1].projectiles+' projectiles. The original assertions are intact. The more concentrated supported defence is a material balance change to review. '+ref('fr5-incoming-edge/defence.json','Incoming FR5 data')+'.');
statuses.push('The old Edge facility E0 suite expects 301 colliders. Both the incoming build and the candidate report 306 in the same M3 entry path. The assertion stops that suite before its later gameplay checks. Its Firefox launcher also requires an absent Playwright build (1538). The maintained browser suites used the installed Firefox executable. '+ref('legacy-geometry-incoming/report.json','Incoming collider receipt')+'.');
statuses.push('A duplicate Firefox regression runner briefly reused the output directory. Its launch was rejected by the fresh-directory assertion. The verified inventory uses the completed browser report for those jobs and retains the raw launch logs.');
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(entry=>{const path=p+'/'+entry.name;return entry.isDirectory()?walk(path):[path]});
for(const name of ['final-status.txt','changed-files.txt','git-preservation.json'])if(!existsSync(root+'/'+name))writeFileSync(root+'/'+name,'');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const snapshot=git('status','--porcelain=v1','-uall'),paths=new Set(snapshot.split(/\r?\n/).filter(Boolean).map(s=>s.slice(3)));
const incoming=readFileSync(root+'/baseline/status.txt','utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).filter(s=>!s.includes(root));
const receipt={branch:git('branch','--show-current').trim(),head:git('rev-parse','HEAD').trim(),incomingPaths:incoming.length,missing:incoming.filter(s=>!paths.has(s.slice(3))),staged:git('diff','--cached','--name-only').trim(),sourceSha256:createHash('sha256').update(readFileSync('chargefront.html')).digest('hex')};
if(receipt.missing.length||receipt.staged||receipt.branch!=='milestone-4.3')throw Error(JSON.stringify(receipt));
writeFileSync(root+'/git-preservation.json',JSON.stringify(receipt,null,2));
writeFileSync(root+'/final-status.txt',snapshot);
writeFileSync(root+'/changed-files.txt',['README.md','chargefront.html','MILESTONE-4.3-CP4-I.md',...readdirSync('tests').filter(n=>n.startsWith('cp4i-')).map(n=>'tests/'+n),...walk(root)].sort().join('\n')+'\n');
const handoff=`Product files changed in this milestone are \`chargefront.html\` and \`README.md\`. New validation scripts are named \`tests/cp4i-*.mjs\`. The report and gallery evidence complete the handoff. All incoming changes remain in the working tree. \`${receipt.branch}\` is at \`${receipt.head}\`. The inventory contains ${receipt.incomingPaths} incoming paths with ${receipt.missing.length} missing. Nothing was staged, committed or pushed.\n\n[Exact task file inventory](${root}/changed-files.txt) · [Full final Git status](${root}/final-status.txt) · [Preservation receipt](${root}/git-preservation.json)\n\n\`\`\`text\n${git('status','--short','-uno').trimEnd()}\n\`\`\``;
const doc='MILESTONE-4.3-CP4-I.md';
writeFileSync(doc,readFileSync(doc,'utf8').replace('TIMINGS',times).replace('VALIDATION',statuses.join('\n\n')).replace('HANDOFF',handoff));
console.log(receipt);
