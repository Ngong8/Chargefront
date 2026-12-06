// CP4-E-R3 Relay Turret reproduction. `--before` runs the preserved R2-R candidate to record the defect (the purchased turret exists at the
// exact relay centre, hidden inside the relay model); without it the same probe runs against R3. Test-only: reads geometry, takes stills.
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const SNAP='_playtest/m43/cp4/e-r3-20261113/r2r-candidate-snapshot/chargefront.html';
const expose=`window.__r3={get turret(){return typeof endlessTurret!=='undefined'?endlessTurret:null},get turretList(){return typeof endlessTurrets!=='undefined'?endlessTurrets:null},get relay(){return endlessRelay},get scene(){return scene},get camera(){return camera},THREE,terrainHeight,ENDLESS_RELAY_POS};`;
const T=await openSession({tag:'r3-turret-repro',expose,sourceHtml:process.argv.includes('--before')?readFileSync(SNAP,'utf8'):undefined}),{page}=T;
const shot=async n=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,n+'.png')});};
const view=(az,dist,pitch)=>page.evaluate(({az,dist,pitch})=>{const r=__r3,p=r.ENDLESS_RELAY_POS,c=__cf;c.player.pos.set(p.x+Math.cos(az)*dist,p.y+Math.sin(az)*dist);c.player.yaw=az+Math.PI;c.player.pitch=pitch;c.player.zPos=c.terrainHeight(c.player.pos.x,c.player.pos.y);r.camera.position.set(c.player.pos.x,c.player.pos.y,c.player.zPos+c.player.eye);c.pause(false);return true;},{az,dist,pitch});
const settle=async()=>{await page.waitForTimeout(500);await page.evaluate(()=>__cf.pause(true));};
try{
 await T.boot();
 await page.evaluate(()=>{__cf.startEndlessMode();__cf.pause(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.setNoSpawn(true);__cf.setWave(10);__cf.giveScrap(200);__cf.giveCell(10);});
 await view(-1.2,9.5,.12);await settle();await shot('1-before-purchase');
 await page.evaluate(()=>{__cf.grantUpgrade('r_turret');});
 await view(-1.2,9.5,.12);await settle();await shot('2-after-purchase');
 const geo=await page.evaluate(()=>{
  const r=__r3,T3=r.THREE,cam=r.camera,list=r.turretList||(r.turret?[r.turret]:[]),rel=r.ENDLESS_RELAY_POS;
  const rb=new T3.Box3().setFromObject(r.relay.model.group);
  return {turrets:list.length,relaySize:rb.getSize(new T3.Vector3()).toArray(),items:list.map(t=>{
   const g=t.group,box=new T3.Box3().setFromObject(g);let hidden=0,total=0;
   g.traverse(o=>{if(!o.isMesh)return;total++;const p=new T3.Vector3();o.getWorldPosition(p);const d=p.clone().sub(cam.position);const rc=new T3.Raycaster(cam.position.clone(),d.clone().normalize(),0,Math.max(.01,d.length()-.05));if(rc.intersectObject(r.relay.model.group,true).length)hidden++;});
   return {pos:[+g.position.x.toFixed(2),+g.position.y.toFixed(2),+g.position.z.toFixed(2)],offsetFromRelayXY:+Math.hypot(g.position.x-rel.x,g.position.y-rel.y).toFixed(2),size:box.getSize(new T3.Vector3()).toArray().map(n=>+n.toFixed(2)),inScene:!!g.parent,visibleFlag:g.visible,meshesHiddenBehindRelay:hidden,meshes:total};})};
 });
 await page.evaluate(()=>__cf.pause(true));
 T.rec('turret-repro',{geo},r=>{});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
