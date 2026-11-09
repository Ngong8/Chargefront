// CP4-D performance: combined SquadMember.update() cost per rendered frame under combat workloads
// (Campaign facility hall, Endless; 12 stationary enemies), plus micro-costs of the T-aim query and the
// muzzle terrain lane check. Short, single-machine samples; compare before/after runs in alternating order.
export async function runPerf(T){
 const {page,baseline,press}=T;
 const instrument=()=>page.evaluate(()=>{const proto=__cf.squad[0].constructor.prototype;if(!proto.__upd){proto.__upd=proto.update;window.__costs=[];window.__frameId=0;const f=()=>{__frameId++;requestAnimationFrame(f)};requestAnimationFrame(f);
  proto.update=function(){const t=performance.now();try{return proto.__upd.apply(this,arguments)}finally{const last=__costs.at(-1),ms=performance.now()-t;if(last?.frame===__frameId)last.ms+=ms;else{__costs.push({frame:__frameId,ms});if(__costs.length>20000)__costs.shift();}}};}__costs.length=0;});
 const runPerf=async(label,setup,seconds=12)=>{
  await page.evaluate(setup);await instrument();await page.waitForTimeout(2500);await page.evaluate(()=>{__costs.length=0;__cfPerf.reset();});
  const t0=Date.now();let i=0;while(Date.now()-t0<seconds*1000){await page.evaluate(i=>{__cf.player.yaw=(Math.floor(i/6)%2)?Math.PI:0;},i++);await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');}
  const row=await page.evaluate(label=>{const v=__costs.map(s=>s.ms).sort((a,b)=>a-b),q=p=>v[Math.floor((v.length-1)*p)]||0;const f=__cfPerf.summary();return {label,frames:v.length,squadMs:{p50:q(.5),p95:q(.95),p99:q(.99),max:v.at(-1)||0,mean:v.reduce((a,b)=>a+b,0)/Math.max(1,v.length)},frameP95:f.p95Ms,frameWorst:f.worstMs};},label);
  T.report.data.perf=T.report.data.perf||[];T.report.data.perf.push(row);console.log('PERF',T.name,baseline?'before':'after',label,JSON.stringify(row));
 };
 const enemies=`for(let i=0;i<12;i++){const e=c.spawnTestEnemy(['skitter','drone','brute'][i%3],-30+Math.cos(i*2)*14,22+Math.sin(i*2)*8);e.hp=e.maxHp=1e8;e.attackT=e.spitT=e.specialT=1e8;e.speed=0;}`;
 await runPerf('campaign-m3-hall-12-enemies',new Function(`const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);
  c.move(360-c.player.pos.x,640-c.player.pos.y);c.player.yaw=Math.PI/2;for(let i=0;i<3;i++){const s=c.squad[i];s.pos.set(356+i*3,632);s.z=c.terrainHeight(s.pos.x,s.pos.y);s.squadNav=null;}${enemies}c.pause(false);`));
 await runPerf('endless-12-enemies',new Function(`const c=__cf;c.startEndlessMode();c.pause(true);c.setNoSpawn(true);c.setNoAggro(false);c.setInvulnerable(true);c.clearTestEnemies();c.suppressAbilityAutonomy(1e6);${enemies}c.pause(false);`));
 // micro-costs (same page, engine paused): aim query with three squadmates within 5 m, and the terrain lane check
 const micro=await page.evaluate(()=>{
  const c=__cf;c.pause(true);const S=window.__sim;S.setup({boxes:[],player:[400,420],yaw:0,squad:[[403,420],[403.5,421.5],[402,418.5]],command:'hold'});S.live();c.pause(true);
  const aim=window.__cp4aim,N=3000;let t=performance.now();for(let i=0;i<N;i++)aim();const aimUs=(performance.now()-t)/N*1000;
  let laneUs=null;if(window.ChargefrontSquadSupport){const SS=ChargefrontSquadSupport,h=(x,y)=>c.terrainHeight(x,y);t=performance.now();for(let i=0;i<N;i++){const a=i*0.37;SS.terrainBlocks(400,420,c.terrainHeight(400,420)+1.25,400+Math.cos(a)*45,420+Math.sin(a)*45,c.terrainHeight(400,420)+0.8,h);}laneUs=(performance.now()-t)/N*1000;}
  S.end();return {aimQueryMicrosecondsPerCall:+aimUs.toFixed(2),laneCheckMicrosecondsPerCall:laneUs===null?null:+laneUs.toFixed(2),calls:N};
 });
 T.rec('perfMicro',micro);
}
