
window.__endingTest={};
const endingTestLights=()=>{const r={point:0,spot:0};scene.traverseVisible(o=>{if(o.isPointLight)r.point++;if(o.isSpotLight)r.spot++;});return r;};
window.__setupEnding=(path,terrain='valley',wipe=false)=>{
 __cf.pause(true);
 if(path==='campaign'||path==='campaign_fail'){
  __cf.resetCampaignProgress();campaignProfile.missions.break_contact.unlocked=true;if(!__cf.startMission('break_contact','new_campaign'))throw Error('M4 fixture launch failed');__cf.skipIntro();__cf.clearTestEnemies();
  phase=P.M4_BOARD;campaignRun.mainIndex=4;campaignRun.worldState.extractionInfestationCleared=true;
  ensureCampaignShipLanded(SPACECRAFT_STATE.LANDED_LOCKED);player.pos.set(EXTRACTION_BOARD.x,EXTRACTION_BOARD.y);player.zPos=terrainHeight(player.pos.x,player.pos.y);
 }else{
  campaignProfile.campaignComplete=true;campaignProfile.missions.break_contact.completed=true;
  const originalRandom=Math.random,index=ENDLESS_ARENAS.findIndex(a=>a.id===terrain),rng=ChargefrontProgression.seedRandom(430012);let draw=0;
  try{Math.random=()=>{draw++;return draw===1?(index+.5)/ENDLESS_ARENAS.length:draw===2?(430012.5/4294967295):rng();};startEndless({});}finally{Math.random=originalRandom;}
  if(endlessRun.arena.id!==terrain||endlessRun.worldSeed!==430012)throw Error('Arena/seed fixture mismatch');
  __cf.pause(true);__cf.clearTestEnemies();
  endlessRun.wave=18;endlessRun.waveActive=false;endlessRun.budgetLeft=0;
  if(path!=='endless_fail'){endlessRun.dna=150;bankDna();}
  if(path==='emergency_active'){endlessRun.wave=17;startEndlessWave();}
  player.pos.set(ENDLESS_RELAY_POS.x+1,ENDLESS_RELAY_POS.y+1);player.zPos=terrainHeight(player.pos.x,player.pos.y);
  endingResources.warmKey=null;prepareEndingPresentation();
 }
 __cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.suppressAbilityAutonomy(1e6);
 for(let i=0;i<squadMembers.length;i++){const m=squadMembers[i];m.downed=wipe||i===2;m.hp=m.downed?0:m.maxHp;m.mesh.visible=true;}
 kills=13;missionTime=234;totalAmmoCrafted=4;totalMedkitsCrafted=2;
 __endingTest.enemy=new Infested('skitter',player.pos.copy().add(LJS.vec2(14,0)),player);__endingTest.enemy.unburrowing=false;__endingTest.enemy.hp=999;
 __endingTest.path=path;__cf.pause(false);return {eligible:endlessExtractionUnlocked(),terrainMeshes:scene.children.filter(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===WORLD).length,arena:mode==='endless'?endlessRun.arena.id:null};
};
window.__triggerEnding=path=>{
 const before={lights:endingTestLights(),counters:currentResultCounters(),wave:endlessRun.wave,waveActive:endlessRun.waveActive,milestone:endlessRun.milestone,dna:endlessRun.dnaBanked,profile:JSON.stringify(campaignProfile)};
 if(path==='campaign')boardExtraction();else if(path==='endless')extractEndless();else{player.debugImmortal=false;player.shield=0;playerTakeDamage(10000,true);}
 __endingTest.before=before;__endingTest.payload=resultScreen?.payload;
 return {kind:endingTransition?.kind,phase,payload:resultScreen?.payload,info:__cf.endingInfo(),before};
};
window.__tryTerminalMutation=()=>{const e=__endingTest.enemy;const k=kills;e.die();playerTakeDamage(9999,true);enterResultScreen();if(mode==='endless')extractEndless();else boardExtraction();return {kills:kills-k,samePayload:resultScreen?.payload===__endingTest.payload,success:resultScreen?.payload.success,dead:player.dead};};
window.__endingSample=()=>({lights:endingTestLights(),programs:threeJS.renderer.info.programs.length,info:__cf.endingInfo(),phase:CF_NAMES[phase],camera:camera.position.toArray(),quaternion:camera.quaternion.toArray(),counters:currentResultCounters(),payload:resultScreen?.payload,revealed:!!resultScreen?.revealed,paused:LJS.getPaused(),viewmodel:viewModel.visible,profile:structuredClone(campaignProfile),save:localStorage.cf_campaign_v1,endlessSave:localStorage.getItem('cf_endless_v1'),ship:ship.group?.position.toArray()});
window.__readyEnding=()=>{if(endingResources.error)throw Error(endingResources.error);return endingResources.ready;};
