// CP4-D candidate assertions (thresholds set against the recorded pre-change measurements).
import assert from 'node:assert/strict';
export const checks={
 fireOnce(r){
  assert(r.defect.length>=6&&r.clear.length>=6);
  for(const x of r.defect){assert.equal(x.magSpent,0,'no round on a terrain-blocked muzzle segment '+JSON.stringify(x));assert.equal(x.shotsSpawned,0,'no shot spawned');assert(x.blockedCount>=1,'blocked attempt recorded');}
  for(const x of r.clear){assert.equal(x.magSpent,1,'a clear lane spends exactly one round (all pellets share it)');assert.equal(x.shotsSpawned,x.member==='ROOK'?8:1,'normal pellet count');}
  const kade=r.clear.filter(x=>x.member==='KADE');assert(kade.filter(x=>x.damage>0).length>=kade.length*0.8,'clear-lane rifle shots land');
  assert(r.clear.filter(x=>x.member==='ROOK').every(x=>x.damage>0),'clear-lane shotgun pellets land');
 },
 fireSustained(r){
  for(const x of r){assert(x.maxStep<=0.25&&x.inSolid===0,'no teleport / collision bypass');
   assert(x.damage>0||x.magSpent===0,'rounds are never spent without effect on a blocked lane: '+JSON.stringify({c:x.command,spent:x.magSpent,dmg:x.damage}));
   if(x.command==='hold'){assert.equal(x.magSpent,0,'HOLD cannot reposition, so it must not waste ammunition');assert(x.blocked<=10,'blocked attempts stay bounded (back-off): '+x.blocked);}
   else assert(x.blocked<=12,'blocked attempts bounded while repositioning '+x.blocked);}
 },
 fireWall(r){assert.equal(r.tall.magSpent,0);assert.equal(r.tall.shotsSpawned,0);},
};
