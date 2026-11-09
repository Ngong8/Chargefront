// CP4-C pure-logic tests: formation compression/expansion, single-file ordering, bounded work,
// tactical arbitration priorities, evasion policy and role-aware combat spots. No browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx0={globalThis:null};vm.createContext(ctx0);ctx0.globalThis=ctx0;
vm.runInContext(readFileSync('src/squad-formation.js','utf8'),ctx0);
const F=ctx0.ChargefrontSquadFormation,{FORMATION,ARBITRATION,MODE}=F;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// world: axis-aligned solids; walkable = outside every box (0.43 clearance); clear = segment avoids expanded boxes
const world=boxes=>{
 const inside=(p,m)=>boxes.some(b=>p.x>b[0]-m&&p.x<b[2]+m&&p.y>b[1]-m&&p.y<b[3]+m);
 const hit=(a,b,m)=>{const n=Math.max(2,Math.ceil(dist(a,b)/.25));for(let i=0;i<=n;i++){const t=i/n;if(inside({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},m))return true;}return false;};
 return {free:p=>!inside(p,.43),clear:(a,b)=>!hit(a,b,.42)};
};
const raw=(anchor)=>(i,yaw)=>{const backs=[-2.8,2.8,0],dists=[3.4,3.4,7];return {x:anchor.x+(-Math.cos(yaw)*dists[i]+Math.cos(yaw+Math.PI/2)*backs[i]),y:anchor.y+(-Math.sin(yaw)*dists[i]+Math.sin(yaw+Math.PI/2)*backs[i])};};
function rig(boxes){const w=world(boxes),f=F.createFormation(w);let calls=0;const wrap={free:p=>{calls++;return w.free(p)},clear:(a,b)=>{calls++;return w.clear(a,b)}};
 const form=F.createFormation(wrap);const ctx={anchor:{x:0,y:0},rawYaw:0,yaw:0,speed:0,count:3,alive:()=>true,pos:i=>pos[i],raw:null};const pos=[{x:-4,y:-3},{x:-4,y:3},{x:-7,y:0}];
 const at=(t,anchor,speed=0,yaw=0)=>{ctx.anchor=anchor;ctx.rawYaw=yaw;ctx.raw=raw(anchor);const s=[0,1,2].map(i=>form.resolve(t,Math.floor(t*60),i,ctx));s.forEach((p,i)=>{pos[i]=p;});return s;};
 return {form,ctx,at,calls:()=>calls,pos};}

// 1 open ground: stays wide, never compresses, one evaluation per cadence
{
 const r=rig([]);let last;
 for(let t=0;t<5;t+=1/60)last=r.at(t,{x:t*5,y:0},5);
 assert.equal(r.form.info().level,0);assert.equal(r.form.info().levelChanges,0);
 assert(dist(last[0],last[1])>5.5,'wide');
 const evals=r.form.info().evals;assert(evals<=Math.ceil(5/FORMATION.cadence)+1,'cadence bounded: '+evals);
 console.log('PASS open ground stays wide; evaluations',evals,'checks/eval max',r.form.info().maxChecks);
}
// 2 corridor: compresses before the player enters (look-ahead), never places a slot in solid
{
 const walls=[[20,-12,120,-1.6],[20,1.6,120,12]];const r=rig(walls),w=world(walls);let compressedAt=null,inSolid=0,maxStepJump=0,lastS=null;
 for(let t=0;t<8;t+=1/60){const a={x:t*5,y:0},s=r.at(t,a,5);s.forEach(p=>{if(!w.free(p))inSolid++;});
  if(compressedAt===null&&r.form.info().level>=2)compressedAt=a.x;
  if(lastS)s.forEach((p,i)=>{maxStepJump=Math.max(maxStepJump,dist(p,lastS[i])-5/60);});lastS=s;}
 assert(compressedAt!==null&&compressedAt<20,'compressed before the mouth, at x='+compressedAt);
 assert.equal(inSolid,0,'slots in solid after settling: '+inSolid);
 assert(r.form.info().level===3||r.form.info().level===2);
 console.log('PASS corridor compression ahead of entry (x='+compressedAt.toFixed(1)+'), level',r.form.info().level,'slot-in-solid ticks',inSolid,'max slot jump',maxStepJump.toFixed(2));
}
// 3 expansion after leaving: delayed, one level at a time, no oscillation
{
 const walls=[[20,-12,60,-1.6],[20,1.6,60,12]];const r=rig(walls);const levels=[];
 let lastS=null,expandJump=0;for(let t=0;t<20;t+=1/60){const sp=r.at(t,{x:t*5,y:0},5);if(lastS&&t>12)sp.forEach((p,i)=>{expandJump=Math.max(expandJump,dist(p,lastS[i])-5/60);});lastS=sp;if(!levels.length||levels.at(-1)[1]!==r.form.info().level)levels.push([+t.toFixed(2),r.form.info().level]);}
 assert(expandJump<=.35,'expansion glides, max per-tick slot jump '+expandJump.toFixed(3));
 const seq=levels.map(l=>l[1]);
 assert.equal(seq.at(-1),0,'expanded back to wide: '+JSON.stringify(levels));
 const up=seq.findIndex((l,i)=>i&&l<seq[i-1]);for(let i=up+1;i<seq.length;i++)assert(seq[i]<seq[i-1],'monotonic expansion '+JSON.stringify(levels));
 for(let i=1;i<levels.length;i++)if(levels[i][1]<levels[i-1][1])assert(levels[i][0]-levels[i-1][0]>=FORMATION.expandDelay-FORMATION.cadence,'expansion honours the delay');
 console.log('PASS expansion after a passage is stepwise and delayed',JSON.stringify(levels));
}
// 4 single-file order follows who is closest; no swap unless a clear inversion
{
 const walls=[[20,-12,200,-1.2],[20,1.2,200,12]];const r=rig(walls);
 for(let t=0;t<3;t+=1/60)r.at(t,{x:30+t*5,y:0},5);
 const info=r.form.info();assert.equal(info.level,3);
 // member 2 is farthest back initially, so it takes the last position; slot 0/1 nearest
 assert.equal(JSON.stringify(info.order.slice().sort()),'[0,1,2]');assert(info.order[2]===2||info.order[2]===Math.max(...info.order),'rear member keeps rear rank');
 const before=info.order.join();
 for(let t=3;t<6;t+=1/60)r.at(t,{x:30+t*5,y:0},5);assert.equal(r.form.info().order.join(),before,'ranks stable while nobody passes');
 console.log('PASS single-file ranks stable',before);
}
// 5 degraded fit: even single file blocked -> slots pulled in along the file, never inside solid
{
 const walls=[[-30,-1,-2,1],[ -30,-1,40,-0.9]];  // contrived: file behind the anchor is blocked
 const w=world([[-12,-3,-1.5,3]]);const f=F.createFormation(w);const ctx={anchor:{x:0,y:0},rawYaw:0,speed:0,count:3,alive:()=>true,pos:i=>({x:-4-i,y:i}),raw:raw({x:0,y:0})};
 const spots=[0,1,2].map(i=>f.resolve(0,0,i,ctx));spots.forEach(p=>assert(w.free(p),'fitted slot free'));
 assert(f.info().degraded);console.log('PASS degraded single file stays outside solids',spots.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' '));
}
// 6 heading slews instead of flipping 180 degrees
{
 const r=rig([]);let yaws=[];r.at(0,{x:0,y:0},5,0);
 for(let t=1/60;t<1.5;t+=1/60){r.at(t,{x:0,y:0},5,Math.PI);yaws.push(r.ctx.yaw);}
 let max=0;for(let i=1;i<yaws.length;i++)max=Math.max(max,Math.abs(yaws[i]-yaws[i-1]));
 assert(max<=FORMATION.yawRate/60+1e-9,'per-tick slew '+max);assert(Math.abs(yaws.at(-1)-Math.PI)<.4);
 console.log('PASS formation heading slews at <=',FORMATION.yawRate,'rad/s');
}
// 7 arbiter priorities, dwell and regroup latch
{
 const A=F.createArbiter(),s=A.create();const step=(input,dt=.3)=>A.step(s,{command:'assist',recovery:false,objective:false,combat:false,distance:0,...input},dt);
 assert.equal(step({}),MODE.FOLLOW);
 assert.equal(step({combat:true}),MODE.ENGAGE);
 // flicker: evidence disappears for 0.3 s -> ENGAGE persists (hold), no oscillation
 assert.equal(step({combat:false},.3),MODE.ENGAGE);assert.equal(step({combat:true},.3),MODE.ENGAGE);assert.equal(step({combat:false},.3),MODE.ENGAGE);
 assert.equal(step({combat:false},1.2),MODE.FOLLOW,'released after the hold');
 // priorities: director recovery > objective > regroup > engage > follow
 assert.equal(step({combat:true,objective:true},.7),MODE.DEFEND_OBJECTIVE);
 assert.equal(step({combat:true,objective:true,recovery:true},.01),MODE.RECOVER,'director recovery is immediate');
 // regroup after combat while separated: arms once, releases near the slot, then cooldown
 const s2=A.create(),st2=(i,dt=.3)=>A.step(s2,{command:'assist',recovery:false,objective:false,combat:false,distance:0,...i},dt);
 st2({combat:true,distance:20},.7);st2({combat:true,distance:20},.7);
 let seen=[];for(let i=0;i<8;i++)seen.push(st2({combat:false,distance:20},.5));
 assert(seen.includes(MODE.RECOVER),'regroup latched '+seen);
 assert.equal(st2({distance:3},.7),MODE.FOLLOW,'released below the release distance once the dwell is satisfied');assert(!s2.regroup);
 // bounded latch even when never close
 const s3=A.create();A.step(s3,{command:'assist',combat:true,distance:30},.7);A.step(s3,{command:'assist',combat:false,distance:30},1.5);A.step(s3,{command:'assist',combat:false,distance:30},.7);
 assert(s3.regroup);let t=0;while(s3.regroup&&t<20){A.step(s3,{command:'assist',combat:false,distance:30},.5);t+=.5;}assert(t<=ARBITRATION.regroupMax+1,'latch capped '+t);
 // HOLD never latches a regroup; leaving HOLD while separated does
 const s4=A.create();A.onCommand(s4,'assist','hold');A.step(s4,{command:'hold',distance:40},.7);assert(!s4.regroup);
 A.onCommand(s4,'hold','assist');A.step(s4,{command:'assist',combat:false,distance:40},.7);assert(s4.regroup,'leaving HOLD far from the slot regroups');
 // dwell: non-director transitions are at least minDwell apart
 const s5=A.create();let changes=0,prev=s5.mode;for(let i=0;i<40;i++){const m=A.step(s5,{command:'assist',combat:i%2===0,distance:0},.15);if(m!==prev)changes++;prev=m;}
 assert(changes<=40*.15/ARBITRATION.minDwell+1,'dwell bounded transitions '+changes);
 console.log('PASS arbitration: priorities, ENGAGE hold, regroup latch, HOLD rules, dwell (changes',changes,')');
}
// 8 evasion policy
{
 const A=F.createArbiter(),s=A.create();
 assert(A.allowEvasion(s,20,5));assert(!A.allowEvasion(s,70,5),'tether blocks distant evasion');assert(A.allowEvasion(s,70,2),'imminent hazard exempt');
 let granted=0,t=0;for(;t<60;t+=1/60){A.decayEvasion(s,1/60);if(Math.floor(t*60)%30===0&&A.allowEvasion(s,10,3)){A.beginEvasion(s,.55);granted+=.55;}}
 assert(granted/60<=.45,'sustained duty '+(granted/60).toFixed(2));
 console.log('PASS evasion tether and duty cycle',(granted/60).toFixed(2));
}
// 9 combat spot: preferred first; shorter reachable spot with LOS when blocked; null when nothing valid
{
 const t={x:30,y:0},from={x:0,y:0};const open=F.combatSpot({target:t,from,preferred:13,lane:-2.5,free:()=>true,withinLeash:()=>true,los:()=>true});
 assert(Math.abs(dist(open,t)-Math.hypot(13,2.5))<1e-9,'unchanged in open ground');
 const blocked=F.combatSpot({target:t,from,preferred:13,lane:-2.5,free:p=>dist(p,t)>12.5,withinLeash:()=>true,los:()=>true});
 assert(blocked&&dist(blocked,t)>12.5);const near=F.combatSpot({target:t,from,preferred:13,lane:-2.5,free:()=>true,withinLeash:()=>true,los:p=>dist(p,t)<9});
 assert(near&&dist(near,t)<9,'picks the closer spot that has line of sight');
 assert.equal(F.combatSpot({target:t,from,preferred:13,lane:0,free:()=>false,withinLeash:()=>true,los:()=>true}),null);
 assert.equal(F.combatSpot({target:t,from,preferred:34,lane:-4,free:()=>true,withinLeash:()=>false,los:()=>true}),null);
 console.log('PASS role-aware combat spot');
}
// 10 bounded planning work
{
 const walls=[[20,-12,300,-1.6],[20,1.6,300,12]];const r=rig(walls);let ticks=0;
 for(let t=0;t<30;t+=1/60){r.at(t,{x:t*5,y:0},5);ticks++;}
 const info=r.form.info();assert(info.evals<=30/FORMATION.cadence+2,'evaluations '+info.evals);
 assert(info.maxChecks<=4*3*2*2+30,'checks per evaluation bounded: '+info.maxChecks);
 console.log('PASS bounded: evaluations',info.evals,'over',ticks,'ticks; max geometry checks per evaluation',info.maxChecks,'(~'+Math.round(info.checks/30)+'/s)');
}
// 11 standing still near a corridor mouth does not anticipate (look-ahead uses the anchor's real speed)
{
 const walls=[[20,-12,120,-1.6],[20,1.6,120,12]];const r=rig(walls);
 for(let t=0;t<4;t+=1/60)r.at(t,{x:14.5,y:0},0,0);
 assert.equal(r.form.info().level,0,'stationary squad stays wide near the mouth');
 console.log('PASS stationary commander does not trigger look-ahead compression');
}
console.log('PASS CP4-C formation state tests');
