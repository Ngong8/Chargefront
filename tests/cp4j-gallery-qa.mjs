import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'j-gallery'});
try{
 const url=new URL('/_playtest/m43/cp4/j-20261127/INDEX.html',S.url).href;
 await S.page.goto(url);
 const chapters=await S.page.evaluate(()=>chapters);
 assert.equal(chapters.length,8);
 for(const [i,row] of chapters.entries()){
  await S.page.evaluate(i=>select(i,false),i);
  const seek=Math.min(row.start+.8,(row.start+row.end)/2);
  await S.page.evaluate(async seek=>{
   const v=document.querySelector('video');
   await new Promise((ok,fail)=>{
    v.addEventListener('seeked',ok,{once:true});
    v.addEventListener('error',()=>fail(Error(v.error?.message)),{once:true});
    v.currentTime=seek;
   });
  },seek);
  const media=await S.page.locator('video').evaluate(v=>({time:v.currentTime,duration:v.duration,width:v.videoWidth,height:v.videoHeight}));
  S.rec('chapter_'+i,media,v=>{assert(Number.isFinite(v.duration)&&v.duration>=row.end-.25);assert(Math.abs(v.time-seek)<.15);assert.equal(v.width,1280);assert.equal(v.height,720);});
  await S.page.locator('video').screenshot({path:S.out+'/chapter-'+i+'.png'});
  if(i===6)for(const [name,offset] of [['boarding',2.1],['pulse',2.95],['ascent',4.65],['crossfade',6.15]]){
   await S.page.locator('video').evaluate(async(v,time)=>{
    const seeked=new Promise(ok=>v.addEventListener('seeked',ok,{once:true}));
    v.currentTime=time;await seeked;
   },row.start+offset);
   await S.page.locator('video').screenshot({path:S.out+'/emergency-'+name+'.png'});
  }
 }
 for(const width of [1280,390]){
  await S.page.setViewportSize({width,height:740});
  S.rec('layout_'+width,await S.page.evaluate(()=>document.documentElement.scrollWidth),w=>assert(w<=width+1));
 }
 await S.page.getByRole('button',{name:chapters[0].title}).click();
 await S.page.waitForFunction(start=>document.querySelector('video').currentTime>start+.25,chapters[0].start);
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
