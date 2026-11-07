'use strict';
// Doctor Strange's ORIGINAL Python VFX is the only magic renderer; this UI is a viewer and guide.
const pic=document.getElementById('doctor-stream');
const loading=document.getElementById('doctor-loading');
const title=document.getElementById('doctor-title');
const message=document.getElementById('doctor-message');
const errorText=document.getElementById('doctor-error');
const engineStatus=document.getElementById('doctor-status');
const retry=document.getElementById('doctor-retry');
let closing=false,watcher=null,trackingBusy=false;
const spells={
 shield:['MAGIC SHIELD','Raise one open hand to summon a rotating golden shield. Raise two hands for twin shields.'],
 orb:['ENERGY ORB','Bring both palms together to concentrate energy between them.'],
 stream:['ENERGY STREAM','Hold both hands apart to stretch a glowing energy stream between your shields.'],
 supernova:['SUPERNOVA BURST','After bringing both palms together, separate them to trigger a burst of energy.']
};
document.querySelectorAll('.spell').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.spell').forEach(x=>x.classList.toggle('active',x===b));
 const [name,desc]=spells[b.dataset.spell];document.getElementById('spell-name').textContent=name;document.getElementById('spell-description').textContent=desc;
});
const light=document.getElementById('camera-light');
const engineDot=document.getElementById('doctor-engine-dot');
function signal(ok){engineDot.className='dot '+(ok?'good':'bad');}
async function api(endpoint){const r=await fetch('/api/doctor/'+endpoint,{method:'POST',cache:'no-store'});if(!r.ok)throw new Error('Server request failed: '+r.status);return r.json();}
async function back(){if(closing)return;closing=true;clearInterval(watcher);try{await api('stop');}catch(e){console.warn('Stop request:',e);}window.location.replace('/');}
document.getElementById('doc-back').onclick=back;
document.getElementById('doc-full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();back();}});
window.addEventListener('pagehide',()=>{if(!closing)navigator.sendBeacon('/api/doctor/stop');});
pic.addEventListener('load',()=>{if(!closing){loading.style.display='none';engineStatus.textContent='MAGIC LIVE • CAMERA ACTIVE';signal(true);}});
function fail(text,details=''){
 signal(false);engineStatus.textContent='ENGINE UNAVAILABLE';loading.style.display='flex';title.textContent='PORTAL COULD NOT OPEN';message.textContent=text;errorText.textContent=details;retry.hidden=false;
}
async function start(){
 closing=false;retry.hidden=true;loading.style.display='flex';title.textContent='OPENING MYSTIC PORTAL';message.textContent='Preparing Python VFX with the shared camera. This may take a moment.';errorText.textContent='';
 try{const result=await api('start');if(!result.ok)throw Error(result.error||'Could not start Doctor Strange');engineStatus.textContent='LOADING VFX ENGINE';
  pic.src='/api/doctor/stream?nonce='+Date.now();
  clearInterval(watcher);
  watcher=setInterval(async()=>{if(closing)return;try{const r=await fetch('/api/doctor/status',{cache:'no-store'});const s=await r.json();if(!s.running){clearInterval(watcher);pic.removeAttribute('src');fail(s.exit_code===0?'VFX engine ended. Press Retry to reopen; no automatic return.':'VFX engine stopped. Use Retry or Back; page remains open.',s.log_tail||s.error||'See doctor_runtime.log.');}}catch(e){engineStatus.textContent='SERVER CONNECTION LOST';signal(false);}},1300);
 }catch(e){fail('The local Python engine could not start.',String(e.message));}
}
retry.onclick=()=>{clearInterval(watcher);start()};
async function liveTracking(){
 if(trackingBusy||closing)return;trackingBusy=true;
 try{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),2200);const r=await fetch('/api/tracking/landmarks',{cache:'no-store',signal:controller.signal});clearTimeout(timeout);const d=await r.json();
  const available=!!d.ok;
  light.className='dot '+(available?'good':'bad');document.getElementById('camera-label').textContent=available?'CAMERA CONNECTED':'CAMERA WAITING';
  document.getElementById('tele-camera').textContent=available?'ONLINE':'WAITING';document.getElementById('tele-hands').textContent=(d.hands||[]).length;
  document.getElementById('tele-model').textContent=available?(d.hands?.length?'TRACKING':'READY'):'OFFLINE';
 }catch(e){light.className='dot bad';document.getElementById('tele-camera').textContent='UNAVAILABLE';}
 finally{trackingBusy=false;}
}
document.getElementById('tracking-cam').src='/api/tracking/stream';
setInterval(liveTracking,450);liveTracking();start();

// Poll the real Python SupernovaSystem event; not an estimated hand gesture.
let lastBurstEvent=0,burstPolling=false;
async function pollRealBurst(){
 if(closing||burstPolling)return;burstPolling=true;
 try{
  const r=await fetch('/api/doctor/burst',{cache:'no-store'});
  const data=await r.json();
  const event=Number(data.event)||0;
  if(event&&event!==lastBurstEvent&&data.running&&lastBurstEvent!==-1){
   window.NexusAudio?.play('burst');
  }
  lastBurstEvent=event;
 }catch(err){}finally{burstPolling=false;}
}
setInterval(pollRealBurst,180);


(function(){
  const params=new URLSearchParams(location.search);
  const game=params.get('game');
  const banner=document.getElementById('page-mode-banner');
  if(game && banner){
    const nice=game.split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
    banner.textContent=`DOCTOR STRANGE · ${nice} · LIVE DEMO MODE`; banner.hidden=false;
  } else if(params.get('mode')==='free' && banner){
    banner.textContent='DOCTOR STRANGE · ORIGINAL FREE EXPERIENCE'; banner.hidden=false;
  }
})();
