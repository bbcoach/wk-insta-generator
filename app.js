'use strict';
const W=1600,H=2000,B=10; // Canvas, Rahmenstärke
// Rahmen-Positionen (außen) – aus der Vorlage vermessen
const LAYOUTS={
  three:{slots:[{x:101,y:255,w:1392,h:920},{x:638,y:1100,w:874,h:588},{x:67,y:1168,w:741,h:497}],order:[0,1,2]},
  two:{slots:[{x:101,y:255,w:1392,h:920},{x:638,y:1100,w:874,h:588}],order:[0,1]},
  one:{slots:[{x:101,y:255,w:1392,h:1420}],order:[0]}
};
const TITLE={x:92,maxW:1416,size:97,line:108,subBase:1936,subSize:50};
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
const state={layout:'three',active:0,photos:[{},{},{}]}; // {bmp,zoom,ox,oy}
const bg=new Image();bg.src='bg.jpg';

function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawSlot(i,forExport){
  const s=LAYOUTS[state.layout].slots[i],p=state.photos[i];
  if(!p.bmp&&forExport)return;
  // Schlagschatten (Photoshop: Multiplizieren, schwarz, 26 %, 30°, Abstand 29, Überfüllen 24 %, Größe 34 – Dokument 2x so groß wie hier)
  const K=0.5,SD=29*K,SZ=34*K,SP=0.24*SZ,ang=30*Math.PI/180;
  ctx.save();
  ctx.globalCompositeOperation='multiply';
  ctx.shadowColor='rgba(0,0,0,.26)';ctx.shadowBlur=SZ;
  ctx.shadowOffsetX=1e4-Math.cos(ang)*SD;ctx.shadowOffsetY=Math.sin(ang)*SD;
  ctx.fillStyle='#000';rr(s.x-SP-1e4,s.y-SP,s.w+2*SP,s.h+2*SP,16+SP);ctx.fill();
  ctx.restore();
  // Kontur (außen, 20 px bei doppelter Auflösung = 10 px, Weiß, 100 %)
  ctx.fillStyle='#fff';rr(s.x,s.y,s.w,s.h,16);ctx.fill();
  const ix=s.x+B,iy=s.y+B,iw=s.w-2*B,ih=s.h-2*B;
  ctx.save();rr(ix,iy,iw,ih,8);ctx.clip();
  if(p.bmp){
    const sc=Math.max(iw/p.bmp.width,ih/p.bmp.height)*p.zoom;
    const dw=p.bmp.width*sc,dh=p.bmp.height*sc;
    const mx=(dw-iw)/2,my=(dh-ih)/2;
    p.ox=Math.max(-mx,Math.min(mx,p.ox));p.oy=Math.max(-my,Math.min(my,p.oy));
    ctx.drawImage(p.bmp,ix+(iw-dw)/2+p.ox,iy+(ih-dh)/2+p.oy,dw,dh);
  }else{
    ctx.fillStyle='#e3ece6';ctx.fillRect(ix,iy,iw,ih);
    ctx.fillStyle='#6a8a74';ctx.font='600 56px Barlow,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('+ Foto '+(i+1),ix+iw/2,iy+ih/2);
  }
  ctx.restore();
  if(!forExport&&i===state.active){ctx.save();ctx.strokeStyle='#ffd400';ctx.lineWidth=6;ctx.setLineDash([22,14]);rr(s.x-6,s.y-6,s.w+12,s.h+12,20);ctx.stroke();ctx.restore()}
}
function wrap(text,font,maxW){
  ctx.font=font;const out=[];
  for(const para of text.split('\n')){
    let line='';
    for(const w of para.split(/\s+/).filter(Boolean)){
      const t=line?line+' '+w:w;
      if(ctx.measureText(t).width>maxW&&line){out.push(line);line=w}else line=t;
    }
    if(line)out.push(line);
  }
  return out;
}
function render(forExport){
  ctx.clearRect(0,0,W,H);
  if(bg.complete&&bg.naturalWidth)ctx.drawImage(bg,0,0,W,H);else{ctx.fillStyle='#0a9f32';ctx.fillRect(0,0,W,H)}
  for(const i of LAYOUTS[state.layout].order)drawSlot(i,forExport);
  // Text
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.shadowColor='transparent';
  const sub=$('sub').value.trim(),title=$('title').value.trim();
  ctx.font=`400 ${TITLE.subSize}px Barlow,sans-serif`;
  if(sub)ctx.fillText(sub,TITLE.x,TITLE.subBase);
  let size=TITLE.size,f=`700 ${size}px Barlow,sans-serif`,lines=wrap(title,f,TITLE.maxW);
  if(lines.length>2){size=76;f=`700 ${size}px Barlow,sans-serif`;lines=wrap(title,f,TITLE.maxW)}
  ctx.font=f;
  const lh=TITLE.line*size/TITLE.size;
  let base=(sub?TITLE.subBase-TITLE.subSize-26:TITLE.subBase)-(lines.length-1)*lh;
  for(const l of lines){ctx.fillText(l,TITLE.x,base);base+=lh}
}
const redraw=()=>render(false);

// ---- Slots UI
function buildSlots(){
  const n=LAYOUTS[state.layout].slots.length,box=$('slots');box.innerHTML='';
  if(state.active>=n)state.active=0;
  for(let i=0;i<n;i++){
    const b=document.createElement('button');b.className='slot'+(i===state.active?' on':'')+(state.photos[i].bmp?' has':'');
    b.innerHTML='<span>'+(state.photos[i].bmp?'Foto '+(i+1)+' ✎':'+ Foto '+(i+1))+'</span>';
    if(state.photos[i].thumb)b.style.backgroundImage=`url(${state.photos[i].thumb})`;
    b.onclick=()=>{state.active=i;if(!state.photos[i].bmp)$('file').click();sync()};
    box.appendChild(b);
  }
}
function sync(){buildSlots();$('zoom').value=state.photos[state.active].zoom||1;redraw()}
$('layouts').onclick=e=>{const l=e.target.dataset.l;if(!l)return;state.layout=l;
  document.querySelectorAll('#layouts button').forEach(b=>b.classList.toggle('on',b.dataset.l===l));sync()};
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let bmp=await createImageBitmap(f);
  const m=2800,k=Math.min(1,m/Math.max(bmp.width,bmp.height));
  if(k<1){const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp=await createImageBitmap(c)}
  const t=document.createElement('canvas');t.width=t.height=120;const tc=t.getContext('2d'),s=Math.max(120/bmp.width,120/bmp.height);
  tc.drawImage(bmp,(120-bmp.width*s)/2,(120-bmp.height*s)/2,bmp.width*s,bmp.height*s);
  state.photos[state.active]={bmp,zoom:1,ox:0,oy:0,thumb:t.toDataURL('image/jpeg',.7)};
  // zum nächsten leeren Platz springen
  const n=LAYOUTS[state.layout].slots.length,nx=[...Array(n).keys()].find(i=>!state.photos[i].bmp);
  if(nx!==undefined)state.active=nx;
  sync();
};
$('rm').onclick=()=>{state.photos[state.active]={};sync()};
$('zoom').oninput=e=>{const p=state.photos[state.active];if(p.bmp){p.zoom=+e.target.value;redraw()}};
['title','sub'].forEach(id=>$(id).addEventListener('input',redraw));

// ---- Gesten im Canvas
const ptrs=new Map();let g=null;
const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
function hit(p){const L=LAYOUTS[state.layout];for(const i of [...L.order].reverse()){const s=L.slots[i];if(p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h)return i}return -1}
cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);const p=pos(e);ptrs.set(e.pointerId,p);
  if(ptrs.size===1){const i=hit(p);if(i>=0){state.active=i;g={moved:false,start:p,last:p,i};sync();}else g=null}
  else if(ptrs.size===2&&g){const [a,b]=[...ptrs.values()];g.d=Math.hypot(a.x-b.x,a.y-b.y);g.z=state.photos[g.i].zoom||1;g.moved=true}
});
cv.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)||!g)return;const p=pos(e);ptrs.set(e.pointerId,p);const ph=state.photos[g.i];if(!ph.bmp)return;
  if(ptrs.size>=2&&g.d){const [a,b]=[...ptrs.values()];ph.zoom=Math.max(1,Math.min(4,g.z*Math.hypot(a.x-b.x,a.y-b.y)/g.d));$('zoom').value=ph.zoom}
  else{ph.ox+=p.x-g.last.x;ph.oy+=p.y-g.last.y;if(Math.hypot(p.x-g.start.x,p.y-g.start.y)>12)g.moved=true}
  g.last=p;redraw();
});
const up=e=>{
  const p=ptrs.get(e.pointerId);ptrs.delete(e.pointerId);
  if(g&&!g.moved&&ptrs.size===0&&e.type==='pointerup'&&!state.photos[g.i].bmp)$('file').click();
  if(ptrs.size===0)g=null;
};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const p=state.photos[state.active];if(!p.bmp)return;p.zoom=Math.max(1,Math.min(4,p.zoom*(e.deltaY<0?1.05:.95)));$('zoom').value=p.zoom;redraw()},{passive:false});

// ---- Export
let blob=null;
$('export').onclick=async()=>{
  await document.fonts.load('700 97px Barlow');await document.fonts.load('400 50px Barlow');
  render(true);
  blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.93));
  redraw();
  const url=URL.createObjectURL(blob);
  $('result').src=url;$('dl').href=url;$('modal').hidden=false;
};
$('close').onclick=()=>{$('modal').hidden=true};
$('share').onclick=async()=>{
  if(!blob)return;
  const file=new File([blob],'westpfalz-klinikum-post.jpg',{type:'image/jpeg'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});
    else $('dl').click();
  }catch(_){}
};

if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
document.fonts.load('700 97px Barlow').then(()=>document.fonts.load('400 50px Barlow')).then(redraw);
bg.onload=redraw;sync();
