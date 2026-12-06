// CP4-E-R3-R package B (Edge or `firefox`): squad out-of-ammo indicator and the strict 5.0 m (inclusive) cartridge-transfer range, Campaign and Endless.
// Real T / H key input is used wherever a non-boundary position suffices; the exact 4.9 / 5.0 / 5.1 m boundary uses the same functions the key calls
// (a moving squadmate cannot hold 0.1 m for a key press). Fixtures are explicit: positions and inventories are set while the game is paused.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
const BEFORE=process.argv.includes('--before');   // preserved R3 candidate: records the old long-distance fallback transfer only
import {openSession} from './helpers/cp4d-session.mjs';
const T=await openSession({tag:'r3r-ammo',sourceHtml:BEFORE?readFileSync('_playtest/m43/cp4/e-r3-r-20261113/r3-candidate-snapshot/chargefront.html','utf8'):undefined}),{page}=T;
const shot=async n=>{await page.locator('#cf-perf-diagnostics').evaluate(el=>el.style.display='none').catch(()=>{});await page.screenshot({path:resolve(T.out,n+'.png')});};
/* positions are relative to the player; everyone is held still (HOLD) and un-aggressive so a key press cannot move them */
const setup=(spec)=>page.evaluate(spec=>{const c=__cf,p=c.player;c.pause(true);c.clearTestEnemies();c.setNoSpawn(true);c.setNoAggro(true);c.setInvulnerable(true);
 const px=p.pos.x,py=p.pos.y;
 c.squad.forEach((m,i)=>{const s=spec.members[i];m.downed=!!s.downed;m.mag=s.mag;m.reserve=s.reserve;m.reloading=false;m.reloadT=0;m.pos.set(px+s.dx,py+(s.dy||0));m.holdPos.set(m.pos.x,m.pos.y);m.mesh.rotation.x=m.downed?1.35:0;});
 c.combat.cartridges=spec.cart;c.craft.scraps=500;p.yaw=0;p.pitch=0;window.__cp4cmd('hold');c.squad.forEach(m=>{m.holdPos.set(m.pos.x,m.pos.y);});return {px,py};},spec);
const state=()=>page.evaluate(()=>({cart:__cf.combat.cartridges,res:__cf.squad.map(m=>m.reserve),mag:__cf.squad.map(m=>m.mag),alert:__cf.squadAmmoAlert?__cf.squadAmmoAlert():null,toast:window.__cp4toast?window.__cp4toast():null,pos:__cf.squad.map(m=>+Math.hypot(m.pos.x-__cf.player.pos.x,m.pos.y-__cf.player.pos.y).toFixed(2))}));
async function keyT(){await page.evaluate(()=>__cf.pause(false));await page.keyboard.press('t');await page.waitForTimeout(160);await page.evaluate(()=>__cf.pause(true));await page.waitForTimeout(40);}
const M=(dx,reserve,mag=0,extra={})=>({dx,reserve,mag,...extra});
async function suite(kind){
 const R={};
 // 1. detection: truly out vs reloadable vs downed
 await setup({cart:3,members:[M(3,0,0),M(20,2,0),M(25,0,0,{downed:true})]});await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(200);await page.evaluate(()=>__cf.pause(true));
 R.detection=await state();
 // 2. multiple out
 await setup({cart:3,members:[M(3,0,0),M(4,0,0),M(30,0,0)]});await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(200);await page.evaluate(()=>__cf.pause(true));
 R.multiple=await state();await shot(kind+'-ammo-alert-multiple');
 // 3. exact boundary via the shared functions
 R.boundary={};
 for(const d of [4.9,5.0,5.1]){await setup({cart:3,members:[M(d,0,0),M(40,5,5),M(41,5,5)]});
  R.boundary[d]=await page.evaluate(()=>{const c=__cf,before={cart:c.combat.cartridges,res:c.squad.map(m=>m.reserve)};const ok=c.giveSquadAmmo(0)??null;return {before,after:{cart:c.combat.cartridges,res:c.squad.map(m=>m.reserve)},dist:+Math.hypot(c.squad[0].pos.x-c.player.pos.x,c.squad[0].pos.y-c.player.pos.y).toFixed(3)};});}
 // 4. unaimed T, only distant candidates (real key): nothing changes
 await setup({cart:3,members:[M(12,0,0),M(40,1,0),M(55,0,0)]});await keyT();R.onlyDistant=await state();
 // 5. nearby + distant simultaneously (real key): the nearby one receives, the distant lowest-reserve one never does
 await setup({cart:3,members:[M(4,1,0),M(30,0,0),M(35,0,0)]});await keyT();R.nearAndFar=await state();
 // 6. aimed beyond 5 m (real aim straight at it) with another eligible squadmate nearby behind us: no long-distance transfer
 await setup({cart:3,members:[M(8,0,0),M(-2,4,4),M(45,0,0)]});await keyT();R.aimedFar=await state();
 // 7. real aimed T at 3 m (accepted behaviour) and the prompt text
 await setup({cart:3,members:[M(3,0,0),M(40,5,5),M(41,5,5)]});await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(250);
 R.promptAimed=await page.evaluate(()=>__cf.squadAimInfo());await page.evaluate(()=>__cf.pause(true));
 await setup({cart:3,members:[M(3,0,0),M(40,5,5),M(41,5,5)]});await page.evaluate(()=>{__cf.player.yaw=Math.PI;});   // facing away: unaimed -> contextual give prompt
 await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(250);R.promptUnaimed=await state();await shot(kind+'-ammo-prompt-give');await page.evaluate(()=>__cf.pause(true));
 await setup({cart:3,members:[M(3,0,0),M(40,5,5),M(41,5,5)]});await keyT();R.aimedGive=await state();
 // 8. wall between (campaign facility only): hasLOS false although 3.6 m away
 // 9. downed recipient and no cartridges
 await setup({cart:3,members:[M(3,0,0,{downed:true}),M(40,5,5),M(41,5,5)]});await keyT();R.downed=await state();
 await setup({cart:0,members:[M(3,0,0),M(40,5,5),M(41,5,5)]});await page.evaluate(()=>{__cf.player.yaw=Math.PI;});await page.evaluate(()=>__cf.pause(false));await page.waitForTimeout(250);R.noCart=await state();await page.evaluate(()=>__cf.pause(true));
 await keyT();R.noCartT=await state();
 return R;
}
const check=(kind,R)=>{
 assert.deepEqual(R.detection.alert.lines,['ROOK — OUT OF AMMO'],'Only a squadmate with an empty magazine AND no reserve is out (reloadable and downed ones are not)');
 assert.equal(R.multiple.alert.lines.length,3);
 assert.deepEqual(R.boundary['4.9'].after,{cart:2,res:[1,5,5]},'4.9 m transfers');assert.equal(R.boundary['5'].dist,5);assert.deepEqual(R.boundary['5'].after,{cart:2,res:[1,5,5]},'exactly 5.0 m transfers (inclusive)');
 assert.deepEqual(R.boundary['5.1'].after,R.boundary['5.1'].before,'5.1 m: nothing consumed or changed');
 assert.deepEqual([R.onlyDistant.cart,R.onlyDistant.res],[3,[0,1,0]],'Unaimed T with only distant candidates changes nothing');
 assert.deepEqual([R.nearAndFar.cart,R.nearAndFar.res],[2,[2,0,0]],'The nearby squadmate receives; the distant empty ones do not');
 assert.deepEqual([R.aimedFar.cart,R.aimedFar.res.slice(0,1),R.aimedFar.res[2]],[3,[0],0],'Aiming at an 8 m squadmate transfers to nobody far away; a full nearby squadmate ('+R.aimedFar.res[1]+') is not a recipient');
 assert(R.promptAimed&&R.promptAimed.index===0&&R.promptAimed.name,'The 3 m squadmate is aimed at');
 assert.equal(R.promptUnaimed.alert.prompt,'[T] GIVE CARTRIDGE TO ROOK');
 assert.deepEqual([R.aimedGive.cart,R.aimedGive.res[0]],[2,1],'Aimed T at 3 m still works');
 assert.deepEqual([R.downed.cart,R.downed.res[0]],[3,0],'A downed squadmate receives nothing');assert.equal(R.downed.alert,null,'No out-of-ammo alert for a downed squadmate');
 assert.equal(R.noCart.alert.prompt,null,'No give prompt without a cartridge');assert(R.noCart.alert.lines.length===1,'The out-of-ammo line stays');assert.deepEqual([R.noCartT.cart,R.noCartT.res[0]],[0,0]);
};
try{
 await T.boot();await T.startCampaign();
 if(BEFORE){await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);});await setup({cart:3,members:[M(12,0,0),M(40,1,0),M(55,0,0)]});await keyT();T.rec('before-only-distant-candidates',await state());await setup({cart:3,members:[M(4,1,0),M(30,0,0),M(35,0,0)]});await keyT();T.rec('before-near-and-far',await state());await T.close();process.exit(0);}
 await page.evaluate(()=>{const c=__cf;c.startMission('power_through','mission_select');c.skipIntro();c.pause(true);});
 const camp=await suite('campaign');
 T.rec('campaign',camp,r=>check('campaign',r));
 // wall: campaign facility wall x 389-391, y 618-660
 const wall=await page.evaluate(()=>{const c=__cf,p=c.player;c.pause(true);c.clearTestEnemies();c.setNoAggro(true);p.pos.set(386.9,640);c.squad.forEach((m,i)=>{m.downed=false;m.mag=0;m.reserve=0;m.pos.set(391.9,640+i*60);m.holdPos.set(m.pos.x,m.pos.y);});c.combat.cartridges=3;
  const d=Math.hypot(c.squad[0].pos.x-p.pos.x,c.squad[0].pos.y-p.pos.y);const blocked=c.probeBlocked(p.pos.x,p.pos.y,p.zPos+1.5,c.squad[0].pos.x,c.squad[0].pos.y,c.squad[0].z+1.5,0);
  const ok=c.giveSquadAmmo(0);c.shareAmmo();return {d:+d.toFixed(2),blocked,cart:c.combat.cartridges,res:c.squad.map(m=>m.reserve)};});
 T.rec('wall',wall,r=>{assert(r.d<=5&&r.blocked,'Within 5 m but behind the wall');assert.deepEqual([r.cart,r.res[0]],[3,0],'No transfer through a wall (aimed path or fallback)');});
 // Endless: different squad weapons (default rook scatter / vex arc / kade rifle) and all-rifle
 for(const [label,cfg] of [['endless',{}],['endless-plasma-squad',{squad:{rook:{weapon:'plasma'},vex:{weapon:'arc'},kade:{weapon:'scatter'}}}]]){
  await page.evaluate(cfg=>{__cf.startEndlessMode(cfg);__cf.pause(true);},cfg);
  const R=await suite(label);T.rec(label,R,r=>check(label,r));
 }
 // Save/Continue keeps the out-of-ammo state
 await setup({cart:3,members:[M(3,0,0),M(4,2,0),M(5,0,3)]});
 const cont=await page.evaluate(()=>{const c=__cf;c.saveEndless();c.continueEndless();c.pause(true);c.setNoAggro(true);c.setInvulnerable(true);return {mag:c.squad.map(m=>m.mag),res:c.squad.map(m=>m.reserve),alert:c.squadAmmoAlert()};});
 T.rec('continue',cont,r=>{assert.deepEqual(r.res.slice(0,2),[0,2]);assert.equal(r.alert.lines[0],'ROOK — OUT OF AMMO');});
 // H key and aimed selection regression: aimed H heals only an aimed hurt squadmate within range
 await setup({cart:3,members:[M(3,2,5),M(40,5,5),M(41,5,5)]});
 const heal=await page.evaluate(async()=>{const c=__cf;c.squad[0].hp=40;c.craft.medkits=2;c.pause(false);await new Promise(r=>setTimeout(r,200));const a=c.squadAimInfo();return {aimed:!!a};});
 await page.keyboard.press('h');await page.waitForTimeout(200);await page.evaluate(()=>__cf.pause(true));
 const healed=await page.evaluate(()=>({hp:__cf.squad[0].hp,medkits:__cf.craft.medkits}));
 T.rec('h-key',{heal,healed},r=>{assert(r.heal.aimed);assert(r.healed.hp>40&&r.healed.medkits===1,'H-key medical support unchanged');});
}catch(e){T.report.failure=String(e.stack||e);console.error(e);}
await T.close();
