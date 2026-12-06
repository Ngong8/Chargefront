// Audio unlock / autoplay-policy test.  Unlike the earlier audio harnesses this one runs with the
// browser's REAL autoplay policy (no --autoplay-policy flag, no media.autoplay pref), because
// those overrides hid the "silent until the first click" behaviour completely.
//   node tests/audio-unlock.mjs <edge|firefox> [--html=chargefront.html] [--label=after] [--noassert]
// Firefox runs with autoplay blocked (media.autoplay.default=5, the stock user setting; Playwright's
// Firefox otherwise allows it).  Native file:// load.  For each first gesture (mouse click, key press) it records, before and
// after the gesture: music element paused/currentTime, every AudioContext state, hint visibility.
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_PACKAGE));
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d;};
const name=process.argv.includes('firefox')?'firefox':'edge',htmlFile=arg('html','chargefront.html'),label=arg('label','after'),noassert=process.argv.includes('--noassert');
const out=resolve(process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp3/e-a3/unlock',label+'-'+name);assert(!existsSync(out),'Evidence directory already exists: '+out);mkdirSync(out,{recursive:true});
// Resolve the browser belonging to PLAYWRIGHT_PACKAGE (honours PLAYWRIGHT_BROWSERS_PATH).
const firefoxPath=name==='firefox'?firefox.executablePath():null;
if(firefoxPath&&!existsSync(firefoxPath))throw Error('Firefox dependency unavailable: '+firefoxPath+'. Install Firefox for the configured PLAYWRIGHT_PACKAGE or set PLAYWRIGHT_BROWSERS_PATH to its installed browser cache. No browser fallback.');
const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:false,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader'],ignoreDefaultArgs:['--mute-audio']}:{headless:false,executablePath:firefoxPath,firefoxUserPrefs:{'media.autoplay.default':5,'media.autoplay.blocking_policy':2}});
const report={name,label,htmlFile,scenarios:{},errors:[]};
const snap=()=>({
 // the game preloads every track, so select by the CURRENT track's file name (__cf.music = track key)
 track:window.__cf.music,
 music:(()=>{const f={safe:'safe_space_loop',combat:'corrupt_data_stream',relayCombat:'streets_after_midnight',facility:'Dreams of a Silver Tower'}[window.__cf.music];return [...window.__au.els].filter(e=>f&&decodeURIComponent(e.currentSrc||e.src).includes(f)).map(e=>({paused:e.paused,t:+e.currentTime.toFixed(2),vol:+e.volume.toFixed(3),ready:e.readyState}));})(),
 ctx:window.__au.ctxs.map(c=>c.state),
 hint:(()=>{const h=document.getElementById('sound-hint');return h?{text:h.textContent,visible:h.offsetParent!==null||getComputedStyle(h).display!=='none'}:null;})(),
 activation:navigator.userActivation?{active:navigator.userActivation.isActive,has:navigator.userActivation.hasBeenActive}:null,
});
try{
 for(const gesture of ['click','key']){
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});const page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(gesture+': '+e.message));
  await page.addInitScript(()=>{
   window.__au={els:new Set(),ctxs:[]};
   const NA=window.Audio;window.Audio=function(...a){const e=new NA(...a);window.__au.els.add(e);return e;};window.Audio.prototype=NA.prototype;
   const AC=window.AudioContext;window.AudioContext=class extends AC{constructor(...a){super(...a);window.__au.ctxs.push(this);}};
  });
  await page.goto(pathToFileURL(resolve(htmlFile)).href,{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__cf?.renderer,undefined,{timeout:120000});
  await page.waitForTimeout(2500);                                   // no gesture yet: autoplay attempt + hint check have run
  const before=await page.evaluate(snap);
  if(gesture==='click')await page.mouse.click(1200,360);else await page.keyboard.press('a');
  // resume() resolves on the audio thread; under software WebGL the page is busy, so poll for up to 10 s
  const t0=Date.now();let after;
  for(;;){await page.waitForTimeout(250);after=await page.evaluate(snap);if((after.music.some(m=>!m.paused&&m.t>0.3)&&after.ctx.every(c=>c==='running'))||Date.now()-t0>10000)break;}
  after.unlockMs=Date.now()-t0;
  await page.mouse.click(1200,400);await page.keyboard.press('b');await page.waitForTimeout(600);   // later gestures must not duplicate music
  const later=await page.evaluate(snap);
  report.scenarios[gesture]={before,after,later};
  console.log(name,label,gesture,JSON.stringify({before:{track:before.track,music:before.music.filter(m=>!m.paused),ctx:before.ctx,hint:before.hint?.visible},after:{track:after.track,music:after.music.filter(m=>!m.paused),ctx:after.ctx,hint:after.hint?.visible,ms:after.unlockMs},laterPlaying:later.music.filter(m=>!m.paused).length}));
  await ctx.close();
 }
}finally{await browser.close();}
writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,1));
if(!noassert){
 assert.deepEqual(report.errors,[],'page errors');
 const playing0=m=>m.some(x=>!x.paused);
 for(const [g,s] of Object.entries(report.scenarios)){
  // before any gesture: if the browser refused autoplay the hint must tell the player what to do
  // CP4-F-R1 (accepted) removed the on-screen "CLICK OR PRESS ANY KEY TO ENABLE SOUND" prompt: autoplay is attempted at load and the first gesture unlocks audio silently.
  assert.equal(s.before.hint,null,g+': no sound-hint element exists (CP4-F-R1)');
  const playing=m=>m.filter(x=>!x.paused);
  assert.equal(s.after.track,'safe',g+': menu track selected');
  assert.equal(playing(s.after.music).length,1,g+': exactly one music element playing after first gesture');
  assert.ok(playing(s.after.music)[0].t>0.3,g+': music time advancing ('+playing(s.after.music)[0].t+')');
  assert.ok(s.after.ctx.length>=1&&s.after.ctx.every(c=>c==='running'),g+': every AudioContext running: '+s.after.ctx);
  assert.equal(s.after.hint,null,g+': no sound-hint element after unlock (CP4-F-R1)');
  assert.equal(playing(s.later.music).length,1,g+': later gestures do not start a second music element');
 }
 console.log(name,label,'PASS');
}
