(()=>{
'use strict';
const $=id=>document.getElementById(id);
const safeGet=(key,fallback)=>{try{const v=localStorage.getItem(key);return v===null?fallback:v;}catch(e){return fallback;}};
const safeSet=(key,value)=>{try{localStorage.setItem(key,value);return true;}catch(e){return false;}};
const notes=$('quickNotes'),notesCount=$('notesCount'),notesStatus=$('notesStatus'),clearNotes=$('clearNotes');
if(notes&&notesCount&&notesStatus){
 notes.value=safeGet('pusatkita-notes','');
 const updateCount=()=>{notesCount.textContent=notes.value.length+' / 5000';};
 updateCount();
 let saveTimer=null;
 notes.addEventListener('input',()=>{
  updateCount();notesStatus.textContent='MENYIMPAN...';
  if(saveTimer!==null)window.clearTimeout(saveTimer);
  saveTimer=window.setTimeout(()=>{const ok=safeSet('pusatkita-notes',notes.value);notesStatus.textContent=ok?'TERSIMPAN':'PENYIMPANAN TIDAK TERSEDIA';},250);
 });
 clearNotes?.addEventListener('click',()=>{
  if(!notes.value)return;
  if(!window.confirm('Hapus semua catatan yang tersimpan di perangkat ini?'))return;
  notes.value='';safeSet('pusatkita-notes','');updateCount();notesStatus.textContent='CATATAN DIHAPUS';
 });
}
const form=$('taskForm'),input=$('taskInput'),list=$('taskList'),counter=$('taskCounter'),summary=$('taskSummary'),clearCompleted=$('clearCompleted');
if(form&&input&&list&&counter&&summary){
 let tasks=[];try{tasks=JSON.parse(safeGet('pusatkita-tasks','[]'));if(!Array.isArray(tasks))tasks=[];}catch(e){tasks=[];}
 const save=()=>safeSet('pusatkita-tasks',JSON.stringify(tasks));
 const render=()=>{
  list.replaceChildren();
  tasks.forEach(task=>{
   const li=document.createElement('li');li.className='task-item'+(task.done?' done':'');
   const check=document.createElement('input');check.type='checkbox';check.checked=!!task.done;check.setAttribute('aria-label','Tandai tugas selesai');
   check.addEventListener('change',()=>{window.PratamaSound?.play(check.checked?'correct':'toggle');task.done=check.checked;save();render();});
   const label=document.createElement('span');label.textContent=task.text;
   const del=document.createElement('button');del.type='button';del.className='task-delete';del.textContent='×';del.setAttribute('aria-label','Hapus tugas');
   del.addEventListener('click',()=>{window.PratamaSound?.play('close');tasks=tasks.filter(item=>item.id!==task.id);save();render();});
   li.append(check,label,del);list.append(li);
  });
  const done=tasks.filter(t=>t.done).length;
  counter.textContent=done+' / '+tasks.length+' selesai';
  summary.textContent=tasks.length?((tasks.length-done)+' tugas tersisa'):'Belum ada tugas';
 };
 form.addEventListener('submit',event=>{
  event.preventDefault();const text=input.value.trim();if(!text)return;
  tasks.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),text,done:false});window.PratamaSound?.play('saved');
  save();render();input.value='';input.focus();
 });
 clearCompleted?.addEventListener('click',()=>{window.PratamaSound?.play('close');tasks=tasks.filter(t=>!t.done);save();render();});
 render();
}
})();

/* PUSATKITA SUPABASE GUESTBOOK */
(()=>{
 'use strict';
 const form=document.getElementById('guestbookForm');
 const feed=document.getElementById('guestbookFeed');
 if(!form||!feed)return;
 const $=id=>document.getElementById(id);
 const nameInput=$('guestbookName'),messageInput=$('guestbookMessage'),websiteInput=$('guestbookWebsite');
 const status=$('guestbookStatus'),submit=$('guestbookSubmit'),count=$('guestbookCount'),total=$('guestbookTotal');
 const config=window.PUSATKITA_SUPABASE_CONFIG||{};
 const configured=typeof config.url==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url)&&typeof config.anonKey==='string'&&config.anonKey.length>30&&!config.anonKey.includes('YOUR_');
 const showMessage=(message,kind='info')=>{status.textContent=message;status.dataset.state=kind;};
 const empty=(message)=>{feed.replaceChildren();const p=document.createElement('p');p.className='guestbook-empty';p.textContent=message;feed.append(p);};
 messageInput.addEventListener('input',()=>{count.textContent=messageInput.value.length+' / 500';});
 if(!configured){empty('Guestbook menunggu konfigurasi Supabase.');total.textContent='BELUM TERHUBUNG';showMessage('Database belum dikonfigurasi. Admin perlu mengisi URL dan anon key Supabase.');submit.disabled=true;return;}
 if(!window.supabase||typeof window.supabase.createClient!=='function'){empty('Layanan database tidak dapat dimuat.');total.textContent='KONEKSI GAGAL';showMessage('Library Supabase gagal dimuat. Periksa koneksi internet.','error');submit.disabled=true;return;}
 const client=window.supabase.createClient(config.url,config.anonKey);
 const renderEntries=entries=>{
  feed.replaceChildren();
  if(!entries.length){empty('Belum ada pesan yang dipublikasikan. Jadilah yang pertama meninggalkan pesan.');total.textContent='0 PESAN';return;}
  entries.forEach(entry=>{
   const article=document.createElement('article');article.className='guestbook-entry';
   const top=document.createElement('div');top.className='guestbook-entry-top';
   const name=document.createElement('strong');name.className='guestbook-entry-name';name.textContent=entry.name;
   const date=document.createElement('time');date.className='guestbook-entry-date';
   const parsed=new Date(entry.created_at);date.dateTime=Number.isNaN(parsed.getTime())?'':parsed.toISOString();date.textContent=Number.isNaN(parsed.getTime())?'':new Intl.DateTimeFormat('id-ID',{dateStyle:'medium'}).format(parsed);
   const message=document.createElement('p');message.className='guestbook-entry-message';message.textContent=entry.message;
   top.append(name,date);article.append(top,message);feed.append(article);
  });
  total.textContent=entries.length+' PESAN';
 };
 const loadEntries=async()=>{
  const {data,error}=await client.from('guestbook_entries').select('id,name,message,created_at').eq('is_approved',true).order('created_at',{ascending:false}).limit(50);
  if(error){empty('Pesan belum dapat dimuat. Pastikan tabel dan kebijakan database sudah disiapkan.');total.textContent='GAGAL MEMUAT';return;}
  renderEntries(data||[]);
 };
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(websiteInput.value.trim())return;
  const name=nameInput.value.trim(),message=messageInput.value.trim();
  if(name.length<2||name.length>40||message.length<5||message.length>500){showMessage('Nama harus 2–40 karakter dan pesan 5–500 karakter.','error');return;}
  submit.disabled=true;submit.textContent='Mengirim...';showMessage('Mengirim pesan...');
  const {error}=await client.from('guestbook_entries').insert({name,message});
  submit.disabled=false;submit.innerHTML='Kirim pesan <span>↗</span>';
  if(error){showMessage('Pesan gagal dikirim. Coba lagi beberapa saat.','error');return;}
  form.reset();count.textContent='0 / 500';showMessage('Pesan berhasil dikirim dan menunggu persetujuan admin.','success');window.PratamaSound?.play('saved');
  await loadEntries();
 });
 loadEntries();
})();
