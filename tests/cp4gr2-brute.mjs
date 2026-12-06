import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const S=await openSession({tag:'gr2-brute',expose:readFileSync('tests/helpers/cp4gr1-scene.js','utf8')+`
window.__bruteProbe=()=>{
 let seed=9911,left=0;for(let i=0;i<100000;i++)left+=rollBruteArm(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296})===1;
 const rows=[];for(const side of [1,-1]){
 __anim.setup('brute');const e=__anim.e;player.pos.x=e.pos.x+3;let damage=0,rolls=0,early=false;
 const old=rollBruteArm,oldDamage=playerTakeDamage;rollBruteArm=()=>{rolls++;return side};playerTakeDamage=d=>damage+=d;
 e.updateAttack(1/60,player,4.2);const arm=e.bruteArm;
 for(let i=0;i<39;i++){e.updateAttack(1/60,player,4.2);animateInfestedVisuals(e,false,1/60);if(damage&&i<38)early=true;if(e.bruteArm!==arm)throw Error('arm switched');}
 for(let i=0;i<3&&!damage;i++){e.updateAttack(1/60,player,4.2);animateInfestedVisuals(e,false,1/60);}
 const arms=e.mesh.userData.legs.filter(l=>l.position.x>0).map(l=>({side:Math.sign(l.position.y),y:l.rotation.y,root:l.position.toArray()}));
 rows.push({side,rolls,damage,early,arms,serial:e.cgReleaseSerial});rollBruteArm=old;playerTakeDamage=oldDamage;
 }return {left,rows};
};`});
try{await S.boot();await S.startCampaign();const row=await S.page.evaluate(()=>__bruteProbe());S.rec('brute',row,r=>{assert(Math.abs(r.left-50000)<1000);for(const s of r.rows){assert.equal(s.rolls,1);assert.equal(s.damage,30);assert(!s.early);assert.equal(s.serial,1);assert(s.arms.find(a=>a.side===s.side).y<-.8);assert(Math.abs(s.arms.find(a=>a.side!==s.side).y)<.01)}});
}catch(e){S.report.failure=e.stack;console.error(e)}finally{await S.close()}
