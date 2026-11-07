(()=>{'use strict';
const items=[...document.querySelectorAll('[data-nav]')],status=document.querySelector('[data-gesture-status]');
if(!items.length)return;
let focus=0,busy=false,history=[],lastSeq=-1,lastNav=0,lastFocusAt=0,pinchHeld=false,lastSelect=0;
const now=()=>performance.now(),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ext=(h,t,p)=>distance(h[t],h[0])>distance(h[p],h[0])*1.13;
function setFocus(i){focus=(i+items.length)%items.length;lastFocusAt=now();items.forEach((e,k)=>{e.classList.toggle('nav-focus',focus===k);e.setAttribute('aria-current',focus===k?'true':'false')});items[focus]?.scrollIntoView({block:'nearest',inline:'nearest'});}
function palm(h){let x=0,y=0;for(const k of [0,5,9,13,17]){x+=h[k].x;y+=h[k].y}return{x:x/5,y:y/5}}
function activate(){const e=items[focus];if(e)e.click();}
async function poll(){if(busy)return;busy=true;const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),1750);
 try{const r=await fetch('/api/tracking/landmarks',{cache:'no-store',signal:ctrl.signal});const j=await r.json();if(!j.ok||!j.hands?.length){if(status)status.textContent='CAMERA READY · SHOW HAND';history=[];pinchHeld=false;return;}
 const h=j.hands[0],p=palm(h),t=now();if(status)status.textContent='SWIPE = CHANGE · PINCH = SELECT';
 if(j.seq!==lastSeq){lastSeq=j.seq;history.push({x:p.x,y:p.y,t});history=history.filter(s=>t-s.t<550);
 if(history.length>=3&&t-lastNav>800){const old=history[0],dx=p.x-old.x,dy=p.y-old.y;
 if(Math.abs(dx)>.125&&Math.abs(dx)>Math.abs(dy)*1.2){setFocus(focus+(dx>0?1:-1));lastNav=t;history=[];pinchHeld=false;}
 else if(Math.abs(dy)>.19&&Math.abs(dy)>Math.abs(dx)*1.25){setFocus(focus+(dy>0?2:-2));lastNav=t;history=[];pinchHeld=false;}
 }}
 const scale=Math.max(.035,distance(h[0],h[9]));
 const ratio=distance(h[4],h[8])/scale;
 const pinched=pinchHeld ? ratio<.66 : ratio<.48;
 if(pinched&&!pinchHeld && t-lastFocusAt>350 && t-lastSelect>750){pinchHeld=true;lastSelect=t;activate();}
 else if(!pinched){pinchHeld=false;}
 }catch(e){if(status)status.textContent='TRACKER OFFLINE · KEYBOARD READY';}finally{clearTimeout(tm);busy=false;}}
window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:2,ArrowUp:-2};if(Object.hasOwn(d,e.key)){e.preventDefault();setFocus(focus+d[e.key]);}else if(e.key==='Enter'){e.preventDefault();activate();}else if(e.key==='Escape'){document.querySelector('[data-gesture-back]')?.click();}});
items.forEach((e,i)=>{e.addEventListener('mouseenter',()=>setFocus(i));e.addEventListener('focus',()=>setFocus(i))});
setFocus(0);setInterval(poll,130);poll();
})();
