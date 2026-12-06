import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {openSession,arg} from './helpers/cp4d-session.mjs';
const source=arg('source','chargefront.html');
const reference=arg('reference','');
const liveMs=Number(arg('live-ms','4200'));
assert(Number.isFinite(liveMs)&&liveMs>=1000&&liveMs<=120000);
let sourceHtml=readFileSync(reference ? reference+'/chargefront.html' : source,'utf8');
if(reference)for(const file of ['weapon-models.js','faceted-geometry.js','fps-reload.js']){
    const snapshot=[reference+'/src/'+file,reference+'/'+file].find(existsSync);
    if(snapshot)sourceHtml=sourceHtml.replace('src/'+file,snapshot);
}
const S=await openSession({tag:'cp4l-render',sourceHtml,expose:`
window.__lBench=()=>{
    const rng=ChargefrontProgression.seedRandom(430012), original=Math.random;
    campaignProfile.campaignComplete=true;
    try{Math.random=rng;startEndless({player:{slot1:'rifle',slot2:'scatter'}});}finally{Math.random=original;}
    __cf.clearTestEnemies();__cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);
    __cf.pause(true); __cf.setHud(${process.argv.includes('--hud')});
    const trees=scene.children.filter(o=>o.name.startsWith('EndlessTree'));
    const rocks=scene.children.filter(o=>o.name==='StratifiedRock');
    const anchor=trees[0].position;
    const x=anchor.x-7,y=anchor.y-11;
    player.pos.set(x,y);player.zPos=terrainHeight(x,y);player.yaw=Math.atan2(11,7);player.pitch=0;
    __cf.setCoverPose([x,y,player.zPos+1.7,anchor.x,anchor.y,anchor.z+2]);
    squadMembers.forEach((m,i)=>{m.pos.set(x+2+i*2,y+3+i*.65);m.mesh.position.set(m.pos.x,m.pos.y,terrainHeight(m.pos.x,m.pos.y));m.mesh.rotation.z=.66;});
    for(let i=0;i<16;i++){
        const e=__cf.spawnTestEnemy(['spitter','support','drone','brute'][i%4],6+(i%5)*1.8,10+Math.floor(i/5)*1.6);
        e.skySpawnT=0;e.unburrowing=false;e.z=terrainHeight(e.pos.x,e.pos.y)+(e.type==='drone'?2.8:0);e.syncMesh();
    }
    return {arena:endlessRun.arena.id,seed:endlessRun.worldSeed,squad:squadMembers.length,enemies:enemies.length,
        placement:[...trees,...rocks].map(o=>[o.name,...o.position.toArray(),o.rotation.z,o.scale.x])};
};
window.__lMeasure=async(duration=4200)=>{
    const r=threeJS.renderer, original=r.render, rows=[];
    r.render=function(...args){const t=performance.now();const out=original.apply(this,args);
        if(args[0]===scene)rows.push([performance.now()-t,r.info.render.calls,r.info.render.triangles,t]);return out;};
    try{await new Promise(ok=>setTimeout(ok,duration));}finally{r.render=original;}
    const quantile=(a,q)=>a.sort((x,y)=>x-y)[Math.floor(a.length*q)];
    const intervals=rows.slice(1).map((r,i)=>r[3]-rows[i][3]);
    return {duration,frames:rows.length,medianCpuMs:quantile(rows.map(x=>x[0]),.5),p95CpuMs:quantile(rows.map(x=>x[0]),.95),
        medianIntervalMs:quantile(intervals,.5),p95IntervalMs:quantile(intervals,.95),calls:quantile(rows.map(r=>r[1]),.5),triangles:quantile(rows.map(r=>r[2]),.5)};
};
window.__lCampaignPlacement=async()=>{
    __cf.startMission('dead_signal','new_campaign');__cf.skipIntro();__cf.pause(true);
    const roots=scene.children.filter(o=>['SporeCanopy','StratifiedRock'].includes(o.name));
    const positions=roots.map(o=>[o.name,...o.position.toArray(),o.scale.x,o.rotation.z]);
    const m=new THREE.Matrix4(),p=new THREE.Vector3(),counts={};
    for(const name of ['AlienBulbs','SporeGroundCover']){
        const mesh=scene.getObjectByName(name);counts[name]=mesh.count;
        for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);positions.push([name,p.x,p.y]);}
    }
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(positions)));
    return {roots:roots.length,counts,hash:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
};
`});
try {
    S.report.source=reference?reference+'/chargefront.html':source;
    await S.boot();
    S.rec('scene',await S.page.evaluate(()=>__lBench()),r=>{assert.equal(r.squad,3);assert.equal(r.enemies,16);assert(r.placement.length>20);});
    await S.page.waitForTimeout(1500);
    for(const n of [1,2,3])S.rec('sample'+n,await S.page.evaluate(()=>__lMeasure()),r=>assert(r.frames>=5&&r.calls>0));
    await S.page.evaluate(()=>{__cf.setNoAggro(false);__cf.pause(false);});
    S.rec('live',await S.page.evaluate(ms=>__lMeasure(ms),liveMs),r=>assert(r.frames>=5&&r.calls>0));
    // A fresh page removes the previous deployment's separately named instance batches.
    await S.boot();
    S.rec('campaign',await S.page.evaluate(()=>__lCampaignPlacement()),r=>{
        assert.equal(r.roots,86);assert.equal(r.counts.AlienBulbs,170);assert.equal(r.counts.SporeGroundCover,340);
    });
} catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}

