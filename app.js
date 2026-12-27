'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let lang=0;
try{lang=localStorage.getItem('monza-lang')==='en'?1:0}catch{}
const t=k=>words[k][lang];
let turn=0,team=0,localTime=false,chapter=0,view=false,drive=null;
const nav=$$('nav a'), links=$$('.space'), panels=[$('#poster'),...$$('.chapter')];
const audio=$('#audio');
const swatches=$('.swatches');
teams.forEach((v,i)=>{
  const b=document.createElement('button');
  b.style.setProperty('--color',v[5]);
  b.title=v[0]; b.setAttribute('aria-label',v[0]);
  b.onclick=()=>setTeam(i);
  swatches.append(b);
});
function setTeam(n){
  team=(n+teams.length)%teams.length;
  const [name,car,power,d1,d2]=teams[team];
  $('#team-name').textContent=name;
  $('#team-name').style.fontSize=name.length>8?'min(5.1vw, 4.5svh, 2.4em)':'';
  $('#view-name').textContent=name+' / '+car;
  $('#spec').innerHTML=[['car',car],['power',power],['drivers',d1+'<br>'+d2]].map(([k,v])=>'<div><dt>'+t(k)+'</dt><dd>'+v+'</dd></div>').join('');
  $$('.swatches button').forEach((b,i)=>b.setAttribute('aria-pressed',team===i));
  drive?.livery(team);
}
function setSector(n){
  turn=(n+3)%3;
  const s=sectors[turn];
  $('#corner').textContent=s[0];
  $('#sector-desc').textContent=s[lang+1];
  $$('[data-sector]').forEach((b,i)=>{b.setAttribute('aria-pressed',turn===i);b.setAttribute('aria-label',sectors[i][0])});
  const l=$('#line').getTotalLength(), pos=[0,.297,.639,1];
  $('#sector').style.strokeDasharray=(pos[turn+1]-pos[turn])*l+' '+l;
  $('#sector').style.strokeDashoffset=-pos[turn]*l;
}
$$('[data-sector]').forEach((b,i)=>b.onclick=()=>setSector(i));
$$('.arrows button').forEach(b=>{
  b.innerHTML=icon('right');
  b.onclick=()=>b.dataset.team?setTeam(team+Number(b.dataset.team)):setSector(turn+Number(b.dataset.turn));
});
function showTimes(local){
  localTime=local;
  $$('[data-zone]').forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(local)));
  const format=opt=>new Intl.DateTimeFormat(lang?'en-GB':'ru-RU',{timeZone:local?undefined:'Europe/Rome',...opt});
  const time=format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}), date=format({day:'2-digit',month:'short'});
  $('#sessions').innerHTML=sessions.map(s=>'<div><span>'+date.format(new Date(s[0]))+'</span><strong>'+s[lang+1]+'</strong><time datetime="'+s[0]+'">'+time.format(new Date(s[0]))+'</time></div>').join('');
}
$$('[data-zone]').forEach((b,i)=>b.onclick=()=>showTimes(!!i));
function tick(){
  const diff=Math.floor((Date.parse(sessions[4][0])-Date.now())/1000);
  const a=Math.max(0,diff);
  $('#until').textContent=t(diff>0?'until':diff>-7200?'live':'finished');
  $$('#timer b').forEach((el,i)=>el.textContent=String([Math.floor(a/86400),Math.floor(a/3600)%24,Math.floor(a/60)%60,a%60][i]).padStart(2,'0'));
}
function soundState(){
  $('#sound').setAttribute('aria-pressed',!audio.paused);
  $('#sound').title=t(audio.paused?'soundOn':'soundOff');
  $('#sound').setAttribute('aria-label',$('#sound').title);
}
audio.onpause=audio.onplay=soundState;
$('#sound').onclick=()=>{
  if(audio.paused){audio.volume=.55;audio.play().catch(soundState)}
  else audio.pause();
};
let resumeSound=false;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){resumeSound=!audio.paused;audio.pause()}
  else if(resumeSound)audio.play().catch(soundState);
});
function translate(){
  const code=lang?'en':'ru';
  document.documentElement.lang=code;
  document.title='MONZA 2027 — '+t('gp');
  $('#lang span').textContent=code.toUpperCase();
  $('#lang').setAttribute('aria-label',lang?'Language':'Язык');
  $('nav').setAttribute('aria-label',lang?'Navigation':'Навигация');
  $$('[data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===code));
  $$('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  $$('.arrows button').forEach((b,i)=>b.setAttribute('aria-label',t(i%2?'next':'prev')));
  $('#menu').setAttribute('aria-label',t('menu'));
  $$('#close-view,#close').forEach(b=>b.setAttribute('aria-label',t('close')));
  soundState();setTeam(team);setSector(turn);showTimes(localTime);tick();
}
const language=open=>{$('#languages').hidden=!open;$('#lang').setAttribute('aria-expanded',open)};
const menu=open=>{$('#header').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)};
$('#lang').onclick=()=>{menu(false);language($('#languages').hidden)};
$('#menu').onclick=()=>menu(!$('#header').classList.contains('open'));
$$('[data-l]').forEach((b,i)=>b.onclick=()=>{
  lang=i;
  try{localStorage.setItem('monza-lang',lang?'en':'ru')}catch{}
  translate();language(false);$('#lang').focus();
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#lang, #languages'))language(false);
  if(!e.target.closest('#menu'))menu(false);
});
function inspect(open){
  if(!drive)return;
  view=open;
  document.body.classList.toggle('inspecting',open);
  $('#viewer').hidden=!open;
  drive.inspect(open);
  if(open)$('#close-view').focus({preventScroll:true});else $('#orbit').focus({preventScroll:true});
  refresh();
}
$('#orbit').onclick=()=>inspect(true);
$('#close-view').onclick=()=>inspect(false);
document.addEventListener('keydown',e=>{
  if($('#dialog').open)return;
  if(e.key==='Escape'){menu(false);language(false);if(view)inspect(false);return}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const d=e.key==='ArrowRight'?1:-1;
    if(view)drive.rotate(d*.25);
    else if(chapter===1)setSector(turn+d);
    else if(chapter===2)setTeam(team+d);
  }
});
translate();setInterval(tick,1000);

// The browser owns scrolling. The four anchors also define the camera timeline.
let progress=0,lastPaint=-1,frame=0;
function refresh(){if(!frame)frame=requestAnimationFrame(paint)}
const opacity=(p,start,end)=>smooth((p-start)/(end-start));
function paint(){
  frame=0;
  let p=0;
  for(let i=1;i<links.length;i++)p+=clamp((scrollY-links[i-1].offsetTop)/links[i-1].offsetHeight);
  progress=p;
  chapter=Math.round(p);
  nav.forEach((a,i)=>i===chapter?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const alpha=(reduced.matches||document.body.classList.contains("no-webgl"))?panels.map((_,i)=>Number(i===chapter)):[
    Number(p<.079),
    opacity(p,.51,.77)*(1-opacity(p,1.19,1.43)),
    opacity(p,1.63,1.87)*(1-opacity(p,2.2,2.45)),
    opacity(p,2.64,2.91)
  ];
  panels.forEach((el,i)=>{
    const a=alpha[i];
    el.style.opacity=a; el.style.visibility=a>0?'visible':'hidden';
    el.inert=a<.38;
    if(i>0)el.querySelector('.copy').style.transform='translate3d(0,'+((1-a)*36*Math.sign(i-p))+'px,0)';
  });
  const a=alpha[chapter];
  $('#headline').style.opacity=reduced.matches?1:1-opacity(p,.008,.103);
  $('#headline').style.translate=reduced.matches?'none':'0 '+(-Math.min(p,.1)*55)+'vh';
  // The cut has its own short duration, so stopping a scroll cannot freeze on a black frame.
  if(drive && !reduced.matches && lastPaint>=0 && (p<.079)!==(lastPaint<.079)){
    $('#cut').animate([
      {opacity:0,backgroundPosition:'0% 50%'},
      {opacity:.85,backgroundPosition:'45% 50%',offset:.33},
      {opacity:0,backgroundPosition:'100% 50%'}
    ],{duration:380,easing:'ease-out'});
  }
  const next=$('.scroll');
  next.href=nav[Math.min(3,chapter+1)].hash;
  next.style.opacity=chapter===3?0:a;
  next.style.visibility=chapter===3||a<.2?'hidden':'visible';
  next.querySelector('span').hidden=chapter!==0;
  const shade=$('.shade');
  $('#world').classList.toggle('left',chapter===2);
  shade.style.opacity=chapter===0||view?0:a;
  $('#speed').style.opacity=view?0:smooth(1-a*3.6);
  $('#speed b').textContent=Math.round(218+98*Math.sin(p*3.14)**2);
  $('#world').style.visibility=alpha[0]===1?'hidden':'visible';
  drive?.set(p,alpha[0]<1);
  if(lastPaint===-1||lastPaint>0.22&&p<=.22)startSparks();
  lastPaint=p;
}
addEventListener('scroll',refresh,{passive:true});
let sectionHeight=links[0].offsetHeight;
addEventListener('resize',()=>{
  const newHeight=links[0].offsetHeight;
  if(Math.abs(sectionHeight-newHeight)>2){
    const i=Math.floor(progress);
    scrollTo({top:links[i].offsetTop+links[i].offsetHeight*(progress-i),behavior:'instant'});
  }
  sectionHeight=newHeight;
  refresh();resizeSparks();drive?.resize();
});
reduced.addEventListener('change',()=>{refresh();startSparks()});
$$('a[href^="#"]').forEach(a=>a.onclick=e=>{
  e.preventDefault();
  const id=a.hash;
  const destination=$(id);
  if(!destination)return;
  try{history.pushState(null,'',id)}catch{}
  window.scrollTo({top:destination.offsetTop,behavior:reduced.matches?'instant':'smooth'});
});
addEventListener('popstate',()=>{window.scrollTo(0,($(location.hash||'#home')||links[0]).offsetTop)});
const sparkCanvas=$('#sparks'), ctx=sparkCanvas.getContext('2d');
let sparks=[],sx,sy,sparkFrame=0;
function resizeSparks(){
  const r=$('.photo').getBoundingClientRect();
  sx=r.x+r.width*.91;sy=r.y+r.height*.77;
  if(matchMedia('(max-aspect-ratio:36/50)').matches){sx=r.width*.968;sy=r.y+r.height*.475}
  sparkCanvas.width=innerWidth;sparkCanvas.height=innerHeight;
}
function startSparks(){
  if(!sparkFrame&&!reduced.matches&&progress<.22){resizeSparks();sparkFrame=requestAnimationFrame(embers)}
}
function embers(now){
  sparkFrame=0;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  if(progress>.22||reduced.matches)return;
  if(Math.random()<.66&&sparks.length<40)sparks.push({x:sx,y:sy,dx:3+Math.random()*7,dy:-Math.random()*4-1,life:1});
  for(const s of sparks){
    s.x+=s.dx;s.y+=s.dy;s.dy+=.09;s.life-=.036;
    ctx.strokeStyle='rgba(255,187,115,'+s.life*.9+')';
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.dx*1.6,s.y+s.dy*1.6);ctx.stroke();
  }
  sparks=sparks.filter(s=>s.life>0);
  sparkFrame=requestAnimationFrame(embers);
}
refresh();
function script(path){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=path;s.onload=ok;s.onerror=fail;document.head.append(s)})}
function onFallback(){
  document.body.classList.add('no-webgl');
  $('#world').classList.remove('ready');
  $('.inspect').hidden=true;$('#scene').hidden=true;
  if(view)inspect(false);
  drive=null;refresh();
}
script('vendor/three.min.js').then(()=>script('car.js')).then(()=>script('drive.js?v=f27-1')).then(()=>{
  drive=createDrive($('#scene'),$('#viewer'));
  $('#world').classList.add('ready');
  drive.livery(team);refresh();
}).catch(e=>{console.warn('3D unavailable',e);onFallback()});
