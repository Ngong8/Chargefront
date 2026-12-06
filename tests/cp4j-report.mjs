import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root='_playtest/m43/cp4/j-20261127';
const browsers=['edge','firefox'];
const json=p=>JSON.parse(readFileSync(root+'/'+p,'utf8'));
const report=p=>json(p+'/report.json');
const ref=(p,name)=>`[${name}](${root}/${p})`;
const ms=value=>Number(value).toFixed(1);
const pressure=['edge','firefox'].map(browser=>{
 const name='tuning-'+browser;
 const {results}=json(name+'/defence.json');
 const display=r=>`${r.projectiles} shots, ${r.doorCrossings} valid crossings, ${r.turrets.map(t=>t.hp).join('/')} turret HP`;
 assert(report(name).passed);assert(results.every(r=>r.time===90&&r.state==='transfer'&&r.invalidCrossings===0));
 return `| ${browser} | ${display(results[0])} | ${display(results[1])} | ${display(results[2])} |\n`;
});
const pressureText='| Browser | Squad + turrets, passive Commander | HOLD / unattended | Commander actively supporting |\n|---|---|---|---|\n'+pressure.join('')+
 '\nCP4-I measured **0 / 2** supported Drone shots in Edge / Firefox, with the Edge assertion requiring at least one shot failing there. The original FR5 assertions pass in both CP4-J runs. Both turrets can be lost in passive defence and both survived the tested actively supported cases. Both Commander support fixtures spent all 250 available rounds. A playthrough may differ with ammunition, abilities, squad condition and player accuracy.\n\n'+
 browsers.map(b=>ref('tuning-'+b+'/defence.json',b+' 90-second fixture')).join(' · ');
let timings='| Browser | Native M3 → M4 handler before → after | Worst measured frame interval before → after | Ending offscreen renders before → after |\n|---|---:|---:|---:|\n';
for(const b of browsers){
 const [a,z]=['before','after'].map(x=>report('handoff-'+x+'-'+b));
 const line=r=>{const d=r.data.profile;return [d.calls.find(c=>c.name==='beginMission4Transition').ms,Math.max(...d.screen.map(v=>v.ms)),d.frames.filter(v=>v.name==='render'&&v.target).length];};
 const [before,after]=[line(a),line(z)];
 assert(a.passed&&z.passed);assert.equal(after[2],0);
 timings+=`| ${b} | ${ms(before[0])} → ${ms(after[0])} ms | ${ms(before[1])} → ${ms(after[1])} ms | ${before[2]} → ${after[2]} |\n`;
}
timings+='\nThe matched harness forces the existing 90-second defence and transfer boundaries, then uses the native handler to switch chapters. Each candidate retained the same living Drone, archived the M3 chapter and persisted `break_contact`. '+browsers.map(b=>ref('handoff-after-'+b+'/report.json',b+' candidate trace')).join(' · ');
let ship='| Browser | Mean draw calls hidden → visible | CPU render mean hidden → visible | Mean of sample render p95s |\n|---|---:|---:|---:|\n';
for(const b of browsers){
 const r=report('ship-perf-'+b);assert(r.passed);
 const all=r.data.draw_cost;
 const average=(visible,key)=>{const rows=all.filter(s=>s.visible===visible);return rows.reduce((sum,s)=>sum+s[key],0)/rows.length;};
 const pair=key=>[false,true].map(v=>ms(average(v,key))).join(' → ');
 ship+=`| ${b} | ${pair('calls')} | ${pair('renderMean')} ms | ${pair('renderP95')} ms |\n`;
}
ship+='\nThe ship incurs the expected extra mesh submissions while in view. These are short, warmed 1280×720 headless samples across two passes per visibility setting. They do not measure user hardware, GPU completion latency or AI update cost. '+browsers.map(b=>ref('ship-perf-'+b+'/report.json',b+' samples')).join(' · ');
ship+='\n\n| Browser | Campaign success render p95 / max | Endless voluntary render p95 / max | Crater recovery render p95 / max |\n|---|---:|---:|---:|\n';
for(const b of browsers){
 const d=report('endings-final-'+b).data;
 const sample=key=>{const a=d[key+'_frames'].map(r=>r.ms).sort((x,y)=>x-y);return ms(a[Math.floor(a.length*.95)])+' / '+ms(a.at(-1))+' ms';};
 ship+=`| ${b} | ${['campaign-valley','endless-valley','emergency-crater'].map(sample).join(' | ')} |\n`;
}
ship+='\nThese ending samples measure the updated presentations as captured. Campaign still shows isolated high-cost departure frames.';
const validation=[];
for(const b of ['node',...browsers]){
 const rows=json('regressions-'+b+'.json');
 assert.equal(rows.length,b==='node'?10:6);
 const failures=rows.filter(r=>r.status!==0);
 validation.push(`**${b}** passed ${rows.length-failures.length}/${rows.length} existing regression jobs. ${ref('regressions-'+b+'.json','Suite inventory')}.`);
 for(const r of failures)validation.push(`The \`${r.name}\` job failed. [Raw log](${r.out}.log).`);
 if(b==='node')continue;
 for(const name of ['m3-'+b,'endings-final-'+b,'gallery-release-'+b]){
  const r=report(name);assert(r.passed,name);
  validation.push(`**${b} ${name.replace('-'+b,'')}** passed ${r.checks.length} focused checks. ${ref(name+'/report.json','Browser receipt')}.`);
 }
 const frames=report('endings-final-'+b).data['emergency-crater_frames'];
 const cross=frames.filter(r=>r.fade>0&&r.fade<1);
 const pulse=frames.find(r=>r.count>0),before=frames[0].actors;
 const travel=Math.max(...frames.filter(r=>r.t<3.2).flatMap(r=>r.actors.map((a,i)=>Math.hypot(a.visual[0]-before[i].visual[0],a.visual[1]-before[i].visual[1]))));
 validation.push(`The ${b} emergency trace recorded up to ${ms(travel)} m of pre-pulse movement, ${pulse.count} hostiles stunned with no operators left outside, and ${ms(cross.at(-1).position[2]-cross[0].position[2])} m of climb during the crossfade.`);
}
assert(report('parked-final-edge').passed);
for(const b of browsers){
 const name='active-recovery-'+b;
 assert(report(name).passed);
 validation.push(`The ${b} active-wave recovery remained a defeat on wave 18 with only 17 waves cleared. ${ref(name+'/report.json','Active-wave receipt')}.`);
}
validation.push('The original CP4-I ending assertions expected a pulse on both voluntary outcomes. The CP4-J suite replaces that obsolete expectation with a direct assertion of zero stun timers and zero suppression events for success. Both failure results, the total wipe, the immutable payload, Play Again ship reuse and both normal continuations are exercised. '+ref('parked-final-edge/report.json','Fresh wave-one recording receipt')+'.');
assert(json('preservation.json').passed);
validation.push('Ten protected source regions match the incoming CP4-I file byte for byte after newline normalization. They cover enemy stats, bay positions/config and launch routes, Drone burst and attack rules, upgrade prices, the DNA ladder, crafting, reward emission and results CSS. '+ref('preservation.json','Preservation checks')+'.');
validation.push('The first ending probe tried to call an unexported module function from the page during Retry. The final probe clicks the real Play Again button and checks the restored parked model. Both final matrices pass.');
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>{const q=p+'/'+e.name;return e.isDirectory()?walk(q):[q];});
for(const name of ['final-status.txt','changed-files.txt','git-preservation.json'])if(!existsSync(root+'/'+name))writeFileSync(root+'/'+name,'');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const status=git('status','--porcelain=v1','-uall'),paths=new Set(status.split(/\r?\n/).filter(Boolean).map(s=>s.slice(3)));
const incoming=readFileSync(root+'/baseline/status.txt','utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(s=>s&&!s.includes(root));
const receipt={branch:git('branch','--show-current').trim(),head:git('rev-parse','HEAD').trim(),incomingPaths:incoming.length,
 missing:incoming.filter(s=>!paths.has(s.slice(3))),staged:git('diff','--cached','--name-only').trim(),
 sourceSha256:createHash('sha256').update(readFileSync('chargefront.html')).digest('hex')};
assert.equal(receipt.branch,'milestone-4.3');assert.equal(receipt.missing.length,0);assert.equal(receipt.staged,'');
writeFileSync(root+'/git-preservation.json',JSON.stringify(receipt,null,2));writeFileSync(root+'/final-status.txt',status);
writeFileSync(root+'/changed-files.txt',['README.md','chargefront.html','MILESTONE-4.3-CP4-J.md',...readdirSync('tests').filter(n=>n.startsWith('cp4j-')).map(n=>'tests/'+n),...walk(root)].sort().join('\n')+'\n');
const handoff=`This milestone edits \`chargefront.html\` and \`README.md\` and adds this report, \`tests/cp4j-*.mjs\` and the evidence directory. All **${receipt.incomingPaths}** incoming paths are present. Branch \`${receipt.branch}\` remains at \`${receipt.head}\`. Nothing was staged, committed or pushed.\n\n${ref('changed-files.txt','Exact changed files')} · ${ref('final-status.txt','Final Git status')} · ${ref('git-preservation.json','Preservation receipt')}\n\n\`\`\`text\n${git('status','--short','-uno').trimEnd()}\n\`\`\``;
const doc='MILESTONE-4.3-CP4-J.md';
const body=readFileSync(doc,'utf8');
for(const marker of ['PRESSURE','TIMINGS','SHIP_PERF','VALIDATION','HANDOFF'])assert(body.includes(marker),marker);
writeFileSync(doc,body.replace('PRESSURE',pressureText).replace('TIMINGS',timings).replace('SHIP_PERF',ship).replace('VALIDATION',validation.join('\n\n')).replace('HANDOFF',handoff));
console.log(receipt);
