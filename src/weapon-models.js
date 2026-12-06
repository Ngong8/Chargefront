/* Orthographic armour outlines use the supplied sheets' side-view pixel coordinates.
   Widths project out of that plane. Only independently animated pieces need a draw of their own. */
(function (root) {
'use strict';
function create(THREE, id, field = false) {
    const transforms = {
        rifle:  [530,805,.00162,72,805], scatter:[560,813,.00153,117,812],
        arc:    [514,814,.00156,82,817], plasma: [515,803,.00172,80,807],
    };
    const [originX,originY,unit,front,axis] = transforms[id];
    const model = new THREE.Group(), cell = new THREE.Group();
    model.add(cell);
    const white=0xe2e2dd, pearl=0xf3f1eb, satin=0xbebfc0, slate=0x43464c, carbon=0x282a30, rubber=0x191c23;
    const cyan=0x18d7ec, ice=0x92f6ff, orange=0xff8b16, honey=0xffce61;
    const bodyBatches=new Map(), cellBatches=new Map();
    let batches=bodyBatches, owner=model;
    const data=model.userData;
    data.reloadIndicators=[]; data.reloadLights=[];
    function point(x,y,lateral=0) {
        return new THREE.Vector3(lateral*unit,(originY-y)*unit,(x-originX)*unit);
    }
    function emit(geo,color,glow=false,separate=false) {
        if(separate && !field){
            geo.computeBoundingBox();
            const center=geo.boundingBox.getCenter(new THREE.Vector3());
            geo.translate(-center.x,-center.y,-center.z);
            const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false,fog:false}));
            mesh.position.copy(center);owner.add(mesh);return mesh;
        }
        const key=glow?'light':'shell';
        if(!batches.has(key))batches.set(key,{positions:[],colors:[]});
        const batch=batches.get(key),p=geo.attributes.position,tint=new THREE.Color(color),normal=geo.attributes.normal;
        for(let i=0;i<(geo.index?.count??p.count);i++){
            const j=geo.index?geo.index.getX(i):i;
            // The emissive cores still show the planes of their transparent jacket.
            const value=glow&&normal?.count ? .82+.18*Math.abs(normal.getY(j)) : 1;
            batch.positions.push(p.getX(j),p.getY(j),p.getZ(j));batch.colors.push(tint.r*value,tint.g*value,tint.b*value);
        }
        geo.dispose();
    }
    // Extruded sheet-metal outlines with a single highlight-catching chamfer.
    function plate(points,width,color,bevel=2,offset=0,glow=false,separate=false,pocket=null){
        const outline=points=>points.map(([x,y])=>new THREE.Vector2(x-originX,y-originY));
        const shape=new THREE.Shape(outline(points));
        if(pocket)shape.holes.push(new THREE.Path(outline(pocket)));
        const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:!field && bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1});
        const m=new THREE.Matrix4().set(0,0,unit,(offset-width/2)*unit,0,-unit,0,0,unit,0,0,0,0,0,0,1);
        geo.applyMatrix4(m);return emit(geo,color,glow,separate);
    }
    function panel(x,y,w,h,width,color,cut=3,offset=0,glow=false,separate=false) {
        const c=Math.min(cut,w*.4,h*.4);
        return plate([[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]],width,color,glow?0:1,offset,glow,separate);
    }
    // A recessed insert needs only its outward face. Both sides of the body
    // get an insert; the depth buffer still handles hands and housing.
    function sideFace(outline,lateral,color,animated=false) {
        const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
        const vertices=new THREE.ShapeGeometry(shape);
        const transform=new THREE.Matrix4().set(0,0,1,lateral*unit,0,-unit,0,originY*unit,unit,0,0,-originX*unit,0,0,0,1);
        vertices.applyMatrix4(transform);
        return emit(vertices,color,true,animated);
    }
    // Closed octagonal sections. Reversing the last sections into the cavity gives the mouth depth.
    function tube(stations,cy,color,center=0,glow=false,separate=false){
        const rings=stations.map(([x,w,h])=>[[-.60,-1],[.60,-1],[1,-.60],[1,.60],[.60,1],[-.60,1],[-1,.60],[-1,-.60]].map(([a,b])=>point(x,cy+b*h,center+a*w)));
        const positions=[];
        const tri=(a,b,c)=>positions.push(...a.toArray(),...b.toArray(),...c.toArray());
        for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
            const k=(j+1)%8,A=rings[i-1],B=rings[i];
            tri(A[j],B[j],A[k]);tri(A[k],B[j],B[k]);
        }
        const last=rings.at(-1);for(let j=1;j<7;j++)tri(last[0],last[j+1],last[j]);
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
        // Both axial directions are used (inward bore, outward glow and clamp sleeves).
        return emit(geo,color,glow,separate);
    }
    function sight(x,y,size){
        const points=[[0,0],[12,-27],[48,-27],[63,0]];
        plate(points.map(([u,v])=>[x+u*size,y+v*size]),34*size,carbon,2);
        for(const [edge,slope] of [[.6,.444],[61.4,-.556]]){
            const face=new THREE.BufferGeometry(),points=[];
            for(const [u,v] of [[-9,-6],[9,-6],[9,7],[-9,-6],[9,7],[-9,7]])
                points.push(...point(x+(edge+slope*v)*size,y-(10+v)*size,u*size).toArray());
            face.setAttribute('position',new THREE.Float32BufferAttribute(points,3));emit(face,cyan,true);
        }
    }
    function rail(x,y,length){
        panel(x,y,length,7,35,carbon,2);
        for(let u=x+4;u<x+length-6;u+=14)panel(u,y-3,10,4,41,slate,.6);
    }
    function heel(x,y,width,height){
        tube([[x-7,width,height],[x,width,height-2],[x+3,width-4,height-5]],y,rubber);
        for(const t of [-.50,-.18,.14,.46]){
            const h=Math.max(1.5,height*.033);
            tube([[x+2,width*.68,h+1],[x+4,width*.64,h]],y+t*height,slate);
        }
    }
    function grip(x,y,length,width){
        plate([[x,y],[x+width,y],[x+width+37,y+length-10],[x+width+27,y+length],[x+22,y+length],[x+16,y+length-5],[x+20,y+length-15]],43,carbon,3);
        plate([[x+5,y+6],[x+width-4,y+6],[x+width+25,y+length-17],[x+22,y+length-14]],48,slate,1);
        for(const f of [.43,.57,.71]){
            const u=x+length*f*.24,v=y+length*f;
            plate([[u+5,v],[u+width-3,v-2],[u+width-2,v+1],[u+6,v+3]],52,carbon,.25);
        }
    }
    function guard(x,y,width,depth){
        plate([[x,y],[x+7,y],[x+15,y+depth-6],[x+width,y+depth-6],[x+width+4,y+depth],[x+11,y+depth],[x,y+6]],22,carbon,1);
        plate([[x+width-11,y],[x+width-6,y],[x+width-10,y+15],[x+width-15,y+19]],12,slate,1);
    }
    function cellAt(x,y,side,draw){
        owner=cell;batches=cellBatches;draw();owner=model;batches=bodyBatches;
        cell.position.copy(point(x,y,side));
    }
    function flush(group,collection){
        for(const [key,batch] of collection){
            const geo=new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
            geo.setAttribute('color',new THREE.Float32BufferAttribute(batch.colors,3));geo.computeVertexNormals();
            const common={vertexColors:true,side:THREE.DoubleSide};
            const mat=key==='light'?new THREE.MeshBasicMaterial({...common,toneMapped:false}):new THREE.MeshStandardMaterial({...common,roughness:.62,metalness:.19,flatShading:true});
            group.add(new THREE.Mesh(geo,mat));
        }
    }
    function stencil(text,x,y,width,side){
        if(field)return;
        const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#30353b';ctx.textAlign='center';
        ctx.font='900 48px Arial';ctx.fillText(text,128,46,246);
        ctx.fillStyle=id==='plasma'?'#ff8d18':'#15a9c6';ctx.beginPath();ctx.moveTo(118,51);ctx.lineTo(139,51);ctx.lineTo(128,62);ctx.fill();
        const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
        const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width*unit,width*unit/4),new THREE.MeshBasicMaterial({map,alphaTest:.50,toneMapped:false}));
        mesh.rotation.y=-Math.PI/2;mesh.position.copy(point(x,y,-side));model.add(mesh);
    }
    if(id==='rifle'){
        // Open the near-side cartridge pocket and put its back behind the seated cell.
        const pocket=[[327,786],[481,786],[486,797],[485,843],[476,852],[330,852],[325,844],[325,793]];
        plate([[102,753],[750,751],[760,770],[751,828],[613,835],[594,851],[493,851],[482,871],[321,871],[301,861],[103,863]],54,carbon,4,0,false,false,field?null:pocket);
        if(!field)panel(324,785,163,68,15,rubber,8,18);
        plate([[104,749],[590,748],[597,757],[596,797],[583,802],[500,802],[477,780],[333,780],[309,805],[104,805]],66,pearl,3);
        plate([[596,749],[750,750],[750,804],[597,804]],64,white,2);
        plate([[751,748],[785,748],[796,761],[788,869],[781,879],[755,877],[751,868]],64,carbon,3);
        plate([[100,820],[302,819],[321,842],[480,field?844:854],[470,864],[319,866],[299,854],[102,855]],64,slate,2);
        tube([[107,36,58],[90,39,63],[78,34,56],[76,27,42],[83,24,38]],807,carbon);
        tube([[85,24,36],[72,21,31],[72,12,24],[76,11,22]],807,slate);
        tube([[78.6,11.5,23],[76.5,10.5,21.5]],807,cyan,0,true);
        panel(134,813,168,11,72,cyan,4,0,true);
        for(let i=0;i<5;i++)plate([[147+i*19,768],[161+i*19,768],[155+i*19,776],[141+i*19,776]],74,satin,.4);
        rail(212,739,188);sight(408,742,1.03);grip(555,840,124,50);guard(490,846,76,47);
        panel(400,741,83,7,45,slate,3);
        cellAt(410,818,-26,()=>{
            panel(340,793,136,48,31,rubber,7,-18);
            const window=panel(373,804,65,30,32,0x1384a3,4,-21,true,true);data.reloadIndicators.push(window);
            for(let i=0;i<3;i++)plate([[383+i*15,809],[392+i*15,809],[387+i*15,829],[378+i*15,829]],1,ice,0,-38,true);
            for(const x of [345,448])panel(x,797,18,43,39,slate,3,-20);
        });
        heel(787,813,26,53);
        panel(670,771,52,5,73,cyan,2,0,true);panel(663,747,49,2,14,satin,1);
        stencil('BUL-117',544,774,72,36.5);
    }else if(id==='scatter'){
        plate([[167,769],[685,769],[700,784],[700,842],[681,849],[557,851],[539,885],
            ...(field?[]:[[531,885],[528,827],[339,827]]),
            [338,886],[323,875],[274,874],[258,891],[171,891]],72,carbon,4);
        if(!field)panel(329,823,207,62,18,carbon,7,27);
        plate([[168,743],[269,743],[284,765],[273,828],[259,858],[177,860],[169,843]],108,pearl,3);
        plate([[277,743],[397,743],[407,759],[400,field?840:828],[279,846],[279,771]],96,white,2);
        plate([[408,747],[687,751],[697,770],[690,811],[555,815],[538,831],[512,831],[509,820],[401,833]],89,pearl,3);
        plate([[174,861],[262,860],[278,845],[322,845],[324,892],[278,892],[270,880],[203,880],[198,893],[173,893]],103,white,2);
        plate([[697,746],[730,749],[749,769],[747,823],[733,840],[696,842]],88,slate,3);
        tube([[172,55,77],[145,57,81],[120,52,75],[117,43,64],[129,38,59]],817,carbon);
        for(const [dx,dy] of [[-12,-37],[12,-37],[-24,-12],[0,-12],[24,-12],[-15,16],[15,16],[0,39]]){
            tube([[133,11,13],[123,12,13],[122,8,9],[124,7.6,8.6]],817+dy,slate,dx);
            data.reloadIndicators.push(tube([[124.3,7,8],[123.55,7,8]],817+dy,cyan,dx,true,true));
            // Commander pellets leave from just ahead of each collar
            if(!field)(data.emitterOffsets??=[]).push(point(121.5,817+dy,dx).toArray());
        }
        for(let i=0;i<3;i++){
            const x=204+i*18;
            plate([[x,765],[x+10,765],[x+2,792],[x-8,792]],115,carbon,0);
            plate([[x+2,768],[x+7,768],[x,789],[x-5,789]],116,cyan,0,0,true);
        }
        cellAt(430,862,-19,()=>{
            tube([[347,24,23],[510,24,23]],861,0x18bcd3,-27,true);
            panel(362,849,131,4,2,ice,2,-53.6,true);
            panel(362,871,131,4,2,0x1185a4,2,-53.6,true);
            for(const x of [345,498])panel(x,835,24,53,55,slate,4,-16);
        });
        sight(408,748,1.04);panel(543,737,53,5,34,cyan,2,0,true);panel(527,740,93,12,47,slate,3);
        panel(291,736,101,9,55,satin,2);panel(413,739,76,8,48,slate,2);
        heel(747,794,31,34);
        grip(595,839,140,57);guard(550,842,71,54);stencil('CRW-8',339,783,74,52.5);
    }else if(id==='arc'){
        plate([[104,766],[359,766],[373,782],[366,881],[347,888],[111,890],[94,875]],48,carbon,4);
        plate([[111,762],[352,760],[363,772],[362,806],[344,803],[333,791],[144,791],[127,807],[104,807]],86,pearl,3);
        plate([[102,863],[125,843],[144,855],[336,855],[348,839],[355,806],[366,805],[362,878],[345,888],[114,888]],84,white,3);
        panel(130,799,215,52,77,slate,10);
        const lens=[[144,808],[332,808],[339,815],[339,834],[332,841],[144,841],[137,834],[137,815]];
        const points=[[142,829],[161,823],[171,832],[184,815],[196,822],[215,822],[227,832],[241,816],[253,824],[275,820],[286,829],[299,814],[309,823],[331,820]];
        const trace=[...points,...points.slice().reverse().map(([x,y])=>[x,y+3.4])];
        for(const side of [-1,1]){
            const pane=sideFace(lens,side*42,0x137ba5,true);
            const bolt=sideFace(trace,side*43.4,ice,true);
            if(pane)data.reloadLights.push(pane);
            if(bolt)(data.channelBolts??=[]).push(bolt);
        }
        tube([[109,43,60],[90,42,58],[82,32,49],[82,19,35],[87,17,30]],820,carbon);
        tube([[91,17,32],[86,16,30]],820,cyan,0,true);
        plate([[371,763],[481,764],[490,779],[488,821],[466,850],[430,854],[417,881],[370,883]],87,white,3);
        panel(384,762,64,5,90,cyan,2,0,true);stencil('ARC-9',427,811,68,47);
        plate([[479,848],[677,846],[698,834],[710,849],[709,868],[686,870],[679,855],[484,862]],65,white,2);
        // The negative-X side opens toward the support hand. End stops flank
        // the axial ends of the core and the guide runs behind its swept volume.
        panel(486,757,180,8,43,slate,2);
        panel(495,780,151,15,5,satin,3,33);
        panel(500,784,140,4,2,cyan,1,29,true);
        for(const x of [486,650]){
            panel(x,765,10,45,56,slate,4);
            panel(x+1,769,8,6,58,satin,1);
        }
        cellAt(573,787,-3,()=>{
            const core=tube([[500,20,19],[504,26,23],[640,26,23],[645,20,19]],787,cyan,0,true,true);
            const filament=panel(506,777,131,4,2,ice,1,-27.7,true,true);
            data.magazineWindow=core;data.magazineBolt=filament;
            for(const x of [507,633])tube([[x,27,24],[x+4,27,24]],787,0x327e92,0,true);
            panel(552,775,42,25,10,carbon,4,-26);
            for(const x of [560,570,580])panel(x,780,3,15,2,satin,1,-33.4);
        });
        plate([[670,755],[716,752],[725,766],[724,862],[705,878],[682,860],[679,821],[665,817]],79,pearl,3);
        plate([[720,753],[742,755],[752,768],[748,891],[715,910],[696,902],[705,883],[718,879]],76,carbon,3);
        plate([[460,866],[471,862],[529,945],[568,944],[572,954],[518,958]],31,slate,2);
        grip(518,856,96,39);
        plate([[557,942],[585,936],[707,880],[721,892],[709,905],[586,959],[555,960]],54,carbon,2);
        heel(750,824,29,54);sight(382,757,.98);
    }else{
        const pocket=[[167,771],[468,771],[474,781],[474,841],[465,855],[173,855],[165,845],[165,780]];
        plate([[139,752],[441,747],[477,752],[657,749],[673,765],[669,854],[598,862],[581,878],[523,875],[493,894],[141,898]],83,carbon,3,0,false,false,field?null:pocket);
        plate([[141,727],[350,728],[367,743],[473,741],[482,757],[464,770],[186,773],[166,789],[141,786]],110,pearl,3);
        plate([[138,858],[164,849],[183,861],[455,852],[472,833],[493,837],[489,877],[470,890],[141,895]],106,white,3);
        plate([[470,753],[505,741],[650,736],[670,758],[667,800],[643,808],[625,835],[575,839],[564,854],[532,854],[516,878],[477,881],[494,847],[494,779]],101,white,3);
        plate([[653,756],[695,758],[720,780],[719,858],[698,878],[673,866],[659,844]],91,slate,4);
        plate([[679,749],[715,752],[731,769],[727,852],[710,876],[691,878],[679,862]],102,carbon,3);
        panel(162,770,310,92,field?96:23,rubber,12,field?0:18);
        cellAt(315,810,-40,()=>{
            tube([[field?176:184,21,33],[field?183:191,24,36],[451,24,36],[461,20,29]],811,orange,-37,true);
            for(const x of [197,266,342,423])tube([[x,24,36],[x+5,26,37],[x+8,24,36]],811,0xe36d18,-37,true);
            const core=panel(194,791,248,5,1,honey,2,field?-65:-64.8,true,true);
            if(core)core.material.transparent=true;data.reloadLights.push(core);
            panel(194,828,247,3,1,0xf0ac49,1,-64.2,true);
            for(const x of [266,342,422])plate([[x-8,794],[x-3,801],[x-3,819],[x-8,827],[x-6,827],[x,820],[x,800],[x-6,794]],1,honey,0,-66,true);
            for(const x of [field?171:185,450])panel(x,778,13,66,52,slate,3,-36);
        });
        tube([[148,56,81],[120,61,83],[90,61,82],[80,54,75],[80,37,56],[98,33,49],[106,30,43]],809,carbon);
        tube([[110,32,46],[104.6,31,45],[104.6,25.6,39.6],[110,24.6,37.6]],809,orange,0,true);
        tube([[113,25,40],[109,24,37]],809,0x673621);
        for(const side of [-1,1])for(const level of [-1,1])
            tube([[83,2.6,8],[79.5,2.6,8]],809+level*15,orange,side*44,true);
        plate([[267,729],[298,718],[332,718],[343,727],[339,734],[271,736]],70,pearl,2);
        panel(463,730,88,13,67,satin,3);rail(331,729,143);panel(339,724,25,5,42,orange,2,0,true);
        heel(729,807,38,44);
        panel(577,738,37,4,47,orange,1,0,true);grip(537,860,92,42);
        stencil('PX-4',558,795,58,54);
    }
    flush(model,bodyBatches);flush(cell,cellBatches);
    // Cell vertices were drawn in the assembly coordinate system. Rebase once for animation.
    for(const mesh of cell.children) mesh.position.sub(cell.position);
    const tip=new THREE.Object3D();tip.position.copy(point(front,axis));model.add(tip);
    data.muzzleSocket=tip;data.reloadPart=cell;
    data.reloadLightOpacity=data.reloadLights.map(m=>m?.material.opacity);
    if(data.channelBolts)data.channelColors=[...data.reloadLights,...data.channelBolts].map(mesh=>mesh.material.color.clone());
    return model;
}
root.ChargefrontWeaponModels={create};
})(globalThis);
