(()=>{
'use strict';
const display=document.getElementById('focusDisplay');
const mode=document.getElementById('focusMode');
const startButton=document.getElementById('focusStart');
const resetButton=document.getElementById('focusReset');
const testBellButton=document.getElementById('focusTestBell');
const feedback=document.getElementById('focusFeedback');
const status=document.querySelector('.focus-card .workspace-live');
const visual=document.getElementById('focusVisual');
const presets=[...document.querySelectorAll('.focus-preset')];
if(!display||!mode||!startButton||!resetButton||!feedback)return;

const STORAGE_KEY='pratama-focus-session-v2';
const DEFAULT_MINUTES=25;
let ticker=null;
let audioContext=null;
let lastBubbleSecond=-1;
let session=loadSession()||{status:'idle',duration:DEFAULT_MINUTES*60,remaining:DEFAULT_MINUTES*60,mode:'FOKUS',targetAt:null,startedAt:null,completedSessions:0,totalFocusSeconds:0,lastTickAt:null};

function loadSession(){
 try{const value=localStorage.getItem(STORAGE_KEY);if(!value)return null;const parsed=JSON.parse(value);if(!parsed||typeof parsed!=='object')return null;return parsed;}catch(error){return null;}
}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(session));}catch(error){feedback.textContent='Penyimpanan sesi tidak tersedia di browser ini.';}}
function format(seconds){const safe=Math.max(0,Math.ceil(seconds));return String(Math.floor(safe/60)).padStart(2,'0')+':'+String(safe%60).padStart(2,'0');}
function setStatus(label,active){if(status){status.innerHTML='<i></i> '+label;status.classList.toggle('is-running',!!active);}}
function updateBubbles(){
 if(!visual)return;
 const elapsed=session.status==='running'?Math.max(0,session.duration-Math.max(0,(session.targetAt-Date.now())/1000)):session.duration-session.remaining;
 const second=Math.floor(elapsed);
 visual.style.setProperty('--focus-progress',String(Math.min(1,Math.max(0,elapsed/session.duration))));
 visual.dataset.second=String(second%60);
 visual.dataset.minute=String(Math.floor(second/60));
 visual.classList.toggle('is-active',session.status==='running');
 if(second!==lastBubbleSecond){
  lastBubbleSecond=second;
  visual.querySelectorAll('.focus-tick-bubble,.focus-minute-bubble').forEach(node=>node.remove());
  const secondBubbles=Math.min(8,(second%60)+1);
  for(let i=0;i<secondBubbles;i++){
   const bubble=document.createElement('span');
   bubble.className='focus-tick-bubble';
   bubble.setAttribute('aria-hidden','true');
   bubble.style.setProperty('--tick-left',(8+((i*13+second*7)%84))+'%');
   bubble.style.setProperty('--tick-delay',(-((i*1.7)%8))+'s');
   visual.append(bubble);
  }
  const minuteBubbles=Math.min(4,Math.floor(second/60));
  for(let i=0;i<minuteBubbles;i++){
   const bubble=document.createElement('span');
   bubble.className='focus-minute-bubble';
   bubble.setAttribute('aria-hidden','true');
   bubble.style.setProperty('--minute-left',(18+i*19)+'%');
   bubble.style.setProperty('--minute-delay',(-i*2)+'s');
   visual.append(bubble);
  }
 }
}
function render(){
 display.textContent=format(session.remaining);
 const selected=presets.find(button=>Number(button.dataset.minutes)*60===session.duration&&button.dataset.mode===session.mode);
 presets.forEach(button=>button.classList.toggle('active',button===selected));
 mode.textContent='MODE '+session.mode+' · '+Math.round(session.duration/60)+' MENIT';
 if(session.status==='running'){
  startButton.textContent='Jeda';feedback.textContent='Tetap fokus pada satu hal.';setStatus('FOCUSING',true);
 }else if(session.status==='paused'){
  startButton.textContent='Lanjutkan';feedback.textContent='Timer dijeda. Lanjutkan saat siap.';setStatus('PAUSED',false);
 }else if(session.status==='finished'){
  startButton.textContent='Mulai lagi';feedback.textContent='Sesi selesai. Ambil jeda sejenak sebelum melanjutkan.';setStatus('COMPLETED',false);
 }else{
  startButton.textContent='Mulai Fokus';feedback.textContent='Siap mulai? Pilih durasi lalu tekan Mulai.';setStatus('READY',false);
 }
 updateBubbles();
}
function getAudioContext(){
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)return null;
 if(!audioContext)audioContext=new AudioContextClass();
 return audioContext;
}
async function playBell(){
 // Audio selalu aktif. Jangan membaca preferences.sound karena kontrol suara sudah dihapus.
 // PratamaSound menangani pembukaan AudioContext sesuai kebijakan Safari.
 if(window.PratamaSound){window.PratamaSound.play('timer');return;}
 const context=getAudioContext();
 if(!context){feedback.textContent='Audio tidak didukung browser ini.';return;}
 try{if(context.state==='suspended')await context.resume();}catch(error){feedback.textContent='Izinkan audio browser untuk mendengar bel.';return;}
 const now=context.currentTime;
 [0,0.58,1.16].forEach((offset)=>{
  [880,1320,1760].forEach((frequency,index)=>{
   const oscillator=context.createOscillator();
   const gain=context.createGain();
   oscillator.type='sine';
   oscillator.frequency.setValueAtTime(frequency,now+offset);
   gain.gain.setValueAtTime(0.0001,now+offset);
   gain.gain.exponentialRampToValueAtTime(index===0?0.16:0.045,now+offset+0.018);
   gain.gain.exponentialRampToValueAtTime(0.0001,now+offset+1.05);
   oscillator.connect(gain);gain.connect(context.destination);
   oscillator.start(now+offset);oscillator.stop(now+offset+1.08);
  });
 });
}
function finish(){
 if(session.status!=='running')return;
 session.remaining=0;session.status='finished';session.targetAt=null;
 if(session.mode==='FOKUS'){session.completedSessions=(session.completedSessions||0)+1;session.totalFocusSeconds=(session.totalFocusSeconds||0)+session.duration;}
 save();render();
 playBell();
 try{if(navigator.vibrate)navigator.vibrate([180,90,180,90,360]);}catch(error){}
 try{if('Notification'in window&&Notification.permission==='granted')new Notification('PRATAMA SPACE',{body:'Sesi fokus selesai. Waktunya beristirahat.'});}catch(error){}
}
function refresh(){
 if(session.status!=='running')return;
 session.remaining=Math.max(0,Math.ceil((session.targetAt-Date.now())/1000));
 if(session.remaining<=0){finish();return;}
 render();
}
function stopTicker(){if(ticker!==null)window.clearInterval(ticker);ticker=null;}
function startTicker(){stopTicker();ticker=window.setInterval(refresh,250);}
function start(){
 if(session.status==='running')return;
 window.PratamaSound?.play('open');
 if(session.status==='finished'||session.remaining<=0)session.remaining=session.duration;
 session.status='running';session.startedAt=session.startedAt||Date.now();session.targetAt=Date.now()+session.remaining*1000;session.lastTickAt=Date.now();
 save();render();startTicker();
}
function pause(){
 if(session.status!=='running')return;
 window.PratamaSound?.play('close');
 refresh();if(session.status!=='running')return;
 session.status='paused';session.targetAt=null;session.lastTickAt=Date.now();save();stopTicker();render();
}
function reset(){
 window.PratamaSound?.play('tap');
 stopTicker();session.status='idle';session.remaining=session.duration;session.targetAt=null;session.startedAt=null;session.lastTickAt=null;save();render();
}
presets.forEach(button=>button.addEventListener('click',()=>{
 if(session.status==='running')return;
 window.PratamaSound?.play('toggle');
 const minutes=Math.max(1,Math.min(180,Number(button.dataset.minutes)||DEFAULT_MINUTES));
 session.duration=minutes*60;session.remaining=session.duration;session.mode=button.dataset.mode||'FOKUS';session.status='idle';session.targetAt=null;session.startedAt=null;save();render();
}));
startButton.addEventListener('click',()=>{
 const context=getAudioContext();
 if(context&&context.state==='suspended')context.resume().catch(()=>{});
 session.status==='running'?pause():start();
});
resetButton.addEventListener('click',reset);
if(testBellButton)testBellButton.addEventListener('click',playBell);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
window.addEventListener('pageshow',refresh);
window.addEventListener('storage',event=>{
 if(event.key!==STORAGE_KEY||!event.newValue)return;
 try{const incoming=JSON.parse(event.newValue);if(incoming&&typeof incoming==='object'){session=incoming;if(session.status==='running')startTicker();else stopTicker();render();}}catch(error){}
});
if(session.status==='running'){
 if(!Number.isFinite(session.targetAt)){session.status='paused';session.targetAt=null;save();}
 else {refresh();if(session.status==='running')startTicker();}
}
render();
if('Notification'in window&&Notification.permission==='default'){
 // Notifikasi hanya diminta setelah tindakan pengguna, bukan saat halaman dimuat.
 startButton.addEventListener('click',()=>{if(Notification.permission==='default')Notification.requestPermission().catch(()=>{});},{once:true});
}
})();
