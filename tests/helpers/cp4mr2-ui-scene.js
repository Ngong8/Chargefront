window.r2GameFixture = () => {
    __cf.setNoSpawn(true);
    __cf.setNoAggro(true);
    __cf.clearTestEnemies();
    __cf.suppressAbilityAutonomy(1e6);
    __cf.setHud(true);
};
window.r2Visible = () => gameplayFade < .01;
window.r2CanvasSize = () => [LJS.mainCanvasSize.x,LJS.mainCanvasSize.y];
window.r2Storage = () => Object.fromEntries(Object.entries(localStorage).sort());
window.r2Snapshot = () => ({
    mode, phase, scrap:craft.scraps, medkits:craft.medkits, kills, shots:playerCombat.shotsFired,
    clock:missionTime, arena:endlessRun.arena?.id, seed:endlessRun.worldSeed, replays:endlessRun.replayCount,
    save:r2Storage(),
});
function captureHud(draw) {
    const rows=[], panels=[], buttons=[], orig={hudText,hudPanel,hudPill};
    hudText=function(t,pos,size,color,align='center'){
        const w=hudTextWidth(t,size);
        const x=pos.x-(align==='right'?w:align==='center'?w/2:0);
        rows.push({t,x,right:x+w,y:pos.y,size});
        return orig.hudText.apply(this,arguments);
    };
    hudPanel=function(x,y,w,h){panels.push([x,y,w,h]);return orig.hudPanel.apply(this,arguments);};
    hudPill=function(x,y,w,h){buttons.push([x,y,w,h]);return orig.hudPill.apply(this,arguments);};
    try { draw(); } finally { ({hudText,hudPanel,hudPill}=orig); }
    return {rows,panels,buttons};
}
window.r2Hud = () => {
    const [W,H]=[LJS.mainCanvasSize.x,LJS.mainCanvasSize.y];
    const {rows,panels,buttons}=captureHud(()=>drawHUD(W,H));
    const combat=panels.find(p=>p[0]===148&&p[1]-p[3]/2===12);
    const command=panels.find(p=>p[0]===W/2&&p[1]===H-18);
    const left=b=>b[0]-b[2]/2,right=b=>b[0]+b[2]/2;
    return {size:[W,H],combat,command,buttons,
        gaps:[left(buttons[0])-left(command),right(command)-right(buttons[2]),left(buttons[1])-right(buttons[0]),left(buttons[2])-right(buttons[1])],text:rows};
};
window.r2Waypoint = () => {
    const [W,H]=[LJS.mainCanvasSize.x,LJS.mainCanvasSize.y];
    const status={x0:W/2-150,x1:W/2+150,y0:16,y1:58};
    const reserved=hudWaypointExclusions(W,H,260,status);
    return [[W/2,38],[W/2,H/2],[20,45],[W-30,170]].map(([x,y])=>{
        const n=reserved.length;
        const spot=hudWaypointSpot(W,H,x,y,'START WAVE',14,reserved);
        return {spot,box:reserved.length>n?reserved.at(-1):null,status};
    });
};
window.r2Dna = level => {
    endlessRun.wave=30; endlessRun.milestone=level; endlessRun.dnaBanked=3*level;
    const {x,y}=ENDLESS_VIAL_POS,z=terrainHeight(x,y);
    player.pos.set(x-4,y);player.yaw=0;player.pitch=.32;
    player.zPos=terrainHeight(x-4,y);
    const pose=[x-4,y,z+2,x,y,z+4];
    __cf.setCoverPose(pose);camera.position.set(...pose.slice(0,3));camera.lookAt(...pose.slice(3));camera.updateMatrixWorld();
    const [W,H]=[LJS.mainCanvasSize.x,LJS.mainCanvasSize.y];
    const panel=endlessVialPanel(W,H);
    const {rows}=captureHud(()=>drawEndlessVialPrompt(panel));
    return {panel,rows};
};
window.r2ClearCover = () => __cf.setCoverPose(null);
function placeReviewOperator(m, dx, dy) {
    const x=player.pos.x+dx,y=player.pos.y+dy;
    m.pos.set(x,y);m.holdPos.set(x,y);
    m.z=terrainHeight(x,y);m.mesh.position.set(x,y,m.z);
}
window.r2AimVitals = () => {
    issueCommand('hold');
    ENDLESS_RELAY_UPGRADES.find(u=>u.id==='r_vit').apply();
    ENDLESS_RELAY_UPGRADES.find(u=>u.id==='r_shield').apply();
    const m=squadMembers[0],capacity=m.maxShield,others=squadMembers.slice(1);
    placeReviewOperator(m,3,0);others.forEach((a,i)=>placeReviewOperator(a,4,3+i));
    player.yaw=0;player.pitch=Math.atan2(m.z+1.3-player.zPos-player.eye,3);
    m.hp=m.maxHp*.75;m.shield=capacity*.4;m.shieldDelayT=1e4;
    const draw=()=>{
        const [W,H]=[LJS.mainCanvasSize.x,LJS.mainCanvasSize.y];
        const original=squadAimInfo;
        squadAimInfo=()=>({m,sx:W/2+35,sy:H/2-22});
        try {return captureHud(()=>drawSquadAimPrompt(W,H)).rows;}
        finally {squadAimInfo=original;}
    };
    const full=draw();
    m.maxShield=0;m.shield=0;const noShield=draw();
    m.downed=true;const down=draw();
    m.downed=false;m.maxShield=capacity;m.shield=capacity*.4;
    return [...full,...noShield,...down];
};
function pulseState() {
    return { medkits:craft.medkits,cooldowns:[player,...squadMembers].map(a=>a.abilityCd),
        values:[player,...squadMembers].map(a=>[a.hp,a.shield]),uses:squadAbilityCoordination.uses,fx:abilityFx.live.length };
}
function stagePulse(health, {kits=3,far,dead,downed,cooldown=0,fullShield=false}={}) {
    issueCommand('hold');
    const actors=[player,...squadMembers];
    for (const [i,actor] of actors.entries()) {
        actor.hp=actor.maxHp*health[i];actor.shield=fullShield&&i!==0?actor.maxShield:0;
        actor.hpDelayT=actor.shieldDelayT=actor.dnaDelayT=1e4;
        actor.dead=i===dead;actor.downed=i===downed;actor.abilityCd=0;
        if (i) placeReviewOperator(actor,i===far?32:i+1,i===far?0:(i%2?1:-1)*i);
    }
    craft.medkits=kits;
    return cooldown;
}
window.r2Pulse = (caster, health, options) => {
    clearAbilityFx(); // Each case starts with an unused visual-effects pool.
    const cooldown=stagePulse(health,options);
    const actor=[player,...squadMembers][caster];actor.abilityCd=cooldown;
    const before=pulseState();
    const used=caster===0 ? executeOperatorAbility(player,'manual') : activateSquadAbility(caster-1);
    return {caster,used,before,after:pulseState()};
};
window.r2Throttle = () => {
    const start=window.__notes.length;
    lastSquadMedicDenial.clear();
    for (let i=0;i<12;i++) r2Pulse(2,[.2,.9,.9,.9]);
    return window.__notes.slice(start).filter(t=>t.includes('INSUFFICIENT INJURIES')).length;
};
window.r2PreparePulse = healthy => {
    clearAbilityFx();
    clearEndlessCombatEntities();
    stageOpenRecoveryScene();
    stagePulse(healthy ? [.2,.7,.9,.7] : [.2,.3,.4,.4]);
    lastSquadMedicDenial.clear();
};
window.r2Autonomy = () => {
    __cf.spawnTestEnemy('brute',16,0);
    stagePulse([.2,.9,.9,.9]);
    const kits=[craft.medkits];
    squadAbilityCoordination.suppressionT=squadAbilityCoordination.decisionT=0;
    updateSquadAbilityAutonomy(.01);kits.push(craft.medkits);
    stagePulse([.2,.3,.9,.9]);
    squadAbilityCoordination.suppressionT=squadAbilityCoordination.decisionT=0;
    updateSquadAbilityAutonomy(.01);kits.push(craft.medkits);
    __cf.clearTestEnemies();__cf.suppressAbilityAutonomy(1e6);
    return {kits,source:squadMembers[0].lastAbilitySource};
};
window.r2Formation = command => {
    stagePulse([.2,.3,.4,.4]);
    if(command==='defend'){
        endlessRun.waveActive=true;
        player.pos.set(ENDLESS_RELAY_POS.x-3,ENDLESS_RELAY_POS.y);
        relayDefense.reset();
    }
    issueCommand(command==='defend'?'spread':command);
    for (const [i,m] of squadMembers.entries()){
        if(command==='defend')m.aiMode=SQUAD_AI_MODE.DEFEND_OBJECTIVE;
        if(command==='hold')placeReviewOperator(m,i+1,(i-1)*4);
    }
    const formation=squadMembers.map(m=>m.formationSpot());
    const distances=[player.pos,...formation].map(p=>Math.hypot(p.x-formation[1].x,p.y-formation[1].y));
    formation.forEach((p,i)=>{squadMembers[i].pos.set(p.x,p.y);});
    const before=pulseState(),used=activateSquadAbility(1),after=pulseState();
    if(command==='defend')endlessRun.waveActive=false;
    return {command,distances,used,before,after,radius:SQUAD_MEDIC_PULSE_RADIUS};
};
window.r2Radius = caster => {
    clearAbilityFx();
    stagePulse([.2,.3,.4,.4]);
    const origin=caster===0?player:squadMembers[caster-1];
    for(const [i,d] of [21,23.5,24].entries()) {
        const member=squadMembers[i];
        if(member!==origin)member.pos.set(origin.pos.x+d,origin.pos.y);
    }
    const before=pulseState();
    const used=caster===0 ? executeOperatorAbility(player,'manual') : activateSquadAbility(caster-1);
    return {before,after:pulseState(),used,caster};
};
window.r2ReviveMatrix = () => {
    craft.medkits=3;
    return squadMembers.map(m=>{
        m.dead=false;m.downed=true;m.hp=0;m.shield=0;
        m.revive();
        const result={hp:m.hp,max:m.maxHp,shield:m.shield,maxShield:m.maxShield};
        useMedkitOn(m);
        return {...result,healed:m.hp};
    });
};
function stageOpenRecoveryScene() {
    player.pos.set(ENDLESS_SPAWN.x-23,ENDLESS_SPAWN.y+31);
    player.zPos=terrainHeight(player.pos.x,player.pos.y);
    player.yaw=0;player.pitch=0;
    endlessRun.waveActive=false;
}
window.r2ReviveFixture = () => {
    clearAbilityFx();clearEndlessCombatEntities();
    stageOpenRecoveryScene();
    craft.medkits=2;
    issueCommand('hold');
    const rook=squadMembers[0];
    placeReviewOperator(rook,1.7,0);
    player.yaw=0;player.pitch=Math.atan2(rook.z+.5-player.zPos-player.eye,1.7);
    rook.downed=true;rook.hp=0;rook.shield=0;rook.reviveT=0;
};
window.r2RestartFixture = () => {endlessRun.wave=8;craft.scraps=31;kills=11;};
window.r2Record = () => {
    const frame=document.createElement('canvas'), sceneCanvas=threeJS.renderer.domElement;
    frame.width=sceneCanvas.width;frame.height=sceneCanvas.height;
    const ctx=frame.getContext('2d'), stream=frame.captureStream(30), chunks=[];
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3500000});
    let raf;
    const draw=()=>{
        ctx.drawImage(sceneCanvas,0,0,frame.width,frame.height);
        ctx.drawImage(LJS.mainCanvas,0,0,frame.width,frame.height);
        if(LJS.overlayCanvas)ctx.drawImage(LJS.overlayCanvas,0,0,frame.width,frame.height);
        raf=requestAnimationFrame(draw);
    };
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    window.r2FinishRecording=()=>new Promise(resolve=>{
        recorder.onstop=()=>{
            cancelAnimationFrame(raf);stream.getTracks().forEach(t=>t.stop());
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
        };
        recorder.stop();
    });
    draw();recorder.start();
};
