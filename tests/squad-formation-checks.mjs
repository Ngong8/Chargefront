// CP4-C candidate assertions. Thresholds are set against the recorded pre-change measurements
// (_playtest/m43/cp4/c-20261109/*-before-*) and the documented rules; none weakens a behaviour check.
import assert from 'node:assert/strict';
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,max=a=>Math.max(...a);
const physical=r=>{assert(r.maxStep<=0.25,'no teleport/jump, max step '+r.maxStep);assert.equal(r.inSolid,0,'never inside solid geometry');};
const passage=r=>{
 physical(r);
 assert.equal(r.slotSolid,0,'formation targets never inside solid geometry');
 assert(r.exitAt!==null&&r.exitAt<=30,'all members passed: '+r.exitAt);
 assert(r.compressedTicks>0,'formation compressed for the constraint');
 assert(r.expandedAfterExit!==null&&r.expandedAfterExit<=6,'wide formation restored after the passage: '+r.expandedAfterExit);
 assert(r.crowdMax<=1.0,'no persistent crowding '+r.crowdMax);assert(r.stallMax<=1.5,'no formation stall '+r.stallMax);
 assert.equal(r.swaps,0,'no repeated position swapping');assert(r.minPairInPassage>=1.0,'members never overlap '+r.minPairInPassage);
};
export const checkSim={
 openRecovery(r){physical(r);assert.equal(r.slotSolid,0);assert(r.formedAt!==null&&r.formedAt<=15,'formed '+r.formedAt);assert.equal(r.swaps,0);assert(r.plans<=12);assert(r.stallMax<=1.5);},
 corridor:passage,corridorNarrow:passage,doorway:passage,doorwayNarrow:passage,
 combatToFollow(r){physical(r);assert(r.engagedTicks>0,'squad engaged');assert(r.regroupAfterStop!==null&&r.regroupAfterStop<=6,'regrouped '+r.regroupAfterStop);assert(r.modesEnd.every(m=>m==='FOLLOW'));assert(r.lastSeenCleared);},
 playerLeavesDuringEngagement(r){physical(r);assert.equal(r.engagedBefore,3);assert(r.tAllNear!==null&&r.tAllNear<=32,'followed the player '+r.tAllNear);assert(r.stallMax<=1.5);},
 pursuitMemory(r){assert(r.pursuitEndedAt!==null&&r.pursuitEndedAt<=2.7,'expired pursuit memory '+r.pursuitEndedAt);assert(r.formedAfter);assert(r.playerAwayMaxDist<=36.5);},
 evasionTether(r){assert(r.tetherFarProgress>=10,'distant straggler regroups despite a hazard: '+r.tetherFarProgress);assert(r.dutyCycle<=0.45,'bounded evasion duty '+r.dutyCycle);
  assert(r.detourPlans<=8,'evasion keeps the cached route: '+r.detourPlans);assert(r.detourArrived);assert.equal(r.detourInSolid,0);},
 holdRevive(r){assert(r.staleDistance<=0.5,'anchor is the fall position, not stale: '+r.staleDistance);assert(r.maxDeparture<=0.5,'revived member holds where revived: '+r.maxDeparture);physical(r);},
 reviveAssist(r){physical(r);assert(r.gapAtRevive>=30,'member revived far from the squad');assert(r.formedAfterRevive!==null&&r.formedAfterRevive<=20,'revived member rejoins formation '+r.formedAfterRevive);assert(r.regroupSeen&&r.recoverSeen,'regroup after revive');assert.equal(r.finalMode,'FOLLOW');},
 combatDuringFollow(r){physical(r);assert(r.engaged,'combat began during following');assert(r.formedAfterStop!==null&&r.formedAfterStop<=8,'regrouped '+r.formedAfterStop);assert(max(r.modeChanges)<=8,'bounded mode changes '+r.modeChanges);assert(r.finalModes.every(m=>m==='FOLLOW'));assert(r.stallMax<=1.5);},
 reversal(r){physical(r);assert(r.minPlayerDist>=1.0,'members do not run through the commander '+r.minPlayerDist);assert(r.formedAfterStop!==null&&r.formedAfterStop<=3,'reformed '+r.formedAfterStop);assert(r.stallMax<=1.5);assert(Math.max(...r.memberPath)<=95,'no extra detour '+r.memberPath);},
 modeFlicker(r){assert(max(r.modeChanges)<=3,'no mode oscillation '+r.modeChanges);assert(r.spotTravel<=20,'formation targets stay stable '+r.spotTravel);physical(r);},
 combatSpotBlocked(r){assert(r.rookTargetTicks>0);assert(r.rookDistance<=22,'firing position uses a reachable closer spot: '+r.rookDistance);assert.equal(r.inSolid,0);},
 defenseRegroup(r){assert(r.defendSeen&&r.regroupSeen&&r.recoverSeen,'DEFEND -> RECOVER -> FOLLOW');assert(r.finalModes.every(m=>m==='FOLLOW'));assert(r.formedAfterStop<=8);physical(r);},
 holdToAssistOpen(r){assert(max(r.holdDrift)<=0.3);assert(r.regroupS!==null&&r.regroupS<=14,'regrouped '+r.regroupS);assert(r.modesSeen.every(m=>m.includes('RECOVER')),'regroup latch');assert(r.plans<=12);physical(r);},
 roleSpacing(r){assert.equal(r.mode,'campaign');r.engagedMean.forEach((v,i)=>{assert(v!==null,'role engaged '+r.names[i]);assert(Math.abs(v-r.preferred[i])<=4.5,r.names[i]+' preferred '+r.preferred[i]+' measured '+v);});assert.deepEqual(r.preferred,[13,22,34]);physical(r);},
 roleSpacingEndless(r){assert.equal(r.mode,'endless');assert.deepEqual(r.weapon,['scatter','arc','rifle']);r.engagedMean.forEach((v,i)=>{assert(v!==null,'role engaged '+r.names[i]);assert(Math.abs(v-r.preferred[i])<=4.5,r.names[i]+' preferred '+r.preferred[i]+' measured '+v);});assert.deepEqual(r.preferred,[18,26,34]);physical(r);},
};
export const checkNative={
 commands(r){assert.equal(r.cmdSpread,'spread');assert.equal(r.cmdAssist,'assist');assert.equal(r.cmdHold,'hold');
  assert(mean(r.spreadDist)>=mean(r.assistDist)+3,'SPREAD wider than ASSIST: '+mean(r.spreadDist)+' vs '+mean(r.assistDist));assert(mean(r.assistDist)<=8);
  assert(max(r.holdDrift)<=0.6,'HOLD keeps its anchor '+r.holdDrift);assert(r.holdToAssistRegroupS!==null&&r.holdToAssistRegroupS<=25,'HOLD->ASSIST regroup '+r.holdToAssistRegroupS);
  assert.equal(r.stats.nan,0);assert(r.stats.maxStep<=2.5,'no jump '+r.stats.maxStep);},
 rapidSwitch(r){assert.equal(r.finalCommand,'assist');assert(max(r.dist)<=12,'squad recovered '+r.dist);assert.equal(r.stats.nan,0);assert(r.stats.maxStep<=2.5);assert(r.stats.plans<=80,'planning bounded '+r.stats.plans);},
 holdToAssistFacility(r){assert.equal(r.cmdHold,'hold');assert(r.holdAnchorsKept.every(Boolean),'HOLD anchors kept during player traversal');assert(r.arrivedS!==null&&r.arrivedS<=55,'arrived '+r.arrivedS);
  assert(r.stats.crowdMax<=2.5,'no sustained crowding '+r.stats.crowdMax);assert(r.stats.stallMax<=3,'no stall '+r.stats.stallMax);assert.equal(r.inSolid,0);assert.equal(r.stats.nan,0);assert(r.stats.maxStep<=2.5);},
 doorChange(r){assert.equal(r.lockedWindow.crossed,0,'nobody passes a locked door');assert.equal(r.lockedWindow.inSolid,0);assert(r.arrivedAfterUnlockS!==null&&r.arrivedAfterUnlockS<=40,'arrived after unlock '+r.arrivedAfterUnlockS);assert.equal(r.inSolidEnd,0);assert.equal(r.stats.nan,0);assert(r.stats.stallMax<=6);},
};
