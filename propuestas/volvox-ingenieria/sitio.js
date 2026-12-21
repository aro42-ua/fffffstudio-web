{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

/* cabecera */
const cab=$('#cab'),menu=$('#menu');
const abrir=v=>{cab.classList.toggle('abierta',v);menu.setAttribute('aria-expanded',v);menu.textContent=v?'Cerrar':'Menú'};
menu.onclick=()=>abrir(!cab.classList.contains('abierta'));
$('#nav').onclick=e=>{if(e.target.closest('a'))abrir(false)};

/* planta isométrica: x baja hacia la derecha, y hacia la izquierda, z sube */
const U=36,OX=430,OY=152,C=Math.cos(Math.PI/6);
const p=(x,y,z=0)=>[(OX+(x-y)*C*U).toFixed(1),(OY+(x+y)*.5*U-z*U).toFixed(1)].join(' ');
const pol=(pts,f,x='')=>`<path d="M${pts.map(a=>p(...a)).join('L')}Z" fill="${f}" ${x}/>`;
const lin=(pts,c,w,x='')=>`<path d="M${pts.map(a=>p(...a)).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const caja=(x,y,z,a,b,h,t,i,d)=>pol([[x,y+b,z],[x+a,y+b,z],[x+a,y+b,z+h],[x,y+b,z+h]],i)+pol([[x+a,y,z],[x+a,y+b,z],[x+a,y+b,z+h],[x+a,y,z+h]],d)+pol([[x,y,z+h],[x+a,y,z+h],[x+a,y+b,z+h],[x,y+b,z+h]],t);
const g=(desde,html,cl='',hasta=9,ret=0)=>`<g data-e="${desde}" data-h="${hasta}" class="${cl}" style="transition-delay:${ret}ms">${html}</g>`;
const X=16,Y=12;let s='';
// bloque de terreno con sus estratos
[['#b98a62','#a87a54',0,.5],['#a5744d','#946541',.5,1],['#8b5d3c','#7b5033',1,1.7]].forEach(([i,d,a,b])=>{
  s+=pol([[0,Y,-a],[X,Y,-a],[X,Y,-b],[0,Y,-b]],i)+pol([[X,0,-a],[X,Y,-a],[X,Y,-b],[X,0,-b]],d)});
s+=pol([[0,0],[X,0],[X,Y],[0,Y]],'#c99f78');
// relieve sin nivelar (se va en la etapa 2)
const monte=(x,y,r,h)=>{const[a,b]=p(x,y).split(' ').map(Number),w=r*U*1.05,t=h*U*1.25;
  return `<ellipse cx="${a}" cy="${b}" rx="${w}" ry="${w*.5}" fill="#a87a54"/><path d="M${a-w} ${b}C${a-w*.55} ${b-t*.3} ${a-w*.4} ${b-t} ${a} ${b-t}S${a+w*.55} ${b-t*.3} ${a+w} ${b}A${w} ${w*.5} 0 0 1 ${a-w} ${b}Z" fill="#d3ab84"/><path d="M${a} ${b-t}C${a+w*.4} ${b-t} ${a+w*.55} ${b-t*.3} ${a+w} ${b}A${w} ${w*.5} 0 0 1 ${a+w*.1} ${b+w*.5}C${a+w*.3} ${b} ${a-w*.05} ${b-t*.5} ${a} ${b-t}Z" fill="#a9774d"/>`};
s+=g(1,[[2.5,2,1.3,.8],[6,3,1.7,1.1],[3,7.5,1.8,1.2],[12.6,3,1.4,.9],[7,9.6,1.3,.8]].map(a=>monte(...a)).join(''),'hundido',1);
// plataforma nivelada, zanjas, camino y fundaciones
s+=g(2,pol([[.5,.5],[7,.5],[7,11.5],[.5,11.5]],'#d9b793')+pol([[8.4,.5],[14.6,.5],[14.6,11.5],[8.4,11.5]],'#d5cbbd')+pol([[14.8,.3],[15.7,.3],[15.7,11.7],[14.8,11.7]],'#b5a694'),'hundido');
const zan=(x,y,a,b)=>pol([[x,y],[x+a,y],[x+a,y+b],[x,y+b]],'#6b452c')+pol([[x,y],[x+a,y],[x+a,y+.1],[x,y+.1]],'#4d301e');
s+=g(2,zan(7.4,.7,.6,10.6)+zan(1,5.75,13.2,.5)+zan(10.25,.7,.45,10.6)+zan(12.25,.7,.45,10.6),'hundido');
const cols=[9,11,13],fil=[.9,3.3,6.6,9];
s+=g(2,cols.flatMap(x=>fil.map(y=>caja(x-.1,y-.1,0,1.1,2.2,.16,'#eceae6','#c4c0b9','#aaa59d'))).join(''),'',9,150);
// ductos
const rut=[[[7.7,.9],[7.7,11.1]],[[1.2,6],[14,6]],[[10.47,.9],[10.47,11.1]],[[12.47,.9],[12.47,11.1]]];
s+=g(3,rut.map(r=>[-.11,.11].map(o=>lin(r.map(([x,y],i)=>r[0][0]===r[1][0]?[x+o,y]:[x,y+o]),'#d9361e',4)).join('')).join(''),'hundido');
// mesas de paneles
const mesa=(x,y)=>{const l=4.6,q=(u,v)=>[x+u*1.15,y+v*l,1-.72*u];let m=[.12,.5,.88].map(v=>lin([[x+.55,y+v*l,0],[x+.55,y+v*l,.6]],'#8590a3',3)).join('');
  m+=pol([q(0,0),q(1,0),q(1,1),q(0,1)],'#1d4f96','stroke="#dfe8f5" stroke-width="2"');
  for(let i=1;i<6;i++)m+=lin([q(0,i/6),q(1,i/6)],'#8fb4e3',1.2);return m+lin([q(.5,0),q(.5,1)],'#8fb4e3',1.2)};
[.8,2.35,3.9,5.45].forEach((x,i)=>{s+=g(3,mesa(x,.9)+mesa(x,6.5),'',9,150+i*120)});
s+=g(5,rut.map(r=>lin(r,'#c9f1ff',4,'class="pulso"')).join(''),'hundido',9,400);
// contenedores
let n=0;
cols.forEach(x=>fil.forEach(y=>{let c=caja(x,y,.16,.9,2,1.05,'#ffffff','#d5dce6','#e9eef5');
  for(let i=0;i<5;i++)c+=pol([[x+.9,y+.16+i*.36,.36],[x+.9,y+.4+i*.36,.36],[x+.9,y+.4+i*.36,.95],[x+.9,y+.16+i*.36,.95]],'#b4bfce');
  s+=g(4,c,'',9,n++*60)}));
// línea de salida
s+=g(5,caja(14.3,.5,0,.9,1,.9,'#e3e7ed','#8c98ab','#a9b4c5')+
  lin([[14.6,.2],[15,.2,4.6],[15.4,.2]],'#33415c',4)+lin([[14.7,.2,1.2],[15.27,.2,1.5],[14.8,.2,2.4],[15.15,.2,3]],'#33415c',2)+
  lin([[14.2,.2,3.4],[15.8,.2,3.4]],'#33415c',4)+lin([[14.4,.2,4.1],[15.6,.2,4.1]],'#33415c',4)+
  [[14.2,3.4],[15.8,3.4],[15.6,4.1]].map(([a,z])=>lin([[a,.2,z],[a+3.2,-3.4,z+.1]],'#33415c',1.8)).join('')+lin([[14.75,.9,.9],[15,.2,3.4]],'#33415c',2));
s+=g(5,cols.flatMap(x=>fil.map(y=>lin([[x+.9,y+.2,1.1],[x+.9,y+1.8,1.1]],'#1fa35c',4))).join('')+
  lin([[15.8,.2,3.4],[19,-3.4,3.5]],'#1a62bd',3,'class="pulso"'),'hundido',9,400);
// excavadora (etapa 1)
const am='#f0b323',am2='#c98d12',am3='#dda01b',ng='#2c3242';
s+=g(1,caja(9.3,6.2,0,2.4,.45,.45,'#4a5163',ng,ng)+caja(9.3,7.6,0,2.4,.45,.45,'#4a5163',ng,ng)+caja(9.3,6.4,.5,2,1.5,.75,am,am2,am3)+caja(10.4,7.1,1.25,.85,.75,.85,am,'#8fb6cf','#b9d8e8')+
  lin([[11.1,6.75,1.1],[12.6,6.75,2.9],[14,6.75,1.9]],am2,15)+lin([[11.1,6.75,1.15],[12.6,6.75,2.95],[14,6.75,1.95]],am,9)+lin([[14,6.75,1.9],[13.7,6.75,.7]],am2,11)+
  pol([[13.3,6.4,.75],[14.1,6.4,.85],[14,6.4,.1],[13.4,6.4,.05]],ng)+pol([[13.3,7,.75],[14.1,7,.85],[14,7,.1],[13.4,7,.05]],'#4a5163'),'',1);
const iso=$('#iso');iso.innerHTML=s;
const capas=$$('g[data-e]',iso),pasos=$$('.obra li');
const etapa=n=>{pasos.forEach(l=>l.classList.toggle('on',+l.dataset.s===n));
  capas.forEach(c=>c.classList.toggle('no',n<+c.dataset.e||n>+c.dataset.h))};
const medir=()=>{const m=innerWidth<=820?innerHeight*.72:innerHeight*.56;let a=1;
  pasos.forEach(l=>{if(l.getBoundingClientRect().top<m)a=+l.dataset.s});etapa(a)};
addEventListener('scroll',medir,{passive:true});addEventListener('resize',medir);medir();

/* proyectos */
const lis=$$('#lista li'),pins=$$('.pin');
const marca=i=>pins.forEach(q=>q.classList.toggle('on',i!=null&&q.dataset.i.split(' ').includes(i)));
const abierto=()=>lis.find(l=>$('button',l).ariaExpanded==='true')?.dataset.i;
const ver=(l,v)=>{$('button',l).setAttribute('aria-expanded',v);$('p',l).hidden=!v};
lis.forEach(l=>{
  $('button',l).onclick=()=>{const v=$('p',l).hidden;lis.forEach(o=>ver(o,o===l&&v));marca(abierto())};
  l.onmouseenter=()=>marca(l.dataset.i);l.onmouseleave=()=>marca(abierto())});
const pulsar=(caja,b)=>$$('button',caja).forEach(o=>o.setAttribute('aria-pressed',o===b));
$('#filtros').onclick=e=>{const b=e.target.closest('button');if(!b)return;pulsar(e.currentTarget,b);
  const f=b.dataset.f,ok=l=>f==='todos'||l.dataset.t===f;
  lis.forEach(l=>{l.hidden=!ok(l);if(l.hidden)ver(l,false)});
  pins.forEach(q=>q.classList.toggle('off',!q.dataset.i.split(' ').some(i=>ok(lis[i]))));marca(abierto())};

/* galería */
const car=$('#carrete'),mover=d=>car.scrollBy({left:d*car.clientWidth*.75,behavior:'smooth'});
$('#ant').onclick=()=>mover(-1);$('#sig').onclick=()=>mover(1);
car.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();mover(e.key==='ArrowRight'?1:-1)}};
$('#cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;pulsar(e.currentTarget,b);
  $$('figure',car).forEach(f=>f.hidden=b.dataset.f!=='todas'&&f.dataset.c!==b.dataset.f);car.scrollLeft=0};
const visor=$('#visor');
car.onclick=e=>{const f=e.target.closest('figure');if(!f||!e.target.closest('button'))return;const i=$('img',f);
  $('img',visor).src=i.src;$('img',visor).alt=i.alt;$('p',visor).textContent=i.alt;visor.showModal()};
visor.onclick=e=>{if(e.target===visor||e.target.id==='cerrar')visor.close()};

/* formulario: falta conectar ENVIO con el servicio de correo de Volvox */
const ENVIO='';
const form=$('#form'),aviso=$('#aviso'),CL='volvox-borrador';
try{const d=JSON.parse(sessionStorage.getItem(CL)||'{}');for(const[k,v]of Object.entries(d))if(form.elements[k])form.elements[k].value=v}catch{}
form.oninput=()=>{try{sessionStorage.setItem(CL,JSON.stringify(Object.fromEntries(new FormData(form))))}catch{}};
form.onsubmit=async e=>{e.preventDefault();
  if(!ENVIO){aviso.textContent='Vista previa: el formulario todavía no está conectado y su mensaje no se ha enviado.';return}
  aviso.textContent='Enviando…';
  try{const r=await fetch(ENVIO,{method:'POST',body:new FormData(form)});if(!r.ok)throw 0;
    form.reset();try{sessionStorage.removeItem(CL)}catch{}aviso.textContent='Consulta enviada. Le responderemos por correo.'}
  catch{aviso.textContent='No se pudo enviar. Revise su conexión e inténtelo de nuevo; sus datos siguen aquí.'}};
}
