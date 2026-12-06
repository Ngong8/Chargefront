import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-close',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__slamProbe=()=>{
 __anim.setup('boss');const e=__anim.e;let playerHits=0,squadHits=0;
 const original=playerTakeDamage;playerTakeDamage=(d)=>{playerHits++;};
 for(let i=0;i<100;i++)e.updateAttack(1/60,player,4.8);
 const distant={hits:playerHits,shots:__anim.events.length,count:e.attackCount};
 player.pos.x=e.pos.x+6;player.zPos=terrainHeight(player.pos.x,player.pos.y);
 const m=squadMembers[0],damage=m.takeDamage;m.pos.set(e.pos.x,e.pos.y+5);m.z=terrainHeight(m.pos.x,m.pos.y);m.downed=false;m.takeDamage=()=>squadHits++;
 for(let i=0;i<62;i++){e.updateAttack(1/60,player,4.8);animateInfestedVisuals(e,false,1/60)}
 const slam={playerHits,squadHits,count:e.attackCount,kind:e.cgReleaseKind,cooldown:e.spitT,shots:__anim.events.length};
 // A new ordinary scythe cycle is available while the special recovers.
 player.pos.x=e.pos.x+3;e.attackT=0;
 for(let i=0;i<50;i++)e.updateAttack(1/60,player,4.8);
 const melee={playerHits,squadHits,kind:e.attackKind};
 const wall=addSolid(e.pos.x+2,e.pos.y-2,e.pos.x+3,e.pos.y+2,30);player.pos.x=e.pos.x+6;
 const before=playerHits;harvesterSlam(e);wall.disabled=true;
 const blocked=playerHits===before;
 player.pos.x=e.pos.x+9;const beforeEscape=playerHits;harvesterSlam(e);const escaped=playerHits===beforeEscape;
 m.takeDamage=damage;playerTakeDamage=original;return {distant,slam,melee,blocked,escaped};
};
window.__bossChase=()=>{
 __anim.setup('boss');const e=__anim.e;e.speed=ENEMY_STATS.boss.speed;__cf.setNoAggro(false);player.pos.set(e.pos.x+12,e.pos.y);player.zPos=terrainHeight(player.pos.x,player.pos.y);
 e.lastSeen={x:player.pos.x,y:player.pos.y};e.losT=0;const start=Math.hypot(player.pos.x-e.pos.x,player.pos.y-e.pos.y);
 for(let i=0;i<360;i++){player.pos.x+=5.2/60;player.zPos=terrainHeight(player.pos.x,player.pos.y);e.update();}
 const end=Math.hypot(player.pos.x-e.pos.x,player.pos.y-e.pos.y);
 __anim.setup('boss');const b=__anim.e;player.pos.x=b.pos.x+6;b.updateAttack(1/60,player,4.8);player.pos.x=b.pos.x+10;
 let damage=0;const old=playerTakeDamage;playerTakeDamage=d=>damage+=d;for(let i=0;i<65;i++)b.updateAttack(1/60,player,4.8);playerTakeDamage=old;
 return {start,end,base:e.speed,escapedDamage:damage,escapedRelease:b.cgReleaseKind};
};`});
try{await S.boot();await S.startCampaign();const row=await S.page.evaluate(()=>__slamProbe());
S.rec('harvester',row,r=>{assert.equal(r.distant.hits,0);assert.equal(r.distant.shots,0);assert.equal(r.slam.playerHits,1);assert.equal(r.slam.squadHits,1);assert.equal(r.slam.kind,'slam');assert.equal(r.slam.shots,0);assert.equal(r.melee.playerHits,2);assert.equal(r.melee.kind,'normal');assert(r.blocked&&r.escaped)});
const chase=await S.page.evaluate(()=>__bossChase());S.rec('closing_stride_and_escape',chase,r=>{assert.equal(r.base,3.7);assert(r.end<r.start-1);assert.equal(r.escapedDamage,0);assert.equal(r.escapedRelease,'slam')});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}

