import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-mortar',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__mortarProbe=(distance,elevation=0,blocked=false)=>{
 __anim.setup('artillery');const e=__anim.e;player.pos.x=e.pos.x+distance;if(elevation>=0)player.zPos+=elevation;else e.z-=elevation;
 for(let i=0;i<90;i++)aimMortar(e,player,1/60);
 e.attackVictim=player;e.attackKind='normal';e.attackWindupT=0;e.updateAttack(0,player,1);
 const shot=enemyShots.at(-1);if(!shot)return {emitted:false};
 const start=shot.position.clone(),initial=shot.vel.clone();let max=start.z,descended=false;
 const cannon=e.mesh.userData.parts.cannon; e.mesh.updateWorldMatrix(true,true);
 const bore=new THREE.Vector3(Math.cos(.7),0,Math.sin(.7)).transformDirection(cannon.matrixWorld);
 let obstacle;if(blocked==='ceiling'){obstacle=addSolid(e.pos.x-2,e.pos.y-3,e.pos.x+12,e.pos.y+3,12);obstacle.bottomY=10;}else if(blocked)obstacle=addSolid(e.pos.x+4,e.pos.y-2,e.pos.x+6,e.pos.y+2,100);
 let explosionCount=0;const damage=[],oldDamage=playerTakeDamage;playerTakeDamage=d=>damage.push(d);const orig=explodeEnemyShot;explodeEnemyShot=(s,t)=>{explosionCount++;orig(s,t)};
 for(let i=0;i<720&&enemyShots.includes(shot);i++){shot.update(1/120);max=Math.max(max,shot.position.z);descended ||= shot.vel.z<0;}
 explodeEnemyShot=orig;playerTakeDamage=oldDamage;if(obstacle)obstacle.disabled=true;
 return {emitted:true,boreError:bore.angleTo(initial),start:start.toArray(),end:shot.position.toArray(),rise:max-start.z,descended,explosionCount,speed:initial.length(),damage};
};
window.__mortarDamage=()=>{
 __anim.setup('artillery');const rows=[],old=playerTakeDamage;
 for(const height of [0,8]){const calls=[];playerTakeDamage=d=>calls.push(d);const s=spawnEnemyShot(player.pos.x,player.pos.y,enemyTargetHeight(player)+height,player,{kind:'mortar',color:0xff8844,dmg:20,speed:17,splash:5.5,homing:false});s.vel.set(0,0,0);s.update(1/60);if(enemyShots.includes(s)){explodeEnemyShot(s,player);s.removeSelf()}rows.push({height,calls});}
 playerTakeDamage=old;return rows;
};
window.__mortarApproach=()=>{
 __anim.setup('artillery');const e=__anim.e;e.speed=4.5;player.pos.x=e.pos.x+40;player.zPos=terrainHeight(player.pos.x,player.pos.y)+20;
 e.lastSeen={x:player.pos.x,y:player.pos.y};e.losT=0;__cf.setNoAggro(false);const before=e.pos.x;
 for(let i=0;i<60;i++)e.update();return {moved:e.pos.x-before,shots:__anim.events.length};
};`});
try{await S.boot();await S.startCampaign();
 for(const [distance,height] of [[12,0],[25,0],[40,0],[42,0],[20,5],[20,-3]]){
 const row=await S.page.evaluate(([d,h])=>__mortarProbe(d,h),[distance,height]);
 S.rec('arc_'+distance+'_'+height,row,r=>{assert(r.emitted);assert(r.boreError<.03);assert(r.rise>2);assert(r.descended);assert.equal(r.explosionCount,1);assert(Math.abs(r.speed-17)<1e-6);assert.equal(r.damage.length,1);assert(r.damage[0]>0&&r.damage[0]<=24)});
 }
 const blocked=await S.page.evaluate(()=>__mortarProbe(20,0,true));S.rec('obstacle',blocked,r=>{assert(r.end[0]<406);assert.equal(r.explosionCount,1)});
 const invalid=await S.page.evaluate(()=>__mortarProbe(30,80));S.rec('unreachable',invalid,r=>assert.equal(r.emitted,false));
 const ceiling=await S.page.evaluate(()=>__mortarProbe(20,0,'ceiling'));S.rec('ceiling',ceiling,r=>{assert(r.end[2]<10);assert(!r.descended);assert.equal(r.explosionCount,1)});
 const damage=await S.page.evaluate(()=>__mortarDamage());S.rec('splash_damage_once_and_height',damage,r=>{assert.deepEqual(r[0].calls,[20]);assert.deepEqual(r[1].calls,[])});
 const approach=await S.page.evaluate(()=>__mortarApproach());S.rec('advance_for_unreachable_elevation',approach,r=>{assert(r.moved>1);assert.equal(r.shots,0)});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}

