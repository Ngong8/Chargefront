// CP4-D native T-key selection. Real key events at normal speed; squad on HOLD so geometry stays fixed.
// Expected results are recomputed from the MEASURED on-screen geometry (not from the intended aim).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {resolve} from 'node:path';
const sandbox={};sandbox.globalThis=sandbox;vm.createContext(sandbox);vm.runInContext(readFileSync('src/squad-support.js','utf8'),sandbox);
const SS=sandbox.ChargefrontSquadSupport;
const SHOT_LABELS=['centered','offset-beyond-legacy-inside-new','offset-just-outside-new','feet-vertical-offset','overlap-two-members-crosshair-on-near'];
const BASELINE_CASES=['centered','offset-inside-legacy','offset-beyond-legacy-inside-new','feet-vertical-offset','remote-fallback','range-5.1m','full-reserve-aimed','overlap-two-members-crosshair-on-near','overlap-two-members-crosshair-on-far'];
export async function runSelect(T,only){
 const {page,baseline,press}=T;
 await page.evaluate(()=>{__cf.startMission('sample_zero','mission_select');__cf.skipIntro();});
 await page.evaluate(()=>{
  const c=__cf,S=__sim;
  window.__sel={
   setup({d=3,phi=0,reserves=[2,1,0],cartridges=5,downed=[],boxes=[],others=[]}){
    S.setup({boxes,player:[400,420],yaw:0,squad:[[400+d*Math.cos(phi),420+d*Math.sin(phi)],[300,300],[300,310]],command:'hold'});
    S.live();c.setInvulnerable(true);
    const m=c.squad;
    const place=(i,x,y)=>{m[i].pos.set(x,y);m[i].z=c.terrainHeight(x,y);m[i].holdPos.set(x,y);m[i].squadNav=null;};
    place(0,400+d*Math.cos(phi),420+d*Math.sin(phi));
    others.forEach(o=>place(o.i,400+o.d*Math.cos(o.phi),420+o.d*Math.sin(o.phi)));
    if(!others.some(o=>o.i===1))place(1,300,300);if(!others.some(o=>o.i===2))place(2,300,310);
    m.forEach((x,i)=>{x.reserve=reserves[i];x.downed=downed.includes(i);x.hp=x.maxHp;});
    c.combat.cartridges=cartridges;c.player.pitch=0;c.player.yaw=0;c.player.lastMoveYaw=0;c.player.pos.x=400;c.player.pos.y=420;c.player.zPos=c.terrainHeight(400,420);
    c.pause(false);
   },
   project(i){ // measured on-screen geometry from the live camera (independent of the product's selection code)
    const cam=c.camera,W=innerWidth,H=innerHeight,e=cam.matrixWorldInverse.elements,p=cam.projectionMatrix.elements;
    const proj=(x,y,z)=>{const vx=e[0]*x+e[4]*y+e[8]*z+e[12],vy=e[1]*x+e[5]*y+e[9]*z+e[13],vz=e[2]*x+e[6]*y+e[10]*z+e[14],w=-vz;
     return {x:(p[0]*vx/w*0.5+0.5)*W,y:(-p[5]*vy/w*0.5+0.5)*H,z:vz};};
    const m=c.squad[i],ch=proj(m.pos.x,m.pos.y,m.z+1.3),fe=proj(m.pos.x,m.pos.y,m.z+0.05),he=proj(m.pos.x,m.pos.y,m.z+1.9);
    const scale=(H/2)/Math.tan(cam.fov*Math.PI/360),dist=Math.hypot(m.pos.x-cam.position.x,m.pos.y-cam.position.y,m.z+1.3-cam.position.z);
    return {W,H,cx:W/2,cy:H/2,chest:ch,feet:fe,head:he,radiusPx:0.35*scale/Math.max(.5,dist),behind:ch.z>0,fov:cam.fov};
   },
   state(){return {res:c.squad.map(x=>x.reserve),cart:c.combat.cartridges,notes:window.__notes.length,aim:c.squadAimInfo?.()?.index??null};},
   notesSince(n){return window.__notes.slice(n).join(' | ');},
  };
 });
 const measure=async(i)=>page.evaluate(i=>__sel.project(i),i);
 // Turn the player so member i's chest lands at (dx,dy) px from the crosshair (refinement passes).
 async function aim(i,dx,dy){
  for(let k=0;k<5;k++){
   await page.waitForTimeout(90);const g=await measure(i);const scale=(g.H/2)/Math.tan(g.fov*Math.PI/360);
   const ex=(g.chest.x-g.cx)-dx,ey=(g.chest.y-g.cy)-dy;if(Math.abs(ex)<1.5&&Math.abs(ey)<1.5)break;
   await page.evaluate(([ex,ey,scale])=>{const p=__cf.player;p.yaw-=Math.atan(ex/scale);p.pitch-=Math.atan(ey/scale);},[ex,ey,scale]);
  }
  await page.waitForTimeout(90);return measure(i);
 }
 const gapOf=g=>{const sd=SS.segmentDistance(g.cx,g.cy,g.feet.x,g.feet.y,g.head.x,g.head.y);return Math.max(0,sd-g.radiusPx);};
 const legacy=g=>Math.abs(g.chest.x-g.cx)<34&&Math.abs(g.chest.y-g.cy)<34;
 const runCase=async(label,cfg,aimIdx,dx,dy)=>{
  await page.evaluate(c=>__sel.setup(c),cfg);await page.waitForTimeout(150);
  const g=await aim(aimIdx,dx,dy);const before=await page.evaluate(()=>__sel.state());
  if(!baseline&&SHOT_LABELS.includes(label)&&(g.W===1280||g.W===1920)){
   await page.evaluate(([g,tol])=>{const mk=(css,text)=>{const d=document.createElement('div');d.className='__selOverlay';d.style.cssText='position:fixed;pointer-events:none;z-index:99999;font:12px monospace;color:#fff;'+css;if(text)d.textContent=text;document.body.appendChild(d);};
    const r=g.radiusPx+tol,top=Math.min(g.head.y,g.feet.y)-r,h=Math.abs(g.feet.y-g.head.y)+2*r;
    mk(`left:${g.chest.x-r}px;top:${top}px;width:${2*r}px;height:${h}px;border:2px solid #4f4;border-radius:${r}px;`,'');
    mk(`left:${g.chest.x-r}px;top:${top-16}px;color:#4f4;`,'new selection region (body + '+Math.round(tol)+' px)');
    mk(`left:${g.chest.x-34}px;top:${g.chest.y-34}px;width:68px;height:68px;border:2px dashed #f55;`,'');
    mk(`left:${g.chest.x-34}px;top:${g.chest.y+36}px;color:#f55;`,'previous 34 px box');},[g,SS.tolerancePx(g.H)]);
   await page.screenshot({path:T.out+'/select-'+g.W+'x'+g.H+'-'+label+'.png'});
   await page.evaluate(()=>document.querySelectorAll('.__selOverlay').forEach(e=>e.remove()));
  }
  await press('t',90);await page.waitForTimeout(120);const after=await page.evaluate(()=>__sel.state());
  const toast=await page.evaluate(n=>__sel.notesSince(n),before.notes);const delta=after.res.map((r,i)=>r-before.res[i]),spent=before.cart-after.cart,tol=SS.tolerancePx(g.H),gap=gapOf(g);
  const recipient=delta.findIndex(v=>v===1);
  return {label,W:g.W,H:g.H,fov:+g.fov.toFixed(1),dist:cfg.d,offsetPx:[+(g.chest.x-g.cx).toFixed(1),+(g.chest.y-g.cy).toFixed(1)],gapPx:+gap.toFixed(1),tolPx:+tol.toFixed(1),legacyHit:legacy(g),candidateAim:after.aim,recipient,spent,toast,delta};
 };
 const rows=[];
 const configs=baseline?[[1280,720,75]]:[[1280,720,75],[1920,1080,65],[1024,576,100],[1366,768,75],[800,600,90]];
 for(const [W,H,fov] of configs){
  await page.setViewportSize({width:W,height:H});
  await page.evaluate(f=>{const s=document.getElementById('opt-fov');if(s){s.value=f;s.dispatchEvent(new Event('input'));}},fov);await page.waitForTimeout(900);
  const tol=SS.tolerancePx(H);
  await page.evaluate(c=>__sel.setup(c),{d:3});await page.waitForTimeout(250);const probe=await measure(0);const rad=probe.radiusPx;
  // member 0 = aimed (reserve 2); member 2 (reserve 0) is the lowest-reserve remote-fallback recipient
  const cases=[
   ['centered',{d:3},0,0,0],
   ['offset-inside-legacy',{d:3},0,22,0],
   ['offset-beyond-legacy-inside-new',{d:3},0,rad+tol-8,0],
   ['offset-just-outside-new',{d:3},0,rad+tol+10,0],
   ['feet-vertical-offset',{d:3},0,0,-(probe.feet.y-probe.chest.y-6)],
   ['head-vertical-offset',{d:3},0,0,probe.chest.y-probe.head.y-6],
   ['range-4.9m',{d:4.9},0,0,0],['range-5.1m',{d:5.1},0,0,0],
   ['full-reserve-aimed',{d:3,reserves:[4,1,0]},0,0,0],
   ['no-cartridges-aimed',{d:3,cartridges:0},0,0,0],
   ['downed-aimed',{d:3,downed:[0]},0,0,0],
   ['remote-fallback',{d:3},0,rad+tol*3+60,0],
   ['offscreen-behind',{d:3,phi:Math.PI},0,null,null],
   ['occluded-by-wall',{d:4,boxes:[[401.5,418,402.5,422]]},0,0,0],
   ['overlap-two-members-crosshair-on-near',{d:4.6,reserves:[2,1,0],others:[{i:1,d:3.0,phi:0.05}]},1,0,0],
   ['overlap-two-members-crosshair-on-far',{d:4.6,reserves:[2,1,0],others:[{i:1,d:3.0,phi:0.05}]},0,0,0],
  ];
  for(const [label,cfg,idx,dx,dy] of cases){
   if(baseline&&!BASELINE_CASES.includes(label))continue;
   if(dx===null){await page.evaluate(c=>__sel.setup(c),cfg);await page.waitForTimeout(250);
    const before=await page.evaluate(()=>__sel.state());await press('t',90);await page.waitForTimeout(120);const after=await page.evaluate(()=>__sel.state());
    const g=await measure(0);const toast=await page.evaluate(n=>__sel.notesSince(n),before.notes);rows.push({label,W,H,fov,behind:g.behind,spent:before.cart-after.cart,delta:after.res.map((r,i)=>r-before.res[i]),recipient:after.res.map((r,i)=>r-before.res[i]).findIndex(v=>v===1),candidateAim:after.aim,toast});continue;}
   rows.push(await runCase(label,cfg,idx,dx,dy));
  }
 }
 await page.setViewportSize({width:1280,height:720});await page.evaluate(()=>{const s=document.getElementById('opt-fov');s.value=75;s.dispatchEvent(new Event('input'));__sim.end();});
 T.rec('tSelect',rows,baseline?null:r=>checkSelect(r));
}
function checkSelect(rows){
 for(const r of rows){
  if(r.label==='offscreen-behind'){assert(r.behind,'member really behind the camera');assert.equal(r.recipient,2,'off-screen squadmate is never aimed: the remote fallback picks the lowest reserve');continue;}
  const inGuard=Math.abs(r.gapPx-r.tolPx)<2.5;
  switch(r.label){
   case 'centered': case 'offset-inside-legacy': case 'feet-vertical-offset': case 'head-vertical-offset': case 'range-4.9m':
    assert.equal(r.recipient,0,r.label+' selects the aimed squadmate '+JSON.stringify(r));assert.equal(r.spent,1);break;
   case 'offset-beyond-legacy-inside-new': assert(!r.legacyHit,'beyond the old box');if(!inGuard)assert.equal(r.gapPx<=r.tolPx,r.recipient===0,'widened tolerance honoured '+JSON.stringify(r));break;
   case 'offset-just-outside-new': if(!inGuard)assert.equal(r.recipient,0,'outside the tolerance falls back to the lowest-reserve squadmate within 5 m (CP4-M-R1), never a wrong aimed one '+JSON.stringify(r));break;
   case 'range-5.1m': assert.equal(r.recipient,2,'beyond 5 m an aimed transfer is not made; the intentional remote fallback applies');break;
   case 'full-reserve-aimed': assert.equal(r.recipient,-1,'a clearly aimed full-reserve squadmate never silently redirects to another recipient '+JSON.stringify(r));assert.equal(r.spent,0);assert.match(r.toast||'',/reserve is full/i);break;
   case 'no-cartridges-aimed': assert.equal(r.recipient,-1);assert.equal(r.spent,0);assert.match(r.toast||'',/No reserve cartridges/);break;
   case 'downed-aimed': assert.equal(r.recipient,-1);assert.equal(r.spent,0);assert.match(r.toast||'',/DOWN/);break;
   case 'remote-fallback': assert.equal(r.recipient,2,'no aimed squadmate: lowest-reserve remote fallback '+JSON.stringify(r));assert.equal(r.spent,1);assert.match(r.toast||'',/remote/i);break;
   case 'occluded-by-wall': assert.equal(r.recipient,2,'no selection through a wall: fallback, not the occluded squadmate '+JSON.stringify(r));break;
   case 'overlap-two-members-crosshair-on-near': assert.equal(r.recipient,1,'crosshair on the nearer overlapping squadmate selects them '+JSON.stringify(r));break;
   case 'overlap-two-members-crosshair-on-far': assert(r.recipient===0||r.recipient===1);assert.notEqual(r.recipient,2);break;
  }
  assert(r.spent<=1,'finite: one cartridge per action');
  assert(r.delta.every(v=>v>=0&&v<=1)&&r.delta.reduce((a,b)=>a+b,0)===r.spent,'one cartridge removed == one reserve cartridge added');
 }
 assert(rows.filter(r=>r.label==='centered').length>=5,'all resolutions/FOV configurations covered');
}
