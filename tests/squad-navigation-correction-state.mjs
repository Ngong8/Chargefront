import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../src/squad-navigation.js';
import '../src/world/facility.js';
const current=readFileSync('chargefront.html','utf8'),before=readFileSync('_playtest/m43/cp4/b-r-20261108/cp4b-chargefront.html','utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
function facingFixture(source,queued=true,blocked=false){
 const member={slot:0,pos:{x:100,y:100},squadNav:{path:[],projected:false,partial:false},lastMoveAngle:Math.PI,angle:-Math.PI,turnTo(a){this.angle=a;this.turns=(this.turns||0)+1;}};
 const c={Math,PERF_DIAGNOSTICS:false,mode:'endless',player:{pos:{x:110,y:100},lastSpeed:5.2},squadMembers:[member],LJS:{time:0,timeDelta:1/60},squadNavigationFrame:0,
  squadNavigation:{steer:(m,goal)=>queued?m.pos:goal},terrainHeight:()=>0,MAX_STEP:2.6,squadWalkClear:()=>!blocked,resolveCircle:()=>{},WORLD:800,worldMaxY:()=>800,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};
 vm.createContext(c);const method=vm.runInContext('({'+cut(source,'    moveToward(target,','    incomingThreat()')+'}).moveToward',c);
 return {member,move:(face=true)=>method.call(member,{x:120,y:100},1/60,1,0,face)};
}
const bad=facingFixture(before);bad.move();assert(bad.member.angle===0,'Reproduce old zero-velocity east-facing command');
for(const [queued,blocked] of [[true,false],[false,true]]){const f=facingFixture(current,queued,blocked);f.move();assert.equal(f.member.angle,-Math.PI);assert.equal(f.member.lastMoveAngle,Math.PI);assert.equal(f.member.turns||0,0);}
const walking=facingFixture(current,false);walking.move();assert(walking.member.pos.x>100);assert(Math.abs(walking.member.angle)<1e-8);
const combat=facingFixture(current,false);combat.move(false);assert.equal(combat.member.angle,-Math.PI,'Locomotion cannot override combat-facing ownership');
const portals=globalThis.ChargefrontFacility.PORTALS,doors=portals.map(p=>({id:p.id==='front'?'':p.id,base:[p.x,p.y],enabled:true,locked:['lab_security','lab_emergency','lab_emergency_exit'].includes(p.id),forceOpen:false,solid:{disabled:false}}));
const ctx={Math,ChargefrontSquadNavigation:globalThis.ChargefrontSquadNavigation,ChargefrontFacility:globalThis.ChargefrontFacility,facilityDoors:doors,campaignRun:{worldState:{labAccess:true}}};
vm.createContext(ctx);vm.runInContext(cut(current,'const squadFacilityRooms = [','const SQUAD_DEFS = [')+';this.router=squadFacilityRouter;',ctx);
let route=ctx.router.waypoint({x:400,y:638},{x:360,y:710});assert.equal(route.portal,'front');assert.deepEqual(Array.from(route.chain),['front','bio_lab','vault_north','lab_access','research_entry']);assert.equal(route.point.y,615);
assert.equal(ctx.router.waypoint({x:360,y:615},{x:360,y:710}).point.y,621);
assert.equal(ctx.router.waypoint({x:360,y:657},{x:360,y:710}).point.y,663);
assert.equal(ctx.router.waypoint({x:360,y:659},{x:360,y:710}).point.y,663,'No portal approach reversal after passing its waypoint');
assert.equal(ctx.router.waypoint({x:360,y:706},{x:360,y:640}).point.y,701,'Reverse crossing uses the same opening');
assert.equal(ctx.router.waypoint({x:360,y:640},{x:370,y:650}),null);
doors.find(d=>d.id==='lab_access').locked=true;assert(ctx.router.waypoint({x:400,y:638},{x:360,y:710}).blocked,'Locked cut cannot authorize a route');
doors.find(d=>d.id==='lab_access').locked=false;assert(!ctx.router.waypoint({x:400,y:638},{x:360,y:710}).blocked,'Lock change invalidates connectivity cache');
doors.find(d=>d.id==='').locked=true;for(const id of ['lab_emergency','lab_emergency_exit'])doors.find(d=>d.id===id).locked=false;
route=ctx.router.waypoint({x:468,y:752},{x:395,y:752});assert.equal(route.portal,'lab_emergency_exit');assert.deepEqual(Array.from(route.chain),['lab_emergency_exit','lab_emergency']);
assert(ctx.router.waypoint({x:468,y:752},{x:360,y:710}).blocked,'M4 sealed north and front remain unavailable');
console.log('PASS CP4-B-R state: reproduced zero-vector facing defect; stationary/blocked heading retention; walking and combat facing; deep facility portal chain, crossing/reversal, live lock changes and M4 restrictions');
