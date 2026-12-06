/* Z-up ring loft. Rows describe radius, offset and surface tint at each level.
   Alternating rim heights form the flutes shared by spore caps and seed pods. */
(function (root) {
'use strict';
function loft(THREE, rows, sides, {angle=0,flute=0,fluteHeight=0,corners,glowBands,geometry=new THREE.BufferGeometry()}={}) {
    const positions=[], colors=[], tint=new THREE.Color();
    const glow=glowBands?[]:null, emission=new THREE.Color();
    let previous;
    for(const [z,rx,ry,dx=0,dy=0,color=0xffffff,ribs=0] of rows){
        const ring=[];
        for(let i=0;i<sides;i++){
            const a=angle+2*Math.PI*i/sides,lobe=i%2===0?ribs:0;
            const radius=(corners?.[i]??1)*(1-lobe*flute);
            ring.push([dx+rx*Math.cos(a)*radius,dy+ry*Math.sin(a)*radius,z+lobe*fluteHeight]);
        }
        tint.setHex(color);
        if(glow)emission.setHex(glowBands[color] || 0);
        const triangle=(a,b,c)=>{
            positions.push(...a,...b,...c);
            for(let j=0;j<3;j++){
                colors.push(tint.r,tint.g,tint.b);
                if(glow)glow.push(emission.r,emission.g,emission.b);
            }
        };
        for(let j=0;j<sides;j++){
            const k=(j+1)%sides;
            if(previous){triangle(previous[j],previous[k],ring[k]);triangle(previous[j],ring[k],ring[j]);}
            else triangle([dx,dy,z],ring[k],ring[j]);
            if(z===rows.at(-1)[0])triangle([dx,dy,z],ring[j],ring[k]);
        }
        previous=ring;
    }
    geometry.setIndex(null);geometry.deleteAttribute('uv');geometry.deleteAttribute('normal');
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    if(glow)geometry.setAttribute('glowColor',new THREE.Float32BufferAttribute(glow,3));
    geometry.clearGroups();geometry.computeVertexNormals();return geometry;
}
function cap(THREE,size){
    return loft(THREE,[
        [-.25,.12,.12,0,0,0x77657e],[-.17,.38,.32,0,0,0xa17c93,1],
        [-.02,1,.85,.03,0,0xc09fab,1],[.075,1,.85,.03,0,0xe5c7cb,1],
        [.29,.60,.54,-.03,.02,0xad839c,.45],[.36,.13,.15,-.07,.03,0xcca0b4],
    ],12,{flute:.18,fluteHeight:.11,glowBands:{[0xe5c7cb]:0xca64ac,[0xa17c93]:0x634690,[0xcca0b4]:0x864b82}}).scale(size,size,size);
}
function pod(THREE,size){
    return loft(THREE,[
        [-1,.12,.12,0,0,0x846784],[-.48,.65,.63,0,0,0xac88a1,1],
        [.08,.96,.89,.05,0,0xe5c9d6,1],[.42,.84,.80,.07,0,0xc9e0e3,1],
        [.93,.19,.18,.12,0,0xffe9e4],[1,.06,.06,.12,0,0xc9b3c6],
    ],8,{flute:.28,fluteHeight:.10,glowBands:{[0xac88a1]:0x757575,[0xe5c9d6]:0xffffff,[0xc9e0e3]:0xbababa,[0xffe9e4]:0xe0e0e0}}).scale(size,size,size);
}
function rosette(THREE){
    const geo=new THREE.BufferGeometry(),pts=[],colors=[],glow=[];
    const add=(a,b,c,color,tipGlow=0)=>{
        pts.push(...a,...b,...c);
        const t=new THREE.Color(color),light=new THREE.Color(tipGlow);
        for(const weight of [0,1,.12]){
            colors.push(t.r,t.g,t.b);glow.push(light.r*weight,light.g*weight,light.b*weight);
        }
    };
    for(let i=0;i<7;i++){
        const a=i*2.4, reach=.34+.11*(i%3),h=.20+.12*((i+1)%3);
        const p=(r,w,z)=>[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a),z];
        const base=p(.025,0,-.25),l=p(reach*.62,.105,h*.25),r=p(reach*.62,-.105,h*.25),mid=p(reach*.55,0,h*.72),tip=p(reach,0,h);
        const vein=i%3===0?0x46c0cc:0xd25ba6;
        add(base,r,mid,0x49334e);add(base,mid,l,0x694969);
        add(r,tip,mid,0x87617f,vein);add(mid,tip,l,0x977491,vein);
    }
    geo.setAttribute('glowColor',new THREE.Float32BufferAttribute(glow,3));
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}
root.ChargefrontFacets={loft,cap,pod,rosette};
})(globalThis);
