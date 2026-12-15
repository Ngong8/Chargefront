// CP4-D browser session helper: serves the candidate (or the pre-CP4-D snapshot with --baseline),
// launches Edge or Playwright Firefox with an isolated profile and exposes existing module bindings
// to the page (test-only; product source is untouched). Fresh evidence directory required.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {campaignClick} from '../menu-helpers.mjs';
export const BASE='_playtest/m43/cp4/d-20261109';
export const arg=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=').slice(1).join('=')??d;
export async function openSession({tag,sourceHtml,expose='',recordVideo=false}) {
 const name=process.argv.includes('firefox')?'firefox':'edge',baseline=process.argv.includes('--baseline');
 const out=resolve(process.env.CF_ARTIFACT_DIR||BASE+'/'+name+'-'+(baseline?'before':'after')+'-'+tag);
 assert(!existsSync(out),'Use a fresh evidence directory');mkdirSync(out,{recursive:true});
 const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
 const {chromium,firefox}=await import(pathToFileURL(pkg).href);
 // CP5 test-only: CF_SOURCE_HTML serves a staged candidate copy; unset, behaviour is unchanged.
 let html=sourceHtml??readFileSync(baseline?BASE+'/prepatch/chargefront.html':process.env.CF_SOURCE_HTML||'chargefront.html','utf8');
 const sha=s=>createHash('sha256').update(s).digest('hex');
 const sourceHashes={html:sha(html),support:existsSync('src/squad-support.js')?sha(readFileSync('src/squad-support.js')):null,formation:sha(readFileSync('src/squad-formation.js'))};
 html=html.replace('https://unpkg.com/three@0.160.0/build/three.module.js','/_playtest/m43/cp3/e-a/runtime/three.js').replace('https://cdn.jsdelivr.net/npm/littlejsengine@1.18.25/dist/littlejs.esm.min.js','/_playtest/m43/cp3/e-a/runtime/littlejs.js');
 html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\nwindow.__cp4nav = squadNavigation; window.__cp4f = (typeof squadFormation!=="undefined")?squadFormation:null; window.__cp4cmd = issueCommand; window.__cp4obj = squadObjectiveAnchor; window.__cp4los = hasLOS; window.__cp4give = giveSquadAmmo; window.__cp4share = shareAmmo; window.__cp4aim = squadAimInfo; window.__cp4blocks = solidBlocksSegment; window.__cp4updShots = updateShots; window.__cp4toast = () => toastText; window.__cp4craft = craftAmmo; { const n0 = notify; window.__notes = []; notify = function (t, c) { window.__notes.push(String(t)); return n0.apply(this, arguments); }; }\n'+end);
 if(expose)html=html.replace(/(<script type="module">[\s\S]*?)(<\/script>)/,(_,body,end)=>body+'\n'+expose+'\n'+end);
 const root=resolve('.'),server=createServer((req,res)=>{try{
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('Outside root');
  res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.wav')?'audio/wav':path.endsWith('.ogg')?'audio/ogg':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream');
  const data=path===resolve('chargefront.html')?html:readFileSync(path);
  if(path.endsWith('.webm')){
   res.setHeader('Content-Type','video/webm');res.setHeader('Accept-Ranges','bytes');
   if(req.headers.range){
    const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range),start=match?Number(match[1]):-1,end=match&&match[2]?Math.min(Number(match[2]),data.length-1):data.length-1;
    if(start<0||start>end||start>=data.length){res.writeHead(416,{'Content-Range':'bytes */'+data.length});res.end();return;}
    res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${data.length}`,'Content-Length':end-start+1});res.end(data.subarray(start,end+1));return;
   }
   res.setHeader('Content-Length',data.length);
  }
  res.end(data);
 }catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await(name==='edge'?chromium:firefox).launch(name==='edge'?{headless:!process.argv.includes('--headed'),executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader']}:{headless:!process.argv.includes('--headed'),executablePath:process.env.FIREFOX_PATH||'C:/Users/User/AppData/Local/ms-playwright/firefox-1572/firefox/firefox.exe'});
 const page=await browser.newPage({viewport:{width:1280,height:720},...(recordVideo?{recordVideo:{dir:out+'/video',size:{width:1280,height:720}}}:{})});
 const report={name,baseline,tag,version:browser.version(),sourceHashes,errors:[],checks:[],data:{}};
 page.on('pageerror',e=>report.errors.push(e.message));
 const url=`http://127.0.0.1:${server.address().port}/chargefront.html?perfDiagnostics=1&endlessFixture=1`;
 const helper=f=>readFileSync(resolve('tests/helpers/'+f),'utf8');
 const S={name,baseline,page,report,out,url,helper,
  async boot(){await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>!!window.__cf?.renderer,undefined,{timeout:120000});},
  async startCampaign(){
   await campaignClick(page);await page.locator('[data-sound-mode="full"]').click();await page.locator('#btn-sound-start').click();
   await page.waitForFunction(()=>__cf.intro&&!__cf.intro.prewarmPending,undefined,{timeout:120000});await page.keyboard.press('Enter');
   await page.evaluate(()=>{const c=__cf;c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);for(let i=0;i<3;i++)c.completeMission();});
  },
  async installSim(){await page.evaluate(helper('squad-formation-sim.js'));},
  rec(key,row,check){report.data[key]=row;console.log(key.toUpperCase(),name,baseline?'before':'after',JSON.stringify(row).slice(0,700));
   if(!baseline&&check){try{check(row);report.checks.push({key,pass:true});console.log('CHECK PASS',key);}catch(e){report.checks.push({key,pass:false,message:e.message});console.log('CHECK FAIL',key,e.message);}}},
  async press(k,ms=70){await page.keyboard.down(k);await page.waitForTimeout(ms);await page.keyboard.up(k);},
  async close(){
   report.passed=report.errors.length===0&&!report.failure&&report.checks.every(c=>c.pass);
   writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));
   console.log((report.passed?'PASS':'FAIL')+' CP4-D browser',name,baseline?'before':'after',tag);if(!report.passed)process.exitCode=1;},
 };
 return S;
}
