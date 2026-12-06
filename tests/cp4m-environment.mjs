import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession,arg} from './helpers/cp4d-session.mjs';
const reference=arg('reference',''),compare=arg('compare','');
const before=compare?JSON.parse(readFileSync(compare,'utf8')).data:null;
const S=await openSession({tag:'cp4m-environment',
    ...(reference?{sourceHtml:readFileSync(reference+'/chargefront.html','utf8').replace('src/weapon-models.js',reference+'/weapon-models.js').replace('src/faceted-geometry.js',reference+'/faceted-geometry.js')} : {}),
    expose:`
window.mMap=(id,boundary)=>{
    if(id==='campaign'){__cf.startMission('dead_signal','new_campaign');__cf.skipIntro();}
    else {
        boundary.arena=id;boundary.run.arena=ENDLESS_ARENAS.find(a=>a.id===id);boundary.run.worldSeed=4234976333;
        localStorage.setItem(ENDLESS_SAVE_KEY,JSON.stringify(boundary));
        if(!startEndless(boundary.configuration,boundary))throw Error('Test boundary rejected for '+id);
    }
    __cf.setNoSpawn(true);__cf.setNoAggro(true);__cf.setInvulnerable(true);__cf.clearTestEnemies();
    __cf.hideViewmodel(true);__cf.setHud(false);
};
window.mBoundary=()=>{startEndless();return loadEndlessBoundary();};
const specimens={};
window.mScene=async()=>{
    const trees=scene.children.filter(o=>o.name==='SporeCanopy'||o.name.startsWith('EndlessTree'));
    const rocks=scene.children.filter(o=>o.name==='StratifiedRock');
    const bulbs=scene.getObjectByName('AlienBulbs'),leaves=scene.getObjectByName('SporeGroundCover');
    const values=[],matrix=new THREE.Matrix4(),points=batch=>Array.from({length:batch.count},(_,i)=>{
        batch.getMatrixAt(i,matrix);values.push(...matrix.elements);
        return new THREE.Vector3().setFromMatrixPosition(matrix);
    });
    const stems=scene.children.find(o=>o.isInstancedMesh&&o.count===bulbs.count&&o!==bulbs);
    if(stems)points(stems);
    for(const o of [...trees,...rocks]){o.updateMatrix();values.push(...o.matrix.elements);}
    const bulbPoints=points(bulbs),leafPoints=points(leaves),grade=p=>Math.abs(terrainHeight(p.x+.7,p.y)-terrainHeight(p.x-.7,p.y))+Math.abs(terrainHeight(p.x,p.y+.7)-terrainHeight(p.x,p.y-.7));
    const flat=list=>list.reduce((a,b)=>grade(a)<grade(b)?a:b);
    const root=trees.reduce((a,b)=>Math.min(...bulbPoints.map(p=>p.distanceTo(a.position)))<Math.min(...bulbPoints.map(p=>p.distanceTo(b.position)))?a:b);
    specimens.middle=root.position.clone();specimens.middle.z+=2.2;
    specimens.near=flat(leafPoints);specimens.near.z+=.08;
    specimens.rock=flat(rocks.map(o=>o.position.clone()));specimens.rock.z+=.68;
    for(const [i,key] of ['pink','blue','mushroom'].entries())specimens[key]=flat(bulbPoints.filter((_,k)=>k%3===i));
    const digest=await crypto.subtle.digest('SHA-256',new Float64Array(values).buffer);
    const hues=Array.from({length:3},(_,i)=>{const c=new THREE.Color();bulbs.getColorAt(i,c);return c.getHexString();});
    let lights=0;scene.traverse(o=>{if(o.isLight)lights++;});
    const mask=geo=>{
        const attr=geo?.getAttribute('glowColor');
        if(!attr)return null;
        const colors=new Set();let dark=0;
        for(let i=0;i<attr.count;i++){
            const c=new THREE.Color().fromBufferAttribute(attr,i);colors.add(c.getHexString());
            if(c.getHex()===0)dark++;
        }
        return {distinct:colors.size,dark,count:attr.count};
    };
    return {arena:mode==='campaign'?mode:endlessRun.arena.id,roots:[trees.length,rocks.length],instances:[bulbs.count,leaves.count],
        transforms:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join(''),lights,hues,
        shardIntensities:[...new Set(rocks.map(o=>o.children[1].material.emissiveIntensity))].sort(),
        rosette:leaves.material.emissive.getHexString(),leafMask:mask(leaves.geometry),
        bulbMask:mask(bulbs.geometry),canopyMask:mask(root.children.find(o=>o.geometry?.getAttribute('glowColor'))?.geometry),rockMask:mask(rocks[0].children[0].geometry)};
};
window.mLook=(name,beam,inspection)=>{
    const p=specimens[name],d={middle:10,near:2.1,rock:3.6,pink:2.7,blue:2.7,mushroom:2.6}[name];
    const x=p.x-.6*d,y=p.y-.8*d;
    const z=Math.max(terrainHeight(x,y)+(name==='middle'?1.8:.6),p.z+(name==='middle'?.05:.38));
    const pose=[x,y,z,p.x,p.y,p.z];
    player.pos.set(x,y);player.zPos=terrainHeight(x,y);
    __cf.setCoverPose(pose);camera.children.filter(o=>o.isSpotLight).forEach(o=>o.visible=beam);
    if(inspection){const light=new THREE.HemisphereLight(0xf4edf4,0x8a8999,1.35);scene.add(light);}
    return pose;
};`});
S.page.on('console',msg=>{if(msg.type()==='error'&&/THREE.WebGLProgram|VALIDATE_STATUS|Shader Error/i.test(msg.text()))S.report.errors.push(msg.text());});
try{
    await S.boot();const boundary=await S.page.evaluate(()=>mBoundary());
    for(const map of ['campaign','valley','crater','ridges']){
        await S.boot();await S.page.addStyleTag({content:'#cf-perf-diagnostics{display:none!important}'});
        await S.page.evaluate(([m,b])=>mMap(m,b),[map,boundary]);
        await S.page.waitForTimeout(1700);
        const state=await S.page.evaluate(()=>mScene());
        S.rec(map,state,r=>{
            assert.equal(r.arena,map);assert.equal(new Set(r.hues).size,3);
            if(!reference){
                for(const m of [r.leafMask,r.bulbMask,r.canopyMask,r.rockMask])
                    assert(m&&m.distinct>=2&&m.dark>0&&m.dark<m.count);
                assert.deepEqual(r.hues,['f15e9c','4bcbdc','aa78e6']);assert.deepEqual(r.shardIntensities,[.23,.61]);
            }
            if(before)for(const key of ['roots','instances','transforms','lights'])assert.deepEqual(r[key],before[map][key]);
        });
        for(const subject of map==='campaign'?['middle','near','rock','pink','blue','mushroom','inspection']:['middle','near']){
            for(const beam of subject==='inspection'?[false]:[false,true]){
                const key=map+'-'+subject+'-'+(beam?'on':'off');
                const pose=await S.page.evaluate(([s,b])=>mLook(s==='inspection'?'rock':s,b,s==='inspection'),[subject,beam]);
                if(before)assert.deepEqual(pose,before[key]);S.report.data[key]=pose;
                if(S.name==='edge'){
                    await S.page.waitForTimeout(135);
                    await S.page.screenshot({path:S.out+'/'+key+'.jpg',quality:91});
                }
            }
        }
    }
}catch(e){S.report.failure=e.stack;console.error(e);}finally{await S.close();}
