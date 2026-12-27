'use strict';
// Metres, Y up. The nose points down the negative X axis.
function makeCar(T,compact){
  const car=new T.Group(), wheels=[], vector=(...v)=>new T.Vector3(...v);
  function texture(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  const metal=(color,roughness,metalness=.2)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
  const body=metal(0xe20710,.235,.42), edge=metal(0xffcb14,.29,.28);
  const black=metal(0x101115,.315,.4),carbon=metal(0x202126,.42,.55), dark=metal(0x070709,.71,.22), silver=metal(0x8c9197,.3,.85), white=metal(0xfffbf3,.29);
  const visor=metal(0x161b22,.084,.89), gold=metal(0xdc9c37,.34,.8);
  const light=new T.MeshBasicMaterial({color:0xff1622}), red=metal(0xae0713,.29);
  function add(g,m,x=0,y=0,z=0,parent=car){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
  }
  function box(m,x,y,z,w,h,d,angle=0){const o=add(new T.BoxGeometry(w,h,d),m,x,y,z);o.rotation.z=angle;return o}
  function oval(m,x,y,z,w,h,d){const o=add(new T.SphereGeometry(1,32,18),m,x,y,z);o.scale.set(w,h,d);return o}
  function rod(m,a,b,r,r2=r,sides=12){
    const from=vector(...a),to=vector(...b),dir=to.clone().sub(from);
    const mesh=add(new T.CylinderGeometry(r2,r,dir.length(),sides),m);
    mesh.position.copy(from.lerp(to,.5));mesh.quaternion.setFromUnitVectors(vector(0,1,0),dir.normalize());return mesh;
  }
  function pipe(m,pts,r){
    return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>vector(...p))),Math.max(28,pts.length*5),r,10,false),m);
  }
  // Loft a continuous skin through cross-sections [x, centre height, vertical and horizontal radii, z].
  function loft(m,rings,exp=.72,steps=40){
    const v=[],idx=[],uv=[],pow=n=>Math.sign(n)*Math.abs(n)**exp;
    const curves=[0,1,2,3,4].map(k=>rings.map(row=>row[k]||0));
    const N=(rings.length-1)*4;
    if(compact)steps=Math.ceil(steps*.55);
    for(let i=0;i<=N;i++){
      const n=Math.min(rings.length-2,Math.floor(i/4)),t=i/4-n;
      const [x,y,a,b,z]=curves.map(p=>{
        const l=p[n],r=p[n+1],m0=(r-(p[n-1]??l))*.43,m1=((p[n+2]??r)-l)*.43;
        return l+(m0+((3*(r-l)-2*m0-m1)+(2*(l-r)+m0+m1)*t)*t)*t;
      });
      for(let j=0;j<steps;j++){
        const f=j/steps*Math.PI*2;
        v.push(x,y+pow(Math.cos(f))*a,z+pow(Math.sin(f))*b);uv.push(i/N,j/steps);
        if(i){const c=i*steps+j,d=i*steps+(j+1)%steps;idx.push(c-steps,d-steps,c,c,d-steps,d)}
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    return add(g,m);
  }
  function endplate(m,points,z,depth=.014){
    const g=new T.Shape(points.map(p=>new T.Vector2(...p)));
    add(new T.ExtrudeGeometry(g,{depth,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),m,0,0,z-depth/2);
  }
  // Floor, monocoque, nose, airbox and engine cowling
  loft(dark,[[-1.28,.074,.008,.38],[-1.08,.067,.026,.715],[.15,.066,.029,.78],[1.34,.075,.025,.755],[1.63,.081,.017,.49],[1.95,.112,.006,.42]],.3);
  loft(body,[[-2.8,.136,.004,.044],[-2.73,.154,.052,.086],[-2.46,.209,.081,.099],[-1.86,.332,.125,.139],[-1.26,.421,.15,.186],[-.90,.416,.186,.234],[-.49,.37,.242,.305],[-.02,.36,.25,.325],[.53,.363,.241,.328],[1.38,.276,.15,.25],[2.12,.265,.074,.139]],.64);
  loft(black,[[-2.72,.116,.01,.067],[-2.36,.157,.022,.09],[-1.68,.22,.022,.137],[-1.1,.222,.034,.22],[-.6,.128,.03,.25]],.54);
  loft(body,[[.13,.53,.012,.22],[.21,.666,.203,.228],[.29,.732,.206,.214],[.42,.727,.212,.208],[.62,.65,.208,.218],[1.14,.522,.142,.222],[1.65,.429,.083,.192],[1.93,.386,.034,.142]],.94);
  endplate(body,[[.35,.86],[.36,.929],[.58,.9],[1.65,.55],[1.853,.522],[1.865,.401],[.6,.63]],0,.055);
  oval(black,.246,.829,0,.074,.107,.116).rotation.z=-.42;
  oval(dark,.218,.837,0,.053,.085,.092).rotation.z=-.45;
  rod(black,[.35,.917,0],[.35,1.001,0],.024);
  box(black,.35,1,0,.085,.041,.262);
  box(edge,.36,1.021,0,.07,.009,.246);
  oval(black,-.167,.584,0,.411,.059,.239);
  oval(dark,-.129,.598,0,.334,.064,.207);
  // Helmet, visor and halo
  oval(white,-.066,.687,0,.132,.146,.119);
  oval(red,-.066,.714,0,.135,.119,.122);
  oval(visor,-.112,.703,0,.105,.061,.126);
  oval(white,-.086,.764,0,.111,.011,.113);
  box(red,-.202,.668,0,.033,.031,.128);
  rod(black,[-.62,.57,0],[-.49,.78,0],.025,.018);
  pipe(black,[[.19,.636,.245],[.037,.722,.253],[-.265,.785,.219],[-.454,.795,.142],[-.525,.795,0],[-.454,.795,-.142],[-.265,.785,-.219],[.037,.722,-.253],[.19,.636,-.245]],.028);
  rod(black,[-1.18,.54,0],[-1.115,.715,0],.005,.002);
  rod(black,[-1.34,.555,0],[-1.33,.635,0],.004,.003);
  for(const s of [-1,1]){
    const z=(v)=>v*s;
    // Sculpted undercut sidepods
    loft(body,[[-.48,.438,.019,.073,z(.36)],[-.403,.409,.116,.197,z(.429)],[-.241,.338,.199,.241,z(.463)],[.08,.321,.209,.254,z(.486)],[.44,.304,.194,.23,z(.47)],[.95,.247,.131,.189,z(.39)],[1.29,.238,.078,.152,z(.305)],[1.69,.258,.049,.097,z(.217)]],.82);
    oval(black,-.42,.438,z(.451),.077,.091,.187).rotation.y=-s*.28;
    oval(dark,-.44,.444,z(.451),.069,.075,.168).rotation.y=-s*.28;
    loft(body,[[-.505,.515,.008,.102,z(.395)],[-.35,.522,.035,.206,z(.435)],[.05,.51,.039,.205,z(.465)],[.6,.448,.041,.141,z(.375)],[1.58,.335,.04,.109,z(.257)]],.7);
    for(let k=0;k<8;k++)box(black,.654+k*.066,.445-k*.014,z(.352-k*.01),.026,.017,.133,-.22).rotation.y=s*.14;
    pipe(black,[[-.21,.114,z(.753)],[.12,.079,z(.777)],[.87,.087,z(.775)],[1.17,.102,z(.734)],[1.34,.161,z(.689)]],.013);
    for(let j=0;j<4;j++)endplate(carbon,[[-1.18+j*.044,.076],[-1.05+j*.044,.212],[-1+j*.044,.214],[-.8+j*.044,.077]],z(.505+j*.073));
    // Mirrors, wishbones and pushrods
    rod(black,[-.49,.537,z(.26)],[-.45,.627,z(.473)],.011);
    rod(body,[-.41,.481,z(.584)],[-.45,.638,z(.515)],.008);
    box(body,-.45,.643,z(.505),.075,.066,.154);
    box(visor,-.41,.644,z(.505),.004,.05,.13);
    for(const x of [-1.745,1.79]){
      const near=x<0;
      for(const h of [.22,.412]){
        for(const sign of [-1,1]){
          const attachX=x+(sign<0?-.25:near?.44:.18);
          const attachY=near?Math.min(h+.052,sign<0?.359:.467):Math.min(h+.03,sign<0?.367:.296);
          const a=[attachX,attachY,z(near?.064:.078)],b=[x+sign*.055,h,z(.826)];
          const arm=rod(carbon,a,b,.023,.013);
          arm.scale.x=1.6;
        }
      }
      rod(black,[x+.15,near?.435:.316,z(.071)],[x-.025,.22,z(.78)],.022,.013);
      rod(silver,[x-.19,.322,z(.082)],[x-.1,.327,z(.75)],.011);
      rod(black,[x,.353,z(.477)],[x,.353,z(.9)],.041);
    }
    pipe(black,[[-1.48,.478,z(.733)],[-1.59,.66,z(.73)],[-1.748,.719,z(.732)],[-1.86,.707,z(.735)]],.012);
    // Endplates and rear wing pylons
    endplate(black,[[-2.856,.05],[-2.867,.139],[-2.63,.161],[-2.449,.29],[-2.339,.297],[-2.303,.091],[-2.409,.049]],z(.981));
    endplate(body,[[1.98,.518],[2.322,.524],[2.366,.915],[2.325,.937],[2.007,.878],[1.93,.687]],z(.523));
    rod(black,[1.842,.31,z(.094)],[2.135,.725,z(.104)],.027);
    rod(black,[2.07,.343,z(.1)],[2.244,.693,z(.103)],.029);
    rod(black,[2.2,.27,z(.38)],[2.265,.54,z(.513)],.029);
    for(let j=0;j<4;j++)endplate(black,[[1.44,.057],[1.89,.187],[2.283,.204],[2.286,.081],[2.166,.053]],z(.071+j*.111));
  }
  // The layered carbon profiles sit on either side of the nose supports.
  for(const s of [-1,1]){
    box(black,-2.61,.145,s*.063,.142,.124,.022,-.12);
    pipe(carbon,[[-2.8,.132,s*.683],[-2.575,.199,s*.722],[-2.424,.284,s*.77]],.007);
    pipe(black,[[.28,.615,s*.208],[.526,.562,s*.286],[.95,.447,s*.265],[1.68,.353,s*.185]],.008);
    pipe(body,[[-.55,.557,s*.202],[-.275,.567,s*.297],[.18,.575,s*.25],[.425,.561,s*.22]],.016);
    rod(carbon,[2.23,.164,s*.149],[2.244,.436,s*.222],.013);
  }
  // Multi-element front and rear wings
  for(let i=0;i<4;i++){
    const x=-2.86+i*.114,y=.071+i*.042,w=.984-i*.013;
    loft(i===3?carbon:black,[[x,y,.006,w],[x+.059,y,.021,w],[x+.137,y+.017,.019,w],[x+.203,y+.046,.004,w]],.45,32);
    for(const s of [-1,1])box(carbon,x+.109,y+.018,s*.939,.16,.012,.025,.25);
  }
  for(const [x,y,d,w,a] of [[2.105,.722,.364,1.054,.218],[2.235,.87,.23,1.057,.384],[2.12,.454,.287,.967,.14],[2.175,.505,.187,1,.26]]){
    box(black,x,y,0,d,.046,w,a);
    rod(carbon,[x-d*.48,y-d*a*.49,-w*.49],[x-d*.48,y-d*a*.49,w*.49],.024);
  }
  box(black,2.218,.837,0,.161,.044,.027,.7);
  box(dark,2.18,.244,0,.265,.18,.155);
  box(light,2.316,.242,0,.015,.122,.079);
  rod(silver,[1.86,.38,0],[2.26,.388,0],.069,.071,30);
  rod(dark,[2.25,.388,0],[2.265,.388,0],.062,.062,30);
  // Tyre profile with rounded shoulders and machined wheel rims.
  const rubber=metal(0x151519,.66,.05);
  const tireMap=texture(512,512,(c,w,h)=>{
    c.translate(256,256);
    for(const [r,width,color] of [[229,8,'#ce1824'],[217,1.4,'#e83823'],[183,3,'#414145'],[177,1,'#737379']]){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#ff3030';c.font='bold italic 33px Arial';c.textAlign='center';
    for(const label of ['PIRELLI','P ZERO']){
      c.save();c.rotate(-(label.length-1)*.056);
      for(const ch of label){c.fillText(ch,0,-186);c.rotate(.112)}
      c.restore();c.rotate(Math.PI);
    }
  });
  const letters=new T.MeshStandardMaterial({map:tireMap,transparent:true,roughness:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  for(const x of [-1.745,1.79])for(const s of [-1,1]){
    const wheel=new T.Group(),w=x<0?.153:.191;
    const z=s*(.984-w);
    wheel.position.set(x,.354,z);wheels.push(wheel);car.add(wheel);
    const profile=[[.22,-w],[.267,-w-.005],[.315,-w],[.341,-w+.012],[.352,-w+.033],[.357,-w+.069],[.357,w-.069],[.352,w-.033],[.341,w-.012],[.315,w],[.267,w+.005],[.22,w]];
    const tire=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80);
    add(tire,rubber,0,0,0,wheel).rotation.x=Math.PI/2;
    const disc=(r,d,z,m)=>{const a=add(new T.CylinderGeometry(r,r,d,64),m,0,0,z,wheel);a.rotation.x=Math.PI*.5;return a};
    disc(.228,w*2-.026,0,black);
    disc(.205,.011,s*(w-.013),dark);
    for(let i=0;i<12;i++){
      let a=i*Math.PI/6;
      add(new T.BoxGeometry(.152,.028,.018),carbon,.132*Math.cos(a),.132*Math.sin(a),s*(w-.012),wheel).rotation.z=a+.13;
    }
    for(const [r,d,mat] of [[.228,.009,carbon],[.212,.004,silver],[.085,.009,black],[.061,.005,silver]]){
      add(new T.TorusGeometry(r,d,8,64),mat,0,0,s*w,wheel);
    }
    disc(.048,.051,s*(w+.006),black);
    disc(.029,.031,s*(w+.023),gold);
    disc(.019,.007,s*(w+.039),dark);
    add(new T.RingGeometry(.232,.328,80),letters,0,0,s*(w+.006),wheel).rotation.y=s<0?Math.PI:0;
  }
  // Condense the fixed meshes to one GPU draw call per material.
  function batch(group){
    const buckets=new Map();
    for(const o of group.children.filter(el=>el.isMesh)){
      o.updateMatrix();
      const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);
      if(!buckets.has(o.material))buckets.set(o.material,[]);
      buckets.get(o.material).push(g.attributes);
      group.remove(o);o.geometry.dispose();
    }
    for(const [m,attrs] of buckets){
      const g=new T.BufferGeometry();
      for(const key of ['position','normal','uv']){
        const arr=new Float32Array(attrs.reduce((sum,v)=>sum+v[key].array.length,0));
        let offset=0;
        for(const v of attrs){arr.set(v[key].array,offset);offset+=v[key].array.length}
        g.setAttribute(key,new T.BufferAttribute(arr,key==='uv'?2:3));
      }
      add(g,m,0,0,0,group);
    }
  }
  batch(car);wheels.forEach(batch);
  // Transfer printed graphics onto the curved body with ray intersections.
  const ray=new T.Ray(),paint=car.children.find(o=>o.material===body);
  // All projection rays are perpendicular to X. Only test faces in the corresponding slice.
  const positions=paint.geometry.attributes.position, bands=new Map();
  const slice=x=>Math.floor(x*50);
  for(let i=0;i<positions.count;i+=3){
    const triangle=[0,1,2].map(j=>vector().fromBufferAttribute(positions,i+j));
    const xs=triangle.map(v=>v.x);
    for(let n=slice(Math.min(...xs));n<=slice(Math.max(...xs));n++){
      if(!bands.has(n))bands.set(n,[]);
      bands.get(n).push(triangle);
    }
  }
  const hit=vector();
  function project(start,dir){
    ray.set(start,dir);
    let distance=Infinity;
    for(const face of bands.get(slice(start.x))||[]){
      if(ray.intersectTriangle(face[0],face[1],face[2],false,hit))distance=Math.min(distance,start.distanceTo(hit));
    }
    return isFinite(distance)?ray.at(distance,hit):null;
  }
  const mat=()=>new T.MeshStandardMaterial({side:T.DoubleSide,transparent:true,roughness:.32,alphaTest:.1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const side=mat(),fin=mat(),shield=mat(),nose=mat(),tail=mat(),sponsor=mat(),wing=mat(),hood=mat();
  function decal(m,x,y,z,w,h,facing){
    const top=facing===0,dir=top?vector(0,-1,0):vector(0,0,-facing);
    const geo=new T.PlaneGeometry(w,h,32,16);
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++){
      const u=a.getX(i),v=a.getY(i);
      const start=top?vector(x+v,1.3,z+u):vector(x+u*facing,y+v,1.3*facing);
      const p=project(start,dir);
      if(p){p.addScaledVector(dir,-.002);a.setXYZ(i,p.x,p.y,p.z)}
      else a.setXYZ(i,start.x,top?y:start.y,top?start.z:z*facing);
    }
    geo.computeVertexNormals();add(geo,m);
  }
  for(const s of [-1,1]){
    decal(side,.22,.33,.7,.39,.272,s);
    decal(sponsor,.652,.289,.7,.435,.091,s);
    decal(hood,-1.092,.47,.12,.485,.08,s);
    const win=add(new T.PlaneGeometry(.246,.108),wing,2.173,.795,s*.538);
    win.rotation.y=s<0?Math.PI:0;
    decal(shield,-.266,.408,.65,.122,.143,s);
    decal(fin,1.216,.535,.13,.245,.153,s);
  }
  decal(nose,-1.89,.441,0,.204,.854,0);
  add(new T.PlaneGeometry(.768,.128),tail,2.238,.899,0).rotation.set(0,Math.PI/2,0);
  car.traverse(o=>{if(o.material===tail){o.rotation.order='YXZ';o.rotation.x=-1.187}});
  function graphic(m,w,h,draw){
    m.map?.dispose();
    m.map=texture(w,h,(c,w,h)=>{c.textAlign='center';c.textBaseline='middle';draw(c,w,h)});
    m.needsUpdate=true;
  }
  function badge(c,kind,x,y,r){
    c.save();c.translate(x-r,y-r);c.scale(r/12,r/12);
    if(kind==='shell'){
      const path=new Path2D(marks.shell);
      c.fillStyle='#ffcf10';c.fill(new Path2D(marks.shell.split('zm')[0]+'z'));
      c.lineWidth=.85;c.strokeStyle='#fff';c.stroke(path);c.fillStyle='#e92102';c.fill(path);
    }else{
      c.beginPath();c.moveTo(1,1);c.lineTo(23,1);c.quadraticCurveTo(23,21,12,24);c.quadraticCurveTo(0,19,1,1);
      c.fillStyle='#ffdc19';c.fill();c.strokeStyle='#1a1305';c.lineWidth=1;c.stroke();
      c.translate(4.5,2);c.scale(.62,.705);c.fillStyle='#090906';c.fill(new Path2D(marks.ferrari));
    }
    c.restore();
  }
  let current=-1;
  function livery(id){
    if(id===current)return;current=id;
    const [name,code,,,,color,accent]=teams[id];
    body.color.set(color);edge.color.set(accent);
    const ink=[1,6,7,9].includes(id)?'#111':'#fff';
    graphic(side,512,320,(c,w,h)=>{
      if(!id)badge(c,'shell',w/2,h/2,144);
      else{
        c.fillStyle=ink;c.font='italic 900 79px Arial';c.fillText(name,w/2,146,470);
        c.fillStyle=accent;c.fillRect(46,195,425,20);
      }
    });
    graphic(shield,128,160,c=>{
      if(!id)badge(c,'horse',64,79,61);
      else{c.fillStyle=accent;c.fillRect(5,27,118,102);c.fillStyle='#111';c.font='bold 47px Arial';c.fillText(code,64,78,100)}
    });
    graphic(sponsor,512,128,c=>{
      c.fillStyle=ink;c.font='italic 900 79px Arial';c.fillText(id?powerName(id):'CEVA   Ray-Ban',256,65,498);
    });
    function powerName(i){return teams[i][2].toUpperCase()}
    graphic(hood,512,96,c=>{
      c.fillStyle=ink;c.font='bold 80px Arial';c.fillText(id?name:'Santander',256,48,494);
    });
    graphic(wing,256,128,c=>{
      c.fillStyle=ink;c.font='italic bold 60px Arial';c.fillText(id?code:'V-Power',128,63,246);
    });
    graphic(nose,256,640,c=>{
      c.fillStyle=ink;c.font='italic 900 212px Arial';c.fillText(id?code:'16',128,130,236);
      if(!id)badge(c,'shell',128,352,93);
      c.save();c.fillStyle=ink;c.translate(24,400);c.scale(8.7,9);c.fill(new Path2D(marks.f1));c.restore();
      if(!id)badge(c,'horse',128,583,45);
    });
    graphic(fin,256,180,c=>{c.fillStyle=ink;c.font='italic bold 163px Arial';c.fillText(id?code:'16',128,90,218)});
    graphic(tail,1024,180,c=>{c.fillStyle='white';c.font='bold 154px Arial';c.fillText(name.toUpperCase(),512,90,982)});
  }
  livery(0);
  return {car,wheels,livery};
}
