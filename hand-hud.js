
(()=>{'use strict';
const cv=document.getElementById('handhud-canvas'); if(!cv) return; const ctx=cv.getContext('2d');
const statusEl=document.getElementById('handhud-status');
let W=0,H=0,busy=false,hands=[];
const EDGES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function size(){const r=cv.getBoundingClientRect(); if(!r.width||!r.height) return; if(cv.width!==r.width||cv.height!==r.height){cv.width=r.width; cv.height=r.height;} W=cv.width; H=cv.height;}
function draw(){ size(); ctx.clearRect(0,0,W,H); ctx.fillStyle='rgba(8,18,34,.72)'; ctx.fillRect(0,0,W,H); hands.forEach((hand,idx)=>{ ctx.strokeStyle=idx===0?'#67ddff':'#ffbe72'; ctx.lineWidth=2; ctx.shadowBlur=12; ctx.shadowColor=ctx.strokeStyle; for(const [a,b] of EDGES){ctx.beginPath();ctx.moveTo(hand[a].x*W, hand[a].y*H);ctx.lineTo(hand[b].x*W, hand[b].y*H);ctx.stroke();} hand.forEach((p,i)=>{ctx.beginPath(); ctx.fillStyle=i===8||i===4?'#fff3c0':(idx===0?'#8ce9ff':'#ffd39e'); ctx.arc(p.x*W,p.y*H, i===0?5:3.2, 0, Math.PI*2); ctx.fill();}); const ids=[0,5,9,13,17]; let sx=0,sy=0; ids.forEach(i=>{sx+=hand[i].x; sy+=hand[i].y}); sx/=ids.length; sy/=ids.length; ctx.strokeStyle=idx===0?'#8ce9ff':'#ffd39e'; ctx.lineWidth=1.5; ctx.setLineDash([6,6]); ctx.beginPath(); ctx.arc(sx*W, sy*H, 14,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }); requestAnimationFrame(draw); }
async function poll(){ if(busy) return; busy=true; try{ const r=await fetch('/api/tracking/landmarks',{cache:'no-store'}); const j=await r.json(); hands=(j.ok&&j.hands)?j.hands:[]; if(statusEl) statusEl.textContent=hands.length?('Tracking '+hands.length+' hand'+(hands.length>1?'s':'')):'Show your hand'; }catch(e){ if(statusEl) statusEl.textContent='Tracking offline'; } finally{ busy=false; } }
 setInterval(poll,120); poll(); requestAnimationFrame(draw);
})();
