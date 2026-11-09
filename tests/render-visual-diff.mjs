// CP4-B-P: pixel comparison of two screenshot sets produced by
// `tests/render-performance.mjs --action=shots`. Decoding/diffing runs in a
// headless Chromium canvas (no new dependencies). Writes diff images and JSON.
//   node tests/render-visual-diff.mjs --a=DIR_A --b=DIR_B --out=FRESH_DIR [--files=pose0.png,hud0.png]
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const A=resolve(arg('a')),B=resolve(arg('b')),out=resolve(arg('out'));
assert(!existsSync(out),'Fresh output directory required');mkdirSync(out,{recursive:true});
const files=(arg('files')?arg('files').split(','):readdirSync(A).filter(f=>f.endsWith('.png')&&existsSync(resolve(B,f)))).sort();
const pkg=process.env.PLAYWRIGHT_PACKAGE||'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1105-1297-0_26.1105.1297.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright/index.mjs';
const {chromium}=await import(pathToFileURL(pkg).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage();
const rows=[];
try{
 for(const f of files){
  const a='data:image/png;base64,'+readFileSync(resolve(A,f)).toString('base64'),b='data:image/png;base64,'+readFileSync(resolve(B,f)).toString('base64');
  const r=await page.evaluate(async([a,b])=>{
   const load=src=>new Promise((ok,err)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=err;i.src=src;});
   const [ia,ib]=await Promise.all([load(a),load(b)]);if(ia.width!==ib.width||ia.height!==ib.height)return {sizeMismatch:[ia.width,ia.height,ib.width,ib.height]};
   const w=ia.width,h=ia.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});
   x.drawImage(ia,0,0);const da=x.getImageData(0,0,w,h).data;x.clearRect(0,0,w,h);x.drawImage(ib,0,0);const db=x.getImageData(0,0,w,h).data;
   const out=x.createImageData(w,h);let diff=0,diff8=0,diff32=0,max=0,sum=0;
   for(let i=0;i<da.length;i+=4){const d=Math.max(Math.abs(da[i]-db[i]),Math.abs(da[i+1]-db[i+1]),Math.abs(da[i+2]-db[i+2]),Math.abs(da[i+3]-db[i+3]));
    if(d){diff++;sum+=d;if(d>8)diff8++;if(d>32)diff32++;if(d>max)max=d;}const g=(da[i]+da[i+1]+da[i+2])/12;out.data[i]=d?255:g;out.data[i+1]=d?Math.max(0,255-d*4):g;out.data[i+2]=d?0:g;out.data[i+3]=255;}
   x.putImageData(out,0,0);return {w,h,pixels:w*h,diff,diff8,diff32,max,meanDelta:diff?sum/diff:0,fraction:diff/(w*h),png:c.toDataURL('image/png')};
  },[a,b]);
  if(r.png){writeFileSync(resolve(out,'diff-'+f),Buffer.from(r.png.split(',')[1],'base64'));delete r.png;}
  rows.push({file:f,...r});console.log('DIFF',f,JSON.stringify(r));
 }
}finally{writeFileSync(resolve(out,'diff.json'),JSON.stringify({a:A,b:B,rows},null,2));await browser.close();}
