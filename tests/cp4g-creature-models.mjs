// CP4-G hostile-creature model overhaul: before/after captures + structural/animation validation.
//   CF_ARTIFACT_DIR=<fresh dir> node tests/cp4g-creature-models.mjs [firefox] [--before]
// --before loads the preserved pre-CP4-G snapshot (_playtest/m43/cp4/g-20261114/pre-g-snapshot) and only captures + measures (no checks).
// Every type is posed on the same open terrain with the same camera distance / lighting in both runs. While the game is paused the
// render loop keeps drawing, so poses set via animateInfestedVisuals stay frozen for the screenshot.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--before');
const expose=`window.__m={terrain:terrainHeight,make:makeInfested,THREE,anim:animateInfestedVisuals,audit:typeof CG_AUDIT!=='undefined'?CG_AUDIT:null,scene,renderer:()=>threeJS.renderer};`;
const S=await openSession({tag:'cp4g-models',expose,sourceHtml:before?readFileSync('_playtest/m43/cp4/g-20261114/pre-g-snapshot/chargefront.html','utf8'):undefined}),{page}=S;
const TYPES=['skitter','shielded','runner','tunneler','spitter','support','artillery','screecher','brute','carrier','drone','boss'];
const FRAME={skitter:[4.2,0.5],shielded:[4.2,0.55],runner:[4.6,0.5],tunneler:[4.4,0.45],spitter:[5,0.8],support:[5,1],artillery:[5,0.7],screecher:[5.8,1.2],drone:[5,1.1],brute:[8.5,1.6],carrier:[8.5,1.3],boss:[17,3.2]};
try{
 await S.boot();await S.startCampaign();await page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
 await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);c.clearTestEnemies();c.setHud(false);c.hideViewmodel(true);c.player.pos.set(200,560);});
 /* 1. per-type structure: draw meshes, triangles, extents vs hit radius (both runs) */
 const stats=await page.evaluate((types)=>{const c=__cf,{THREE}=__m,o={};for(const t of types){c.clearTestEnemies();const e=c.spawnTestEnemy(t,6,0);const d=e.mesh.userData.detail;e.mesh.updateMatrixWorld(true);
  let meshes=0,tris=0;const box=new THREE.Box3();d.traverse(m=>{if(!m.isMesh)return;meshes++;const g=m.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3;if(!['threatRing','enemyShield','supportAura'].includes(m.name)&&!['threatRing','enemyShield','supportAura'].includes(m.parent?.name))box.union(new THREE.Box3().setFromObject(m));});
  const sz=box.getSize(new THREE.Vector3()),cx=e.mesh.position.x,cy=e.mesh.position.y;const reach=Math.max(Math.abs(box.max.x-cx),Math.abs(box.min.x-cx),Math.abs(box.max.y-cy),Math.abs(box.min.y-cy));
  o[t]={drawMeshes:meshes,tris:Math.round(tris),size:sz.toArray().map(v=>+v.toFixed(2)),minZ:+(box.min.z-e.z).toFixed(2),reach:+reach.toFixed(2),hitRadius:e.hitRadius,legs:e.mesh.userData.legs.length,wings:e.mesh.userData.wings.length};}
  c.clearTestEnemies();return o;},TYPES);
 S.rec('model_stats',stats);
 /* 2. structural validation from the build-time audit (candidate only) */
 if(!before){
  const st=await page.evaluate((types)=>{const c=__cf,{THREE,audit}=__m,out={};
   const norm=(p,s,inf=0)=>((p[0]-s[0])/(s[3]+inf))**2+((p[1]-s[1])/(s[4]+inf))**2+((p[2]-s[2])/(s[5]+inf))**2;
   for(const t of types){c.clearTestEnemies();const e=c.spawnTestEnemy(t,6,0);const A=audit[t];const r={detachedLimbs:[],buriedSpikes:[],detachedSpikes:[],inwardSpikes:[],legsOffGround:[],legPivotsOutside:0,aura:null};
    for(const l of A.limbs){const p=l[0];if(!A.solids.some(s=>norm(p,s,0.03)<=1))r.detachedLimbs.push(p.map(v=>+v.toFixed(2)));}
    const segD=(p,a,b)=>{const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ap=[p[0]-a[0],p[1]-a[1],p[2]-a[2]];const t=Math.max(0,Math.min(1,(ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/((ab[0]**2+ab[1]**2+ab[2]**2)||1)));return Math.hypot(ap[0]-ab[0]*t,ap[1]-ab[1]*t,ap[2]-ab[2]*t);};
    const onLimb=p=>A.limbs.some(l=>l.some((q,i)=>i>0&&segD(p,l[i-1],q)<0.07));
    for(const [b,tip] of A.spikes){const host=A.solids.filter(s=>norm(b,s,0.06)<=1);if(!host.length&&!onLimb(b))r.detachedSpikes.push(b.map(v=>+v.toFixed(2)));
     if(A.solids.some(s=>norm(tip,s)<1))r.buriedSpikes.push(tip.map(v=>+v.toFixed(2)));
     if(host.length&&host.every(s=>norm(tip,s)<=norm(b,s)))r.inwardSpikes.push(b.map(v=>+v.toFixed(2)));}
    e.mesh.updateMatrixWorld(true);
    for(const leg of e.mesh.userData.legs){const bb=new THREE.Box3().setFromObject(leg);if(Math.abs(bb.min.z-e.z)>0.08)r.legsOffGround.push(+(bb.min.z-e.z).toFixed(3));
     const lp=leg.position.toArray();if(!A.solids.some(s=>norm(lp,s,0.02)<=1))r.legPivotsOutside++;}
    const aura=e.mesh.userData.parts.aura;if(aura){const bb=new THREE.Box3().setFromObject(aura);r.aura={minZ:+(bb.min.z-e.z).toFixed(3),height:+(bb.max.z-bb.min.z).toFixed(3)};}
    out[t]=r;}
   c.clearTestEnemies();return out;},TYPES);
  S.rec('structure',st,()=>{for(const [t,r] of Object.entries(st)){
   assert.deepEqual(r.detachedLimbs,[],t+' limbs rooted in a body solid');assert.deepEqual(r.detachedSpikes,[],t+' spikes attached');
   assert.deepEqual(r.buriedSpikes,[],t+' spike tips outside the body');assert.deepEqual(r.inwardSpikes,[],t+' spikes point outward');
   assert.deepEqual(r.legsOffGround,[],t+' feet on the ground');assert.equal(r.legPivotsOutside,0,t+' leg pivots inside the body');
   if(r.aura){assert(r.aura.minZ>=-0.01,'aura above ground');assert(r.aura.height<0.2,'aura flat');}}});
  S.rec('leg_registration',stats,()=>{for(const t of ['skitter','shielded','runner','tunneler','spitter','support','artillery','brute','carrier','boss'])assert(stats[t].legs>=2,t+' leg pivots registered');assert.equal(stats.screecher.wings,2);});
  /* 3. gait / attack / death animation drives the parts (fixed dt, no wall clock) */
  const an=await page.evaluate((types)=>{const c=__cf,{anim}=__m,o={};for(const t of types){c.clearTestEnemies();const e=c.spawnTestEnemy(t,6,0);
    const legs=e.mesh.userData.legs,P=e.mesh.userData.parts,d=e.mesh.userData.detail;const sample=()=>legs.map(l=>[l.rotation.x,l.rotation.y,l.rotation.z]);
    for(let i=0;i<40;i++)anim(e,true,1/60);const a=sample();for(let i=0;i<20;i++)anim(e,true,1/60);const b=sample();
    const legMotion=legs.length?Math.max(...a.map((r,i)=>Math.hypot(r[0]-b[i][0],r[1]-b[i][1],r[2]-b[i][2]))):null;
    const headRest=P.head?P.head.rotation.y:null;e.attackWindupT=0.3;e.attackPose=0.45;if(t==='support')e.specialT=.1;for(let i=0;i<12;i++)anim(e,false,1/60);const windup={pitch:+d.rotation.y.toFixed(3),head:P.head?+P.head.rotation.y.toFixed(3):null};
    e.attackWindupT=0;e.attackPose=0.35;if(t==='support')e.specialT=2.2;for(let i=0;i<6;i++)anim(e,false,1/60);const strike={pitch:+d.rotation.y.toFixed(3),head:P.head?+P.head.rotation.y.toFixed(3):null};
    for(let i=0;i<90;i++)anim(e,false,1/60);const rec={pitch:+d.rotation.y.toFixed(3)};
    o[t]={legMotion:legMotion==null?null:+legMotion.toFixed(3),windup,strike,recovered:rec,rootTiltX:e.mesh.rotation.x};}
   c.clearTestEnemies();return o;},TYPES);
  S.rec('animation',an,()=>{for(const [t,r] of Object.entries(an)){if(r.legMotion!=null)assert(r.legMotion>0.02,t+' legs animate');assert.equal(r.rootTiltX,0,t+' no world-axis root tilt');
   if(t!=='drone'){assert(r.strike.pitch>r.windup.pitch,t+' wind-up rears back, strike lunges');assert(Math.abs(r.recovered.pitch)<0.05,t+' recovers to neutral');}}});
  /* death pose: run the real update while dying */
  const death=await page.evaluate(async()=>{const c=__cf;c.clearTestEnemies();const e=c.spawnTestEnemy('skitter',6,0);e.hp=1;c.pause(false);e.die();await new Promise(r=>setTimeout(r,450));const x=e.mesh.userData.detail.rotation.x;c.pause(true);return {roll:+x.toFixed(3),dying:e.dying};});
  S.rec('death_pose',death,()=>assert(Math.abs(death.roll)>0.2||!death.dying,'dying creature topples'));
 }
 /* 4. captures: 4 angles per type (rest pose), a mid-stride pose, and lineups */
 for(const t of TYPES){
  await page.evaluate(({t})=>{const c=__cf;c.clearTestEnemies();c.player.pos.set(200,560);const e=c.spawnTestEnemy(t,6,0);e.skySpawnT=0;e.unburrowing=false;e.speed=0;e.attackT=1e9;e.hp=e.maxHp=1e9;e.angle=0;e.mesh.scale.setScalar(e.finalScale||e.mesh.scale.x);if(t==='drone'||t==='screecher')e.z+=3;e.syncMesh();window.__e=e;},{t});
  const [R,zt]=FRAME[t];
  for(const [name,ang,high] of [['front',0,0],['side',Math.PI/2,0],['back',Math.PI,0],['high34',Math.PI/4,1]]){
   await page.evaluate(({R,zt,ang,high})=>{const e=window.__e,c=__cf;c.setCoverPose([e.pos.x+Math.cos(ang)*R,e.pos.y+Math.sin(ang)*R,e.z+zt+high*R*0.55,e.pos.x,e.pos.y,e.z+zt*0.75]);},{R,zt,ang,high});
   await page.waitForTimeout(220);await page.screenshot({path:S.out+'/'+t+'-'+name+'.png'});
  }
  if(!['drone'].includes(t)){await page.evaluate(()=>{const e=window.__e;for(let i=0;i<20;i++)__m.anim(e,true,1/60);});await page.waitForTimeout(150);await page.screenshot({path:S.out+'/'+t+'-stride-high34.png'});}
 }
 for(const [name,ang] of [['side',Math.PI/2],['high34',Math.PI/3]]){
  await page.evaluate(({ang})=>{const c=__cf;c.clearTestEnemies();c.player.pos.set(200,560);const order=['skitter','shielded','runner','tunneler','spitter','support','artillery','screecher','drone','brute','carrier','boss'];let x=0;const span={brute:4.5,carrier:5,boss:9,screecher:4};
   for(const t of order){const w=span[t]||3;x+=w/2;const e=c.spawnTestEnemy(t,x-26,0);e.skySpawnT=0;e.unburrowing=false;e.speed=0;e.attackT=1e9;e.hp=e.maxHp=1e9;e.angle=0;e.mesh.scale.setScalar(e.finalScale||e.mesh.scale.x);e.z=__m.terrain(e.pos.x,e.pos.y)+(t==='drone'||t==='screecher'?2:0);e.syncMesh();x+=w/2;}
   const cx=200+x/2-26,cy=560,z=__cf.enemies[0].z;c.setCoverPose([cx,cy-(ang<1.2?24:27),z+(ang<1.2?13:3.5),cx,cy,z+1.6]);},{ang});
  await page.waitForTimeout(400);await page.screenshot({path:S.out+'/lineup-'+name+'.png'});
 }
 /* 5. live draw calls: 24 skitters + 12 mixed in view vs empty view */
 const calls=await page.evaluate(async()=>{const c=__cf,r=__m.renderer();const frame=()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));c.clearTestEnemies();c.player.pos.set(200,560);c.setCoverPose([200,535,14,200,560,0]);await frame();await frame();const empty=r.info.render.calls;
  const out={empty};for(const [label,list] of [['skitter x24',Array(24).fill('skitter')],['mixed x12',['skitter','shielded','runner','tunneler','spitter','support','artillery','screecher','brute','carrier','drone','boss']]]){c.clearTestEnemies();list.forEach((t,i)=>{const e=c.spawnTestEnemy(t,(i%6)*3-7.5,Math.floor(i/6)*3-4);e.speed=0;e.attackT=1e9;});await frame();await frame();out[label]={calls:r.info.render.calls,perEnemy:+((r.info.render.calls-empty)/list.length).toFixed(2),triangles:r.info.render.triangles};}
  c.clearTestEnemies();return out;});
 S.rec('draw_calls',calls);
 writeFileSync(S.out+'/models.json',JSON.stringify({before,stats,calls,report:S.report.data},null,1));
}catch(e){S.report.failure=String(e.stack||e);console.error(e);}
await S.close();
