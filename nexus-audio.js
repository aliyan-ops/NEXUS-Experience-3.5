/* NEXUS cinematic music: two original background tracks, one exact VFX burst. No gesture jingles. */
(()=>{
 'use strict';
 const path=location.pathname;
 const scene=path.startsWith('/nebula/')?'nebula':path.endsWith('/doctor.html')?'doctor':null;
 const SOUND_PREFIX='nexus_cinematic_';
 if(!scene){window.NexusAudio={play:()=>false,isEnabled:()=>false};return;}
 const music=new Audio(scene==='nebula'?'/audio/nebula_theme.ogg':'/audio/doctor_ambient.ogg');
 music.loop=true;music.preload='auto';
 const impact=scene==='doctor'?new Audio('/audio/doctor_burst.ogg'):null;
 if(impact)impact.preload='auto';
 let enabled=false,volume=.68,lastBurst=0,duckTimer=0;
 try {enabled=localStorage.getItem(SOUND_PREFIX+'on')==='yes';const n=Number(localStorage.getItem(SOUND_PREFIX+'volume'));if(Number.isFinite(n)&&n>0&&n<=1)volume=n;}catch(e){}
 let button=null,slider=null;
 function persist(k,v){try{localStorage.setItem(SOUND_PREFIX+k,String(v))}catch(e){}}
 const volBase=scene==='nebula'?.65:.53;
 function refresh(){
   if(!button)return;
   button.textContent=!enabled?'▶ PLAY MUSIC':music.paused?'▶ ENABLE MUSIC':'🔊 MUSIC ON';
   button.title=enabled&&music.paused?'Chrome blocked autoplay. Click to start music.':'Music on/off (M)';
   button.classList.toggle('sound-on',enabled&&!music.paused);
   button.setAttribute('aria-pressed',String(enabled&&!music.paused));
 }
 function applyVol(){music.volume=Math.max(0,Math.min(1,volume*volBase));if(impact)impact.volume=Math.max(0,Math.min(1,volume*.98));}
 async function startMusic(){
   enabled=true;persist('on','yes');applyVol();
   try{await music.play();}catch(e){console.info('Music awaiting click:',e.name||e)}
   refresh();
 }
 function stopMusic(){enabled=false;persist('on','no');music.pause();if(impact)impact.pause();clearTimeout(duckTimer);applyVol();refresh();}
 function toggle(){if(enabled&&!music.paused)stopMusic();else startMusic();}
 function changeVol(v){volume=Math.max(.05,Math.min(1,v));persist('volume',volume);if(slider)slider.value=String(Math.round(volume*100));applyVol();}
 function play(name){
   if(name!=='burst'||!impact||!enabled||music.paused)return false;
   const now=performance.now();if(now-lastBurst<850)return false;lastBurst=now;
   clearTimeout(duckTimer);
   music.volume=Math.max(.015,volume*volBase*.23);
   impact.pause();try{impact.currentTime=0}catch(e){}
   impact.volume=Math.min(1,Math.max(.12,volume*1.0));
   impact.play().catch(e=>console.info('Burst playback:',e.name||e));
   duckTimer=setTimeout(()=>{if(enabled)applyVol()},1650);
   return true;
 }
 function mount(){
   const host=document.querySelector('.head-buttons, .header-actions')||document.body;
   const wrap=document.createElement('div');wrap.className='nexus-audio-box';
   button=document.createElement('button');button.type='button';button.id='nexus-audio-toggle';button.className='nexus-audio-toggle';
   button.setAttribute('aria-label','Play or pause background music');button.addEventListener('click',toggle);
   const label=document.createElement('label');label.className='nexus-volume-wrap';label.title='Music and burst volume';
   slider=document.createElement('input');slider.type='range';slider.min='5';slider.max='100';slider.step='5';slider.value=String(Math.round(volume*100));slider.id='nexus-audio-volume';
   slider.setAttribute('aria-label','Audio volume');slider.addEventListener('input',e=>changeVol(Number(e.target.value)/100));
   label.append(slider);wrap.append(button,label);
   if(host===document.body)document.body.append(wrap);else host.insertBefore(wrap,host.firstChild);
   music.addEventListener('play',refresh);music.addEventListener('pause',refresh);
   music.addEventListener('error',()=>{button.textContent='⚠ MUSIC FILE ERROR'});
   applyVol();refresh();
   // Best effort saved preference. Browser may require an actual click on each page.
   if(enabled)startMusic();
   document.addEventListener('keydown',e=>{
     if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!(e.target.closest('input, textarea, select'))){e.preventDefault();toggle()}
   },true);
   window.addEventListener('pagehide',()=>{music.pause();if(impact)impact.pause();});
 }
 window.NexusAudio={play,isEnabled:()=>enabled&&!music.paused,toggle};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
