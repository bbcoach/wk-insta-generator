'use strict';
const W=1600,H=2000,B=10,MAX=4,MIN=170; // Canvas, Rahmenstärke, max. Kacheln, Mindestgröße
// Start-Layouts (Rahmen außen) – 3 Fotos entspricht der Vorlage
const PRESETS={
  one:[{x:101,y:255,w:1392,h:1420}],
  two:[{x:101,y:255,w:1392,h:920},{x:638,y:1100,w:874,h:588}],
  three:[{x:101,y:255,w:1392,h:920},{x:638,y:1100,w:874,h:588},{x:67,y:1168,w:741,h:497}],
  four:[{x:101,y:255,w:1392,h:780},{x:101,y:1090,w:440,h:540},{x:577,y:1090,w:440,h:540},{x:1053,y:1090,w:440,h:540}]
};
const TITLE={x:92,maxW:1416,size:97,line:108,subBase:1936,subSize:50};
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
const state={layout:'three',active:0,mode:'img',tiles:[],order:[]}; // tile: {x,y,w,h,bmp,zoom,ox,oy,thumb}
const bg=new Image();bg.src='bg.jpg';
function applyPreset(name){
  const P=PRESETS[name];state.layout=name;
  state.tiles=P.map((r,i)=>({...(state.tiles[i]||{zoom:1,ox:0,oy:0}),...r}));
  state.order=P.map((_,i)=>i);if(state.active>=P.length)state.active=0;
}
const cur=()=>state.tiles[state.active];

function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawTile(i,forExport){
  const s=state.tiles[i];
  if(!s.bmp&&forExport)return;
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
  if(s.bmp){
    const sc=Math.max(iw/s.bmp.width,ih/s.bmp.height)*s.zoom;
    const dw=s.bmp.width*sc,dh=s.bmp.height*sc;
    const mx=(dw-iw)/2,my=(dh-ih)/2;
    s.ox=Math.max(-mx,Math.min(mx,s.ox));s.oy=Math.max(-my,Math.min(my,s.oy));
    ctx.drawImage(s.bmp,ix+(iw-dw)/2+s.ox,iy+(ih-dh)/2+s.oy,dw,dh);
  }else{
    ctx.fillStyle='#e3ece6';ctx.fillRect(ix,iy,iw,ih);
    ctx.fillStyle='#6a8a74';ctx.font='600 56px Barlow,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('+ Foto '+(i+1),ix+iw/2,iy+ih/2);
  }
  ctx.restore();
  if(!forExport&&i===state.active){
    ctx.save();ctx.strokeStyle='#ffd400';ctx.lineWidth=6;ctx.setLineDash([22,14]);rr(s.x-6,s.y-6,s.w+12,s.h+12,20);ctx.stroke();
    if(state.mode==='tile'){ctx.setLineDash([]);ctx.fillStyle='#ffd400';ctx.strokeStyle='#333';ctx.lineWidth=4;
      for(const [cx,cy] of corners(s)){ctx.beginPath();ctx.arc(cx,cy,38,0,7);ctx.fill();ctx.stroke()}}
    ctx.restore();
  }
}
const corners=s=>[[s.x,s.y],[s.x+s.w,s.y],[s.x,s.y+s.h],[s.x+s.w,s.y+s.h]];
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
  for(const i of state.order)drawTile(i,forExport);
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

// ---- UI
function buildSlots(){
  const box=$('slots');box.innerHTML='';
  state.tiles.forEach((t,i)=>{
    const b=document.createElement('button');b.className='slot'+(i===state.active?' on':'')+(t.bmp?' has':'');
    b.innerHTML='<span>'+(t.bmp?'Foto '+(i+1)+' ✎':'+ Foto '+(i+1))+'</span>';
    if(t.thumb)b.style.backgroundImage=`url(${t.thumb})`;
    b.onclick=()=>{state.active=i;if(!t.bmp)$('file').click();sync()};
    box.appendChild(b);
  });
  const n=state.tiles.length,z=state.order.indexOf(state.active);
  $('swapL').disabled=state.active<=0;$('swapR').disabled=state.active>=n-1;
  $('front').disabled=z===n-1;$('back').disabled=z===0;
  $('delTile').disabled=n<=1;$('addTile').disabled=n>=MAX;
  document.querySelectorAll('#layouts button').forEach(b=>b.classList.toggle('on',PRESETS[b.dataset.l].length===n&&JSON.stringify(state.tiles.map(t=>[t.x,t.y,t.w,t.h]))===JSON.stringify(PRESETS[b.dataset.l].map(r=>[r.x,r.y,r.w,r.h]))));
  document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===state.mode));
  $('hint').textContent=state.mode==='img'?'Ziehen = Bild im Rahmen verschieben · zwei Finger / Regler = zoomen · leere Kachel antippen = Foto wählen':'Ziehen = Kachel verschieben · gelbe Ecken ziehen = Größe ändern · zwei Finger = skalieren';
}
function sync(){buildSlots();$('zoom').value=cur().zoom||1;redraw()}
$('layouts').onclick=e=>{const l=e.target.dataset.l;if(!l)return;applyPreset(l);sync()};
$('modes').onclick=e=>{const m=e.target.dataset.m;if(!m)return;state.mode=m;sync()};
$('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let bmp=await createImageBitmap(f);
  const m=2800,k=Math.min(1,m/Math.max(bmp.width,bmp.height));
  if(k<1){const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp=await createImageBitmap(c)}
  const t=document.createElement('canvas');t.width=t.height=120;const tc=t.getContext('2d'),s=Math.max(120/bmp.width,120/bmp.height);
  tc.drawImage(bmp,(120-bmp.width*s)/2,(120-bmp.height*s)/2,bmp.width*s,bmp.height*s);
  Object.assign(cur(),{bmp,zoom:1,ox:0,oy:0,thumb:t.toDataURL('image/jpeg',.7)});
  const nx=state.tiles.findIndex(x=>!x.bmp);if(nx>=0)state.active=nx;
  sync();
};
$('rm').onclick=()=>{Object.assign(cur(),{bmp:null,thumb:null,zoom:1,ox:0,oy:0});sync()};
$('zoom').oninput=e=>{const p=cur();if(p.bmp){p.zoom=+e.target.value;redraw()}};
const PH=['bmp','thumb','zoom','ox','oy'];
function swapPhotos(i,j){const a=state.tiles[i],b=state.tiles[j];for(const k of PH){[a[k],b[k]]=[b[k],a[k]]}state.active=j;sync()}
$('swapL').onclick=()=>swapPhotos(state.active,state.active-1);
$('swapR').onclick=()=>swapPhotos(state.active,state.active+1);
function moveZ(d){const o=state.order,z=o.indexOf(state.active),n=o.length;
  o.splice(z,1);o.splice(d>0?n:0,0,state.active);sync()}
$('front').onclick=()=>moveZ(1);$('back').onclick=()=>moveZ(-1);
function scaleTile(t,f){const cx=t.x+t.w/2,cy=t.y+t.h/2;t.w=Math.max(MIN,t.w*f);t.h=Math.max(MIN,t.h*f);t.x=cx-t.w/2;t.y=cy-t.h/2;clampTile(t)}
function clampTile(t){t.w=Math.min(t.w,W+200);t.h=Math.min(t.h,H+200);t.x=Math.max(-t.w+120,Math.min(W-120,t.x));t.y=Math.max(-t.h+120,Math.min(H-120,t.y))}
$('smaller').onclick=()=>{scaleTile(cur(),.9);redraw()};
$('bigger').onclick=()=>{scaleTile(cur(),1.1);redraw()};
$('addTile').onclick=()=>{if(state.tiles.length>=MAX)return;state.tiles.push({x:300,y:700,w:700,h:500,zoom:1,ox:0,oy:0});
  state.active=state.tiles.length-1;state.order.push(state.active);state.mode='tile';sync()};
$('delTile').onclick=()=>{if(state.tiles.length<=1)return;const i=state.active;state.tiles.splice(i,1);
  state.order=state.order.filter(x=>x!==i).map(x=>x>i?x-1:x);state.active=Math.min(i,state.tiles.length-1);sync()};
['title','sub'].forEach(id=>$(id).addEventListener('input',redraw));

// ---- Gesten im Canvas
const ptrs=new Map();let g=null;
const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
function hit(p){for(const i of [...state.order].reverse()){const s=state.tiles[i];if(p.x>=s.x&&p.x<=s.x+s.w&&p.y>=s.y&&p.y<=s.y+s.h)return i}return -1}
function handleAt(p){const s=cur();if(!s||state.mode!=='tile')return -1;let best=-1,bd=115;
  corners(s).forEach(([x,y],k)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=k}});return best}
cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);const p=pos(e);ptrs.set(e.pointerId,p);
  if(ptrs.size===1){
    const hk=handleAt(p);
    if(hk>=0){const s=cur();g={kind:'resize',hk,i:state.active,r0:{x:s.x,y:s.y,w:s.w,h:s.h},start:p,moved:true};return}
    const i=hit(p);
    if(i>=0){const was=state.active;state.active=i;const s=cur();g={kind:state.mode,moved:false,start:p,last:p,i,r0:{x:s.x,y:s.y,w:s.w,h:s.h}};if(was!==i)sync()}else g=null;
  }else if(ptrs.size===2&&g&&g.kind!=='resize'){const [a,b]=[...ptrs.values()];const s=state.tiles[g.i];
    g.d=Math.hypot(a.x-b.x,a.y-b.y);g.z=s.zoom||1;g.w0=s.w;g.h0=s.h;g.moved=true;g.pinch=true}
});
cv.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)||!g)return;const p=pos(e);ptrs.set(e.pointerId,p);const t=state.tiles[g.i];
  if(g.kind==='resize'){
    const r=g.r0,dx=p.x-g.start.x,dy=p.y-g.start.y,left=g.hk%2===0,top=g.hk<2;
    let x1=r.x,y1=r.y,x2=r.x+r.w,y2=r.y+r.h;
    if(left)x1=Math.min(x1+dx,x2-MIN);else x2=Math.max(x2+dx,x1+MIN);
    if(top)y1=Math.min(y1+dy,y2-MIN);else y2=Math.max(y2+dy,y1+MIN);
    Object.assign(t,{x:x1,y:y1,w:x2-x1,h:y2-y1});redraw();return;
  }
  if(g.pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()];const f=Math.hypot(a.x-b.x,a.y-b.y)/g.d;
    if(g.kind==='tile'){const cx=t.x+t.w/2,cy=t.y+t.h/2;t.w=Math.max(MIN,g.w0*f);t.h=Math.max(MIN,g.h0*f);t.x=cx-t.w/2;t.y=cy-t.h/2;clampTile(t)}
    else if(t.bmp){t.zoom=Math.max(1,Math.min(4,g.z*f));$('zoom').value=t.zoom}
    redraw();return}
  if(ptrs.size>=2)return;
  if(Math.hypot(p.x-g.start.x,p.y-g.start.y)>12)g.moved=true;
  if(g.kind==='tile'){t.x=g.r0.x+p.x-g.start.x;t.y=g.r0.y+p.y-g.start.y;clampTile(t)}
  else if(t.bmp){t.ox+=p.x-g.last.x;t.oy+=p.y-g.last.y}
  g.last=p;redraw();
});
const up=e=>{
  ptrs.delete(e.pointerId);
  if(g&&!g.moved&&ptrs.size===0&&e.type==='pointerup'&&!state.tiles[g.i].bmp)$('file').click();
  if(ptrs.size===0){if(g&&g.kind==='resize'||g&&g.kind==='tile')buildSlots();g=null}
};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const t=cur();
  if(state.mode==='tile')scaleTile(t,e.deltaY<0?1.04:.96);
  else if(t.bmp){t.zoom=Math.max(1,Math.min(4,t.zoom*(e.deltaY<0?1.05:.95)));$('zoom').value=t.zoom}
  redraw()},{passive:false});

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
bg.onload=redraw;applyPreset('three');sync();
