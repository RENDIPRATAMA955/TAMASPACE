(() => {
 'use strict';
 const init=async()=>{
  const card=document.getElementById('financialReplayCard'),content=card&&card.querySelector('.financial-replay-content'),lock=document.getElementById('financialReplayLock'),button=document.getElementById('financialLoginButton'),error=document.getElementById('financialLoginError');
  if(!card||!content||!lock||!button)return;
  const render=session=>{const locked=!session;content.classList.toggle('is-locked',locked);content.setAttribute('aria-hidden',String(locked));lock.hidden=!locked;if(locked)content.setAttribute('inert','');else content.removeAttribute('inert');};
  const auth=window.PratamaAuth;
  if(!auth){render(null);button.disabled=true;error.textContent='Layanan login belum siap. Muat ulang halaman.';return;}
  button.addEventListener('click',async()=>{if(typeof auth.signIn!=='function'){error.textContent='Login belum tersedia. Periksa koneksi lalu coba lagi.';return;}button.disabled=true;button.textContent='Menghubungkan...';error.textContent='';const result=await auth.signIn();if(result){error.textContent='Login gagal: '+(result.message||'silakan coba lagi.');button.disabled=false;button.textContent='Login untuk Membuka';}});
  try{await auth.ready;}catch(e){}
  render(auth.session);
  window.addEventListener('pratama-auth-change',event=>render(event.detail&&event.detail.session));
  window.addEventListener('community-auth-ready',()=>render(auth.session));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();