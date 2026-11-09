// CP4-D pure-logic tests: aimed selection, transfer eligibility, remote fallback, terrain firing lane,
// blocked-fire memory. No browser. The browser tests exercise the same module through native input.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx={};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(readFileSync('src/squad-support.js','utf8'),ctx);
const S=ctx.ChargefrontSquadSupport,{AIM,FIRE}=S;
const body=(id,x,d,half=60,radiusPx=10)=>({id,d,feet:{x,y:360+half},head:{x,y:360-half},radiusPx});
// 1 tolerance: 1.75x the legacy 34 px at 720p, scales with the canvas, never below half scale
{
 assert.equal(S.tolerancePx(720),34*1.75);assert.equal(S.tolerancePx(1080),34*1.75*1.5);assert(Math.abs(S.tolerancePx(360)-34*1.75*0.5)<1e-9);assert.equal(S.tolerancePx(100),34*1.75*0.5);
 assert(AIM.factor>=1.5&&AIM.factor<=2,'within the requested 1.5-2x evaluation band');
 console.log('PASS tolerance',S.tolerancePx(720),'px at 720p,',S.tolerancePx(1080).toFixed(1),'px at 1080p');
}
// 2 selection: on-body, just inside, just outside, closest wins, nearer wins ties, empty
{
 const tol=S.tolerancePx(720);
 assert.equal(S.pickAimed([body('a',640,3)],640,360,tol).id,'a');
 assert.equal(S.pickAimed([body('a',640+10+tol-1,3)],640,360,tol).id,'a','just inside the widened body');
 assert.equal(S.pickAimed([body('a',640+10+tol+1,3)],640,360,tol),null,'just outside');
 // old chest-point box would have rejected 50 px; the new body segment accepts it
 assert.equal(S.pickAimed([body('a',640+50,3)],640,360,tol).id,'a');
 // vertical: crosshair far below a short-range body is still on the body segment
 assert.equal(S.pickAimed([{id:'a',d:2,feet:{x:640,y:600},head:{x:640,y:120},radiusPx:20}],640,560,tol).id,'a');
 // two overlapping candidates: the one nearer the crosshair, regardless of list order
 const A=body('A',640-30,3.5),B=body('B',640+8,4.5);
 assert.equal(S.pickAimed([A,B],640,360,tol).id,'B');assert.equal(S.pickAimed([B,A],640,360,tol).id,'B');
 // exactly equal gap: nearer squadmate
 assert.equal(S.pickAimed([body('far',640-20,4.8),body('near',640+20,2.5)],640,360,tol).id,'near');
 assert.equal(S.pickAimed([],640,360,tol),null);
 console.log('PASS selection: widened body, closest wins, nearer breaks ties');
}
// 3 eligibility mirrors the action; order downed > full > no cartridges
{
 const m=(o)=>({name:'VEX',downed:false,reserve:2,cap:4,...o});
 assert.equal(S.transferStatus(m(),3).code,'eligible');assert.equal(S.transferStatus(m(),3).label,'[T] GIVE CARTRIDGE (RES 2/4)');
 assert.equal(S.transferStatus(m({reserve:4}),3).code,'full');assert(S.transferStatus(m({reserve:4}),3).label.startsWith('RESERVE FULL'));
 assert.equal(S.transferStatus(m({reserve:4}),0).code,'full','full wins over no cartridges (nothing could be given anyway)');
 assert.equal(S.transferStatus(m(),0).code,'no_cartridges');assert.equal(S.transferStatus(m({downed:true}),3).code,'downed');
 assert.equal(S.transferStatus(m({downed:true,reserve:4}),0).code,'downed');
 // never contradictory: a recipient that can still take a cartridge is never labelled as full
 for(let r=0;r<=4;r++)for(const c of [0,1,5]){const s=S.transferStatus(m({reserve:r}),c);assert.equal(s.ok,r<4&&c>0);assert.equal(/FULL/.test(s.label),r>=4);}
 console.log('PASS transfer eligibility matrix (no FULL label while a cartridge can still be accepted)');
}
// 4 remote fallback: lowest reserve, ties keep order, skips downed/full, explicit failures
{
 const mk=(res,downed=false,i=0)=>({name:'M'+i,reserve:res,cap:4,downed});
 const a=mk(2,false,0),b=mk(0,false,1),c=mk(0,false,2);
 assert.equal(S.remoteRecipient([a,b,c]),b,'lowest reserve, first on ties');
 assert.equal(S.remoteRecipient([a,mk(0,true,1),c]),c,'downed skipped');
 assert.equal(S.remoteRecipient([mk(4,false,0),mk(4,false,1),mk(4,false,2)]),null);assert.equal(S.remoteFailure([mk(4,false,0),mk(4,false,1),mk(4,false,2)]),'Squad reserves are full');
 assert.match(S.remoteFailure([mk(1,true,0),mk(4,false,1),mk(4,false,2)]),/No eligible squadmate/);assert.equal(S.remoteFailure([a,b,c]),null);
 console.log('PASS remote fallback selection and failure messages');
}
// 5 terrain lane: ridge, slope, wall-like spike, elevated enemy, clear lane, bounded work
{
 let calls=0;const H=f=>(x,y)=>{calls++;return f(x,y);};
 const flat=H(()=>0),ridge=H(x=>x>18&&x<24?3.2:0),slope=H(x=>Math.max(0,(x-10)*0.2)),hill=H(x=>x>25&&x<35?6:0);
 const muzzle=1.25;
 assert.equal(S.terrainBlocks(0,0,muzzle,40,0,0.8,flat),null,'flat clear');
 assert(S.terrainBlocks(0,0,muzzle,40,0,0.8,ridge),'ridge 3.2 m high blocks');
 assert(S.terrainBlocks(0,0,muzzle,40,0,0.8,slope),'rising slope toward a low target blocks (bolt would hit ground)');
 // the old eye-LOS (terrain+1.5 at both ends, 0.6 margin) accepts a ridge the real muzzle line hits
 const lowRidge=H(x=>x>18&&x<24?1.3:0);assert(S.terrainBlocks(0,0,muzzle,40,0,0.8,lowRidge),'1.3 m ridge hits the real 1.25->0.8 muzzle line');
 const eyeLos=(x0,y0,x1,y1,hf)=>{for(let i=1;i<20;i++){const t=i/20;if(hf(x0+(x1-x0)*t,y0)>1.5+0.6)return false;}return true;};
 assert.equal(eyeLos(0,0,40,0,lowRidge),true,'documented defect: eye LOS passes while the muzzle segment is blocked');
 // elevated enemy: target on a hill top 6 m up, shooter below -> clear line over a small bump, blocked by a tall one
 const up=H(x=>x>=36?6:0);assert.equal(S.terrainBlocks(0,0,muzzle,40,0,6.8,up),null,'enemy on a raised plateau is reachable over the lip');
 assert(S.terrainBlocks(0,0,muzzle,40,0,6.8,H(x=>Math.min(6,Math.max(0,(x-20)*0.5)))),'a ramp that the line grazes would swallow the bolt');
 assert(S.terrainBlocks(0,0,muzzle,40,0,0.8,hill),'hill between blocks');
 // endpoints on the ground never self-block; target aim above ground at its own position
 assert.equal(S.terrainBlocks(0,0,muzzle,30,0,0.8,H(x=>x>29?0.2:0)),null);
 calls=0;S.terrainBlocks(0,0,muzzle,70,0,0.8,flat);assert(calls<=FIRE.maxSamples,'bounded samples '+calls);
 calls=0;S.terrainBlocks(0,0,muzzle,500,0,0.8,flat);assert(calls<=FIRE.maxSamples,'bounded for long lanes '+calls);
 console.log('PASS terrain lane: ridge/slope/hill block, clear lane and ramp pass, eye-LOS gap documented, <=',FIRE.maxSamples,'samples');
}
// 6 blocked-fire memory
{
 const m=S.newFireMemory(),t1={},t2={};
 S.noteBlocked(m,t1);assert(m.retryT>0&&m.streak===1&&!S.isSetAside(m,t1));
 S.tickFire(m,.4);assert.equal(m.retryT,0);
 S.noteBlocked(m,t1);S.tickFire(m,.4);assert.equal(S.noteBlocked(m,t1),true,'third consecutive blocked attempt sets the target aside');
 assert(S.isSetAside(m,t1));assert(!S.isSetAside(m,t2),'other targets unaffected');
 S.tickFire(m,FIRE.setAsideFor+.1);assert(!S.isSetAside(m,t1),'set-aside expires');
 S.noteBlocked(m,t2);S.noteClear(m);assert.equal(m.streak,0,'a clear shot resets the streak');
 console.log('PASS blocked-fire memory');
}
console.log('PASS CP4-D squad support state tests');
