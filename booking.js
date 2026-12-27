'use strict';
const modal=$('#dialog'), content=$('#dialog-body');
let stand=0,day=0,count=1,bookingId='';
const amount=n=>'€'+n.toLocaleString(lang?'en-GB':'ru-RU');
const dayLabel=()=>t(day?'sunday':'weekend');
const dateLabel=()=>t(day?'shopDate':'date');
const price=()=>tickets[stand][day+2]*count;
function dialogHTML(title,markup,top=t('demo')){
  content.innerHTML='<div class="kicker label">'+top+'</div><h2 tabindex="-1" id="dialog-title">'+title+'</h2>'+markup;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;$('#dialog-title').focus({preventScroll:true});
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
const totalRow=()=>'<div class="total"><span>'+t('total')+'</span><b>'+amount(price())+'</b></div>';
function choose(){
  dialogHTML(t('pass'),`
    <div class="tabs"><button>${t('weekend')}</button><button>${t('sunday')}</button></div>
    <div class="options">${tickets.map(([name,code],i)=>`
      <button><i></i><span>${name} <small>/ ${code}</small></span><b></b></button>`).join('')}</div>
    <p id="description"></p>
    <div class="quantity"><span>${t('amount')}</span><div class="stepper">
      <button aria-label="${t('remove')}">−</button><b></b><button aria-label="${t('add')}">+</button>
    </div></div>
    ${totalRow()}
    <button class="cta" id="proceed">${t('proceed')}${icon('right')}</button>
    <p class="note">${t('priceNote')}</p>`);
  const buttons=$$('.options button'),stepper=$$('.stepper button'),tabs=$$('.tabs button');
  function update(){
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===day));
    buttons.forEach((b,i)=>{
      b.querySelector('b').textContent=amount(tickets[i][2+day]);
      b.setAttribute('aria-pressed',stand===i);
    });
    $('#description').textContent=tickets[stand][4+lang];
    $('.stepper b').textContent=count;
    stepper[0].disabled=count===1;stepper[1].disabled=count>=8;
    $('.total b').textContent=amount(price());
  }
  buttons.forEach((b,i)=>b.onclick=()=>{stand=i;update()});
  tabs.forEach((b,i)=>b.onclick=()=>{day=i;update()});
  stepper.forEach((b,i)=>b.onclick=()=>{count=clamp(count+(i?1:-1),1,8);update()});
  $('#proceed').onclick=()=>review(false);
  update();
}
function review(done){
  const [name,code]=tickets[stand];
  dialogHTML(t(done?'success':'check'),`
    <div class="pass">
      <div class="pass-top"><img src="assets/f1.svg" alt="F1"> MONZA 2027</div>
      <strong>${t('gp')}</strong>
      <div>${dateLabel()} · ${dayLabel()}</div>
      <hr>
      <div>${t('zone')} ${code}</div>
      <strong>${name} × ${count}</strong>
      ${done?'<div class="serial">'+bookingId+'</div>':''}
    </div>
    ${totalRow()}
    <p class="note">${t('demoNote')}</p>
    <button id="confirm" class="cta">${t(done?'save':'confirm')}${icon(done?'arrow':'right')}</button>
    <button class="back">${t(done?'close':'back')}</button>`);
  $('#confirm').onclick=done?saveTicket:()=>{
    bookingId='MZA-DEMO-'+Math.random().toString(36).slice(2,8).toUpperCase();
    review(true);
  };
  $('.back').onclick=done?()=>modal.close():choose;
}
async function saveTicket(){
  await document.fonts.ready;
  const ticket=document.createElement('canvas');
  ticket.width=1200;ticket.height=720;
  const c=ticket.getContext('2d');
  const label=(txt,x,y,size,color='#fff',font='Manrope Variable')=>{
    c.fillStyle=color;c.font='700 '+size+'px "'+font+'",sans-serif';c.fillText(txt,x,y,1070);
  };
  c.fillStyle='#101115';c.fillRect(0,0,1200,720);
  c.fillStyle='#ed171b';c.fillRect(0,0,1200,14);
  label('MONZA 2027',58,141,94,'white','Unbounded Variable');
  c.save();c.translate(967,27);c.scale(6.6,6.6);c.fill(new Path2D(marks.f1));c.restore();
  label(t('gp').toUpperCase()+'   /   '+dateLabel(),65,225,38);
  label('Autodromo Nazionale Monza  •  '+dayLabel(),65,281,33,'#bbb');
  c.fillStyle='#454549';c.fillRect(65,332,1070,2);
  label(t('zone')+' '+tickets[stand][1],65,414,32,'#bbb');
  label(tickets[stand][0]+'  ×  '+count,65,486,51);
  label(bookingId,65,574,32,'#bbb');
  label(amount(price()),950,574,39);
  c.fillStyle='#d41419';c.fillRect(0,625,1200,95);
  label(t('invalid'),65,685,36);
  const a=document.createElement('a');
  a.download=bookingId+'.png';a.href=ticket.toDataURL();a.click();
}
$$('.buy').forEach(b=>b.onclick=()=>{day=stand=0;count=1;choose()});
$('#sources').onclick=()=>{
  const link=(href,name)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+name+icon('arrow')+'</a>';
  const f1='https://www.formula1.com/en/';
  dialogHTML(t('sources'),`<p>${t('sourceNote')}</p>
    <div class="source-links">
    ${link(f1+'racing/2027/italy',t('schedule')+' · Formula 1')}
    ${link(f1+'racing/2026/italy',t('circuit')+' · Formula 1')}
    ${link(f1+'teams',t('teams')+' · Formula 1')}
    ${link('https://www.monzanet.it/en/tickets/','Autodromo Nazionale Monza')}
    ${link('https://www.monzanet.it/wp-content/uploads/2026/08/GP_F1_2027_LISTINO_PREZZI-1.pdf',t('pass')+' · 2027 PDF')}
    </div>
    <p class="note">${t('demoNote')}</p>`,'Monza 2027');
};
