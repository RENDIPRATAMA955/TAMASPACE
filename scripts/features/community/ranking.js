(()=>{
'use strict';
const $=id=>document.getElementById(id);
const LEVELS=[['Pemula',0],['Penjelajah',100],['Pembelajar',250],['Menengah',500],['Mahir',800],['Master',1200]];
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const maskName=value=>String(value||'Member').trim().split(/\s+/).map(word=>word.slice(0,3)+'*'.repeat(Math.max(0,word.length-3))).join(' ');
const maskId=value=>{const compact=String(value||'').replace(/-/g,'').toUpperCase();return compact.length>8?compact.slice(0,4)+'******'+compact.slice(-3):'****';};
const levelFor=points=>LEVELS.reduce((result,item)=>points>=item[1]?item[0]:result,'Pemula');
const initials=value=>String(value||'M').split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toUpperCase();
const avatarMarkup=(url,name,large=false)=>{
 const safe=String(url||'').trim();
 const valid=/^https:\/\//i.test(safe);
 return '<span class="ranking-avatar'+(large?' ranking-avatar-large':'')+'">'+(valid?'<img src="'+escapeHTML(safe)+'" alt="Foto profil '+escapeHTML(name)+'" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'<span>'+escapeHTML(initials(name))+'</span></span>';
};
const showError=message=>{$('rankingPodium').innerHTML='<div class="ranking-empty">'+escapeHTML(message)+'</div>';$('rankingList').innerHTML='<li class="ranking-empty">'+escapeHTML(message)+'</li>';$('rankingStatus').textContent=message;};
const render=rows=>{
 const podium=$('rankingPodium'),list=$('rankingList');
 $('rankingTotal').textContent=rows.length+' MEMBER';
 if(!rows.length){showError('Belum ada data member untuk ditampilkan.');return;}
 const top=rows.slice(0,3);
 const positions=[{rank:2,medal:'Ⅱ',cls:'rank-2'},{rank:1,medal:'Ⅰ',cls:'rank-1'},{rank:3,medal:'Ⅲ',cls:'rank-3'}];
 podium.innerHTML=positions.map(item=>{
  const p=top[item.rank-1];if(!p)return '<div class="ranking-podium-card '+item.cls+' ranking-empty">—</div>';
  const name=maskName(p.display_name||p.username);
  return '<article class="ranking-podium-card '+item.cls+'"><div class="ranking-medal">'+item.medal+'</div>'+avatarMarkup(p.avatar_url,name,true)+'<strong class="ranking-member-name">'+escapeHTML(name)+'</strong><span class="ranking-member-level">'+escapeHTML(p.level||levelFor(p.points))+'</span><span class="ranking-points">'+Number(p.points||0).toLocaleString('id-ID')+' <small>POIN</small></span></article>';
 }).join('');
 list.innerHTML=rows.map((p,index)=>{
  const name=maskName(p.display_name||p.username);
  return '<li class="ranking-row"><span class="ranking-position">#'+(index+1)+'</span><span class="ranking-identity">'+avatarMarkup(p.avatar_url,name)+'<span class="ranking-identity-text"><strong>'+escapeHTML(name)+'</strong><small>ID '+escapeHTML(maskId(p.id))+'</small></span></span><span class="ranking-row-points">'+Number(p.points||0).toLocaleString('id-ID')+'</span></li>';
 }).join('');
 $('rankingUpdated').textContent='DIPERBARUI '+new Intl.DateTimeFormat('id-ID',{hour:'2-digit',minute:'2-digit'}).format(new Date());
 $('rankingStatus').textContent='Menampilkan '+rows.length+' member berdasarkan poin tertinggi.';
};
async function start(){
 const auth=window.PratamaAuth;
 const db=auth?await auth.ready:null;
 if(!db){showError('Layanan peringkat belum terhubung ke database.');return;}
 const {data:sessionData}=await db.auth.getSession();
 if(!sessionData.session){showError('Masuk dengan akun Google untuk melihat peringkat seluruh member.');return;}
 const {data,error}=await db.from('profiles').select('id,username,display_name,avatar_url,points,level').order('points',{ascending:false}).order('created_at',{ascending:true});
 if(error){showError('Peringkat belum dapat dimuat. Pastikan tabel profiles dan izin database sudah aktif.');return;}
 render(data||[]);
 db.channel('member-ranking-live').on('postgres_changes',{event:'*',schema:'public',table:'profiles'},async()=>{
  const refreshed=await db.from('profiles').select('id,username,display_name,avatar_url,points,level').order('points',{ascending:false}).order('created_at',{ascending:true});
  if(!refreshed.error)render(refreshed.data||[]);
 }).subscribe();
}
start().catch(()=>showError('Terjadi kendala saat memuat peringkat.'));
})();