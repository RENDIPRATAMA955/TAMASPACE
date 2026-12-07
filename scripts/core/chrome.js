/* PRATAMA SPACE — perilaku header bersama: menu, pemutar musik, tahun di footer.
   Dipakai semua halaman (sebelumnya disalin sebagai skrip inline di tiap halaman). */
(() => {
'use strict';
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
const musicButton=document.getElementById('musicButton'),musicPanel=document.getElementById('musicPanel');
const siteMusic=document.getElementById('siteMusic'),musicPlay=document.getElementById('musicPlay'),musicProgress=document.getElementById('musicProgress'),musicTime=document.getElementById('musicTime'),musicStatus=document.getElementById('musicStatus');
// Pemutar musik bersifat opsional: bila markup-nya tidak ada di halaman, berhenti di sini tanpa error.
if (!musicButton || !musicPanel || !siteMusic || !musicPlay || !musicProgress || !musicTime || !musicStatus) return;
const closeMenu=()=>{};
const closeMusic=()=>{musicPanel.hidden=true;musicButton.classList.remove('is-active');musicButton.setAttribute('aria-expanded','false');};
musicButton.addEventListener('click',()=>{window.PratamaSound?.play(musicPanel.hidden?'open':'close');const open=musicPanel.hidden;closeMenu();musicPanel.hidden=!open;musicButton.classList.toggle('is-active',open);musicButton.setAttribute('aria-expanded',String(open));});
const formatMusicTime=value=>{if(!Number.isFinite(value))return '--:--';const m=Math.floor(value/60),s=Math.floor(value%60);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');};
musicPlay.addEventListener('click',async()=>{window.PratamaSound?.play(siteMusic.paused?'tap':'close');try{if(siteMusic.paused)await siteMusic.play();else siteMusic.pause();}catch(error){musicStatus.innerHTML='<i></i> AUDIO UNAVAILABLE';}});
siteMusic.addEventListener('play',()=>{musicPlay.innerHTML='<span>Ⅱ</span>';musicPlay.setAttribute('aria-label','Jeda musik');musicStatus.innerHTML='<i></i> PLAYING';musicButton.classList.add('is-active');});
siteMusic.addEventListener('pause',()=>{musicPlay.innerHTML='<span>▶</span>';musicPlay.setAttribute('aria-label','Putar musik');musicStatus.innerHTML='<i></i> PAUSED';musicButton.classList.remove('is-active');});
siteMusic.addEventListener('loadedmetadata',()=>{musicTime.textContent='00:00 / '+formatMusicTime(siteMusic.duration);});
siteMusic.addEventListener('timeupdate',()=>{if(Number.isFinite(siteMusic.duration)&&siteMusic.duration>0){musicProgress.value=String(siteMusic.currentTime/siteMusic.duration*100);musicTime.textContent=formatMusicTime(siteMusic.currentTime)+' / '+formatMusicTime(siteMusic.duration);}});
musicProgress.addEventListener('input',()=>{if(Number.isFinite(siteMusic.duration)&&siteMusic.duration>0)siteMusic.currentTime=(Number(musicProgress.value)/100)*siteMusic.duration;});
siteMusic.addEventListener('ended',()=>{musicProgress.value='0';});
siteMusic.addEventListener('error',()=>{musicStatus.innerHTML='<i></i> AUDIO FILE MISSING';musicPlay.disabled=true;});
document.addEventListener('click',event=>{if(!event.target.closest('.topbar')){closeMenu();closeMusic();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeMenu();closeMusic();}});
})();
