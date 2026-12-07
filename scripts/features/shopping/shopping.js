(() => {
 'use strict';
 const KEY='pratama-shopping-list-v1';
 const $=(id)=>document.getElementById(id);
 const form=$('shoppingForm'),nameInput=$('shoppingItemName'),qtyInput=$('shoppingQuantity'),priceInput=$('shoppingPrice'),list=$('shoppingItems');
 let state={title:'Belanja saya',items:[]};
 try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved&&Array.isArray(saved.items))state={title:String(saved.title||'Belanja saya'),items:saved.items.filter(x=>x&&typeof x.name==='string').map(x=>({id:String(x.id||Date.now()+Math.random()),name:x.name,quantity:Math.max(1,Math.floor(Number(x.quantity)||1)),price:x.price===null||x.price===undefined||x.price===''?null:Math.max(0,Math.floor(Number(x.price)||0)),done:!!x.done}))};}catch(e){}
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));$('shoppingSaved').textContent='Tersimpan otomatis di perangkat ini';}catch(e){$('shoppingSaved').textContent='Penyimpanan perangkat tidak tersedia';}};
 const render=()=>{
  $('shoppingListName').value=state.title;
  const total=state.items.length,done=state.items.filter(x=>x.done).length;
  $('shoppingCount').textContent=total+' barang';$('shoppingProgress').textContent=done+' / '+total+' selesai';
  list.replaceChildren();
  if(!total){const li=document.createElement('li');li.className='shopping-empty';li.textContent='Belum ada barang. Tambahkan kebutuhan belanjamu di atas.';list.append(li);return;}
  state.items.forEach(item=>{
   const li=document.createElement('li');li.className='shopping-item'+(item.done?' is-done':'');
   const check=document.createElement('input');check.type='checkbox';check.className='shopping-check';check.checked=item.done;check.setAttribute('aria-label','Tandai '+item.name+' sudah dibeli');check.addEventListener('change',()=>{item.done=check.checked;persist();render();});
   const label=document.createElement('span');label.className='shopping-item-name';label.textContent=item.name;
   const qty=document.createElement('span');qty.className='shopping-item-quantity';qty.textContent=String(item.quantity);
   const price=document.createElement('span');price.className='shopping-item-price';price.textContent=item.price===null?'':String(item.price);
   const del=document.createElement('button');del.type='button';del.className='shopping-delete';del.textContent='×';del.setAttribute('aria-label','Hapus '+item.name);del.addEventListener('click',()=>{state.items=state.items.filter(x=>x.id!==item.id);persist();render();});
   li.append(check,label,qty,price,del);list.append(li);
  });
 };
 $('shoppingListName').addEventListener('input',e=>{state.title=e.target.value.slice(0,48);persist();});
 form.addEventListener('submit',e=>{e.preventDefault();const name=nameInput.value.trim(),quantity=Math.floor(Number(qtyInput.value)),rawPrice=priceInput.value.trim(),price=rawPrice===''?null:Number(rawPrice);if(!name||!Number.isFinite(quantity)||quantity<1||quantity>9999|| (price!==null&&(!Number.isFinite(price)||price<0||price>999999999||!Number.isInteger(price))))return;state.items.push({id:(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random()),name,quantity,price,done:false});persist();render();nameInput.value='';qtyInput.value='1';priceInput.value='';nameInput.focus();});
 $('shoppingClear').addEventListener('click',()=>{if(!state.items.length)return;if(!window.confirm('Kosongkan semua barang dalam daftar ini?'))return;state.items=[];persist();render();});
 const rounded=(ctx,x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
 $('shoppingExport').addEventListener('click',()=>{
  if(!state.items.length){$('shoppingExportStatus').textContent='Tambahkan barang terlebih dahulu sebelum membuat PNG.';return;}
  const light=document.documentElement.dataset.appTheme==='light',canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const width=1200,pad=84,rowH=88,headerH=310,footerH=125,height=headerH+state.items.length*rowH+footerH;
  canvas.width=width;canvas.height=Math.max(700,height);
  const bg=light?'#f1f5fb':'#07101f',panel=light?'#ffffff':'#101d30',ink=light?'#17243a':'#f1f6ff',muted=light?'#63738a':'#9aabc0',line=light?'#dce5f0':'#26364d',accent=light?'#16779a':'#75d9f4';
  ctx.fillStyle=bg;ctx.fillRect(0,0,width,canvas.height);
  ctx.save();ctx.translate(width/2,canvas.height/2);ctx.rotate(-Math.PI/7);ctx.font='800 54px Inter, Arial';ctx.fillStyle=light?'rgba(28,83,130,.055)':'rgba(160,205,255,.055)';ctx.textAlign='center';for(let y=-canvas.height;y<canvas.height*1.5;y+=230){for(let x=-width;x<width*1.5;x+=650)ctx.fillText('PRATAMA SPACE',x,y);}ctx.restore();
  const x=pad,w=width-pad*2;ctx.fillStyle=panel;rounded(ctx,x,48,w,canvas.height-96,28);ctx.fill();
  ctx.textAlign='left';ctx.fillStyle=accent;ctx.font='800 23px Inter, Arial';ctx.fillText('PRATAMA SPACE  /  SHOPPING LIST',x+54,118);
  ctx.fillStyle=ink;ctx.font='800 54px Inter, Arial';ctx.fillText('DAFTAR BELANJA',x+54,195);
  ctx.fillStyle=muted;ctx.font='500 24px Inter, Arial';ctx.fillText((state.title||'Belanja saya').slice(0,42),x+54,245);
  const date=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric'}).format(new Date());ctx.textAlign='right';ctx.fillText(date,x+w-54,245);
  ctx.textAlign='left';ctx.strokeStyle=line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+54,278);ctx.lineTo(x+w-54,278);ctx.stroke();
  let y=headerH;state.items.forEach((item,i)=>{const iy=y+i*rowH;ctx.fillStyle=light?'#edf3f9':'#16263b';rounded(ctx,x+42,iy,w-84,rowH-10,14);ctx.fill();ctx.strokeStyle=item.done?accent:line;ctx.lineWidth=2;ctx.strokeRect(x+66,iy+25,25,25);if(item.done){ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x+71,iy+37);ctx.lineTo(x+78,iy+44);ctx.lineTo(x+89,iy+29);ctx.stroke();}ctx.textAlign='left';ctx.fillStyle=item.done?muted:ink;ctx.font='650 29px Inter, Arial';ctx.fillText(item.name.slice(0,52),x+116,iy+47);if(item.done)ctx.fillStyle=muted;ctx.textAlign='right';ctx.font='800 30px Inter, Arial';ctx.fillText(String(item.quantity),x+w-220,iy+47);if(item.price!==null&&item.price!==undefined){ctx.textAlign='right';ctx.fillStyle=muted;ctx.font='700 25px Inter, Arial';ctx.fillText(String(item.price),x+w-72,iy+47);}});
  ctx.textAlign='left';ctx.fillStyle=muted;ctx.font='500 20px Inter, Arial';ctx.fillText(state.items.filter(i=>i.done).length+' dari '+state.items.length+' barang sudah dibeli',x+54,canvas.height-112);
  ctx.textAlign='right';ctx.fillStyle=accent;ctx.font='800 18px Inter, Arial';ctx.fillText('PRATAMA SPACE',x+w-54,canvas.height-112);
  canvas.toBlob(blob=>{if(!blob){$('shoppingExportStatus').textContent='PNG tidak berhasil dibuat. Coba lagi.';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='daftar-belanja-pratama-space.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);$('shoppingExportStatus').textContent='PNG berhasil dibuat.';},'image/png');
 });
 const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();
 render();
})();