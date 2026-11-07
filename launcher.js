'use strict';
// NEXUS shared tracker: Python owns the camera + MediaPipe model. No browser camera access.
const portals=[...document.querySelectorAll('.portal-card')];
const preview=document.getElementById('webcam');
const overlay=document.getElementById('hand-overlay');
const draw=overlay.getContext('2d');
const cameraState=document.getElementById('camera-state');
const handState=document.getElementById('hand-state');
const cameraDot=document.getElementById('camera-dot');
const handDot=document.getElementById('hand-dot');
const camMessage=document.getElementById('cam-message');
const feedback=document.getElementById('gesture-feedback');
const transition=document.getElementById('transition');
let selection=0,launching=false,latestSeq=-1,pinchingSince=0,pinchTriggered=false;
let lastSwipeTime=0,handHistory=[],lastFeedback=0,highlightTimer=0,checking=false;
const paths=['/nebula/index.html','/doctor.html'];
const CONNS=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function state(el,dot,label,level){
  el.textContent=label;dot.className='status-dot '+level;
  const isCamera=el===cameraState;
  const chip=document.getElementById(isCamera?'chip-camera':'chip-hand');
  const chipDot=document.getElementById(isCamera?'chip-camera-dot':'chip-hand-dot');
  if(chip)chip.textContent=label;
  if(chipDot)chipDot.className='indicator '+(level==='ok'?'good':level==='error'?'bad':'waiting');
}
function select(i,msg='PORTAL SELECTED'){
  if(launching)return;
  const oldSelection=selection;
  selection=Math.max(0,Math.min(1,i));
  
  portals.forEach((p,j)=>{p.classList.toggle('is-selected',j===selection);p.setAttribute('aria-pressed',String(j===selection))});
  feedback.textContent=msg+' • '+(selection===0?'AI NEBULA':'DOCTOR STRANGE');
}
function flash(type,text){
  document.querySelectorAll('.gesture-row').forEach(p=>p.classList.remove('is-active'));
  const row=document.getElementById('gesture-'+type);row?.classList.add('is-active');
  feedback.textContent=text;clearTimeout(highlightTimer);
  highlightTimer=setTimeout(()=>row?.classList.remove('is-active'),800);
}
function enter(i=selection){
  if(launching)return;
  launching=true;transition.classList.toggle('orange',i===1);transition.classList.add('active');
  feedback.textContent='OPENING '+(i===0?'NEBULA':'DOCTOR STRANGE');
  // Shared tracker stays alive: no closing / reacquiring webcam between experiences.
  setTimeout(()=>window.location.assign(paths[i]),450);
}
portals.forEach((p,i)=>{p.addEventListener('mouseenter',()=>select(i,'HOVERING'));p.addEventListener('focus',()=>select(i));p.addEventListener('click',()=>enter(i));});
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});}
document.getElementById('fullscreen').addEventListener('click',fullscreen);
document.getElementById('retry-camera').addEventListener('click',()=>{preview.src='/api/tracking/stream?reload='+Date.now();checkTracker();});
window.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(e.key==='ArrowLeft'?0:1,'KEYBOARD SELECTED');}
  if(e.key==='Enter'||e.key===' '){if(e.target.closest('button')&&e.target!==portals[selection])return;e.preventDefault();enter(selection);}
  if(e.key==='1'||e.key==='2'){e.preventDefault();enter(Number(e.key)-1);}
  if(e.key.toLowerCase()==='f')fullscreen();
  if(e.key.toLowerCase()==='r')document.getElementById('retry-camera').click();
});
function d(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function up(lm,t,p){return d(lm[t],lm[0])>d(lm[p],lm[0])*1.16}
function handDraw(lm){
  const w=overlay.width=640,h=overlay.height=480;
  draw.clearRect(0,0,w,h);if(!lm)return;
  draw.strokeStyle='#67e1ff';draw.lineWidth=2;
  for(const [a,b] of CONNS){draw.beginPath();draw.moveTo(lm[a].x*w,lm[a].y*h);draw.lineTo(lm[b].x*w,lm[b].y*h);draw.stroke();}
  draw.fillStyle='#ecfdff';lm.forEach(p=>{draw.beginPath();draw.arc(p.x*w,p.y*h,3,0,7);draw.fill();});
}
function handle(lm){
  handDraw(lm);
  if(!lm){state(handState,handDot,'WAITING','warn');pinchingSince=0;pinchTriggered=false;handHistory=[];return;}
  state(handState,handDot,'DETECTED','ok');
  const now=performance.now(),palm=Math.max(.04,d(lm[0],lm[9]));
  const pinch=d(lm[4],lm[8])<palm*.45;
  const open=[up(lm,8,6),up(lm,12,10),up(lm,16,14),up(lm,20,18)].filter(Boolean).length>=3;
  if(pinch){handHistory=[];if(!pinchingSince){pinchingSince=now;flash('pinch','HOLD PINCH TO LAUNCH');}if(!pinchTriggered&&now-pinchingSince>800){pinchTriggered=true;enter();}return;}
  pinchingSince=0;pinchTriggered=false;
  if(!open){handHistory=[];return;}
  // Camera is already flipped horizontally by Python; landmarks match on-screen view.
  let x=(lm[0].x+lm[5].x+lm[9].x+lm[13].x+lm[17].x)/5;
  handHistory.push({x,t:now});handHistory=handHistory.filter(h=>now-h.t<420);
  if(handHistory.length>=3&&now-lastSwipeTime>1200){
    const dx=handHistory.at(-1).x-handHistory[0].x;
    if(Math.abs(dx)>.15){lastSwipeTime=now;handHistory=[];select(dx>0?1:0,'SWIPE');flash('swipe',dx>0?'SWIPE RIGHT → DOCTOR STRANGE':'SWIPE LEFT → AI NEBULA');return;}
  }
  if(now-lastFeedback>2400){lastFeedback=now;flash('open','OPEN PALM • SWIPE TO SWITCH');}
}
async function checkTracker(){
  if(checking||launching)return;checking=true;
  try{
    const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),2200);
    const r=await fetch('/api/tracking/landmarks',{cache:'no-store',signal:ac.signal});clearTimeout(timer);
    const j=await r.json();
    if(!j.ok){state(cameraState,cameraDot,'WAITING','warn');state(handState,handDot,'OFFLINE','warn');camMessage.textContent=j.error||'STARTING CAMERA';camMessage.classList.remove('hidden');handDraw(null);return;}
    camMessage.classList.add('hidden');state(cameraState,cameraDot,'ONLINE','ok');
    if(j.seq!==latestSeq){latestSeq=j.seq;handle(j.hands?.[0]||null);}
  }catch(e){state(cameraState,cameraDot,'DISCONNECTED','error');state(handState,handDot,'KEYS READY','warn');camMessage.textContent='PYTHON SERVER CAMERA UNAVAILABLE';camMessage.classList.remove('hidden');}
  finally{checking=false;}
}
preview.src='/api/tracking/stream';
const clockEl=document.getElementById('clock');
const updateClock=()=>{if(clockEl)clockEl.textContent=new Date().toLocaleTimeString('en-GB',{hour12:false});};updateClock();setInterval(updateClock,1000);
setInterval(checkTracker,110);checkTracker();
const sky=document.getElementById('stars'),ctx=sky.getContext('2d');
let stars=[],sw=0,sh=0;
function resize(){sw=sky.width=innerWidth;sh=sky.height=innerHeight;stars=Array.from({length:125},()=>({x:Math.random()*sw,y:Math.random()*sh,s:Math.random()*1.4+.2,v:Math.random()*.35+.1}));}
addEventListener('resize',resize);resize();
let prev=0;
function animate(t){requestAnimationFrame(animate);if(t-prev<33)return;prev=t;ctx.clearRect(0,0,sw,sh);for(const p of stars){p.y+=p.v;if(p.y>sh)p.y=0;ctx.fillStyle='#547b9944';ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();}}
requestAnimationFrame(animate);
