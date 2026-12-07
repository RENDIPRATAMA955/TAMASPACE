/* PRATAMA SPACE — local preferences and settings interactions. */
(() => {
  'use strict';
  const KEY = 'pratama-settings-v1';
  const defaults = { theme:'dark', accent:'blue', fontSize:'normal', reduceMotion:false, dailyGoal:20, jlpt:'N5', language:'id', sound:true, soundVolume:100, glassMotion:false };
  const $ = id => document.getElementById(id);
  const read = () => { try { return { ...defaults, ...(JSON.parse(localStorage.getItem(KEY) || '{}') || {}) }; } catch (e) { return { ...defaults }; } };
  let prefs = read();
  const save = (message) => {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { feedback('Penyimpanan perangkat tidak tersedia.'); return; }
    apply();
    window.dispatchEvent(new CustomEvent('pratama-language-change',{detail:{language:prefs.language}}));
    window.dispatchEvent(new CustomEvent('pratama-settings-change',{detail:{...prefs}}));
    if (message) feedback(message);
  };
  const feedback = message => { const node=$('settingsFeedback'); if(node) node.textContent=message; };
  const apply = () => {
    const root=document.documentElement;
    const systemLight=window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    root.dataset.appTheme=prefs.theme==='system'?(systemLight?'light':'dark'):prefs.theme;
    root.dataset.appAccent=prefs.accent;
    root.dataset.appFont=prefs.fontSize;
    root.classList.toggle('app-reduce-motion',!!prefs.reduceMotion);
  };
  apply();
  document.querySelectorAll('[data-settings-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const key=button.dataset.settingsToggle, panel=$('settings-'+key);
      const open=button.getAttribute('aria-expanded')!=='true';
      document.querySelectorAll('[data-settings-toggle]').forEach(other=>{
        other.setAttribute('aria-expanded','false');
        const otherPanel=$('settings-'+other.dataset.settingsToggle);
        if(otherPanel) otherPanel.hidden=true;
      });
      button.setAttribute('aria-expanded',String(open));
      if(panel) panel.hidden=!open;
    });
  });
  const bind=(id,field,convert=value=>value)=>{const el=$(id);if(!el)return;el.value=String(prefs[field]);el.addEventListener('change',()=>{prefs[field]=convert(el.value);save('Pengaturan tampilan berhasil disimpan.');});};
  bind('settingTheme','theme');
  bind('settingAccent','accent');
  bind('settingFont','fontSize');
  bind('settingGoal','dailyGoal',Number);
  bind('settingJlpt','jlpt');
  bind('settingLanguage','language');
  const glassMotion=$('settingGlassMotion');
  const motion=$('settingMotion');
  if(motion){
    motion.checked=!!prefs.reduceMotion;
    motion.addEventListener('change',()=>{
      if(motion.checked && prefs.glassMotion){
        motion.checked=false;
        feedback('Matikan Liquid Glass Motion terlebih dahulu jika ingin mengurangi animasi.');
        return;
      }
      prefs.reduceMotion=motion.checked;
      save('Preferensi animasi disimpan.');
    });
  }
  if(glassMotion){
    glassMotion.checked=!!prefs.glassMotion;
    if(prefs.glassMotion && prefs.reduceMotion){
      prefs.reduceMotion=false;
      if(motion) motion.checked=false;
      save();
    }
    glassMotion.addEventListener('change',async()=>{
      if(glassMotion.checked){
        if(prefs.reduceMotion){
          glassMotion.checked=false;
          feedback('Matikan Kurangi animasi terlebih dahulu untuk menggunakan Liquid Glass Motion.');
          return;
        }
        await window.PratamaGlassMotion?.enable?.();
        prefs.glassMotion=true;
        save('Liquid Glass Motion aktif. Gerakkan iPhone untuk melihat pantulan kaca.');
      }else{
        window.PratamaGlassMotion?.disable?.();
        prefs.glassMotion=false;
        save('Liquid Glass Motion dimatikan.');
      }
    });
  }
  const soundToggle=$('settingSound');
  if(soundToggle){
    soundToggle.checked=prefs.sound!==false;
    soundToggle.addEventListener('change',()=>{
      prefs.sound=soundToggle.checked;
      save(prefs.sound?'Sound effect diaktifkan.':'Sound effect dimatikan.');
      if(prefs.sound)window.PratamaSound?.play('toggle');
    });
  }
  const soundVolume=$('settingSoundVolume'),soundVolumeValue=$('settingSoundVolumeValue');
  const refreshSoundVolume=()=>{
    if(soundVolumeValue&&soundVolume)soundVolumeValue.textContent=soundVolume.value+'%';
  };
  if(soundVolume){
    soundVolume.value=String(prefs.soundVolume);
    refreshSoundVolume();
    soundVolume.addEventListener('input',refreshSoundVolume);
    soundVolume.addEventListener('change',()=>{
      prefs.soundVolume=Math.max(0,Math.min(100,Number(soundVolume.value)||0));
      save('Volume sound effect disimpan.');
    });
  }
  document.querySelectorAll('[data-sound-preview]').forEach(button=>{
    button.addEventListener('click',()=>{
      const name=button.dataset.soundPreview;
      if(prefs.sound===false){feedback('Aktifkan sound effect terlebih dahulu.');return;}
      window.PratamaSound?.preview(name);
    });
  });
  const notifyStatus=$('settingsNotificationStatus'), notifyButton=$('settingsEnableNotifications');
  const refreshNotification=()=>{
    if(!notifyStatus)return;
    if(!('Notification' in window)){notifyStatus.textContent='Browser ini tidak mendukung notifikasi.';if(notifyButton)notifyButton.disabled=true;return;}
    const state=Notification.permission;
    notifyStatus.textContent=state==='granted'?'Izin notifikasi sudah aktif.':state==='denied'?'Izin ditolak. Ubah melalui pengaturan situs di browser.':'Izin notifikasi belum diberikan.';
    if(notifyButton){notifyButton.disabled=state!=='default';notifyButton.textContent=state==='granted'?'Notifikasi sudah aktif':state==='denied'?'Izin diblokir browser':'Aktifkan izin notifikasi';}
  };
  if(notifyButton)notifyButton.addEventListener('click',async()=>{
    if(!('Notification' in window)){refreshNotification();return;}
    try{await Notification.requestPermission();refreshNotification();feedback('Status izin notifikasi diperbarui.');}
    catch(e){feedback('Browser tidak mengizinkan permintaan notifikasi.');}
  });
  refreshNotification();
  const exportButton=$('settingsExport');
  if(exportButton)exportButton.addEventListener('click',()=>{
    const data={application:'PRATAMA SPACE',exportedAt:new Date().toISOString(),preferences:prefs};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pratama-space-preferences.json';a.click();URL.revokeObjectURL(url);feedback('File preferensi berhasil disiapkan.');
  });
  const resetButton=$('settingsReset');
  if(resetButton)resetButton.addEventListener('click',()=>{
    if(!window.confirm('Kembalikan semua pengaturan aplikasi ke kondisi awal?'))return;
    window.PratamaGlassMotion?.disable?.();
    prefs={...defaults};save('Pengaturan dikembalikan ke kondisi awal.');
    bindValues();
  });
  function bindValues(){
    [['settingTheme','theme'],['settingAccent','accent'],['settingFont','fontSize'],['settingGoal','dailyGoal'],['settingJlpt','jlpt'],['settingLanguage','language']].forEach(([id,field])=>{if($(id))$(id).value=String(prefs[field]);});
    if(motion)motion.checked=!!prefs.reduceMotion;
    if(glassMotion)glassMotion.checked=!!prefs.glassMotion;
    if(soundToggle)soundToggle.checked=prefs.sound!==false;
    if(soundVolume){soundVolume.value=String(prefs.soundVolume);refreshSoundVolume();}
  }
  window.addEventListener('storage',event=>{if(event.key===KEY){prefs=read();apply();bindValues();window.dispatchEvent(new CustomEvent('pratama-settings-change',{detail:{...prefs}}));}});
})();
