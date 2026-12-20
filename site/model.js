// Parametric plaza in feet. Each floor is a separate group for picking and splitting.
window.createPlaza = function(view, onPick, onHover) {
  const T=THREE, P=PlazaPlans, PI=Math.PI, rad=PI/180;
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  const canvas=renderer.domElement;
  view.prepend(canvas);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-80,80,50,-50,1,650);
  const sky=new T.HemisphereLight(0xfffeff,0xe6dbca,1.83);
  const key=new T.DirectionalLight(0xfff6ea,2.02);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-80,right:80,top:85,bottom:-85,near:2,far:340});
  key.shadow.mapSize.set(2048,2048);
  key.shadow.bias=-.00012;
  key.shadow.normalBias=.055;
  key.shadow.radius=3;
  scene.add(sky,key,key.target);
  const group=parent=>{const g=new T.Group();parent.add(g);return g};
  const building=group(scene), site=group(building), interior=group(scene);
  let seed=1567;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const boxShape=new T.BoxGeometry(),ballShape=new T.IcosahedronGeometry(.5,1),leafShape=new T.IcosahedronGeometry(.5,0),pipeShape=new T.CylinderGeometry(.5,.5,1,9);
  const obj=new T.Object3D(), colors=new Map();
  function paint(value) {
    if(typeof value==='object')return value;
    if(!colors.has(value))colors.set(value,new T.MeshLambertMaterial({color:value}));
    return colors.get(value);
  }
  // Instance repeated details and merge the colors of solid objects into a single draw.
  const solid=paint(0xffffff);
  let batches=new Map();
  function piece(parent,shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
    const mat=typeof color==='object'?color:solid;
    const tag=parent.id+':'+shape.id+':'+mat.id;
    if(!batches.has(tag))batches.set(tag,{parent,shape,mat,transforms:[],colors:[]});
    const batch=batches.get(tag);
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();
    batch.transforms.push(obj.matrix.clone());
    if(mat===solid)batch.colors.push(new T.Color(color));
  }
  function flush(){
    for(const {parent,shape,mat,transforms,colors} of batches.values()){
      const mesh=new T.InstancedMesh(shape,mat,transforms.length);
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));
      colors.forEach((c,i)=>mesh.setColorAt(i,c));
      mesh.castShadow=!mat.transparent&&!mat.isMeshBasicMaterial;mesh.receiveShadow=true;
      parent.add(mesh);
    }
    batches.clear();
  }
  const box=(p,x,y,z,w,h,d,c,ry=0)=>piece(p,boxShape,x,y,z,w,h,d,c,0,ry,0);
  const post=(p,x,y,z,w,h,c)=>piece(p,pipeShape,x,y,z,w,h,w,c);
  function stick(p,from,to,w,c){
    const a=new T.Vector3(...from),b=new T.Vector3(...to),diff=b.clone().sub(a);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),diff.clone().normalize()));
    piece(p,pipeShape,...a.lerp(b,.5).toArray(),w,diff.length(),w,c,rot.x,rot.y,rot.z);
  }
  function texture(w,h,draw){
    const can=document.createElement('canvas');can.width=w;can.height=h;draw(can.getContext('2d'),w,h);
    const t=new T.CanvasTexture(can);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  function plane(p,x,y,z,w,h,mat,rx=0,ry=0){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);p.add(mesh);return mesh;
  }
  function gradient(ctx,h,stops){
    const g=ctx.createLinearGradient(0,0,0,h);stops.forEach(([v,c])=>g.addColorStop(v,c));return g;
  }
  const slab=0xd6ccba, sandstone=0xe4d6be, joint=0xb2a58e, stone=0xede2d0, trim=0x6c6659,
        bronze=0x64513a, metal=0x354045, brass=0xbb9459;
  const lighting=texture(128,256,(c,w,h)=>{
    let gradient=c.createRadialGradient(w/2,0,0,w/2,0,h);
    gradient.addColorStop(0,'#ffedc5f0');gradient.addColorStop(.26,'#ffbf6c70');gradient.addColorStop(1,'#feb86000');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-in';
    gradient=c.createLinearGradient(0,0,w,0);
    for(const [k,a] of [[0,0],[.3,.38],[.5,1],[.7,.38],[1,0]])gradient.addColorStop(k,'rgba(255,255,255,'+a+')');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
  });
  const wash=new T.MeshBasicMaterial({map:lighting,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
  const glow=new T.MeshBasicMaterial({color:0xffe4ae});
  const glassMaterials=[];
  // Recessed glass with a skyline reflection, soffits, lights and interior silhouettes.
  function paneImage(n,dark){
    return texture(768,256,(c,w,h)=>{
      const ground=n<3, horizon=ground?110:150+(n-3)*19;
      c.fillStyle=gradient(c,h,dark?[[0,'#142332'],[.55,'#3d4850'],[1,'#212932']]:
       [[0,'#243c51'],[.20,'#455f75'],[.48,'#647f91'],[.78,'#8199a3'],[1,'#b4c3c4']]);
      c.fillRect(0,0,w,h);
      c.fillStyle=dark?'#956738':'#26394766';
      c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w-134,62);c.lineTo(105,62);c.fill();
      c.fillStyle=dark?'#efb36d':ground?'#ddbc845c':'#dbedf40b';
      c.fillRect(98,62,560,182);
      for(let x=0;x<w;x+=90){
        c.lineWidth=1;c.strokeStyle='#172c3655';
        c.beginPath();c.moveTo(x,0);c.lineTo(98+x*.75,62);c.stroke();
        c.fillStyle=dark?'#ffebb6':'#f9e7b990';
        c.fillRect(x+10,28,26,2);c.fillRect(94+x*.74,51,19,1.4);
      }
      for(let i=0;i<3;i++){
        c.fillStyle='#0a152522';c.fillRect(0,15+19*i,w,1);
      }
      for(let i=0;i<8;i++){
        let x=70+random()*620;
        c.fillStyle=dark?'#503729c0':'#25383d33';
        c.fillRect(x,61,random()*30+5,195);
      }
      if(dark){
        for(let i=0;i<4;i++){
          const x=i*190+60;
          if(random()>.4){c.fillStyle='#152537bb';c.fillRect(x,0,180,256);continue}
          const g=c.createRadialGradient(x+60,36,10,x+60,45,143);
          g.addColorStop(0,'#fff2b5bd');g.addColorStop(1,'#f59c3c00');
          c.fillStyle=g;c.fillRect(x,0,180,h);
        }
      }
      for(let i=0;i<3;i++){
        let x=0;
        c.fillStyle=dark?'#19212963':['#5d778353','#40596760','#293f496e'][i];
        while(x<w){
          const wide=12+random()*72, y=horizon+78+i*27-random()*58;
          c.fillRect(x,y,wide,h);
          c.fillRect(x+wide*.38,y-6,wide*.35,8);
          if(random()<.27)c.fillRect(x+4,y-18,1.7,19);
          x+=wide;
        }
      }
      for(let i=0;i<(ground?440:0);i++){
        const x=random()*w,y=horizon+30+random()*90+Math.sin(x*.052)*12;
        c.fillStyle=dark?'#1921290d':'#132d2917';
        c.beginPath();c.arc(x,y,random()*10+2,0,PI*2);c.fill();
      }
      for(let x=0;x<w;x+=w/6){
        c.fillStyle=random()>.5?'#0d15271b':'#eef8ff10';c.fillRect(x,0,w/6,h);
        c.fillStyle='#eef6f649';c.fillRect(x,0,2,h);
      }
      c.fillStyle=gradient(c,h,[[0,'#040e1c90'],[.13,'#040e1c00'],[.83,'#0b182500'],[1,'#09202979']]);c.fillRect(0,0,w,h);
      c.fillStyle='#ffffff0c';c.beginPath();c.moveTo(0,0);c.lineTo(320,0);c.lineTo(129,h);c.lineTo(0,h);c.fill();
    });
  }
  function facadeGlass(n){
    const day=paneImage(n,false),evening=paneImage(n,true);
    const m=new T.MeshBasicMaterial({map:day});glassMaterials.push({m,day,evening});return m;
  }
  const cladding=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#dad8d1';c.fillRect(0,0,w,h);
    for(let r=0;r<4;r++)for(let j=0;j<8;j++){
      c.fillStyle='rgba(115,90,62,'+(random()*.063)+')';c.fillRect(j*128,r*256,128,256);
      c.fillStyle='#726f693b';c.fillRect(j*128,r*256,3.1,256);c.fillRect(j*128,r*256,128,3.6);
      c.fillStyle='#ffffff69';c.fillRect(j*128+2,r*256,1,256);c.fillRect(j*128,r*256+2,128,2);
    }
    for(let i=0;i<70000;i++){c.fillStyle=random()>.5?'#947c6316':'#fff8ee26';c.fillRect(random()*w,random()*h,random()*7,1.3)}
    let g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#68573c25');g.addColorStop(.12,'#68573c00');g.addColorStop(.88,'#49372106');g.addColorStop(1,'#49372122');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const sidewall=new T.MeshLambertMaterial({map:cladding});
  const windowMetal=0x4e514e;
  function glazing(g,m,x,b,z,w,h,count,depth=.42){
    box(g,x,b+h/2,z-depth-.09,w+.06,h+.04,.16,metal);
    plane(g,x,b+h/2,z-depth,w-.13,h-.13,m);
    for(let i=0;i<=count;i++){
      const line=x-w/2+w*i/count;
      box(g,line,b+h/2,z-depth+.054,i===0||i===count?.14:.095,h,.12,windowMetal);
      box(g,line+.038,b+h/2,z-depth+.12,.025,h,.022,0xbdb5a6);
    }
    for(const y of [b,b+h])box(g,x,y,z-depth+.07,w,.135,.18,windowMetal);
    box(g,x,b-.055,z-.12,w+.09,.14,.62,0xcabca8);
    box(g,x,b+h-.07,z-.21,w,.14,.45,trim);
  }
  function slots(g,n,y,h,z){
    const m=facadeGlass(n);
    const holes=[[-11.9,-10.52],[-8.95,-7.57]];
    if(n===7)holes.push([-5.19,-1.6],[.05,3.52],[5.1,13.2]);
    else holes.push([-5.24,13.2]);
    const sill=n===7?2.15:1.72, winH=n===7?5.55:6.35;
    function band(a,b,start,end){
      if(b<=a)return;
      box(g,(a+b)/2,y+(start+end)/2,z-.48,b-a,end-start,.96,sandstone);
    }
    band(-15,15,0,sill);band(-15,15,sill+winH,h);
    let prev=-15;
    for(const [a,b] of holes){
      band(prev,a,sill,sill+winH);prev=b;
      const w=b-a;
      if(w<2){
        box(g,(a+b)/2,y+sill+winH/2,z-.64,w,winH,.1,0x263947);
        box(g,(a+b)/2,y+sill+winH*.7,z-.55,w,.09,.16,trim);
      }else glazing(g,m,(a+b)/2,y+sill,z,w,winH,w>10?6:w>4?3:1,.47);
    }
    band(prev,15,sill,sill+winH);
    // Fine joints on the stone facing and the slim bronze returns.
    for(let i=0;i<2;i++){
      const a=i===0?0:sill+winH,end=i===0?sill:h;
      for(let x=-12.75;x<15;x+=3.75) box(g,x,y+(a+end)/2,z+.008,.019,end-a,.018,joint);
    }
    for(const k of [sill,sill+winH,h-.04])box(g,0,y+k,z+.012,30,.032,.016,joint);
    for(const x of [-14.6,14.55])box(g,x,y+h*.5,z+.018,.038,h,.042,joint);
    for(const x of [-13.53,-6.4,14.02]){
      box(g,x,h-.27,z+.09,.46,.205,.22,bronze);
      box(g,x,h-.39,z+.09,.37,.045,.21,glow);
      plane(g,x,h-3.52,z+.14,3.32,6.24,wash);
    }
  }
  const levels=[], picks=[];
  const heights=P.rises, bottom=[-heights[0],0];
  function polygon(path,points,x0=0,z0=0){
    points.forEach(([x,z],i)=>i?path.lineTo(x+x0,z0-z):path.moveTo(x+x0,z0-z));
    path.closePath();return path;
  }
  // Each run is defined from its lower landing to its upper landing.
  // Negative elevations let the return descend through the open slab.
  function flight(g,x,z,X,Z,lo,hi,n,w,railSide=1){
    const dx=(X-x)/n,dz=(Z-z)/n,dy=(hi-lo)/n;
    const alongX=dx!==0;
    const riser=lo<0?0x766e5e:0xab9f8c;
    const rail=(t,offset)=>[x+(X-x)*t+(alongX?0:railSide*w*.47),lo+(hi-lo)*t+offset,z+(Z-z)*t+(alongX?railSide*w*.47:0)];
    for(let j=0;j<n;j++){
      const cx=x+dx*(j+.5),cy=lo+(j+1)*dy,cz=z+dz*(j+.5);
      const sw=alongX?Math.abs(dx):w,sd=alongX?w:Math.abs(dz);
      const color=cy< -4?0x918979:cy< -2?0xafa899:cy<0?0xccc2b1:0xe6decd;
      // Stop the riser at the underside of the tread. Two top faces at cy
      // used to compete for the same depth samples, even with shadows off.
      // No overhang along the run, including the ends at the slab openings.
      const cap=.10,body=dy+.28-cap;
      box(g,cx,cy-cap-body/2,cz,sw-(alongX?0:.04),body,sd-(alongX?.04:0),riser);
      box(g,cx,cy-cap/2,cz,sw,cap,sd,color);
    }
    stick(g,rail(0,2.12),rail(1,2.12),.114,metal);
    for(const t of [0,.5,1])stick(g,rail(t,0),rail(t,2.12),.095,metal);
  }
  function rearStair(g,n,inside,omitRise=false){
    if(n>2)return;
    const r=P.rear,width=r.middle-r.back,total=r.first+r.second;
    const back=(r.middle+r.back)/2,front=(r.front+r.middle)/2;
    function landing(y){
      box(g,(r.turn+r.edge)/2,y-.18,r.middle,r.edge-r.turn,.36,r.front-r.back,y<0?0x998c77:slab);
    }
    if(n<2&&!omitRise){
      const half=heights[n]*r.first/total;
      flight(g,r.start,back,r.turn,back,0,half,r.first,width);
      landing(half);
      if(!inside)flight(g,r.turn,front,r.end,front,half,heights[n],r.second,width,-1);
    }
    if(inside&&n>0){
      const full=heights[n-1],half=-full*r.second/total;
      flight(g,r.turn,front,r.end,front,half,0,r.second,width,-1);
      landing(half);
      if(n===2)flight(g,r.start,back,r.turn,back,-full,half,r.first,width);
    }
  }
  function frontLanding(g,y){
    box(g,4.665,y-.18,51.24,8.23,.36,4.48,y<0?0xb4aa97:stone);
  }
  for(let i=2;i<8;i++)bottom[i]=bottom[i-1]+heights[i-1];
  const hitMaterial=new T.MeshBasicMaterial({color:0x4ab397,transparent:true,opacity:0,depthWrite:false});
  for(let n=0;n<8;n++){
    const id=P.ids[n],g=group(building),h=heights[n];
    g.position.y=bottom[n];levels.push(g);g.name=id;
    box(g,1.1,h*.5,-29.65,32.2,h,.7,n?slab:0x998f7d);
    for(const s of [-1,1]){
      box(g,s===-1?-14.65:15.77,h*.5,-.35,.7,h,59.4,sidewall,s===-1?0:-.0375);
      if(n){
        box(g,s*14.68,h*.5,28.55,.85,h,3.0,stone);
        box(g,s*15.078,h*.5,27.12,.14,h,.19,bronze);
        box(g,s===-1?-15:17.2,h*.5,-29.2,.16,h,1.7,joint);
      }
    }
    // Taper the decks to the plot. The cores stay visible in the separated stack.
    const l=P.layout(id);
    const deck=new T.Shape();
    const footprint=n===2?l.floor:[[0,0],[32.25,0],[30,60],[0,60]];
    polygon(deck,footprint,-15,30);
    for(const hole of l.openings)deck.holes.push(polygon(new T.Path(),hole,-15,30));
    const deckGeo=new T.ExtrudeGeometry(deck,{bevelEnabled:false,depth:.42});
    deckGeo.rotateX(-PI/2);
    const deckMesh=new T.Mesh(deckGeo,paint(0xeae2d2));deckMesh.castShadow=deckMesh.receiveShadow=true;g.add(deckMesh);
    if(n<3){
      const stairs=group(g);
      stairs.position.set(-15,.42,-30);
      rearStair(stairs,n,false);
      if(n===1){
        flight(stairs,2.7,37,2.7,49,0,h-1.8,13,4.2);
        frontLanding(stairs,h-1.8);
        flight(stairs,6.79,49,6.79,46,h-1.8,h,3,3.98,-1);
      }
    }
    for(const [x,z,X,Z,t] of l.walls){
      if(t>.7)continue;
      box(g,(x+X)/2-15,h*.45,(z+Z)/2-30,Math.hypot(X-x,Z-z),h*.9,t,stone,-Math.atan2(Z-z,X-x));
    }
    box(g,-11.4,h*.48,-3.9,6.8,h*.96,6.8,0x9a9d97);
    for(const [x,z] of l.columns){
      if(x>5&&x<14)box(g,x-15,h*.48,z-30,1.15,h*.96,1.15,slab);
    }
    if(n>=3)slots(g,n,0,h,30);
    else if(n===0){
      box(g,0,h/2,29.6,30,h,.8,0xaca493);
      for(let r=0;r<4;r++)box(g,0,7.7+r*.48,30.04,24,.28,.2,trim);
    }else{
      const m=facadeGlass(n);
      box(g,0,h-.38,29.1,30,.76,2.2,n===2?bronze:sandstone);
      box(g,0,h-.72,28.9,28,.12,1.7,0x564437);
      for(const x of [-14.35,-5.62,14.35])box(g,x,h/2,29.3,1.48,h,1.5,sandstone);
      if(n===1){
        glazing(g,m,-9.93,.22,27.6,7.44,8.74,3);
        glazing(g,m,-2.28,.42,27.1,4.86,8.5,2);
        box(g,.6,h/2,28.5,.98,h,3,sandstone);
        glazing(g,m,7.45,.68,28.5,12.55,8.2,4);
        box(g,7.45,.31,28.8,12.64,.63,1.1,slab);
        for(const x of [-2.58,-2.07,-10.25,-9.75])box(g,x,3.8,x<-5?27.4:26.9,.085,2.6,.14,brass);
      }else{
        box(g,-9.98,h/2,28,7.6,h,1.5,sandstone);
        for(const x of [-11.22,-8.7])box(g,x,h*.51,28.78,1.18,6.32,.08,0x32414a);
        box(g,4.5,.51,28.7,19,1.24,1.2,slab);
        glazing(g,m,4.5,1.05,28.53,18.6,7.86,6);
      }
      for(let x=-12;x<=13;x+=4){
        box(g,x,h-.82,29.4,.24,.05,.24,glow);
        plane(g,x,h-2.39,29.89,4.8,3.2,wash);
      }
    }
    const hit=new T.Mesh(new T.BoxGeometry(32.35,h+.06,60.55),hitMaterial.clone());
    hit.position.set(.77,h*.5,0);hit.userData.id=id;
    const edges=new T.LineSegments(new T.EdgesGeometry(hit.geometry),new T.LineBasicMaterial({color:0x4f9c7c,transparent:true,opacity:.88}));
    edges.visible=false;hit.add(edges);g.add(hit);picks.push(hit);
  }
  const roof=levels[7], y=heights[7];
  const terrace=roof.children.find(child=>child.geometry?.type==='ExtrudeGeometry').clone();
  terrace.position.y=y;roof.add(terrace);
  box(roof,0,y+2.12,29.51,30,4.25,1,sandstone);
  box(roof,0,y+4.27,29.5,30.27,.16,1.25,trim);
  for(const s of [-1,1]){
    box(roof,s<0?-14.6:15.77,y+1.91,0,.84,3.82,60,slab,s<0?0:-.0375);
    box(roof,s<0?-14.6:15.77,y+3.86,0,.94,.12,60,trim,s<0?0:-.0375);
  }
  box(roof,.85,y+1.91,-29.6,32.2,3.8,.85,slab);
  for(const [x,z,w,d,h] of [[-10,14,9.2,19,7.1],[-11,-4,7.3,7,8.1],[-8,-24,13,10,5]]){
    box(roof,x,y+h/2,z,w,h,d,slab);box(roof,x,y+h,z,w+.47,.27,d+.47,0xc5b8a5);
    box(roof,x,y+h+.18,z,w+.6,.12,d+.6,stone);
  }
  box(roof,-9.7,y+4.8,23.56,4.6,2.3,.18,metal);
  box(roof,-9.7,y+4.8,23.7,.1,2.3,.1,slab);
  for(let x=0;x<4;x++)box(roof,8+x*1.28,y+2.28,30.07,.84,1.52,.08,trim);
  const sign=texture(1024,128,(c,w,h)=>{
    c.fillStyle='#353b35';c.font='600 65px Georgia';c.textBaseline='middle';
    const text='ABDULLAH PLAZA K13',tracking=9;
    let x=(w-c.measureText(text).width-(text.length-1)*tracking)/2;
    for(const letter of text){c.fillText(letter,x,h*.55);x+=c.measureText(letter).width+tracking}
  });
  plane(roof,-2.8,y+2.05,30.067,20.3,2.57,new T.MeshBasicMaterial({map:sign,transparent:true}));

  // A small presentation plinth, steps, pavement and planting for scale.
  const concrete=0xbdb8ac;
  box(site,0,-2.43,1.9,45,.76,81.5,0x817e76);
  box(site,0,-1.99,1.9,44.85,.38,81.34,0xd2cec5);
  box(site,0,-1.73,1.9,44.56,.15,81.16,concrete);
  for(let i=0;i<15;i++)for(let j=0;j<27;j++){
    const x=(i-7)*2.966,z=(j-13)*3+1.9;
    if(Math.abs(x)<13&&z<28&&z>-28)continue;
    box(site,x,-1.58,z,2.945,.2,2.975,[0xe2ded4,0xd5d1c7,0xd8d2c6,0xe6dfd4][Math.floor(random()*4)]);
  }
  for(let j=0;j<5;j++){
    box(site,-.1,-1.43+j*.37,30.9-j*.53,29.9,.42,7.6-j*1.08,0xc9c1b5);
    box(site,-.1,-1.225+j*.37,34.7-j*1.07,29.94,.06,.17,0xf0e4d1);
  }
  for(const x of [-14.5,-5.6,.5]){
    for(const z of [30,34.45])post(site,x,(z===30?1.7:.05),z,.096,2.7,metal);
    stick(site,[x,3.06,30],[x,1.42,34.45],.135,trim);
  }
  for(const side of [-1,1]){
    const x=side*18.81;
    for(const [z,len] of [[27,20],[-12,42]]){
      box(site,x,-.88,z,4.38,1.24,len,0xc7beb0);
      box(site,x,-.21,z,4.53,.19,len+.21,stone);
      box(site,x,-.11,z,3.98,.15,len-.36,0x564934);
      for(let i=0;i<len*3;i++){
        const xx=x+random()*3-1.5,zz=z+(random()-.5)*(len-1.2),size=.95+random()*.94;
        piece(site,ballShape,xx,.21,zz,size,size*1.13,size,[0x526035,0x435831,0x687045,0x75834c][i%4]);
        for(let k=0;k<3;k++)piece(site,leafShape,xx+random()*.8,.61,zz,.21,1.25+random(),.28,0x84935a,random()-.5,0,random()-.5);
      }
    }
  }
  function tree(x,z,size){
    const bark=0x68513b;
    stick(site,[x,.2,z],[x+.3,size*.7,z],.33,bark);
    for(let j=0;j<12;j++){
      const a=j*2.4,t=size*(.05+random()*.14),dx=x+Math.sin(a)*t,dz=z+Math.cos(a)*t,top=(.55+random()*.31)*size;
      stick(site,[x+.18,size*(.27+random()*.26),z],[dx,top,dz],.138,bark);
      const radius=size*(.156+random()*.06);
      piece(site,ballShape,dx,top,dz,radius*1.75,radius*1.9,radius*1.65,0x405733);
      for(let i=0;i<132;i++){
        const angle=random()*PI*2,h=random()*2-1,l=Math.sqrt(1-h*h)*radius*(.78+random()*.37);
        const color=[0x657839,0x728543,0x89984b,0x4c6539,0x5c7c46,0x89935c][Math.floor(random()*6)];
        piece(site,leafShape,dx+Math.sin(angle)*l,top+h*radius,dz+Math.cos(angle)*l,.68,.32,.71,h<-.35?0x3b522d:color,random()*2,angle,random()*2);
      }
    }
  }
  tree(-18.7,26,14);tree(18.9,26.9,11.2);tree(19.2,3,13.5);tree(-19,-19,12.8);tree(19.2,-24,15.1);
  for(const x of [-15.8,15.8,-8,8]){
    const z=Math.abs(x)>10?39:38;
    post(site,x,-.52,z,.27,2,metal);post(site,x,.6,z,.29,.32,glow);post(site,x,.82,z,.29,.15,metal);
  }
  flush();
  function shadowMap(){
    return texture(512,512,c=>{
      c.filter='blur(23px)';c.fillStyle='#332a1e90';c.fillRect(82,100,346,317);
      c.filter='blur(8px)';c.fillStyle='#302a2080';c.fillRect(99,109,314,294);
    });
  }
  const ambientShadow=new T.MeshBasicMaterial({map:shadowMap(),transparent:true,opacity:.58,depthWrite:false});
  plane(site,1.8,-2.89,.45,69,132,ambientShadow,-PI/2);
  const sideShadow=ambientShadow.clone();sideShadow.opacity=.135;
  plane(site,14,-2.95,-12,89,143,sideShadow,-PI/2);
  // Cutaway geometry and plan share a common source.
  const detailModels={};
  const cutGlass=new T.MeshPhongMaterial({color:0x679eae,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide});
  const topMat=0x466057;
  // Isolate a cropped section of the two real floor slabs and the same
  // two flights when the outer wall would otherwise obscure the landing.
  function stairSection(){
    if(detailModels.stair)return detailModels.stair;
    const part=group(interior);
    part.position.set(-23.8,0,-4.65);
    for(const [id,y] of [['G',0],['M',heights[1]]]){
      const slabShape=new T.Shape();
      const r=P.rear;
      // Cut at the near edge of the upper stairwell to expose the return.
      if(id==='M')polygon(slabShape,[[15,0],[32.25,0],[P.width(r.front),r.front],
        [r.edge,r.front],[r.edge,r.back],[r.start,r.back],[r.start,r.middle],
        [r.end,r.middle],[r.end,r.front],[15,r.front]]);
      else{
        polygon(slabShape,[[15,0],[32.25,0],[P.width(10),10],[15,10]]);
        slabShape.holes.push(polygon(new T.Path(),P.layout(id).openings[0]));
      }
      const geo=new T.ExtrudeGeometry(slabShape,{depth:.7,bevelEnabled:false});
      geo.rotateX(-PI/2);
      const slice=new T.Mesh(geo,[paint(0xeee6d6),paint(0x9f9c8f)]);
      slice.castShadow=slice.receiveShadow=true;
      slice.position.y=y-.7;part.add(slice);
      if(id==='G')box(part,23.5,y-.1,10,17,.2,.05,topMat);
      else box(part,(15+r.end)/2,y-.1,r.front,r.end-15,.2,.05,topMat);
    }
    rearStair(part,1,false);
    flush();
    return detailModels.stair=part;
  }
  function space(id,paired=false){
    const cacheKey=paired?'pair-'+id:id;
    if(detailModels[cacheKey])return detailModels[cacheKey];
    if(id==='GM'){
      // The mezzanine already contains both full descending flights. Add
      // them once, without the cropped flights of a standalone ground floor.
      const both=group(interior),lower=space('G',true),upper=space('M',true);
      upper.position.y=heights[1];
      both.add(lower,upper);
      return detailModels.GM=both;
    }
    const g=group(interior), l=P.layout(id);
    const lower=paired&&l.ground;
    g.position.set(-15,0,-30);detailModels[cacheKey]=g;
    const shape=new T.Shape();
    polygon(shape,l.floor);
    for(const hole of [l.vent,...l.openings])shape.holes.push(polygon(new T.Path(),hole));
    const floorGeo=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
    floorGeo.rotateX(-PI/2);
    const floorMesh=new T.Mesh(floorGeo,[paint(0xeee6d6),paint(0x9f9c8f)]);
    floorMesh.position.y=-1;g.add(floorMesh);floorMesh.receiveShadow=true;floorMesh.castShadow=true;
    for(let x=1;x<31;x+=2.5){
      let tail=l.mezz&&x<9?54:l.front;
      tail=Math.min(tail,(32.25-x)*60/2.25);
      if(l.mezz&&x<9)tail=x<4.8?49:46;
      const start=(l.mezz||l.ground)&&x>P.rear.start?P.rear.front:0;
      if(x<10.5){box(g,x,.007,5,.018,.012,9.9,0xc9c1b4);box(g,x,.007,(tail+15.2)/2,.018,.012,tail-15.2,0xc9c1b4)}
      else box(g,x,.007,(tail+start)/2,.018,.012,tail-start,0xc9c1b4);
    }
    for(let z=1;z<(l.mezz?54:l.front);z+=2.5){
      if(l.mezz&&z>46)continue;
      const start=z>10&&z<15?10.4:0,end=l.mezz&&z>36?9:((l.mezz||l.ground)&&z<P.rear.front?P.rear.start:P.width(z));
      box(g,(end+start)/2,.007,z,end-start,.013,.018,0xc9c1b4);
    }
    function partition([x,z,X,Z,t],h,mat){
      const w=Math.hypot(X-x,Z-z)+.05,a=-Math.atan2(Z-z,X-x);
      box(g,(X+x)/2,h/2,(Z+z)/2,w,h,t||.21,mat,a);
      box(g,(X+x)/2,h+.05,(Z+z)/2,w,.115,(t||.21)+.03,mat===cutGlass?bronze:topMat,a);
      box(g,(X+x)/2,.18,(Z+z)/2,w,.34,(t||.21)+.12,0x9d9b90,a);
    }
    for(const wall of l.walls) partition(wall,wall[4]>.7?3.3:4.7,0xeee6d7);
    for(const rail of l.rails)partition(rail,2.7,cutGlass);
    for(const [x,z] of l.columns){
      const h=lower?(z>36?heights[1]+3.8:heights[1]-1):5.2;
      box(g,x,h/2,z,1.32,h,1.32,0xc5b8a6);
    }
    if(!l.mezz&&!l.basement){
      for(const [x,X] of [[0,9.98],[10.15,P.width(l.front)]]){
        const h=lower?heights[1]+3.8:3.8;
        partition([x,l.front,X,l.front],h,cutGlass);
        for(let i=x;i<X;i+=3.34)box(g,i,h/2,l.front,.1,h,.19,metal);
        if(lower)box(g,(x+X)/2,heights[1],l.front,X-x,.18,.23,metal);
      }
    }
    rearStair(g,P.ids.indexOf(id),true,lower);
    if(!lower)for(const [x,z,w,d] of l.stairs){
      // Upper portions are cut off at the same height as the partition tops.
      const run=l.mezz?8:d;
      flight(g,x+w/2,z,x+w/2,z+run,0,4.7,Math.round(run),w);
    }
    if(l.mezz){
      frontLanding(g,-1.8);
      flight(g,6.79,49,6.79,46,-1.8,0,3,3.98,-1);
      flight(g,2.7,37,2.7,49,-heights[1],-1.8,13,4.2);
    }
    if(l.ground)piece(g,boxShape,7,1.35,43,3.6,.26,12.35,0xafa799,-.197);
    box(g,3.7,2.27,26.25,6.4,4.54,6.48,0x86918d);
    for(const x of [2.82,4.58])box(g,x,2.08,29.88,1.71,4.16,.24,0xadb6b6);
    box(g,3.7,4.32,30,1.15,.24,.22,metal);
    for(const [x,z,X,Z] of l.doors){
      if(Math.abs(x-X)<.2)box(g,x,.052,(z+Z)/2,.48,.08,Math.abs(Z-z),bronze);
      else box(g,(x+X)/2,.052,z,Math.abs(X-x),.08,.48,bronze);
    }
    if(!l.basement){
      box(g,4.92,1.31,16.7,8.84,2.62,2.14,0xb49771);box(g,4.92,2.69,16.7,8.94,.16,2.21,stone);
      box(g,3.45,2.8,16.71,2.2,.12,1.48,0x819590);
      for(const x of [6.5,7.65])post(g,x,2.79,16.68,.86,.11,0x383934);
      box(g,1.82,.42,7.7,1.7,.84,2.1,stone);piece(g,ballShape,2.7,1,7.7,2.55,1.36,1.89,0xffffff);
    }
    if(paired&&l.mezz){flush();return g}
    const spaceShadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.27,map:texture(512,1024,(c)=>{
      c.filter='blur(24px)';c.fillStyle='#413c30';c.beginPath();
      for(const [x,z] of l.floor)c.lineTo(94+x*10,208+z*10);
      c.closePath();c.fill();
    })});
    plane(g,16.5,l.mezz?-2.35:-1.23,29,51.2,102.4,spaceShadow,-PI/2);
    flush();return g;
  }

  // Local, illustrative setting. Distances are compressed for orientation.
  // No map imagery or geographical data is used for this model.
  // Compact foreground at the park side. This is independent of the lazy
  // district model and of the individual building levels.
  const apron=group(scene);
  const paving=texture(768,1024,(c)=>{
    c.scale(9,7.75);c.translate(42.67,49);
    c.beginPath();c.ellipse(0,15,39,63,0,0,2*PI);c.clip();
    c.fillStyle='#e0daca';c.fillRect(-41,-49,82,130);
    c.fillStyle='#aab78c';c.fillRect(-41,70,82,12);
    c.strokeStyle='#aaaead';c.lineWidth=9;
    c.beginPath();c.moveTo(-28,-42);c.lineTo(-28,46);c.quadraticCurveTo(-28,50,-21,50);c.lineTo(38,50);c.stroke();
    c.fillStyle='#a8aba7';c.fillRect(-41,45,82,11);
    c.fillStyle='#c5c3b8';c.fillRect(-40,57,80,12.6);
    c.fillStyle='#f6f3e7';
    for(let x=-28;x<=28;x+=7)c.fillRect(x,57,.22,12.6);
    for(let x=-21;x<=36;x+=6)c.fillRect(x,50,3,.22);
    c.fillRect(-36,44,72,.5);c.fillRect(-36,69,72,.5);
    for(const x of [-20,18]){
      c.fillStyle='#807d741a';c.fillRect(x-2,58,6,12);
    }
  });
  const ground=plane(apron,0,-3.08,17,85.34,132.13,new T.MeshLambertMaterial({map:paving,alphaTest:.45}),-PI/2);
  ground.receiveShadow=true;
  function parkedCar(parent,x,z,angle,body,size=1){
    const car=group(parent);car.position.set(x,-3,z);car.rotation.y=angle;car.scale.setScalar(size);
    box(car,0,1.28,0,5.2,1.76,11.42,body);
    box(car,0,2.64,-.22,4.56,1.28,6.1,0x59696a);
    box(car,0,3.32,-.22,4.48,.24,5.45,body);
    for(const side of [-1,1])for(const end of [-1,1]){
      box(car,2.54*side,.72,3.42*end,.42,1.44,1.56,0x434a46);
      box(car,1.69*side,1.48,5.72*end,1.05,.37,.08,end>0?0xd7d3b9:0xa36750);
    }
  }
  parkedCar(apron,-17.5,63,0,0xf5f2e8,.9);
  parkedCar(apron,17.5,63,PI,0x708184,.9);
  for(const x of [27,31])for(let i=0;i<3;i++){
    const z=(x===31?1:13)+i*9;
    post(apron,x,0,z,.46,6,0x806e53);
    piece(apron,ballShape,x,3.3,z,5.1,6,5.1,i%2?0x637943:0x7d8b5b);
  }
  for(const x of [-17,-9,10,15])piece(apron,ballShape,x,-2.4,71.4,3,1.8,2.2,0x768351);
  flush();
  const district=group(scene);
  district.visible=false;
  const pins=document.getElementById('landmarks');
  let groundMat,locality=false;
  function makeDistrict(){
    if(groundMat)return;
    // Coordinates are local model feet with compressed distances outside K13.
    // From the frontage: access lane, parking aisles, park, avenue and gate.
    const arc=(x,z)=>z+.0026*x*x;
    const gateX=-24,gateZ=232;
    const map=texture(1536,1536,(c,w)=>{
      c.scale(w/360,w/360);c.translate(180,78);
      const fill=color=>{c.fillStyle=color;c.fill()};
      const line=(color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()};
      const oval=(x,z,a,b,color)=>{c.beginPath();c.ellipse(x,z,a,b,0,0,2*PI);fill(color)};
      oval(0,102,178,176,'#d2c6ad');c.clip();oval(0,102,176,174,'#ece4d4');
      const road=(z,width,color,x=190)=>{
        c.beginPath();c.moveTo(-x,arc(x,z));c.quadraticCurveTo(0,z-.0026*x*x,x,arc(x,z));line(color,width);
      };
      const path=(points,color,width)=>{
        c.beginPath();for(const [x,y]of points)c.lineTo(x,y);line(color,width);
      };
      const asphalt='#939d9e',walk='#f9f1de',grass='#97ac78';
      // Side street runs beside the plaza into the curved access lane.
      c.fillStyle='#d6d3c7';c.fillRect(-95,-37,192,80);
      for(const x of [-31,87]){
        path([[x,-95],[x,arc(x,50)]],walk,17);
        path([[x,-95],[x,arc(x,50)]],asphalt,13);
      }
      road(50,16,walk);road(50,13,asphalt);
      c.setLineDash([4,4]);road(50,.48,walk);c.setLineDash([]);
      // Curved parking lanes with a divided central row and two breaks.
      road(80,44,walk,139);road(80,41,'#b4b4a9',139);
      road(80,2.5,grass,139);
      for(const z of [69,91])road(z,7.8,'#9fa7a3',139);
      for(let x=-135;x<=135;x+=5){
        for(const z of [62,76,84,98]){
          const slope=.0052*x;
          path([[x+3*slope,arc(x,z)-3],[x-3*slope,arc(x,z)+3]],walk,.46);
        }
      }
      for(const x of [-111,-48,55,112]){
        path([[x,arc(x,54)],[x,arc(x,95)]],'#9fa7a3',10);
      }
      const avenue=[[ -197,248 ],[gateX,gateZ],[190,214]];
      const cross=[[gateX,gateZ],[-30,300]];
      const link=[[-183,81],[-144,141],[-100,188],[gateX,gateZ]];
      const east=[[gateX,gateZ],[85,207],[143,159],[190,111]];
      for(const [color,width] of [[walk,25],[asphalt,22],[grass,3.2]]){
        for(const p of [avenue,cross,link,east])path(p,color,width);
      }
      c.setLineDash([5,4]);
      for(const offset of [6,-6])path(avenue.map(([x,z])=>[x,z+offset]),walk,.52);
      c.setLineDash([]);
      for(const [r,col]of [[34,walk],[33,asphalt],[20,walk],[19,grass],[14,walk]])oval(gateX,gateZ,r,r,col);
      // Park outline and paths, with a circular garden in the middle.
      c.beginPath();c.moveTo(-120,154);c.quadraticCurveTo(0,59,120,154);
      c.quadraticCurveTo(0,238,-120,154);c.closePath();
      fill('#98b17b');line(walk,4);line('#cabf9f',.52);
      c.beginPath();c.moveTo(-113,154);c.bezierCurveTo(-55,175,-65,124,-26,130);
      c.lineTo(27,176);c.bezierCurveTo(63,190,72,142,115,154);line(walk,3);
      path([[0,107],[0,195]],walk,2.5);
      for(const x of [-69,69]){
        oval(x,153,14,13,'#e9d5b6');oval(x,153,10,9,'#79965f');oval(x,153,4,3,'#b1c489');
      }
      for(const [r,col] of [[32,walk],[29,'#87a870'],[24,'#e2ceae'],[21,'#90ab73'],[11,walk],[6,'#6d915e']])oval(0,151,r,r,col);
    });
    groundMat=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false});
    plane(district,0,-3.07,102,360,360,groundMat,-PI/2).receiveShadow=true;
    const tree=(x,z,h)=>{
      post(district,x,h*.28-3,z,h*.07,h*.56,0x72654c);
      piece(district,ballShape,x,h*.74-3,z,h*.65,h*.76,h*.62,h>10?0x557649:0x79915b);
    };
    for(let k=-6;k<=6;k++){
      const x=k*17;
      if(![3,-3].includes(k))tree(x,arc(x,80),4.4);
      const d=36-.0028*x*x;
      for(const sign of [-1,1])tree(x,152+d*sign,8+((k+6)*7)%5);
    }
    for(const x of [-90,-60,30,60,99])tree(x,36,11);
    for(const [i,x] of [-87.5,-72.5,-62.5,-32.5,-22.5,-12.5,7.5,12.5,37.5,67.5,82.5,97.5].entries()){
      const color=[0xe5ded0,0x7a898e,0xe9ece6,0x516065][i%4];
      parkedCar(district,x,arc(x,[62,76,84,98][i%4]),-Math.atan(.0052*x)+(i%2?PI:0),color,.49);
    }
    // Muted context volumes for the neighboring plots.
    for(const [x,z,w,d,h] of [[-60,9,26,47,30],[58,6,26,50,37],[75,10,7,42,21],[-97,16,27,36,16],[112,20,22,41,23]]){
      box(district,x,h/2-3,z,w,h,d,0xd3ccbd);
      box(district,x,h-2.7,z,w+1.1,.65,d+1.1,0xe2dccc);
      for(let j=4;j<h-4;j+=7)box(district,x,j-1,z+d/2,w*.78,3.5,.14,0xb3b9b1);
    }
    // Four-sided stone arch on the roundabout. Open arches on all sides.
    const gate=group(district);gate.position.set(gateX,-3,gateZ);
    const chalk=0xf2eee2;
    box(gate,0,.32,0,19,.64,19,stone);
    for(const x of [-6,6])for(const z of [-6,6]){
      box(gate,x,6,z,4,11.5,4,chalk);
      for(const y of [1,10.7])box(gate,x,y,z,4.42,.56,4.42,0xd1c9b7);
    }
    const arch=new T.Shape();
    arch.moveTo(-4,14.2);arch.lineTo(-4,10);
    arch.absarc(0,10,4,PI,0,true);arch.lineTo(4,14.2);arch.closePath();
    const archGeo=new T.ExtrudeGeometry(arch,{depth:2.95,bevelEnabled:false,curveSegments:14});
    for(let i=0;i<4;i++){
      const stonework=new T.Mesh(archGeo,paint(chalk));
      stonework.rotation.y=i*PI/2;stonework.translateZ(5);
      stonework.castShadow=true;gate.add(stonework);
    }
    box(gate,0,15.85,0,16,3.45,16,chalk);
    for(const y of [14.2,17.62])box(gate,0,y,0,16.7,.46,16.7,0xdad3bf);
    for(let x=-7;x<8;x+=2)for(const sign of [-1,1]){
      box(gate,x,18.2,sign*7.6,1,.93,1,chalk);
      box(gate,sign*7.6,18.2,x,1,.93,1,chalk);
    }
    flush();
  }
  // Keep the plaza opaque throughout the journey. Only the two context
  // layers get private materials, so other views still share their batches.
  function fadeLayer(group,except){
    const copies=new Map();
    group.traverse(obj=>{
      if(!obj.isMesh||obj.material===except)return;
      const original=obj.material;
      if(!copies.has(original)){
        const copy=original.clone();
        copy.transparent=true;
        copies.set(original,copy);
      }
      obj.material=copies.get(original);
    });
    return opacity=>{for(const material of copies.values())material.opacity=opacity};
  }
  let fadeNear,fadeFar;
  function prepareArea(){
    if(groundMat)return;
    makeDistrict();
    fadeNear=fadeLayer(apron,ground.material);
    fadeFar=fadeLayer(district,groundMat);
    // Draw the broader map over the foreground base and under props.
    district.children.find(o=>o.material===groundMat).renderOrder=-2;
  }
  function placePins(mobile){
    if(!pins||pins.hidden)return;
    camera.updateMatrixWorld();
    const seen=[];
    pins.style.opacity=smooth(.73,.99,state.context);
    const topLimit=expanded?5:mobile?document.querySelector('main').getBoundingClientRect().bottom:H<=570?55:72;
    [[0,96,0],[18,1,82],[0,1,153],[-24,17,232],[76,0,223],[-50,0,56]].forEach(([a,b,c],i)=>{
      const point=new T.Vector3(a,b,c).project(camera);
      const el=pins.children[i],x=(1+point.x)*W/2,y=(1-point.y)*H/2;
      el.style.left=x+'px';
      const anchorY=!i&&y>topLimit+10?Math.max(y,topLimit+el.offsetHeight+13):y;
      el.style.top=anchorY+'px';
      const r=el.getBoundingClientRect();
      const show=state.context>.74 && r.left>(mobile||expanded?4:W*.31)&&r.right<W-4&&r.top>topLimit&&r.bottom<H-62&&!seen.some(t=>t.left<r.right+4&&t.right>r.left-4&&t.top<r.bottom+4&&t.bottom>r.top-4);
      el.style.visibility=show?'visible':'hidden';
      if(show)seen.push(r);
    });
  }
  let id=null, split=false, flat=false, expanded=false, hovered=null;
  let W=0,H=0, animating=false, dirty=true, previous=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stairLink=document.getElementById('stairLink');
  const target={yaw:.145,pitch:.225,zoom:1,gap:0,x:0,y:0,context:0,focus:0};
  const state={...target},clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t)};
  const invite=document.getElementById('discover');
  let journey=null,plazaPose=null,farRequested=false;
  const pose=({yaw,pitch,zoom,x,y})=>({yaw,pitch,zoom,x,y});
  const nearestYaw=(v,ref)=>ref+Math.atan2(Math.sin(v-ref),Math.cos(v-ref));
  let originX=.5,originY=.5,rendered=false;
  // Hold the last exterior frame only during the dissolve. The cutaway
  // itself is rendered in 3D, starting at the selected slab's projection.
  function captureLevel(code){
    const i=P.ids.indexOf(code==='GM'?'G':code);
    const levelY=levels[i].position.y+(code==='GM'?6.6:1.7);
    const point=new T.Vector3(0,levelY,0).project(camera);
    const layer=document.createElement('canvas');
    layer.width=Math.min(canvas.width,1440);
    layer.height=Math.round(layer.width*H/W);
    layer.style.pointerEvents='none';
    layer.setAttribute('aria-hidden','true');
    const ctx=layer.getContext('2d');
    if(!ctx)return null;
    renderer.render(scene,camera);
    ctx.drawImage(canvas,0,0,layer.width,layer.height);
    canvas.after(layer);
    return {layer,x:clamp((1+point.x)/2,.12,.92),y:clamp((1-point.y)/2,.1,.9),scale:camera.top-camera.bottom};
  }
  function finishReveal(){
    if(!journey?.level)return;
    journey.level.layer.remove();
    canvas.style.opacity='';
    stairLink.style.opacity='';
    journey=null;
  }
  function travel(from){
    const duration=1050*Math.max(.28,Math.abs(target.context-from.context));
    target.yaw=nearestYaw(target.yaw,from.yaw);
    journey={from,start:performance.now(),duration,steering:false};
    if(reduced.matches){Object.assign(state,target);journey=null}
  }
  // The camera responds to the first gesture; the environment can finish
  // fading independently without pulling the camera back to its preset.
  function steer(){
    if(!journey||journey.steering)return;
    if(journey.level){
      Object.assign(target,pose(state));
      finishReveal();
      return;
    }
    Object.assign(target,pose(state));
    journey.steering=true;
  }
  function journeyFrame(now){
    if(!journey)return;
    const {from,start,duration,steering}=journey;
    const t=reduced.matches?1:clamp((now-start)/duration,0,1);
    const q=smooth(0,1,t);
    if(journey.level){
      if(t===1){finishReveal();dirty=true;return}
      journey.progress=q;
      journey.level.layer.style.opacity=1-smooth(0,.48,t);
      canvas.style.opacity=smooth(0,.36,t);
      stairLink.style.opacity=smooth(.55,.92,t);
    }
    for(const k of Object.keys(target)){
      if(steering&&k!=='context'&&k!=='gap')continue;
      let u=q;
      if(k==='gap')u=locality?smooth(0,.52,t):smooth(.48,1,t);
      if(k==='context'&&from.gap>0&&locality)u=smooth(.34,1,t);
      if(k==='context'&&split)u=smooth(0,.65,t);
      state[k]=from[k]+(target[k]-from[k])*u;
    }
    if(t<1)animating=true;
    else{journey=null;dirty=true}
  }
  // One visit, one demonstration. The hold and idle phases use timers,
  // so the GPU can sleep. A hidden page never resumes an abandoned tour.
  let tween=null,waiting=0,showcase=false,hasStarted=false;
  const hint=document.getElementById('modelHint');
  function ease(key,to,duration,done){
    tween={key,from:state[key],start:performance.now(),duration,done};
    target[key]=to;redraw();
  }
  function cancelTour(){
    hint?.classList.add('seen');
    if(!tween&&!waiting&&!showcase)return;
    clearTimeout(waiting);waiting=0;
    if(tween?.key==='yaw')target.yaw=state.yaw;
    tween=null;
    if(showcase&&!split)target.gap=0;
    if(document.hidden||reduced.matches){
      state.gap=target.gap;showcase=false;
    }
    redraw(true);
  }
  function welcome(){
    if(hasStarted||location.hash||reduced.matches||document.hidden||flat)return;
    hasStarted=true;
    state.yaw=target.yaw+12*rad;
    ease('yaw',target.yaw,2000);
    waiting=setTimeout(()=>{
      waiting=0;
      if(document.hidden||flat||split||id||locality||expanded||reduced.matches||document.querySelector('dialog[open]'))return;
      showcase=true;
      ease('gap',6.5,1250,()=>{
        waiting=setTimeout(()=>{waiting=0;ease('gap',0,1200,()=>{showcase=false})},3000);
      });
    },12000);
  }
  for(const kind of ['pointerdown','touchstart','wheel','click','keydown','hashchange','pagehide'])
    window.addEventListener(kind,cancelTour,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelTour()});
  reduced.addEventListener('change',cancelTour);
  function draw(now){
    const f=reduced.matches?1:1-Math.exp(-Math.min(52,now-(previous||now-17))*(pointers.size ? .034 : .014));
    previous=now;
    animating=false;
    if(tween){
      const {key,from,start,duration,done}=tween;
      const t=clamp((now-start)/duration,0,1);
      state[key]=from+(target[key]-from)*t*t*(3-2*t);
      if(t>=1){state[key]=target[key];tween=null;done?.()}else animating=true;
    }
    journeyFrame(now);
    for(const p of Object.keys(target)){
      if(p===tween?.key||journey&&(!journey.steering||p==='context'||p==='gap'))continue;
      const delta=target[p]-state[p];
      if(Math.abs(delta)<.0004)state[p]=target[p];else{state[p]+=delta*(p==='context'&&!reduced.matches?Math.min(1,f*.45):f);animating=true}
    }
    const {yaw,pitch,zoom,gap}=state;
    const mobile=(W<=760||W/H<=.8)&&!(H<=570&&W>H);
    const mix=state.context;
    const mobileTop=mobile?document.querySelector('main').getBoundingClientRect().bottom+10:0;
    const mobileHeight=H-76-mobileTop;
    const home=!id&&!locality&&!split&&!flat;
    const whole=!id&&!flat&&!split;
    const frame=whole?1-mix:0;
    // Align the road with the mobile mode selector. Its centre is offset by
    // half the 45px tools button and 7px gap. Keep the azimuth pivot stable.
    const phoneFrame=mobile && !expanded && W<=560 && whole ? frame : 0;
    const roadWidth=Math.min(.77,.90-52/W);
    const plazaX=.5-26/W+.021;
    const cx=expanded ? .49 : mobile ? .437+mix*.063+(plazaX-.437)*phoneFrame : .568+mix*.057;
    const mobileY=.49-.034*frame+.025*phoneFrame;
    const cy=expanded ? .478 : mobile ? (mobileTop+mobileHeight*mobileY)/H : .497-.037*frame;
    const focusStairs=id==='GM'&&target.focus===1;
    const center=focusStairs?5.3:id==='GM'?6.6:id?1.7:(38.8-4.1*frame)+gap*(showcase?3:2.48)-mix*27;
    const depth=mix*98;
    district.visible=mix>0&&!id&&!flat;
    if(groundMat){
      // Bring up the park and its props together, once the camera has pulled back.
      const reveal=smooth(.21,.76,mix);
      groundMat.opacity=reveal;
      fadeNear(1-smooth(.12,.43,mix));
      fadeFar(reveal);
      // Keep the moving edges of the map clear of the information panel.
      if(mix>0&&mix<1&&!expanded){
        const clear=smooth(.06,.24,mix)*(1-smooth(.76,1,mix));
        const edge=mobile?(mobileTop-5)+'px':'31%';
        const end=mobile?(mobileTop+32)+'px':'41%';
        canvas.style.maskImage='linear-gradient(to '+(mobile?'bottom':'right')+',rgba(0,0,0,'+(1-clear)+') '+edge+',black '+end+')';
      }else if(canvas.style.maskImage)canvas.style.maskImage='';
    }
    if(showcase&&gap<.001&&!tween&&target.gap===0)showcase=false;
    apron.visible=whole&&mix<.76&&(showcase||gap<.5);
    if(!id){
      levels.forEach((g,i)=>g.position.y=bottom[i]+gap*(i-1));
      levels[0].visible=!showcase&&gap>.5;site.visible=showcase||gap<=.5;
    }
    const height=focusStairs?24:id==='GM'?71:id?63:(whole?110+gap*6:97+gap*7.5);
    const avail=expanded?.846:mobile?Math.min(.63,mobileHeight/H):(H<540?.685:.773);
    const overviewWidth=.812+(roadWidth-.812)*phoneFrame;
    const maxWidth=expanded ? .84 : mobile ? (whole ? overviewWidth : .785) : whole ? .50 : (id ? .41 : .423);
    const objWidth=focusStairs?21:id?64:whole?Math.hypot(78*Math.cos(yaw),126*Math.sin(yaw)):(46*Math.abs(Math.cos(yaw))+81*Math.abs(Math.sin(yaw)));
    const base=Math.max(height/avail,Math.max(focusStairs?21:id?64:52,objWidth)*H/(W*maxWidth));
    const areaScale=Math.max(321/avail,357*H/(W*(expanded?.87:mobile?.95:.59)));
    originX=cx;originY=cy;
    if(journey?.level){
      const s=journey.level,k=1-journey.progress;
      state.x=(s.x-cx)*k;state.y=(s.y-cy)*k;
      state.zoom=Math.pow(clamp(base/s.scale,.28,1.35),k);
    }
    const scale=base*Math.pow(areaScale/base,mix)/state.zoom;
    const aspect=W/H;
    camera.left=-scale*aspect*(cx+state.x);camera.right=camera.left+scale*aspect;
    camera.top=scale*(cy+state.y);camera.bottom=camera.top-scale;
    const distance=230+mix*90;
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,center+Math.sin(pitch)*distance,depth+Math.cos(yaw)*Math.cos(pitch)*distance);
    camera.lookAt(0,center,depth);camera.updateProjectionMatrix();
    if(locality)placePins(mobile);
    if(id==='GM'){
      if(focusStairs)stairSection().visible=true;
      else if(detailModels.stair)detailModels.stair.visible=false;
      detailModels.GM.visible=!focusStairs;
      const focus=document.getElementById('inspectStairs');
      if(focus){
        focus.setAttribute('aria-pressed',!!target.focus);
        focus.textContent=target.focus?'Both levels':'Rear stairs';
      }
    }
    if(invite){
      const offer=home&&!expanded&&farRequested&&!journey&&zoom<.75&&gap<.1;
      invite.classList.toggle('shown',offer);
      if(offer){
        const bottom=cy*H+(center+4+Math.sin(pitch)*78)*H/scale;
        invite.style.left=cx*W+'px';
        invite.style.top=Math.min(bottom+12,H-(mobile?125:H<570?104:Math.max(132,H*.116+50)))+'px';
      }
    }
    if(home&&!mobile&&hint&&!hint.classList.contains('seen')){
      const baseY=cy*H+(center+3.1+Math.sin(pitch)*78)*H/scale;
      hint.style.left=cx*W+'px';
      hint.style.top=Math.min(baseY+13,H-(mobile?106:Math.max(92,H*.116+16)))+'px';
    }
    if(stairLink&&!stairLink.hidden){
      camera.updateMatrixWorld();
      const point=(id==='M'?new T.Vector3(8,-.4,-24.9):new T.Vector3(8,2.1,-27.94)).project(camera);
      const x=(1+point.x)*W/2,y=(1-point.y)*H/2;
      const top=mobile&&!expanded?mobileTop+42:expanded?68:Math.min(185,H*.17);
      const visible=y>top&&y<H-80&&x>(mobile||expanded?48:W*.36)&&x<W*.84;
      stairLink.style.visibility=visible?'visible':'hidden';
      const radius=stairLink.offsetWidth/2;
      const anchor=clamp(x,radius+8,W-radius-(mobile&&!expanded?W*.16:10));
      stairLink.style.left=anchor+'px';stairLink.style.top=y+'px';
      stairLink.style.setProperty('--anchor',(x-anchor)+'px');
    }
    if(split&&!mobile){
      camera.updateMatrixWorld();
      const margin=34+objWidth*H/(scale*2);
      const right=cx*W+margin;
      const tags=document.getElementById('tags');
      tags.style.visibility=zoom>1.18||state.pitch>.75||right>W*.85?'hidden':'visible';
      Array.from(tags.children).forEach((button,i)=>{
        const pos=new T.Vector3(0,levels[i].position.y+heights[i]/2,0).project(camera);
        button.style.left=(right+state.x*W)+'px';button.style.top=((1-pos.y)*H*.5)+'px';
      });
    }
    if(dirty||Math.abs(gap-target.gap)>.0001){
      key.position.set(-53,center+109,74);key.target.position.set(0,center,0);
      renderer.shadowMap.needsUpdate=true;dirty=false;
    }
    renderer.render(scene,camera);
    rendered=true;
    if(animating)requestAnimationFrame(draw);else previous=0;
  }
  function redraw(shadows=false){
    if(shadows)dirty=true;
    if(!animating){animating=true;requestAnimationFrame(draw)}
  }
  function size(){
    W=view.clientWidth;H=view.clientHeight;
    // Bound the framebuffer on high-DPR phones and large monitors.
    const compact=W<760||W/H<.81;
    const limit=compact?1350000:3600000;
    const ratio=Math.max(.75,Math.min(compact?1.8:2,Math.max(devicePixelRatio,W<1800?1.5:1),Math.sqrt(limit/(W*H))));
    if(Math.abs(renderer.getPixelRatio()-ratio)>.01)renderer.setPixelRatio(ratio);
    renderer.setSize(W,H,false);redraw(true);
  }
  function highlight(code){
    if(code===hovered)return;
    hovered=code;
    picks.forEach(mesh=>{
      const active=code===mesh.userData.id;
      mesh.material.opacity=active?.29:0;mesh.children[0].visible=active;
    });
    redraw();
  }
  function reset(snap=false){
    finishReveal();journey=null;farRequested=false;
    Object.assign(target,{yaw:id==='M'?-.52:id?.71:split?.43:.145,pitch:id==='M'?1.16:id?.92:split?.32:.225,zoom:1,x:0,y:0,focus:0,gap:split?10:0});
    if(id==='GM')Object.assign(target,{yaw:.56,pitch:.68});
    if(locality)Object.assign(target,{yaw:-.74,pitch:.98,context:1});
    else target.context=0;
    if(snap)Object.assign(state,target);
    redraw(true);
  }
  function select(code,separate,plan,enlarge,area=false){
    const change=code!==id, resetView=change||split!==separate||flat!==plan||area!==locality;
    const moving=area!==locality;
    const from={...state};
    const atPlaza=!id&&!split&&!flat&&!locality;
    if(atPlaza&&resetView&&!journey)plazaPose=pose(target);
    const reveal=rendered&&code&&!id&&!flat&&!plan&&!area&&!locality&&!journey&&!reduced.matches&&!document.hidden
      ?captureLevel(code):null;
    if(area)cancelTour();
    const fromDrawing=flat||!!id;
    if(code||separate||plan)showcase=false;
    locality=area;
    if(locality)prepareArea();
    id=code;split=separate;flat=plan;expanded=enlarge;
    building.visible=!id;interior.visible=!!id;
    if(id){
      const selected=space(id);
      interior.children.forEach(g=>g.visible=g===selected);
    }
    highlight(null);
    if(resetView){
      if(moving&&!id&&!flat){
        reset();
        if(locality){
          if(fromDrawing){
            Object.assign(from,{...target,context:0,yaw:.145,pitch:.225},plazaPose||{});
            if(!reduced.matches)canvas.animate([{opacity:0},{opacity:1}],{duration:220});
          }
          const approach=nearestYaw(target.yaw,from.yaw);
          target.yaw=from.yaw+clamp(approach-from.yaw,-.89,.89);
        }else if(!split&&plazaPose)Object.assign(target,plazaPose);
        travel(from);
      }else reset(change||moving);
      if(reveal){
        // Match the original heading, taking the shortest route to the detail angle.
        const yaw=nearestYaw(from.yaw,target.yaw);
        const start={...target,yaw:target.yaw+clamp(yaw-target.yaw,-1.25,1.25),pitch:from.pitch};
        journey={from:start,start:performance.now(),duration:730,level:reveal,progress:0};
      }else if(change&&rendered&&!flat&&!locality&&!reduced.matches){
        state.zoom=.93;
        state.pitch=Math.max(.05,target.pitch-.07);
      }
    }else redraw(true);
  }
  function inspectStairs(){
    if(id!=='GM')return;
    finishReveal();
    if(target.focus){reset();return}
    Object.assign(target,{yaw:.25,pitch:.31,zoom:1,x:0,y:0,focus:1});
    Object.assign(state,target,{zoom:reduced.matches?1:.94});
    redraw(true);
  }
  function theme(dark){
    for(const {m,day,evening} of glassMaterials)m.map=dark?evening:day;
    key.color.setHex(dark?0xffdcac:0xfff6ea);key.intensity=dark?.87:2.02;
    wash.opacity=dark?.88:0;
    sky.color.setHex(dark?0x91adce:0xfffeff);sky.intensity=dark?.94:1.83;
    glow.color.setHex(dark?0xffdd84:0xffe4ae);redraw();
  }
  function zoomBy(factor,x=originX*W,y=originY*H,dx=0,dy=0){
    // Scale about the previous two-finger midpoint, then translate by
    // its movement. Both fingers contribute equally, in any event order.
    steer();
    const old=target.zoom;
    target.zoom=clamp(old*factor,.65,3.2);
    if(target.zoom>.76)farRequested=false;
    else if(factor<1&&target.zoom<=.73&&!locality&&!id&&!split&&!flat)farRequested=true;
    const k=target.zoom/old-1;
    const scaleBack=pinchStart?1:factor<1&&target.zoom<1?target.zoom/old:1;
    target.x=clamp((target.x+(target.x+originX-x/W)*k)*scaleBack+dx/W,-.56,.56);
    target.y=clamp((target.y+(target.y+originY-y/H)*k)*scaleBack+dy/H,-.62,.62);
    redraw();
  }
  const ray=new T.Raycaster(), pointer=new T.Vector2();
  const plazaBounds=new T.Box3(new T.Vector3(-15,0,-30),new T.Vector3(16.5,bottom[7]+heights[7]+5,30));
  function pick(e){
    if(id||flat)return null;
    pointer.set(e.clientX/W*2-1,1-e.clientY/H*2);
    ray.setFromCamera(pointer,camera);
    if(locality)return ray.ray.intersectsBox(plazaBounds)?'plaza':null;
    const hit=ray.intersectObjects(picks.filter(m=>m.parent.visible),false)[0];
    return hit?hit.object.userData.id:null;
  }
  const pointers=new Map();
  let pressedFloor=null,lastX,lastY,dragged=false,pan=false,afterPinch=false,pinchStart=null;
  function pair(){
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  canvas.addEventListener('pointerdown',e=>{
    // Preserve the hit from the rendered frame before the preview closes.
    if(pointers.size>=2)return;
    afterPinch=false;
    pressedFloor=pointers.size?null:pick(e);
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    dragged=pointers.size>1;pan=e.shiftKey||e.button===2;
    lastX=e.clientX;lastY=e.clientY;
    if(dragged){
      steer();
      pinchStart={...pair(),pose:pose(target)};
    }
    canvas.style.cursor='grabbing';onHover(null);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)){
      if(e.pointerType==='mouse'){
        const code=pick(e);canvas.style.cursor=code?'pointer':'grab';onHover(locality?null:code,e);
      }
      return;
    }
    const x=e.clientX,y=e.clientY,dx=x-lastX,dy=y-lastY;
    const touch=e.pointerType==='touch';
    if((!dragged||afterPinch)&&Math.hypot(dx,dy)<(touch?8:4))return;
    steer();dragged=true;afterPinch=false;
    const prev=pinchStart;
    pointers.set(e.pointerId,{x,y});
    if(prev){
      // Use a fixed baseline so event order cannot accumulate drift at a zoom limit.
      const next=pair();
      Object.assign(target,prev.pose);
      zoomBy(next.span/prev.span,prev.x,prev.y,next.x-prev.x,next.y-prev.y);
    }else if(pan){
      zoomBy(1,x,y,dx,dy);
    }else{
      const rate=touch?clamp(2.4/W,.0038,.0068)/Math.sqrt(Math.max(1,target.zoom)):.009;
      target.yaw-=dx*rate;
      target.pitch=clamp(target.pitch+dy*(touch?rate*.73:.006),.015,1.55);
    }
    lastX=x;lastY=y;redraw();
  });
  function up(e){
    if(!pointers.delete(e.pointerId))return;
    pinchStart=null;
    canvas.style.cursor='grab';
    if(pointers.size){afterPinch=true;pressedFloor=null;const remain=[...pointers.values()][0];lastX=remain.x;lastY=remain.y;return}
    if(!dragged&&e.type==='pointerup'&&e.button===0&&Math.hypot(e.clientX-lastX,e.clientY-lastY)<9){
      if(pressedFloor)onPick(pressedFloor==='plaza'?null:pressedFloor);
    }
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,up));
  canvas.addEventListener('pointerleave',()=>onHover(null));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();onHover(null);zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-150,150)*.00165),e.clientX,e.clientY);
  },{passive:false});
  function rotate(dx,dy){steer();target.yaw+=dx;target.pitch=clamp(target.pitch+dy,.015,1.55);redraw()}
  const measure=new ResizeObserver(size);
  measure.observe(view);
  const main=document.querySelector('main');
  if(main)measure.observe(main);
  size();
  // Capture a consistent cutaway for the listing, regardless of zoom or viewing angle.
  function floorImage(){
    if(!id)return null;
    const snapshot=document.createElement('canvas');
    snapshot.width=1240;snapshot.height=1130;
    const cam=new T.OrthographicCamera(-35.65,35.65,32.5,-32.5,1,500);
    cam.position.set(69,134,82);cam.lookAt(0,1.6,0);
    const size=renderer.getSize(new T.Vector2()),pixelRatio=renderer.getPixelRatio();
    const dark=wash.opacity>0;
    try{
      if(dark)theme(false);
      key.position.set(-53,110.7,74);key.target.position.set(0,1.7,0);
      renderer.setDrawingBufferSize(snapshot.width,snapshot.height,1);
      renderer.shadowMap.needsUpdate=true;
      renderer.render(scene,cam);
      snapshot.getContext('2d').drawImage(canvas,0,0);
      return snapshot;
    }finally{
      renderer.setDrawingBufferSize(size.x,size.y,pixelRatio);
      if(dark)theme(true);
      redraw(true);
    }
  }
  return {select,theme,welcome,cancelTour,inspectStairs,highlight,zoomBy,reset:()=>reset(),rotate,floorImage};
};
