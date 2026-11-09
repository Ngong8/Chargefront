import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
import '../src/squad-navigation.js';
const N=globalThis.ChargefrontSquadNavigation;
const inside=(p,b,r=.43)=>!b.disabled&&p.x>b.x0-r&&p.x<b.x1+r&&p.y>b.y0-r&&p.y<b.y1+r;
function intersects(a,b,s,r=.42){
 let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;
 for(const [p,q] of [[-dx,a.x-s.x0+r],[dx,s.x1+r-a.x],[-dy,a.y-s.y0+r],[dy,s.y1+r-a.y]]){
  if(!p){if(q<0)return false;}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;}
 }return true;
}
function fixture(solids=[],extra={}){
 let version=0;const free=p=>p.x>=4&&p.x<=196&&p.y>=4&&p.y<=196&&!solids.some(b=>inside(p,b));
 const clear=(a,b)=>free(b)&&!solids.some(s=>!s.disabled&&intersects(a,b,s));
 const nav=N.create({free,clear,blockers:()=>solids,revision:()=>version,...extra});
 return {nav,free,clear,change(){version++}};
}
const actor=(x,y,slot=0)=>({pos:{x,y},slot});
function travel(f,actors,goals,seconds=15,start=0){
 const history=[];
 for(let tick=0;tick<seconds*60;tick++){
  const time=start+tick/60,frame=Math.floor(time*60+.01),before=f.nav.stats().plans;
  for(let i=0;i<actors.length;i++){
   const a=actors[i],p=f.nav.steer(a,goals[i],time,frame,1/60),d=Math.hypot(p.x-a.pos.x,p.y-a.pos.y),step=Math.min(d,5.2/60);
   if(d){const next={x:a.pos.x+(p.x-a.pos.x)/d*step,y:a.pos.y+(p.y-a.pos.y)/d*step};assert(f.clear(a.pos,next),'No collision bypass');a.pos=next;}
  }
  assert(f.nav.stats().plans-before<=1,'At most one planning job per frame');
  history.push(actors.map(a=>({...a.pos})));
 }return history;
}
const results=[];
{
 const f=fixture(),a=actor(100,100);
 for(let tick=0;tick<600;tick++)travel(f,[a],[{x:110+tick*5.2/60,y:100}],1/60,tick/60);
 assert.equal(a.squadNav.recoveries,0,'A moving formation target must not look like blocked movement');
 results.push({case:'moving formation does not trigger false stuck recovery',plans:f.nav.stats().plans});
}
{
 const f=fixture(),a=actor(100,100);travel(f,[a],[{x:110,y:100}],3);
 const plans=f.nav.stats().plans;travel(f,[a],[{x:110.7,y:100}],2,3);
 assert(Math.abs(a.pos.x-110.7)<.1,'Small final-slot changes cannot leave stale formation goals');
 assert.equal(f.nav.stats().plans,plans,'Small clear formation changes reuse cached steering');
 results.push({case:'small moving destination without graph replanning',plans});
}
{
 const door={x0:110,x1:111,y0:98,y1:102},solids=[{x0:110,x1:111,y0:4,y1:98},door,{x0:110,x1:111,y0:102,y1:196}];
 const f=fixture(solids,{anchors:()=>[{x:107,y:100,wait:!door.disabled},{x:114,y:100,wait:!door.disabled}]}),a=actor(100,100);
 for(let tick=0;tick<360;tick++){
  if(!door.disabled&&Math.hypot(a.pos.x-110,a.pos.y-100)<4.2){door.disabled=true;f.change();}
  travel(f,[a],[{x:120,y:100}],1/60,tick/60);
 }
 assert(door.disabled&&a.pos.x>119.8,'Reach automatic-door activation point before retrying the route');
 results.push({case:'closed automatic door approach and replan',end:a.pos,plans:f.nav.stats().plans});
}
{
 const f=fixture([{x0:110,x1:112,y0:90,y1:110}]),a=actor(100,100);
 const h=travel(f,[a],[{x:125,y:100}],8);assert(Math.hypot(a.pos.x-125,a.pos.y-100)<.2);
 assert(h[179][0].x>110,'No silent wall stall >3 seconds');results.push({case:'wall detour',end:a.pos,stats:f.nav.stats()});
}
{
 const f=fixture([{x0:110,x1:112,y0:90,y1:110}]),a=actor(100,100);
 travel(f,[a],[{x:111,y:100}],8);assert(f.free(a.squadNav.goal));assert(a.squadNav.projected);assert(Math.hypot(a.pos.x-a.squadNav.goal.x,a.pos.y-a.squadNav.goal.y)<.2);
 results.push({case:'solid destination projection',goal:a.squadNav.goal});
}
{
 const door={x0:110,x1:111,y0:98,y1:102},f=fixture([{x0:110,x1:111,y0:4,y1:98},door,{x0:110,x1:111,y0:102,y1:196}]);
 const a=actor(100,100);travel(f,[a],[{x:120,y:100}],2);assert(a.pos.x<110);assert.equal(a.squadNav.status,'blocked');
 door.disabled=true;f.change();travel(f,[a],[{x:120,y:100}],5,2);assert(a.pos.x>119.8);
 travel(f,[a],[{x:100,y:100}],5,7);assert(a.pos.x<100.2);
 door.disabled=false;f.change();travel(f,[a],[{x:120,y:100}],2,12);assert(a.pos.x<110);
 results.push({case:'narrow doorway, live close/open, reversal',stats:f.nav.stats()});
}
{
 const f=fixture([{x0:110,x1:112,y0:90,y1:110}]),actors=[actor(100,97,0),actor(100,100,1),actor(100,103,2)];
 travel(f,actors,[{x:125,y:97},{x:125,y:100},{x:125,y:103}],9);
 assert(actors.every(a=>a.pos.x>124.8));assert(actors.every(a=>a.squadNav.plans>0));
 for(let i=0;i<8;i++)travel(f,actors,actors.map((a,j)=>({x:i%2?125:100,y:97+j*3})),1.2,9+i*1.2);
 travel(f,actors,[{x:100,y:97},{x:100,y:100},{x:100,y:103}],10,20);
 assert(actors.every(a=>a.pos.x<100.2));results.push({case:'three actors and repeated interruptions',stats:f.nav.stats()});
}
{
 const f=fixture(),a=actor(100,100);f.nav.steer(a,{x:120,y:100},0,0,1/60);
 for(let i=1;i<61;i++)f.nav.steer(a,{x:120,y:100},i/60,i,1/60);
 assert(a.squadNav.recoveries>=1,'Detect sustained non-progress within about one second');
 const before=f.nav.stats().plans;
 for(let i=0;i<3;i++)f.nav.steer(actor(100,100,i),{x:120,y:100},2,200,1/60);
 assert.equal(f.nav.stats().plans-before,1,'Shared rendered-frame budget across actors/substeps');
 results.push({case:'progress watchdog and shared frame budget',recoveries:a.squadNav.recoveries});
}
{
 const solids=Array.from({length:40},(_,i)=>({x0:60+i*2,x1:61+i*2,y0:60,y1:140})),f=fixture(solids);
 const result=f.nav.plan({x:50,y:100},{x:150,y:100},0);
 assert(result.nodes<=N.LIMITS.nodes&&result.edges<=N.LIMITS.edges&&result.expanded<=N.LIMITS.expanded);
 results.push({case:'hard search limits',nodes:result.nodes,edges:result.edges,expanded:result.expanded});
}
const html=readFileSync('chargefront.html','utf8'),script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
{
 const solids=[{x0:110,x1:112,y0:90,y1:110}],context={Math,WORLD:200,MAX_STEP:2.6,worldMaxY:()=>200,
  clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lerp:(a,b,t)=>a+(b-a)*t,terrainHeight:()=>0,
  solidQueryBounds:(x0,y0,x1,y1,visit)=>solids.some(visit)};
 const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 vm.createContext(context);vm.runInContext(cut('function segRectEntry(','/* Height-aware blocking:')+cut('function squadWalkClear(','function squadNavigationAnchors('),context);
 assert(context.squadWalkClear({x:109.6,y:100},{x:100,y:100}),'Escape physical wall contact');
 assert(context.squadWalkClear({x:109.6,y:100},{x:109.6,y:108}),'Slide tangentially along contact');
 assert(!context.squadWalkClear({x:109.6,y:100},{x:120,y:100}),'Contact recovery never crosses collision');
 solids.length=0;context.terrainHeight=(x,y)=>x>=108&&x<=112&&y>=96&&y<=104?3.1:0;
 const f={nav:N.create({free:()=>true,clear:context.squadWalkClear,blockers:()=>[]}),clear:context.squadWalkClear},a=actor(100,100);
 travel(f,[a],[{x:120,y:100}],10);assert(Math.hypot(a.pos.x-120,a.pos.y-100)<.2,'Detour around a terrain step');
 results.push({case:'actual runtime contact clearance and terrain-step detour',end:a.pos});
 // The runtime collector must retain adjoining faces of a U-shaped prop.
 solids.push({x0:90,x1:115,y0:90,y1:92},{x0:90,x1:115,y0:108,y1:110},{x0:113,x1:115,y0:92,y1:108});
 context.terrainHeight=()=>0;context.mode='endless';context.activeMissionId='';context.facilityDoors=[];context.SOLIDS=solids;
 context.isInsideSolid=(x,y,r)=>solids.some(s=>{const dx=x-Math.max(s.x0,Math.min(s.x1,x)),dy=y-Math.max(s.y0,Math.min(s.y1,y));return dx*dx+dy*dy<r*r;});
 context.ChargefrontSquadNavigation=N;context.ChargefrontFacility={PORTALS:[]};
 vm.runInContext(cut('/* CP4-B: physical squad navigation,','const SQUAD_DEFS = [')+';this.navigation=squadNavigation;',context);
 const concave={nav:context.navigation,clear:context.squadWalkClear},subject=actor(105,100);
 travel(concave,[subject],[{x:125,y:100}],20);assert(Math.hypot(subject.pos.x-125,subject.pos.y-100)<.2,'Concave detour through the real candidate collector');
 results.push({case:'actual runtime concave prop collector',end:subject.pos,stats:concave.nav.stats()});
}
const syntax=spawnSync(process.execPath,['--check','--input-type=module'],{input:script,encoding:'utf8'});assert.equal(syntax.status,0,syntax.stderr);
console.log(JSON.stringify({passed:true,results},null,2));
console.log('PASS squad navigation: physical detours, projected goals, door transitions, three actors, reversals, interruptions, watchdog, frame/search budgets and HTML syntax');
