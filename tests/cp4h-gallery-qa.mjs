import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'h-gallery-qa'});
try{
 const host=S.url.split('/chargefront.html')[0];await S.page.goto(host+'/_playtest/m43/cp4/h-20261115/INDEX.html');
 const media=await S.page.locator('video').evaluateAll(async videos=>{
  const rows=[];for(const v of videos){
   v.muted=true;v.preload='auto';v.load();await new Promise((ok,fail)=>{if(v.readyState>=2)return ok();v.addEventListener('loadeddata',ok,{once:true});v.addEventListener('error',()=>fail(Error('Video decode failed: '+v.src)),{once:true});});
   const seek=()=>new Promise(ok=>v.addEventListener('seeked',ok,{once:true}));const waited=seek();v.currentTime=Math.min(v.duration*.35,3);await waited;if(Math.abs(v.currentTime-Math.min(v.duration*.35,3))>.15)throw Error('Seek did not reach requested frame: '+v.src);
   const c=document.createElement('canvas');c.width=320;c.height=180;const ctx=c.getContext('2d');ctx.drawImage(v,0,0,320,180);const p=ctx.getImageData(0,0,320,180).data;let sum=0;for(let i=0;i<p.length;i+=64)sum+=p[i]+p[i+1]+p[i+2];
   rows.push({src:new URL(v.src).pathname,duration:v.duration,width:v.videoWidth,height:v.videoHeight,brightness:sum/(p.length/64*3)});
  }return rows;
 });S.rec('media',media,r=>{assert.equal(r.length,13);assert(r.every(v=>Number.isFinite(v.duration)&&v.duration>1&&v.width===1280&&v.height===720&&v.brightness>0))});
 for(const width of [1280,390]){await S.page.setViewportSize({width,height:720});await S.page.screenshot({path:S.out+'/gallery-'+width+'.png'});S.rec('layout'+width,await S.page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth})),r=>assert(r.scroll<=r.width+1))}
 const playback=await S.page.locator('video').first().evaluate(async v=>{const before=v.currentTime;await v.play();await new Promise(r=>setTimeout(r,450));v.pause();return {before,after:v.currentTime}});S.rec('playback',playback,r=>assert(r.after>r.before+.1));
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
