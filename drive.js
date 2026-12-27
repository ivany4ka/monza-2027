'use strict';
// Analytic strip lighting for browsers that rasterise WebGL on the CPU.
function useCompactLighting(car,T){
  const pool=new Map();
  car.traverse(o=>{
    if(!o.isMesh||o.material.isMeshBasicMaterial)return;
    const m=o.material;
    if(!pool.has(m)){
      const custom=new T.ShaderMaterial({
        uniforms:{tint:{value:m.color},rough:{value:m.roughness},decal:{value:m.map}},
        defines:m.map?{PRINTED:1}:{},
        side:m.side,transparent:m.transparent,polygonOffset:m.polygonOffset,
        polygonOffsetFactor:-2,polygonOffsetUnits:-2,
        vertexShader:`
          varying vec2 coord;
          varying vec3 n,pos;
          void main(){
            pos=(modelMatrix*vec4(position,1.)).xyz;
            n=mat3(modelMatrix)*normal;
            coord=uv;
            gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
          }`,
        fragmentShader:`
          varying vec2 coord;
          varying vec3 n,pos;
          uniform float rough;
          uniform vec3 tint;
          uniform sampler2D decal;
          void main(){
            vec3 color=tint;
            #ifdef PRINTED
              vec4 texel=texture2D(decal,coord);
              if(texel.a<.32)discard;
              color*=texel.rgb;
            #endif
            vec3 v=normalize(cameraPosition-pos);
            vec3 N=normalize(n);
            if(dot(N,v)<0.)N=-N;
            float fres=1.-abs(dot(N,v));
            vec3 r=reflect(-v,N);
            float light=.34+max(0.,dot(N,vec3(-.45,.78,.31)))*.84+.13*N.y;
            float rim=1.-abs(r.y-.23);
            float shine=pow(max(0.,rim),27.)*.23+smoothstep(.88,.995,r.y)*.48;
            shine+=pow(max(0.,dot(r,vec3(-.72,.45,-.53))),30.)*.94;
            shine+=pow(max(0.,dot(r,vec3(.86,.43,.28))),80.)*.63;
            shine*=pow(1.-rough,3.);
            shine+=pow(max(0.,1.-abs(r.z-.61)),46.)*.14*(1.-rough);
            vec3 rgb=color*light+vec3(shine)*(.26+fres)+.14*pow(fres,4.);
            rgb*=.52+.48*smoothstep(.04,.31,pos.y);
            gl_FragColor=vec4(sqrt(rgb),1.);
          }`
      });
      pool.set(m,custom);
    }
    o.material=pool.get(m);
    if(m.map)o.onBeforeRender=()=>{o.material.uniforms.decal.value=m.map};
  });
}
function createDrive(canvas,viewer){
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setClearColor(0x080a0e);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.04,140);
  scene.fog=new T.FogExp2(0x15161a,.032);
  let lowPower=false;
  try{
    const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
    lowPower=e&&/SwiftShader|llvmpipe/i.test(gl.getParameter(e.UNMASKED_RENDERER_WEBGL));
  }catch{}
  let {car,wheels,livery}=makeCar(T,lowPower), wheelRadius=.357;
  scene.add(car);
  // Long overhead softboxes and narrow highlights reflected in the clear coat.
  if(!lowPower){
  const env=new T.Scene(),pm=new T.PMREMGenerator(renderer);
  env.background=new T.Color(0x292a30);
  function panel(x,y,z,w,h,brightness,color=0xffffff){
    const glow=new T.MeshBasicMaterial({side:T.DoubleSide});
    glow.color.set(color).multiplyScalar(brightness);
    const m=new T.Mesh(new T.PlaneGeometry(w,h),glow);
    m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);
  }
  panel(0,6,0,11,1.8,5);panel(-5,3,-4,10,1.3,9);panel(1,1.3,7,9,.5,4);
  panel(-7,1,1,4,1.9,5);panel(4,3,4,2,4,6);panel(2,-.25,-7,11,.4,4,0xff1524);
  panel(8,1,0,7,.38,6);panel(1,4,-6,9,1,5,0xd5e7ff);
  scene.environment=pm.fromScene(env,.025,.1,30).texture;
  pm.dispose();env.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
  }else{
    useCompactLighting(car,T);
  }
  scene.add(new T.HemisphereLight(0xfafaff,0x434752,.62));
  function light(col,x,y,z,intensity){
    const lamp=new T.DirectionalLight(col,intensity);lamp.position.set(x,y,z);scene.add(lamp);
  }
  light(0xfffaf7,-4,7,1,2.1);light(0xccddff,1,2,-5,2.3);light(0xff3237,3,.4,2,.81);
  // A continuous strip of asphalt and guardrails. Distance is shared by the road, fence,
  // position markers and tyre rotation, so reversing or accelerating stays in sync.
  const clock={value:0},exposure={value:0},backdrop={value:0};
  const vertex='varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
  function surface(width,length,y,z,vertical,frag){
    const m=new T.ShaderMaterial({
      uniforms:{distanceM:clock,blur:exposure,studio:backdrop},side:T.DoubleSide,
      vertexShader:vertex,fragmentShader:`
      varying vec3 world;
      uniform float distanceM,blur,studio;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      float line(float d,float w){return 1.-smoothstep(w,w+fwidth(d)*1.1+.002,abs(d));}
      float periodic(float x,float stepSize){return abs(mod(x+.5*stepSize,stepSize)-.5*stepSize);}
      void main(){
        float x=world.x-distanceM;
        float z=abs(world.z);
        float y=world.y;
        float depth=length(world-cameraPosition);
        vec3 col=vec3(.034,.038,.047);
        ${frag}
        col=mix(col,vec3(.041,.045,.055),smoothstep(8.,63.,depth));
        gl_FragColor=vec4(col,1.);
      }`
    });
    const o=new T.Mesh(new T.PlaneGeometry(width,length),m);
    o.position.set(0,y,z);if(!vertical)o.rotation.x=-Math.PI*.5;scene.add(o);return o;
  }
  surface(220,48,0,0,false,`
    vec2 uv=vec2(x/(1.+blur*10.),world.z);
    float n=noise(uv*155.)*.65+noise(uv*49.)*.35;
    float textureFade=1.-smoothstep(5.,29.,depth);
    float striation=noise(vec2(uv.x*1.35,uv.y*57.));
    float brightness=.111+(n-.5)*.167*textureFade+.032*striation+.063*exp(-abs(z-2.)*.41);
    brightness*=.91+.1*noise(vec2(x*.08,z*1.2));
    col=brightness*vec3(.94,.965,1.);
    col*=1.-line(z-.85,.19)*.17;
    col+=.053*line(periodic(x,12.),.02);
    float b=periodic(x,15.);
    float grid=max(line(b-1.42,.045)*line(z-2.37,1.), line(z-3.36,.042)*step(b,1.45));
    col=mix(col,vec3(.64),grid*.57*(1.-studio));
    col=mix(col,vec3(.88),line(z-4.1,.07));
    if(z>4.22&&z<5.12)col=mix(vec3(.71,.03,.05),vec3(.7),smoothstep(.46,.51,fract(x*.39)));
    col*=1.-.61*smoothstep(4.35,7.,z);
    col.r+=.21*exp(-abs(z-5.8)*1.2);
    col+=vec3(.135,.138,.152)*exp(-abs(z-2.6)*1.14)*striation;
    vec2 cent=vec2((world.x+.14)*.37,world.z*.97);
    float ao=1.-smoothstep(.23,1.25,length(cent));
    vec2 tyre=vec2((abs(world.x)-1.77)*1.75,(z-.8)*2.8);
    ao=max(ao,1.-smoothstep(.08,1.21,length(tyre)));
    col*=1.-ao*.97;
    col+=vec3(.3,.006,.003)*exp(-length(vec2((world.x-2.4)*1.6,z*4.))*1.6)*striation;
    col*=1.-.71*smoothstep(2.6,13.,length(world.xz));
  `);
  const walls=[];
  for(const s of [-1,1])walls.push(surface(210,24,12,6.65*s,true,`
    float bar=periodic(x,5.);
    float light=periodic(x,11.);
    float crowd=noise(vec2(x*.155,y)*13.);
    col+=vec3(.032,.032,.038)*(1.+sin(y*35.)*.5);
    col+=.035*line(bar,.065);
    col+=.018*line(periodic(y,.255),.009);
    col+=.011*line(periodic(x,.19),.008);
    if(y<1.){
      col=vec3(.13,.135,.15)*(.76+.15*sin(y*38.));
      col+=.2*line(y-.97,.026);
    }
    if(y>1.3&&y<4.2)col+=crowd*crowd*vec3(.16,.131,.132);
    col*=1.-.94*smoothstep(1.5,6.,y);
    float band=abs(y-.696);
    col+=vec3(.88,.015,.013)*(exp(-band*9.)*.65+line(band,.056)+line(y-.535,.013)*.6);
    col+=vec3(.42,.055,.05)*exp(-abs(y-2.58)*15.)*(.25+.75*line(bar,1.4));
    col+=vec3(.87,.86,.88)*line(light,2.1)*line(y-4.26,.045);
    col+=vec3(.23,.235,.25)*line(light,3.5)*line(y-4.03,.024);
    col+=vec3(.29,.009,.001)*exp(-abs(y-1.6)*17.)*(.25+.75*line(light,2.2));
    col+=vec3(.38,.41,.45)*exp(-abs(y-4.26)*1.6-light*.35);
    col=mix(col,vec3(.029,.031,.034),smoothstep(4.3,7.,y));
  `));
  // [scroll, azimuth, elevation, framing distance, horizontal shift, camera roll, focal x, focal y]
  const shots=[
    [0,-.63,.081,6.75,.0,0,-.18,.52],
    [.15,-.76,.12,5.35,0,-.03,-.39,.45],
    [.29,-1.34,.138,4.88,.0,-.08,-.32,.37],
    [.43,-1.85,.426,5.7,.0,.06,-.07,.32],
    [.65,-2.235,.71,7.23,.177,.04,-.23,.4],
    [.86,-2.25,.592,9.91,.182,0,-.23,.34],
    [1.12,-2.26,.525,9.87,.182,0,-.23,.34],
    [1.275,-2.3,.74,7.2,.171,.035,-.23,.32],
    [1.5,-2.59,1.503,6.83,0,.052,-.09,.24],
    [1.735,-2.818,.59,7.35,-.146,-.046,-.2,.445],
    [1.91,-2.794,.237,11.02,-.217,0,-.235,.405],
    [2.12,-2.77,.187,11.02,-.217,0,-.235,.398],
    [2.27,-3.04,.186,7.35,-.164,-.04,-.12,.43],
    [2.415,-3.635,.32,4.9,0,-.073,.28,.48],
    [2.55,-4.58,.22,4.74,0,0,.74,.41],
    [2.72,-4.936,.353,5.58,.158,.016,.3,.44],
    [2.92,-5.168,.418,9.21,.224,0,-.08,.38],
    [3,-5.21,.408,9.26,.224,0,-.08,.38]
  ];
  const curve=new T.CatmullRomCurve3(shots.map(row=>new T.Vector3(row[1],row[2],row[3])),false,'catmullrom',.36);
  function compose(p){
    let i=0;
    while(i<shots.length-2&&p>shots[i+1][0])i++;
    const a=shots[i],b=shots[i+1],f=clamp((p-a[0])/(b[0]-a[0]));
    const out=curve.getPoint((i+f)/(shots.length-1));
    const at=k=>T.MathUtils.lerp(a[k],b[k],smooth(f));
    return [out.x,out.y,out.z,at(4),at(5),at(6),at(7)];
  }
  let target=0,current=0,v=0,ticking=0,visible=false,last=0,motion=0,active=false;
  let az=-.53,el=.25,pointer=null,w=1,h=1,mobile=false,paintID=-1;
  // Keep the procedural car interactive while the detailed asset streams in.
  if(location.protocol!=='file:' && typeof loadF27==='function'){
    loadF27(T).then(model=>{
      if(renderer.getContext().isContextLost())return;
      model.livery(Math.max(0,paintID));
      if(lowPower)useCompactLighting(model.car,T);
      scene.remove(car);
      const resources=new Set();
      car.traverse(o=>{
        if(!o.isMesh)return;
        resources.add(o.geometry);
        resources.add(o.material);
        const tex=o.material.map||o.material.uniforms?.decal?.value;
        if(tex)resources.add(tex);
      });
      resources.forEach(r=>r.dispose());
      ({car,wheels,livery,radius:wheelRadius}=model);
      scene.add(car);
      viewer.querySelector('.views').hidden=false;
      queue();
    }).catch(err=>console.warn('Using procedural car',err));
  }
  // [azimuth, elevation, focus x/y/z, minimum distance, width fit]
  const views={
    all:[-.72,.37,-.21,.45,0,7.15,11.55],
    cockpit:[.86,.94,.04,.57,0,2.38,2.5],
    wheel:[-.44,.25,-1.74,.36,.845,1.9,1.65],
    rear:[2.26,.39,-.02,.45,0,7.15,11.55]
  };
  let shot='all';
  const presets=viewer.querySelectorAll('[data-shot]');
  function selectShot(key){
    shot=key;
    [az,el]=views[key];
    presets.forEach(b=>b.setAttribute('aria-pressed',b.dataset.shot===key));
    queue();
  }
  presets.forEach(b=>b.onclick=()=>selectShot(b.dataset.shot));
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;mobile=(w<=760&&h>520)||w/h<1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,Math.sqrt((lowPower?1070000:2200000)/(w*h)),1.8));
    renderer.setSize(w,h,false);camera.aspect=w/h;
    queue();
  }
  function queue(){if(!ticking&&visible)ticking=requestAnimationFrame(render)}
  function render(now){
    ticking=0;
    const dt=clamp((now-last)*.001,.001,.083);last=now;
    const stay=reduced.matches;
    const old=current;
    if(stay)current=Math.round(target);
    else if(lowPower)current=target;
    else current+= (target-current)*(1-Math.exp(-dt*13));
    if(Math.abs(target-current)<.00025)current=target;
    const step=current-old;
    v=T.MathUtils.lerp(v,Math.min(1,Math.abs(step)*32),.28);
    let [angle,tilt,dist,shift,roll,fx,fy]=compose(current);
    const ratio=w/h;
    let cy=.548,fz=0;
    if(active){
      const [,,x,y,z,min,fit]=views[shot];
      angle=shot==='wheel'?clamp(az,-1.2,1.2):az;
      tilt=shot==='cockpit'?Math.max(.63,el):el;
      dist=Math.max(min,fit/ratio);shift=roll=0;
      fx=x;fy=y;fz=z;cy=h<520?.455:.465;
    }else if(mobile){
      const chapter=Math.round(current);
      const panel=Math.max(0,Math.min(1,Math.abs(shift)*5));
      cy=T.MathUtils.lerp(.53,chapter===1?.242:chapter===2?.29:.24,panel);
      tilt-=.36*panel*Number(chapter===1);
      if(chapter===3)tilt-=.16*panel;
      dist*=Math.max(1,(1.02-.13*panel*Number(chapter===3))/ratio);
      shift=0;
    }else{
      const k=clamp(Math.abs(shift)*5);
      dist*=T.MathUtils.lerp(1,Math.max(.75,1.64/ratio),k*.97);
    }
    camera.setViewOffset(w,h,-shift*w,(.5-cy)*h,w,h);
    const moving=!stay&&!active&&visible;
    if(moving){
      if(lowPower)motion=current*36;
      else motion+=dt*(7+v*25)+Math.abs(step)*24;
    }
    clock.value=motion;
    exposure.value=moving?.56+v*.44:0;
    backdrop.value=active?1:0;
    wheels.forEach(wheel=>wheel.rotation.z=motion/wheelRadius);
    const wobble=moving?Math.sin(motion*2.7)*.003:0;
    car.position.y=wobble;
    const turn=moving?Math.sin(current*7.3)*.035+Math.sin(motion*.18)*.012:0;
    car.rotation.y=turn;
    car.position.z=moving?Math.sin(motion*.115)*.21:0;
    const side=car.position.z+fz;
    camera.position.set(fx+Math.sin(angle)*Math.cos(tilt)*dist,fy+Math.sin(tilt)*dist,side+Math.cos(angle)*Math.cos(tilt)*dist);
    camera.lookAt(fx,fy+wobble*.23,side);camera.rotateZ(roll);
    walls.forEach(wall=>wall.visible=wall.position.z*camera.position.z<0||Math.abs(camera.position.z)<5.5);
    renderer.render(scene,camera);
    if(moving&&!document.hidden&&!lowPower)queue();
  }
  function set(p,show){
    target=p;
    if(!visible||Math.abs(current-p)>.33)current=p;
    visible=show;
    queue();
  }
  function paint(id){if(id!==paintID){paintID=id;livery(id);queue()}}
  viewer.addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return;
    viewer.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  viewer.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId)return;
    az-=(e.clientX-pointer.x)/w*5.4;
    if(shot==='wheel')az=clamp(az,-1.2,1.2);
    el=clamp(el+(e.clientY-pointer.y)/h*3,shot==='cockpit'?.63:.04,1.49);
    pointer.x=e.clientX;pointer.y=e.clientY;queue();
  });
  viewer.addEventListener('lostpointercapture',()=>pointer=null);
  canvas.addEventListener('webglcontextlost',()=>{visible=false;onFallback()});
  document.addEventListener('visibilitychange',queue);
  resize();
  return {resize,set,livery:paint,
    inspect(on){active=on;selectShot('all')},
    rotate(d){az=shot==='wheel'?clamp(az+d,-1.2,1.2):az+d;queue()}
  };
}
