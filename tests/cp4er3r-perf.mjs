// CP4-E-R3 bounded performance comparison (Edge or `firefox`): an Endless Harvester wave (wave 16 = Harvester) fought for 12 s with the squad
// in ASSIST, 1280x720, real 60 Hz loop. `--baseline` runs the preserved R2-R candidate with the one relay turret it could own; the default
// run is R3 with three independent turrets. Identical seed hooks; the player stands at the relay.
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const before=process.argv.includes('--baseline');
const T=await openSession({tag:'r3r-perf',sourceHtml:process.argv.find(a=>a.startsWith('--variant='))?readFileSync(process.argv.find(a=>a.startsWith('--variant=')).slice(10),'utf8'):before?readFileSync('_playtest/m43/cp4/e-r3-r-20261113/r3-candidate-snapshot/chargefront.html','utf8'):undefined});
const {page}=T;
// openSession's own --baseline switch would load the CP4-D prepatch; this script supplies sourceHtml itself, so it is ignored there.
async function sample(label,seconds){
 await page.waitForTimeout(1200);await page.evaluate(()=>__cfPerf.reset());await page.waitForTimeout(seconds*1000);
 return page.evaluate(({label,seconds})=>({label,seconds,viewport:[1280,720],frame:__cfPerf.summary(),enemies:__cf.enemies.filter(e=>!e.dead&&!e.dying).length,turrets:__cf.turretInfo?__cf.turretInfo().length:null,turretShots:__cf.turretInfo?__cf.turretInfo().map(t=>t.shots):null,phase:__cf.phaseName}),{label,seconds});
}
try{
 await T.boot();
 await page.evaluate(()=>{const c=__cf;c.startEndlessMode();c.pause(true);c.setInvulnerable(true);c.clearTestEnemies();c.setWave(15);c.giveScrap(500);c.giveCell(20);});
 await page.evaluate(()=>{__cf.grantUpgrade('r_turret');__cf.grantUpgrade('r_turret');__cf.grantUpgrade('r_turret');});   // identical fixture for both builds (3 turrets)
 await page.evaluate(()=>{const p=__cf.player.pos;__cf.player.pos.set(400,388);__cf.pause(false);});
 const idle=await sample('intermission, '+(before?'R3 baseline, 3 turrets':'R3-R, 3 turrets'),6);
 await page.evaluate(()=>__cf.startWave());
 const fight=await sample('wave 16 (Harvester), '+(before?'R3 baseline, 3 turrets':'R3-R, 3 turrets'),12);
 const w=await page.evaluate(()=>({wave:__cf.endless.wave,boss:__cf.enemies.some(e=>e.type==='boss'&&!e.dead)}));
 T.rec('endless-harvester-wave-performance',{idle,fight,wave:w});
}catch(e){T.report.failure=e.stack;console.log(e.stack);process.exitCode=1;}finally{await T.close();}
