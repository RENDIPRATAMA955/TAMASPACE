/* Market Bar Replay — unified instrument selector. Binance Spot + Binance Futures (OANDA/Twelve Data loader tersedia sebagai opsi berbayar). */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const els = {
    symbol: $('symbolSelect'), interval: $('intervalSelect'), date: $('startDate'),
    load: $('loadData'), play: $('playPause'), back: $('stepBack'), next: $('stepForward'),
    speed: $('speedSelect'), range: $('replayRange'), chart: $('replayChart'),
    status: $('dataStatus'), message: $('replayMessage'), symbolLabel: $('chartSymbol'),
    intervalLabel: $('chartInterval'), price: $('currentPrice'), count: $('candleCount'),
    time: $('candleTime'), statPrice: $('statPrice'), progress: $('progressLabel'),
    provider: $('dataProvider'), providerNote: $('dataProviderNote'), enterReplay: $('enterReplay'), returnLive: $('returnLive')
  };
  if (!els.chart || !window.LightweightCharts || !els.symbol) {
    if (els.message) els.message.textContent = 'Chart tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.';
    return;
  }

  const BINANCE_SPOT = 'https://api.binance.com/api/v3';
  const BINANCE_FUT = 'https://fapi.binance.com/fapi/v1';
  const instruments = {
    BTCUSDT: {label:'BTC/USDT',market:'crypto',provider:'Binance Spot',api:BINANCE_SPOT,pair:'BTCUSDT'},
    ETHUSDT: {label:'ETH/USDT',market:'crypto',provider:'Binance Spot',api:BINANCE_SPOT,pair:'ETHUSDT'},
    USD_IDR: {label:'USD/IDR',market:'idr',provider:'Twelve Data · Historical Cross Rate',pair:'USD_IDR'},
    JPY_IDR: {label:'JPY/IDR',market:'idr',provider:'Twelve Data · Historical Cross Rate',pair:'JPY_IDR'},
    XAU_USD: {label:'XAU/USD',market:'oanda',provider:'OANDA · XAU/USD',pair:'XAU_USD'}
  };
  /* Cadangan otomatis bila sumber resmi (Worker) gagal. JPY/IDR tidak punya cadangan. */
  const fallbackFeeds = {
    USD_IDR: {label:'USD/IDR',provider:'Binance Spot · USDT/IDR',api:BINANCE_SPOT,pair:'USDTIDR',note:'kurs USDT ke rupiah, bukan kurs bank'},
    XAU_USD: {label:'XAU/USD',provider:'Binance Futures · XAUUSDT',api:BINANCE_FUT,pair:'XAUUSDT',note:'perpetual emas, bukan harga spot murni'}
  };
  const intervals = {'1m':'1 menit','5m':'5 menit','15m':'15 menit','30m':'30 menit','1h':'1 jam','4h':'4 jam','1d':'1 hari'};
  const oandaGranularity = {'1m':'M1','5m':'M5','15m':'M15','30m':'M30','1h':'H1','4h':'H4','1d':'D'};
  const now = new Date();
  now.setDate(now.getDate() - 7);
  els.date.value = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  // Restore the last replay selection before the first data request.
  let savedReplaySession = null;
  try {
    savedReplaySession = JSON.parse(localStorage.getItem('ps-replay-session-v1') || 'null');
    if (savedReplaySession) {
      if (savedReplaySession.symbol && els.symbol.querySelector('option[value="'+savedReplaySession.symbol+'"]')) els.symbol.value=savedReplaySession.symbol;
      if (savedReplaySession.interval && els.interval.querySelector('option[value="'+savedReplaySession.interval+'"]')) els.interval.value=savedReplaySession.interval;
      if (savedReplaySession.date) els.date.value=savedReplaySession.date;
    }
  } catch (_) { savedReplaySession=null; }

  let candles = [], cursor = -1, replayStartIndex = 0, replayMode = false, liveQuote = null, timer = null, chart, series, scaleMode = 'normal';
  const indicatorSeries = {};
  const drawings = [];
  let drawingMode = false, crosshairEnabled = true;
  const fmt = (n) => Number(n).toLocaleString('en-US',{maximumFractionDigits:8});
  const activeInstrument = () => instruments[els.symbol.value];
  const setStatus = (text, ready=false) => {
    els.status.lastChild.textContent=' '+text;
    els.status.classList.toggle('is-ready',ready);
  };
  const stop = () => { if(timer){clearInterval(timer);timer=null;} els.play.textContent='▶ Putar'; };
  const updateInstrumentInfo = () => {
    const item=activeInstrument();
    if(!item)return;
    els.symbolLabel.textContent=item.label;
    els.provider.textContent=item.provider;
    els.providerNote.textContent=item.market==='crypto'?(item.note||'Data publik · OHLCV')
      :item.market==='oanda'?'Mid-price · OHLC · OANDA API'
      :'Historical cross-rate OHLC · Twelve Data';
    els.message.textContent=item.market==='idr'
      ? item.label+' memakai historical cross-rate OHLC dari Twelve Data. Pastikan Worker dan API key sudah dikonfigurasi. FX_IDC hanya referensi dan tidak dipakai sebagai feed candle.'
      : item.market==='oanda'
        ? 'XAU/USD menggunakan OANDA. Proxy server dan kredensial OANDA harus dikonfigurasi terlebih dahulu.'
        : 'Pilih timeframe dan tanggal, lalu muat candle dari '+item.provider+'.'+(item.note?' '+item.note+'.':'');
  };
  const render = () => {
    const visible = replayMode ? candles.slice(0, cursor + 1) : candles;
    series.setData(visible);
    updateIndicators(visible);
    const c = replayMode ? candles[cursor] : candles[candles.length - 1];
    if (!c) {
      els.price.textContent='—'; els.statPrice.textContent='—'; els.count.textContent='0 / '+candles.length;
      els.time.textContent='—'; els.progress.textContent='Belum ada candle'; return;
    }
    const shownPrice=replayMode?c.close:(liveQuote??c.close);
    els.price.textContent=fmt(shownPrice); els.statPrice.textContent=fmt(shownPrice);
    els.count.textContent=replayMode?(cursor-replayStartIndex+1)+' / '+(candles.length-replayStartIndex)+' candle replay':'+'+replayStartIndex+' historis · '+(candles.length-replayStartIndex)+' candle replay';
    els.time.textContent=new Date(c.time*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tokyo'})+' JST';
    els.progress.textContent=replayMode?'Replay candle '+(cursor-replayStartIndex+1)+' dari '+(candles.length-replayStartIndex)+' · '+replayStartIndex+' candle konteks':'Analisis historis siap · '+replayStartIndex+' candle sebelum tanggal replay';
    if(replayMode) {
      els.range.value=String(cursor);els.back.disabled=cursor<=replayStartIndex;
      const logical=chart.timeScale().getVisibleLogicalRange();
      if(logical && cursor>logical.to-5) chart.timeScale().setVisibleLogicalRange({from:Math.max(0,cursor-75),to:cursor+10});
    }
    document.dispatchEvent(new CustomEvent('ps:replay-update',{detail:{replayMode,cursor,count:candles.length,symbol:els.symbol.value,interval:els.interval.value,date:els.date.value,current:c||null}}));
  };
  const step = () => {
    if(replayMode && cursor < candles.length-1){cursor++;render();}
    else {stop();els.message.textContent='Replay selesai. Pilih tanggal atau timeframe lain untuk sesi baru.';}
  };
  const play = () => {
    if(!candles.length){els.message.textContent='Muat data candle terlebih dahulu.';return;}
    if(!replayMode){els.message.textContent='Tekan Mulai Replay untuk masuk ke mode replay.';return;}
    if(timer){stop();return;}
    if(cursor>=candles.length-1) cursor=replayStartIndex-1;
    els.play.textContent='Ⅱ Jeda';
    timer=setInterval(step,Number(els.speed.value));
  };
  const initChart = () => {
    chart=LightweightCharts.createChart(els.chart,{
      width:els.chart.clientWidth,height:els.chart.clientHeight,
      layout:{background:{type:'solid',color:'#0b1426'},textColor:'#9fb2ce',fontSize:10,fontFamily:'-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif'},
      grid:{vertLines:{color:'rgba(150,180,220,.07)'},horzLines:{color:'rgba(150,180,220,.07)'}},
      rightPriceScale:{borderColor:'rgba(150,180,220,.2)',autoScale:true,mode:LightweightCharts.PriceScaleMode.Normal},
      timeScale:{borderColor:'rgba(150,180,220,.2)',timeVisible:true,secondsVisible:false},
      crosshair:{mode:LightweightCharts.CrosshairMode.Normal},
      handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:true},
      handleScale:{axisPressedMouseMove:{time:true,price:true},mouseWheel:true,pinch:true}
    });
    series=chart.addCandlestickSeries({
      upColor:'#26c99a',downColor:'#ef647d',borderUpColor:'#26c99a',borderDownColor:'#ef647d',
      wickUpColor:'#26c99a',wickDownColor:'#ef647d'
    });
    new ResizeObserver(()=>chart.applyOptions({width:els.chart.clientWidth,height:els.chart.clientHeight})).observe(els.chart);
  };
  const calculateEma = (data, period) => {
    const k=2/(period+1); let ema=null;
    return data.map((c,i)=>{ema=ema===null?c.close:(c.close*k+ema*(1-k));return i>=period-1?{time:c.time,value:ema}:null;}).filter(Boolean);
  };
  const updateIndicators = visible => Object.entries(indicatorSeries).forEach(([key,line])=>line.setData(calculateEma(visible,key==='ema9'?9:21)));
  const setIndicator = (key,enabled) => {
    if(enabled&&!indicatorSeries[key]){
      indicatorSeries[key]=chart.addLineSeries({color:key==='ema9'?'#f4b942':'#5c9dff',lineWidth:2,priceLineVisible:false,lastValueVisible:true,title:key.toUpperCase()});
      indicatorSeries[key].setData(calculateEma(candles.slice(0,cursor+1),key==='ema9'?9:21));
    } else if(!enabled&&indicatorSeries[key]) {chart.removeSeries(indicatorSeries[key]);delete indicatorSeries[key];}
    document.querySelector('[data-indicator="'+key+'"]')?.classList.toggle('is-active',!!enabled);
  };
  const clearDrawings=()=>{while(drawings.length)series.removePriceLine(drawings.pop());};
  const loadCrypto = async (item,interval,start,endTime,limit=1000) => {
    const url=new URL(item.api+'/klines');
    const params={symbol:item.pair,interval,startTime:String(start),limit:String(limit)};
    if(Number.isFinite(endTime))params.endTime=String(endTime);
    url.search=new URLSearchParams(params).toString();
    const response=await fetch(url.toString(),{headers:{'Accept':'application/json'}});
    if(!response.ok) throw new Error(response.status===400?item.label+' ('+item.pair+') tidak tersedia di '+item.provider+'.'
      :response.status===451?'Binance memblokir akses dari wilayah ini (HTTP 451).'
      :'Binance merespons HTTP '+response.status+'.');
    const rows=await response.json();
    if(!Array.isArray(rows)||!rows.length) throw new Error('Tidak ada candle crypto pada tanggal tersebut.');
    return rows.map(r=>({time:Math.floor(r[0]/1000),open:Number(r[1]),high:Number(r[2]),low:Number(r[3]),close:Number(r[4])}));
  };
  const loadCryptoQuote = async item => {
    const response=await fetch(item.api+'/ticker/price?symbol='+encodeURIComponent(item.pair),{headers:{'Accept':'application/json'}});
    if(!response.ok) throw new Error('Ticker HTTP '+response.status);
    const data=await response.json();
    const price=Number(data.price);
    if(!Number.isFinite(price)) throw new Error('Harga ticker tidak valid.');
    return price;
  };
  const loadOanda = async (symbol,interval,start) => {
    const base=String(window.FOREX_API_BASE||'').replace(/\/$/,'');
    if(!base) throw new Error('OANDA belum terhubung. Isi FOREX_API_BASE setelah memasang OANDA Worker. Jangan masukkan token ke file JavaScript.');
    const url=new URL(base+'/candles');
    url.search=new URLSearchParams({instrument:symbol,granularity:oandaGranularity[interval],from:new Date(start).toISOString(),count:'1000'}).toString();
    const response=await fetch(url.toString(),{headers:{'Accept':'application/json'}});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(payload.error||'OANDA proxy merespons HTTP '+response.status+'.');
    const rows=payload.candles||[];
    if(!Array.isArray(rows)||!rows.length) throw new Error('OANDA tidak mengembalikan candle. Periksa ketersediaan XAU_USD dan izin akun.');
    return rows.filter(c=>c.complete!==false && c.mid).map(c=>({
      time:Math.floor(new Date(c.time).getTime()/1000),
      open:Number(c.mid.o),high:Number(c.mid.h),low:Number(c.mid.l),close:Number(c.mid.c)
    })).filter(c=>Number.isFinite(c.time)&&Number.isFinite(c.open)&&Number.isFinite(c.high)&&Number.isFinite(c.low)&&Number.isFinite(c.close));
  };
  const loadIdr = async (instrument,interval,start) => {
    const base=String(window.IDR_API_BASE||'').replace(/\/$/,'');
    if(!base) throw new Error('API IDR belum terhubung. Deploy twelvedata-worker.js, isi Secret TWELVE_DATA_API_KEY, lalu isi IDR_API_BASE.');
    const map={'1m':'1min','5m':'5min','15m':'15min','30m':'30min','1h':'1h','4h':'4h','1d':'1day'};
    const url=new URL(base+'/candles');
    url.search=new URLSearchParams({instrument,interval:map[interval],start:new Date(start).toISOString(),end:new Date().toISOString()}).toString();
    const response=await fetch(url.toString(),{headers:{'Accept':'application/json'}});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(payload.error||'Twelve Data Worker merespons HTTP '+response.status+'.');
    const rows=payload.candles||[];
    if(!Array.isArray(rows)||!rows.length) throw new Error('Twelve Data tidak mengembalikan candle untuk '+instrument+'.');
    return rows.map(c=>({time:Number(c.time),open:Number(c.open),high:Number(c.high),low:Number(c.low),close:Number(c.close)}))
      .filter(c=>Number.isFinite(c.time)&&[c.open,c.high,c.low,c.close].every(Number.isFinite));
  };
  const applyScale = (mode) => {
    scaleMode=mode;
    chart.priceScale('right').applyOptions({autoScale:true,mode:mode==='log'?LightweightCharts.PriceScaleMode.Logarithmic:LightweightCharts.PriceScaleMode.Normal});
    document.querySelectorAll('[data-scale-mode]').forEach(btn=>btn.classList.toggle('is-active',btn.dataset.scaleMode===mode));
  };
  const load = async () => {
    stop();candles=[];cursor=-1;replayMode=false;series.setData([]);render();
    els.enterReplay.disabled=true;els.returnLive.disabled=true;els.play.disabled=true;els.back.disabled=true;els.next.disabled=true;els.range.disabled=true;
    const symbol=els.symbol.value,item=activeInstrument(),interval=els.interval.value;
    if(!item){els.message.textContent='Instrumen tidak dikenal.';return;}
    const selectedStart=new Date(els.date.value+'T00:00:00+09:00').getTime();
    const intervalMs=({'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'4h':14400000,'1d':86400000})[interval];
    const historyBars=200;
    const historyStart=selectedStart-historyBars*intervalMs;
    if(!els.date.value||!Number.isFinite(historyStart)){els.message.textContent='Pilih tanggal mulai yang valid.';return;}
    if(selectedStart>Date.now()){els.message.textContent='Tanggal mulai tidak boleh di masa depan.';return;}
    els.load.disabled=true;setStatus('Mengambil data…');
    els.message.textContent='Mengambil candle historis dari '+item.provider+'…';
    els.symbolLabel.textContent=item.label;
    els.intervalLabel.textContent=intervals[interval];
    let usedFallback=null;
    try{
      if(item.market==='crypto'){
        const [history,forward]=await Promise.all([
          loadCrypto(item,interval,historyStart,selectedStart-1,historyBars),
          loadCrypto(item,interval,selectedStart,undefined,1000)
        ]);
        candles=history.concat(forward);
      }else{
        try{
          candles=item.market==='idr'?await loadIdr(symbol,interval,historyStart):await loadOanda(symbol,interval,historyStart);
          if(!candles.length) throw new Error('Sumber resmi tidak mengembalikan candle.');
        }catch(primaryError){
          const fb=fallbackFeeds[symbol];
          if(!fb) throw primaryError;
          els.message.textContent='Sumber resmi gagal ('+primaryError.message+') Mencoba cadangan '+fb.provider+'…';
          try{
            const [history,forward]=await Promise.all([
              loadCrypto(fb,interval,historyStart,selectedStart-1,historyBars),
              loadCrypto(fb,interval,selectedStart,undefined,1000)
            ]);
            candles=history.concat(forward);
            usedFallback=fb;
          }catch(fallbackError){
            throw new Error(primaryError.message+' Cadangan Binance juga gagal: '+fallbackError.message);
          }
        }
      }
      if(!candles.length) throw new Error('Tidak ada candle lengkap untuk instrumen tersebut.');
      const unique=new Map();candles.forEach(c=>unique.set(c.time,c));candles=Array.from(unique.values()).sort((a,b)=>a.time-b.time);
      replayStartIndex=candles.findIndex(c=>c.time*1000>=selectedStart);
      if(replayStartIndex<0)throw new Error('Tidak ada candle pada atau setelah tanggal replay yang dipilih.');
      liveQuote=null;
      if(item.market==='crypto') { try { liveQuote=await loadCryptoQuote(item); } catch (_) { liveQuote=null; } }
      els.range.min=String(replayStartIndex);els.range.max=String(candles.length-1);els.range.value=String(replayStartIndex);
      const resume = savedReplaySession && savedReplaySession.symbol===symbol && savedReplaySession.interval===interval && savedReplaySession.date===els.date.value && savedReplaySession.replayMode && Number.isInteger(savedReplaySession.cursor);
      replayMode=!!resume;cursor=resume?Math.max(replayStartIndex,Math.min(candles.length-1,savedReplaySession.cursor)):-1;render();chart.priceScale('right').applyOptions({autoScale:true,mode:scaleMode==='log'?LightweightCharts.PriceScaleMode.Logarithmic:LightweightCharts.PriceScaleMode.Normal});chart.timeScale().fitContent();setStatus('Market terbaru',true);
      els.enterReplay.disabled=!!resume;els.returnLive.disabled=!resume;els.play.disabled=!resume;els.back.disabled=!resume||cursor<=replayStartIndex;els.next.disabled=!resume;els.range.disabled=!resume;
      const historyLoaded=replayStartIndex;
      els.message.textContent='Berhasil memuat '+candles.length+' candle dari '+(usedFallback?usedFallback.provider+' (cadangan; '+usedFallback.note+')':item.provider)+', termasuk '+historyLoaded+' candle historis sebelum tanggal replay. Chart menampilkan seluruh konteks historis. Tekan Mulai Replay untuk mulai tepat dari '+els.date.value+'.';
    }catch(error){candles=[];cursor=-1;replayMode=false;render();setStatus('Gagal memuat');els.message.textContent=error.message+' Periksa konfigurasi lalu coba lagi.';}
    finally{els.load.disabled=false;}
  };
  initChart();
  window.PSReplay = {
    chart, series,
    get candles(){return candles;},
    get current(){return replayMode ? candles[cursor] : candles[candles.length-1];},
    get replayMode(){return replayMode;},
    get cursor(){return cursor;},
    get symbol(){return els.symbol.value;},
    get interval(){return els.interval.value;},
    get date(){return els.date.value;}
  };
  els.symbol.addEventListener('change',()=>{stop();candles=[];cursor=-1;replayMode=false;series.setData([]);render();updateInstrumentInfo();setStatus('Memuat market…');load();});
  els.load.addEventListener('click',load);
  let pickedChartIndex=null, pickingReplayStart=false;
  const startMode=document.getElementById('replayStartMode');
  const startTime=document.getElementById('replayStartTime');
  const barsBack=document.getElementById('replayBarsBack');
  const pickStartButton=document.getElementById('pickReplayStart');
  const chooseReplayStart=()=>{
    if(!candles.length)return null;
    const mode=startMode?.value||'date';
    if(mode==='first')return 0;
    if(mode==='last')return candles.length-1;
    if(mode==='chart')return Number.isInteger(pickedChartIndex)?pickedChartIndex:null;
    if(mode==='bars')return Math.max(0,candles.length-1-Number(barsBack?.value||100));
    const stamp=new Date(els.date.value+'T'+((mode==='datetime'&&startTime?.value)?startTime.value:'00:00')+':00+09:00').getTime()/1000;
    if(!Number.isFinite(stamp))return null;
    return candles.findIndex(c=>c.time>=stamp);
  };
  const enterReplay=()=>{
    if(!candles.length)return;
    const chosen=chooseReplayStart();
    if(!Number.isInteger(chosen)||chosen<0||chosen>=candles.length){
      els.message.textContent= startMode?.value==='chart'?'Pilih candle pada chart terlebih dahulu.':'Titik mulai tidak tersedia dalam data yang dimuat. Ubah tanggal/jam atau muat data lagi.';
      return;
    }
    replayStartIndex=chosen;stop();replayMode=true;cursor=replayStartIndex;
    els.enterReplay.disabled=true;els.returnLive.disabled=false;els.play.disabled=false;els.back.disabled=true;els.next.disabled=false;els.range.disabled=false;
    els.range.min=String(replayStartIndex);els.range.max=String(candles.length-1);els.range.value=String(cursor);
    render();chart.timeScale().setVisibleLogicalRange({from:Math.max(0,cursor-100),to:Math.min(candles.length-1,cursor+30)});
    els.message.textContent='Replay dimulai dari '+new Date(candles[cursor].time*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tokyo'})+' JST. '+replayStartIndex+' candle sebelumnya tersedia sebagai konteks analisis.';
  };
  const timeField=document.getElementById('replayTimeField');
  const barsField=document.getElementById('replayBarsField');
  const startSummary=document.getElementById('replayStartSummary');
  const syncStartOptions=()=>{
    const mode=startMode?.value||'date';
    if(timeField)timeField.hidden=mode!=='datetime';
    if(barsField)barsField.hidden=mode!=='bars';
    if(pickStartButton)pickStartButton.hidden=mode!=='chart';
    const labels={date:'Mengikuti tanggal yang dipilih',datetime:'Tanggal dan jam tertentu (JST)',chart:'Memilih candle langsung dari chart',bars:'Mundur dari candle terakhir',first:'Mulai dari candle pertama tersedia',last:'Mulai dari candle terakhir tersedia'};
    if(startSummary)startSummary.textContent=labels[mode]||labels.date;
    if(mode==='chart')els.message.textContent='Pilih candle di chart untuk menentukan titik mulai.';
  };
  startMode?.addEventListener('change',syncStartOptions);
  syncStartOptions();
  pickStartButton?.addEventListener('click',()=>{
    if(!candles.length){els.message.textContent='Muat data candle terlebih dahulu.';return;}
    pickingReplayStart=true;startMode.value='chart';pickStartButton.classList.add('is-active');
    els.message.textContent='Mode pemilihan titik mulai aktif. Ketuk candle pada chart.';
  });
  els.enterReplay?.addEventListener('click',enterReplay);
  els.returnLive?.addEventListener('click',()=>{stop();replayMode=false;cursor=-1;render();els.enterReplay.disabled=false;els.returnLive.disabled=true;els.play.disabled=true;els.back.disabled=true;els.next.disabled=true;els.range.disabled=true;chart.timeScale().fitContent();els.message.textContent='Kembali ke tampilan market terbaru. Tekan Mulai Replay untuk memulai sesi replay.';});
  document.querySelectorAll('[data-scale-mode]').forEach(btn=>btn.addEventListener('click',()=>applyScale(btn.dataset.scaleMode)));
  const chartPanel=document.querySelector('.chart-panel');
  const fullscreenButton=document.getElementById('chartFullscreen');
  const setChartFullscreen=active=>{
    if(!chartPanel||!fullscreenButton)return;
    chartPanel.classList.toggle('is-chart-fullscreen',active);
    document.body.classList.toggle('chart-fullscreen-open',active);
    fullscreenButton.setAttribute('aria-pressed',String(active));
    fullscreenButton.textContent=active?'✕':'⛶';
    fullscreenButton.title=active?'Tutup layar penuh':'Fullscreen';
    fullscreenButton.setAttribute('aria-label',active?'Tutup layar penuh':'Buka chart layar penuh');
    window.dispatchEvent(new Event('resize'));
    requestAnimationFrame(()=>chart.applyOptions({width:els.chart.clientWidth,height:els.chart.clientHeight}));
  };
  fullscreenButton?.addEventListener('click',()=>setChartFullscreen(!chartPanel.classList.contains('is-chart-fullscreen')));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&chartPanel?.classList.contains('is-chart-fullscreen'))setChartFullscreen(false);
  });
  const zoomTimeScale = factor => {
    const scale=chart.timeScale();
    const range=scale.getVisibleLogicalRange();
    if(!range || !Number.isFinite(range.from) || !Number.isFinite(range.to)) {
      if(candles.length) scale.fitContent();
      return;
    }
    const center=(range.from+range.to)/2;
    const half=(range.to-range.from)*factor/2;
    scale.setVisibleLogicalRange({from:center-half,to:center+half});
  };
  document.getElementById('zoomIn')?.addEventListener('click',()=>zoomTimeScale(0.7));
  document.getElementById('zoomOut')?.addEventListener('click',()=>zoomTimeScale(1/0.7));
  document.getElementById('resetView')?.addEventListener('click',()=>{chart.timeScale().fitContent();chart.priceScale('right').applyOptions({autoScale:true});});
  document.getElementById('crosshairToggle')?.addEventListener('click',e=>{
    crosshairEnabled=!crosshairEnabled;
    chart.applyOptions({crosshair:{
      mode:LightweightCharts.CrosshairMode.Normal,
      vertLine:{visible:crosshairEnabled},
      horzLine:{visible:crosshairEnabled}
    }});
    e.currentTarget.classList.toggle('is-active',crosshairEnabled);
  });
  document.getElementById('drawHorizontal')?.addEventListener('click',e=>{
    drawingMode=!drawingMode;e.currentTarget.classList.toggle('is-active',drawingMode);
    els.message.textContent=drawingMode?'Mode gambar aktif: klik/ketuk candle untuk membuat garis horizontal.':'Mode gambar dimatikan.';
  });
  document.getElementById('clearDrawings')?.addEventListener('click',clearDrawings);
  chart.subscribeClick(param=>{
    if(pickingReplayStart&&param.time!=null){
      const clicked=typeof param.time==='number'?param.time:Date.UTC(param.time.year,param.time.month-1,param.time.day)/1000;
      let nearest=0,best=Infinity;
      candles.forEach((c,i)=>{const d=Math.abs(c.time-clicked);if(d<best){best=d;nearest=i;}});
      pickedChartIndex=nearest;pickingReplayStart=false;pickStartButton?.classList.remove('is-active');
      if(startMode)startMode.value='chart';
      els.message.textContent='Titik mulai dipilih: '+new Date(candles[nearest].time*1000).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tokyo'})+' JST · candle ke-'+(nearest+1)+'. Tekan Mulai Replay.';
      return;
    }
    if(!drawingMode||!param.point||!param.seriesData)return;
    const price=series.coordinateToPrice(param.point.y);
    if(!Number.isFinite(price))return;
    drawings.push(series.createPriceLine({price,color:'#f4c15d',lineWidth:2,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title:'Garis'}));
  });
  document.querySelectorAll('[data-indicator]').forEach(btn=>btn.addEventListener('click',()=>setIndicator(btn.dataset.indicator,!indicatorSeries[btn.dataset.indicator])));
  const autoBtn=document.getElementById('autoScale');
  if(autoBtn) autoBtn.addEventListener('click',()=>{chart.priceScale('right').applyOptions({autoScale:true});});
  els.play.addEventListener('click',play);
  els.back.addEventListener('click',()=>{if(!replayMode)return;stop();if(cursor>replayStartIndex){cursor--;render();}});
  els.next.addEventListener('click',()=>{if(!replayMode)return;stop();step();});
  els.range.addEventListener('input',()=>{if(!replayMode)return;stop();cursor=Math.max(replayStartIndex,Number(els.range.value));render();});
  els.speed.addEventListener('change',()=>{if(timer){stop();play();}});
  window.addEventListener('beforeunload',stop);
  updateInstrumentInfo();
  load();
})();