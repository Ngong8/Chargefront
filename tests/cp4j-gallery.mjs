import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {relative,resolve} from 'node:path';
const root=resolve('_playtest/m43/cp4/j-20261127');
const read=name=>JSON.parse(readFileSync(root+'/'+name+'/report.json','utf8'));
const m3=read('m3-edge'),endings=read('endings-final-edge');
const parked=read('parked-final-edge');
assert(m3.passed&&endings.passed&&parked.passed);
const chapter=(report,id,title,note,range)=>{
 const mark=report.data.marks.find(m=>m.key===id);
 assert(mark,id);
 return {title,note,file:relative(root,report.data.videoPath).replaceAll('\\','/'),
  start:+(mark.start+(range?.[0]||0)).toFixed(2),end:+Math.min(mark.end,range?mark.start+range[1]:mark.end).toFixed(2)};
};
const chapters=[
 chapter(m3,'door-a','Containment entrance stays open','The security doorway at (360, 735) stays open after authorization. A northbound view shows the clear opening.'),
 chapter(m3,'posture','Squad on three staggered rear sectors','ROOK, VEX and KADE hold separate positions behind the turret line.'),
 chapter(m3,'pressure','Supported defence under Drone fire','Both bay groups launch through native defence scheduling. Listen in-game for the bursts. The recording is silent.'),
 chapter(m3,'handoff','Sample transfer into Break Contact','The real transfer handler releases M4. The gate starts closing after the chapter changes.'),
 chapter(endings,'campaign-valley','Campaign extraction','The transport boards and departs with the DNA sample without using the stun pulse.'),
 chapter(endings,'endless-valley','Endless voluntary extraction','The same parked transport boards survivors and departs without a pulse.'),
 chapter(endings,'emergency-crater','Emergency recovery','Surviving operators approach while hostiles advance. The pulse stops and staggers the enemies before liftoff.'),
 chapter(parked,'parked','Parked transport from the start of Endless','The parked ship is already in place at deployment and stays there as wave 1 begins.'),
];
writeFileSync(root+'/chapters.json',JSON.stringify(chapters,null,2));
writeFileSync(root+'/INDEX.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Charge Front CP4-J gameplay review</title>
<style>
:root{color-scheme:dark;font:16px/1.55 system-ui;background:#0d111b;color:#eaf1fa}
body{max-width:1120px;margin:auto;padding:24px}h1,h2{line-height:1.15}a{color:#95dffb}
.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(230px,320px);gap:18px}
video{width:100%;display:block;aspect-ratio:16/9;background:#080911;border-radius:8px}
button{display:block;width:100%;text-align:left;font:inherit;padding:8px 12px;margin-bottom:5px;border:1px solid #374358;background:#182234;border-radius:6px;color:inherit;cursor:pointer}
button[aria-pressed=true]{border-color:#8edbbf;background:#203a42}
p{max-width:77ch;color:#bfcede}@media(max-width:760px){.layout{display:block}body{padding:12px}}
</style>
<h1>Charge Front · CP4-J gameplay review</h1>
<p>Recorded in actual game scenes with controlled test setups and inspection cameras. Captures are silent. Select a chapter to play its excerpt.</p>
<div class="layout"><main><video controls playsinline preload="metadata"></video><h2></h2><p id="note"></p></main><nav aria-label="Recording chapters"></nav></div>
<p><a href="../../../../MILESTONE-4.3-CP4-J.md">Implementation and validation report</a> · <a href="chapters.json">Recording timestamps</a> · <a id="master">Open full recording</a></p>
<script>
const chapters=${JSON.stringify(chapters)}, video=document.querySelector('video'), nav=document.querySelector('nav');
let selected=0,end=0,ticket=0;
chapters.forEach((chapter,index)=>{
 const button=document.createElement('button');button.textContent=chapter.title;
 button.addEventListener('click',()=>select(index,true));nav.append(button);
});
async function select(index,play){
 const chapter=chapters[index],request=++ticket;selected=index;end=chapter.end;
 video.pause();
 [...nav.children].forEach((button,i)=>button.setAttribute('aria-pressed',i===selected));
 document.querySelector('h2').textContent=chapter.title;
 document.querySelector('#note').textContent=chapter.note;
 document.querySelector('#master').href=chapter.file;
 if(video.getAttribute('src')!==chapter.file){
  video.src=chapter.file;
  await new Promise(ok=>video.addEventListener('loadedmetadata',ok,{once:true}));
 }
 if(ticket!==request)return;
 video.currentTime=chapter.start;
 if(play)await video.play().catch(()=>{});
}
video.addEventListener('timeupdate',()=>{if(end&&video.currentTime>=end)video.pause()});
select(0,false);
</script></html>`);
console.log('Prepared '+chapters.length+' review chapters');
