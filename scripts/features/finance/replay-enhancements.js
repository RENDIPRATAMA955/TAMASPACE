/* PRATAMA SPACE — replay trading, drawing tools, indicators and local sessions. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const replay = () => window.PSReplay;
  const chartEl = $('replayChart');
  if (!chartEl) return;
  // Bila grafik gagal dimuat (mis. CDN diblokir/offline), crypto-replay.js tidak membuat PSReplay: berhenti tanpa error.
  if (!replay()) return;
  const currency = () => replay()?.symbol==='USD_IDR'?'IDR':'USD';
  const money = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:currency(),maximumFractionDigits:currency()==='IDR'?0:2}).format(Number(n)||0);
  const qtyFmt = n => new Intl.NumberFormat('en-US',{maximumFractionDigits:8}).format(Number(n)||0);
  const lotFmt = n => new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:4}).format(Number(n)||0);
  const contractSpecs = {BTCUSDT:{size:1,label:'1 lot = 1 BTC'},ETHUSDT:{size:1,label:'1 lot = 1 ETH'},XAU_USD:{size:100,label:'1 lot = 100 troy oz'},USD_IDR:{size:100000,label:'1 lot = 100.000 USD'}};
  const contractSpec = () => contractSpecs[replay()?.symbol] || contractSpecs.BTCUSDT;
  const pipSizes = {BTCUSDT:1,ETHUSDT:0.1,XAU_USD:0.01,USD_IDR:1};
  const pipSize = () => pipSizes[replay()?.symbol] || 0.0001;
  const pipStep = () => pipSize()*10; // Correct the previous 10x pip overcount to HFM-style displayed pip distance.
  const pipValuePerLot = p => 10 * (replay()?.symbol==='USD_IDR' ? Number(p.entryPrice)||1 : 1);
  const pipsFor = (p,price) => ((p.side==='BUY'?price-p.entryPrice:p.entryPrice-price)/pipStep());
  const pipMoney = (p,price) => pipsFor(p,price)*pipValuePerLot(p)*Number(p.lots||0);
  const positionUnits = p => Number(p.units ?? p.quantity ?? ((Number(p.lots)||0)*(Number(p.contractSize)||contractSpec().size)));
  const read = (key,fallback) => { try { const v=JSON.parse(localStorage.getItem(key)); return v==null?fallback:v; } catch (_) { return fallback; } };
  const write = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); } catch (_) {} };
  const makeId = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const stateKey = () => 'ps-replay-account-v1:'+replay().symbol;
  const drawingKey = () => 'ps-replay-drawings-v1:'+replay().symbol+':'+replay().interval;
  const sessionKey = 'ps-replay-session-v1';
  const feeRate = 0.001;
  const virtualLeverage = 2000; // Fixed simulated leverage: 1:2000
  let account = {balance:10000,positions:[],history:[]};
  let selectedSide = 'BUY', activeDrawTool = 'select', drawings = [], draft = null, selectedDrawing = null, dragState = null;
  let overlay = null, ctx = null, indicatorLines = {}, oscillatorCharts = {};
  let oscillatorVisible = {rsi:false,macd:false}, currentDrawKey = '', currentAccountKey = '';
  const entryPriceLines = new Map(), stopPriceLines = new Map(), targetPriceLines = new Map(), limitPriceLines = new Map();
  let runningPnlLine = null;

  const accountMarkup = `
    <section class="replay-panel paper-panel" id="paperTrading">
      <div class="paper-heading"><div><span class="crypto-eyebrow">SIMULATED EXECUTION · NO REAL ORDERS</span><h2>Virtual Trading</h2><p>Transaksi memakai harga penutupan candle replay aktif. Buy membuka posisi long, Sell membuka posisi short.</p></div><span class="paper-mode" id="paperMode">MENUNGGU REPLAY</span></div>
      <div class="paper-account-grid">
        <article><span>Saldo tersedia</span><strong id="paperBalance">$10,000.00</strong></article>
        <article><span>Nilai akun / equity</span><strong id="paperEquity">$10,000.00</strong></article>
        <article><span>Floating P/L</span><strong id="paperFloating">$0.00</strong></article>
        <article><span>Posisi terbuka</span><strong id="paperPositionCount">0</strong></article>
      </div>
      <div class="paper-order">
        <div class="paper-side-switch"><button type="button" data-paper-side="BUY" class="is-selected">BUY / LONG</button><button type="button" data-paper-side="SELL">SELL / SHORT</button></div>
        <label>Jenis order<select id="paperOrderType"><option value="MARKET">Market</option><option value="LIMIT">Limit</option></select></label>
        <label id="paperLimitField" hidden>Harga Limit<input id="paperLimitPrice" type="number" min="0" step="any" placeholder="Masukkan harga limit" inputmode="decimal"></label>
        <label>Ukuran lot<input id="paperQuantity" type="number" min="0.01" step="0.01" value="0.01" inputmode="decimal"></label>
        <label>Leverage<input type="text" value="1:2000" readonly aria-label="Leverage simulasi 1 banding 2000"></label>
        <label>Stop Loss (pips)<input id="paperSL" type="number" min="0" step="1" placeholder="Kosong = tanpa SL" inputmode="numeric"></label>
        <label>Take Profit (pips)<input id="paperTP" type="number" min="0" step="1" placeholder="Kosong = tanpa TP" inputmode="numeric"></label>
        <button type="button" class="replay-primary paper-submit" id="paperOpen" disabled>BUY / LONG</button>
        <small class="paper-lot-spec" id="paperLotSpec">1 lot = 1 BTC</small>
        <small class="paper-pip-note">Patokan simulasi: 0,01 lot = $0,10/pip · 10 pips = $1,00 (sebelum biaya).</small>
        <p id="paperMessage" role="status">Mulai Replay untuk mengaktifkan transaksi simulasi.</p>
      </div>
      <div class="paper-table-wrap"><div class="paper-section-title"><strong>Pending orders</strong><span id="paperPendingMeta">0 order</span></div><div id="paperPendingOrders" class="paper-empty">Belum ada pending order.</div></div>
      <div class="paper-table-wrap"><div class="paper-section-title"><strong>Posisi terbuka</strong><span id="paperOpenMeta">0 posisi</span></div><div class="paper-bulk-actions"><button type="button" id="paperCloseAll" class="paper-close-all" disabled>Close All</button><button type="button" id="paperCloseLong" disabled>Close Long</button><button type="button" id="paperCloseShort" disabled>Close Short</button><button type="button" id="paperCloseProfit" disabled>Close Profit</button><button type="button" id="paperCloseLoss" disabled>Close Loss</button></div><div id="paperPositions" class="paper-empty">Belum ada posisi.</div></div>
      <div class="paper-table-wrap"><div class="paper-section-title"><strong>Riwayat transaksi</strong><button type="button" id="paperReset" class="paper-reset">Reset akun</button></div><div id="paperHistory" class="paper-empty">Belum ada transaksi selesai.</div></div>
      <p class="paper-footnote">Modal awal 10.000 USDT/USD untuk BTC, ETH, dan XAU; Rp100.000.000 untuk USD/IDR. Leverage virtual tetap 1:2000; margin = nilai notional ÷ 2000. Biaya 0,10% saat buka dan 0,10% saat tutup, dihitung dari nilai notional. Kontrak virtual: BTC/ETH 1 lot = 1 koin, XAU/USD 1 lot = 100 troy oz, USD/IDR 1 lot = 100.000 USD. Data akun disimpan lokal di browser ini.</p>
    </section>`;
  const drawMarkup = `
    <div class="chart-toolbar chart-drawing-toolbar" aria-label="Alat gambar">
      <span>TOOLS</span>
      <button type="button" class="chart-tool draw-icon is-active" data-draw-tool="select" title="Pilih dan pindahkan objek" aria-label="Pilih objek">↖</button>
      <button type="button" class="chart-tool draw-icon" data-draw-tool="trend" title="Trend line" aria-label="Trend line">／</button>
      <button type="button" class="chart-tool draw-icon" data-draw-tool="fib" title="Fibonacci retracement" aria-label="Fibonacci">ƒ</button>
      <button type="button" class="chart-tool draw-icon" data-draw-tool="rect" title="Rectangle" aria-label="Kotak">□</button>
      <button type="button" class="chart-tool draw-icon" id="toggleDrawingLock" title="Kunci objek terpilih" aria-label="Kunci objek">♙</button>
      <button type="button" class="chart-tool draw-icon" id="deleteSelectedDrawing" title="Hapus objek terpilih" aria-label="Hapus objek">⌫</button>
      <button type="button" class="chart-tool draw-icon" id="undoDrawing" title="Urungkan gambar" aria-label="Undo">↶</button>
      <button type="button" class="chart-tool draw-icon" id="clearDrawingObjects" title="Hapus semua gambar" aria-label="Hapus semua">⌧</button>
      <small class="draw-tool-status" id="drawToolStatus">Pilih objek · terkunci pada harga/waktu</small>
    </div>
    <div class="chart-toolbar chart-advanced-indicators" aria-label="Indikator tambahan"><span>INDIKATOR</span><button type="button" class="chart-tool" data-advanced-indicator="sma20">SMA 20</button><button type="button" class="chart-tool" data-advanced-indicator="sma50">SMA 50</button><button type="button" class="chart-tool" data-advanced-indicator="sma200">SMA 200</button><button type="button" class="chart-tool" data-advanced-indicator="bb">Bollinger Bands</button><span class="chart-toolbar-spacer"></span><button type="button" class="chart-tool" data-oscillator="rsi">RSI</button><button type="button" class="chart-tool" data-oscillator="macd">MACD</button></div>
    <div class="oscillator-stack" id="oscillatorStack"></div>`;
  const chartPanel = document.querySelector('.chart-panel');
  if (chartPanel) {
    const oldToolbar = chartPanel.querySelector('.chart-toolbar.chart-indicators');
    if (oldToolbar) oldToolbar.insertAdjacentHTML('afterend',drawMarkup);
    else chartPanel.insertAdjacentHTML('beforeend',drawMarkup);
    chartPanel.insertAdjacentHTML('afterend',accountMarkup);
  }

  function loadAccount() {
    currentAccountKey=stateKey();const initialBalance=replay().symbol==='USD_IDR'?100000000:10000;account=read(currentAccountKey,{balance:initialBalance,positions:[],history:[]});
    if(!Number.isFinite(account.balance)||!Array.isArray(account.positions)||!Array.isArray(account.history))account={balance:initialBalance,positions:[],history:[],pendingOrders:[]};
    if(!Array.isArray(account.pendingOrders))account.pendingOrders=[];
    const defaultSize=contractSpec().size;
    account.balance=Number(account.balance);
    account.positions=account.positions.filter(p=>Number.isFinite(p.entryPrice)&&Number.isFinite(Number(p.quantity??p.units))).map(p=>{
      const size=Number(p.contractSize)||defaultSize,units=Number(p.units??p.quantity)||0;
      const direction=p.side==='BUY'?1:-1,entry=Number(p.entryPrice);return {...p,contractSize:size,units,quantity:units,lots:Number.isFinite(Number(p.lots))?Number(p.lots):units/size,slPrice:p.slPips==null?null:entry-direction*Number(p.slPips)*pipStep(),tpPrice:p.tpPips==null?null:entry+direction*Number(p.tpPips)*pipStep()};
    });
    account.history=account.history.slice(0,100).map(h=>{
      const size=Number(h.contractSize)||defaultSize,units=Number(h.units??h.quantity)||0;
      return {...h,contractSize:size,units,quantity:units,lots:Number.isFinite(Number(h.lots))?Number(h.lots):units/size};
    });
    saveAccount();updateLotSpec();
  }
  function saveAccount(){write(currentAccountKey||stateKey(),account);}
  function currentPrice(){const c=replay()?.current;return c&&Number.isFinite(Number(c.close))?Number(c.close):null;}
  function isReplay(){return !!replay()?.replayMode&&currentPrice()!==null;}
  function pnlFor(p,price){return pipMoney(p,price);}
  function updateLotSpec(){const el=$('paperLotSpec');if(el)el.textContent=contractSpec().label;}
  function netPnlFor(p,price){
    if(!Number.isFinite(price))return 0;
    const units=positionUnits(p),exitFee=price*units*feeRate;
    return pnlFor(p,price)-Number(p.entryFee||0)-exitFee;
  }
  function updateChartTradeLines(price){
    const series=replay()?.series;
    if(!series)return;
    const activeIds=new Set([...account.positions.map(p=>p.id),...account.pendingOrders.map(o=>o.id)]);
    const pendingIds=new Set(account.pendingOrders.map(o=>o.id));
    [entryPriceLines,stopPriceLines,targetPriceLines].forEach(map=>map.forEach((line,id)=>{if(!activeIds.has(id)){series.removePriceLine(line);map.delete(id);}}));
    limitPriceLines.forEach((line,id)=>{if(!pendingIds.has(id)){series.removePriceLine(line);limitPriceLines.delete(id);}});
    account.pendingOrders.forEach(o=>{
      const options={price:o.limitPrice,color:'#f4c15d',lineWidth:2,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title:(o.side==='BUY'?'BUY LIMIT':'SELL LIMIT')+' · '+lotFmt(o.lots)+' lot'};
      const line=limitPriceLines.get(o.id);
      if(line)line.applyOptions(options);else limitPriceLines.set(o.id,series.createPriceLine(options));
    });
    account.positions.forEach(p=>{
      const color=p.side==='BUY'?'#26c99a':'#ef647d';
      const options={price:p.entryPrice,color,lineWidth:1,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:false,title:''};
      const line=entryPriceLines.get(p.id);
      if(line)line.applyOptions(options);else entryPriceLines.set(p.id,series.createPriceLine(options));
      [[p.slPrice,stopPriceLines,'SL','#ef647d'],[p.tpPrice,targetPriceLines,'TP','#26c99a']].forEach(item=>{const level=item[0],map=item[1],label=item[2],tint=item[3];if(!Number.isFinite(Number(level))||Number(level)<=0){const old=map.get(p.id);if(old){series.removePriceLine(old);map.delete(p.id);}return;}const opts={price:Number(level),color:tint,lineWidth:2,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title:label+' · '+lotFmt(p.lots)+' lot'};const existing=map.get(p.id);if(existing)existing.applyOptions(opts);else map.set(p.id,series.createPriceLine(opts));});
    });
    account.pendingOrders.forEach(o=>{
      const direction=o.side==='BUY'?1:-1;
      [[o.slPips===null?null:o.limitPrice-direction*Number(o.slPips)*pipStep(),stopPriceLines,'SL','#ef647d'],[o.tpPips===null?null:o.limitPrice+direction*Number(o.tpPips)*pipStep(),targetPriceLines,'TP','#26c99a']].forEach(item=>{
        const level=item[0],map=item[1],label=item[2],tint=item[3];
        if(!Number.isFinite(Number(level))||Number(level)<=0){const old=map.get(o.id);if(old){series.removePriceLine(old);map.delete(o.id);}return;}
        const opts={price:Number(level),color:tint,lineWidth:2,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title:label+' · '+(o.side==='BUY'?'BUY LIMIT':'SELL LIMIT')};
        const existing=map.get(o.id);if(existing)existing.applyOptions(opts);else map.set(o.id,series.createPriceLine(opts));
      });
    });
    if(!Number.isFinite(price)||!account.positions.length){
      if(runningPnlLine){series.removePriceLine(runningPnlLine);runningPnlLine=null;}
      return;
    }
    const running=account.positions.reduce((sum,p)=>sum+netPnlFor(p,price),0);
    const positive=running>=0;
    const options={price,color:positive?'#26c99a':'#ef647d',lineWidth:2,lineStyle:LightweightCharts.LineStyle.Solid,axisLabelVisible:true,title:'RUNNING P/L '+(positive?'+':'')+money(running)};
    if(runningPnlLine)runningPnlLine.applyOptions(options);
    else runningPnlLine=series.createPriceLine(options);
  }
  function renderAccount(){
    const price=currentPrice(),positions=account.positions,grossFloating=positions.reduce((sum,p)=>sum+(price===null?0:pnlFor(p,price)),0),floating=positions.reduce((sum,p)=>sum+(price===null?0:netPnlFor(p,price)),0),locked=positions.reduce((sum,p)=>sum+p.margin,0),estimatedExitFees=positions.reduce((sum,p)=>sum+(price===null?0:price*positionUnits(p)*feeRate),0);
    $('paperBalance').textContent=money(account.balance);$('paperEquity').textContent=money(account.balance+locked+grossFloating-estimatedExitFees);
    $('paperFloating').textContent=(floating>=0?'+':'')+money(floating);$('paperFloating').classList.toggle('is-negative',floating<0);$('paperFloating').classList.toggle('is-positive',floating>0);
    $('paperTopPnl').textContent=(floating>=0?'+':'')+money(floating);$('paperTopPnl').classList.toggle('is-negative',floating<0);$('paperTopPnl').classList.toggle('is-positive',floating>0);$('paperTopPositions').textContent=positions.length+' posisi terbuka';
    updateChartTradeLines(price);
    $('paperPositionCount').textContent=String(positions.length);$('paperOpenMeta').textContent=positions.length+' posisi';
    const enabled=isReplay();$('paperMode').textContent=enabled?'REPLAY AKTIF':'MENUNGGU REPLAY';$('paperMode').classList.toggle('is-ready',enabled);$('paperOpen').disabled=!enabled;$('paperOpen').textContent=(selectedSide==='BUY'?'BUY / LONG':'SELL / SHORT')+($('paperOrderType').value==='LIMIT'?' · LIMIT':' · MARKET');
    $('paperLimitField').hidden=$('paperOrderType').value!=='LIMIT';
    $('paperPendingMeta').textContent=account.pendingOrders.length+' order';
    const mark=price??0;
    $('paperCloseAll').disabled=!enabled||!positions.length;
    $('paperCloseLong').disabled=!enabled||!positions.some(p=>p.side==='BUY');
    $('paperCloseShort').disabled=!enabled||!positions.some(p=>p.side==='SELL');
    $('paperCloseProfit').disabled=!enabled||!positions.some(p=>netPnlFor(p,mark)>0);
    $('paperCloseLoss').disabled=!enabled||!positions.some(p=>netPnlFor(p,mark)<0);
    if(!enabled)$('paperMessage').textContent='Transaksi aktif hanya saat mode Replay berjalan atau dijeda pada candle tertentu.';
    if(!positions.length)$('paperPositions').textContent='Belum ada posisi.';
    else{
      $('paperPositions').innerHTML='';
      positions.slice().reverse().forEach(p=>{
        const row=document.createElement('div');row.className='paper-position-row';const current=price??p.entryPrice,pl=pnlFor(p,current);
        row.innerHTML='<div class="paper-position-main"><b></b><small></small></div><div class="paper-position-price"><b></b><small></small></div><div class="paper-position-pl"></div><div class="paper-position-risk"><small></small><div class="paper-risk-edit"><label>SL pip<input class="paper-sl-edit" type="number" min="0" step="1" value="'+(p.slPips??'')+'" placeholder="off"></label><label>TP pip<input class="paper-tp-edit" type="number" min="0" step="1" value="'+(p.tpPips??'')+'" placeholder="off"></label><button type="button" class="paper-risk-save">Ubah</button><button type="button" class="paper-close">Tutup</button></div></div>';
        row.querySelector('.paper-position-main b').textContent=(p.side==='BUY'?'LONG':'SHORT')+' · '+lotFmt(p.lots)+' lot';
        row.querySelector('.paper-position-main small').textContent=new Date(p.entryTime*1000).toLocaleString('id-ID',{dateStyle:'short',timeStyle:'short'});
        row.querySelector('.paper-position-price b').textContent=money(p.entryPrice);row.querySelector('.paper-position-price small').textContent='Harga masuk';
        const net=netPnlFor(p,current);row.querySelector('.paper-position-pl').textContent=(net>=0?'+':'')+money(net);row.querySelector('.paper-position-pl').classList.add(net<0?'is-negative':'is-positive');
        const risk=row.querySelector('.paper-position-risk small');risk.textContent='SL '+(p.slPips?String(p.slPips)+' pip · '+Number(p.slPrice).toPrecision(7):'—')+' | TP '+(p.tpPips?String(p.tpPips)+' pip · '+Number(p.tpPrice).toPrecision(7):'—')+' | '+pipsFor(p,current).toFixed(1)+' pip';
        const saveRisk=row.querySelector('.paper-risk-save');saveRisk.disabled=!enabled;saveRisk.addEventListener('click',()=>{const sl=row.querySelector('.paper-sl-edit').value===''?null:Number(row.querySelector('.paper-sl-edit').value),tp=row.querySelector('.paper-tp-edit').value===''?null:Number(row.querySelector('.paper-tp-edit').value);if((sl!==null&&(!Number.isFinite(sl)||sl<=0))||(tp!==null&&(!Number.isFinite(tp)||tp<=0))){$('paperMessage').textContent='Nilai SL/TP harus positif atau kosong.';return;}const dir=p.side==='BUY'?1:-1;p.slPips=sl;p.tpPips=tp;p.slPrice=sl===null?null:p.entryPrice-dir*sl*pipSize();p.tpPrice=tp===null?null:p.entryPrice+dir*tp*pipSize();saveAccount();renderAccount();$('paperMessage').textContent='SL/TP posisi diperbarui.';});
        const close=row.querySelector('.paper-close');close.disabled=!enabled;close.addEventListener('click',()=>closePosition(p.id));$('paperPositions').appendChild(row);
      });
    }
    const pendingHost=$('paperPendingOrders');
    if(!account.pendingOrders.length)pendingHost.textContent='Belum ada pending order.';
    else{
      pendingHost.innerHTML='';
      account.pendingOrders.slice().reverse().forEach(o=>{
        const row=document.createElement('div');row.className='paper-pending-row';
        const main=document.createElement('div');main.className='paper-position-main';
        const title=document.createElement('b');title.textContent=(o.side==='BUY'?'BUY LIMIT':'SELL LIMIT')+' · '+lotFmt(o.lots)+' lot';
        const detail=document.createElement('small');detail.textContent='Limit '+money(o.limitPrice)+' · SL '+(o.slPips??'—')+' pip · TP '+(o.tpPips??'—')+' pip';
        main.append(title,detail);
        const cancel=document.createElement('button');cancel.type='button';cancel.className='paper-cancel-order';cancel.textContent='Batalkan';cancel.disabled=!enabled;
        cancel.addEventListener('click',()=>{account.pendingOrders=account.pendingOrders.filter(x=>x.id!==o.id);saveAccount();renderAccount();$('paperMessage').textContent='Pending order dibatalkan.';});
        row.append(main,cancel);pendingHost.appendChild(row);
      });
    }
    const history=$('paperHistory');
    if(!account.history.length)history.textContent='Belum ada transaksi selesai.';
    else{history.innerHTML='';account.history.slice(0,8).forEach(h=>{const row=document.createElement('div');row.className='paper-history-row';const label=document.createElement('span');label.textContent=(h.side==='BUY'?'LONG':'SHORT')+' · '+lotFmt(h.lots)+' lot · '+new Date(h.closedAt*1000).toLocaleString('id-ID',{dateStyle:'short',timeStyle:'short'});const result=document.createElement('b');result.textContent=(h.netPnl>=0?'+':'')+money(h.netPnl);result.className=h.netPnl<0?'is-negative':'is-positive';row.append(label,result);history.appendChild(row);});}
  }
  function executePosition(order,price,entryTime){
    const spec=contractSpec(),lots=Number(order.lots),units=lots*spec.size,notional=price*units,margin=notional/virtualLeverage,entryFee=notional*feeRate;
    if(!Number.isFinite(margin)||margin<=0||account.balance<margin+entryFee)return false;
    const direction=order.side==='BUY'?1:-1,step=pipStep(),slPips=order.slPips??null,tpPips=order.tpPips??null;
    const slPrice=slPips===null?null:price-direction*slPips*step,tpPrice=tpPips===null?null:price+direction*tpPips*step;
    account.balance-=margin+entryFee;
    account.positions.push({id:makeId(),side:order.side,lots,contractSize:spec.size,units,quantity:units,entryPrice:price,notional,leverage:virtualLeverage,margin,entryFee,entryTime,slPips,tpPips,slPrice,tpPrice});
    return true;
  }
  function openPosition(){
    if(!isReplay()){$('paperMessage').textContent='Aktifkan mode Replay terlebih dahulu.';return;}
    const lots=Number($('paperQuantity').value),price=currentPrice(),orderType=$('paperOrderType').value;
    if(!Number.isFinite(lots)||lots<0.01){$('paperMessage').textContent='Masukkan ukuran minimal 0,01 lot.';return;}
    const slPips=$('paperSL').value===''?null:Number($('paperSL').value),tpPips=$('paperTP').value===''?null:Number($('paperTP').value);
    if((slPips!==null&&(!Number.isFinite(slPips)||slPips<=0))||(tpPips!==null&&(!Number.isFinite(tpPips)||tpPips<=0))){$('paperMessage').textContent='SL dan TP harus positif atau dikosongkan.';return;}
    const order={side:selectedSide,lots,slPips,tpPips};
    if(orderType==='LIMIT'){
      const limitPrice=Number($('paperLimitPrice').value);
      if(!Number.isFinite(limitPrice)||limitPrice<=0){$('paperMessage').textContent='Masukkan harga limit yang valid.';return;}
      if(selectedSide==='BUY'&&limitPrice>=price){$('paperMessage').textContent='Buy Limit harus di bawah harga berjalan.';return;}
      if(selectedSide==='SELL'&&limitPrice<=price){$('paperMessage').textContent='Sell Limit harus di atas harga berjalan.';return;}
      account.pendingOrders.push({id:makeId(),...order,limitPrice,createdAt:replay().current.time});
      saveAccount();renderAccount();
      $('paperMessage').textContent=(selectedSide==='BUY'?'Buy Limit':'Sell Limit')+' dipasang di '+money(limitPrice)+'. Order menunggu candle menyentuh garis limit.';
      return;
    }
    if(!executePosition(order,price,replay().current.time)){$('paperMessage').textContent='Saldo tersedia tidak cukup untuk membuka posisi dan biaya.';return;}
    saveAccount();renderAccount();
    const opened=account.positions[account.positions.length-1];
    $('paperMessage').textContent=(selectedSide==='BUY'?'Posisi LONG':'Posisi SHORT')+' '+lotFmt(lots)+' lot dibuka pada '+money(price)+'. Margin '+money(opened.margin)+' (leverage 1:2000). Biaya masuk '+money(opened.entryFee)+'.';
  }
  function checkPendingOrders(candle){
    if(!isReplay()||!candle||!account.pendingOrders.length)return;
    let changed=false;
    account.pendingOrders.slice().forEach(o=>{
      if(candle.time<=o.createdAt)return;
      const touched=o.side==='BUY'?candle.low<=o.limitPrice:candle.high>=o.limitPrice;
      if(!touched)return;
      account.pendingOrders=account.pendingOrders.filter(x=>x.id!==o.id);
      if(executePosition(o,o.limitPrice,candle.time)){
        $('paperMessage').textContent=(o.side==='BUY'?'Buy Limit':'Sell Limit')+' terisi pada '+money(o.limitPrice)+'. Posisi aktif.';
      }else{
        $('paperMessage').textContent='Order limit tersentuh tetapi dibatalkan: saldo tidak cukup untuk margin dan biaya.';
      }
      changed=true;
    });
    if(changed){saveAccount();renderAccount();}
  }
  function closePosition(id,silent=false,executionPrice=null,reason='MANUAL'){
    if(!isReplay()){if(!silent)$('paperMessage').textContent='Tutup posisi hanya tersedia saat Replay aktif.';return false;}
    const index=account.positions.findIndex(p=>p.id===id);if(index<0)return false;
    const p=account.positions[index],price=executionPrice!==null&&executionPrice!==undefined&&Number.isFinite(Number(executionPrice))?Number(executionPrice):currentPrice(),units=positionUnits(p),gross=pnlFor(p,price),exitFee=price*units*feeRate,netPnl=gross-p.entryFee-exitFee;
    account.balance+=p.margin+gross-exitFee;
    account.history.unshift({side:p.side,lots:p.lots,contractSize:p.contractSize,units,quantity:units,entryPrice:p.entryPrice,exitPrice:price,grossPnl:gross,entryFee:p.entryFee,exitFee,netPnl,closeReason:reason,openedAt:p.entryTime,closedAt:replay().current.time});
    account.history=account.history.slice(0,100);account.positions.splice(index,1);
    if(!silent){saveAccount();renderAccount();$('paperMessage').textContent=(reason==='SL'?'Stop Loss tersentuh. ':reason==='TP'?'Take Profit tercapai. ':'Posisi ditutup pada ')+money(price)+'. Realisasi P/L bersih '+(netPnl>=0?'+':'')+money(netPnl)+'.';}
    return true;
  }
  function checkStops(candle){if(!isReplay()||!candle)return;let changed=false;account.positions.slice().forEach(p=>{if(candle.time<=p.entryTime)return;const hitSL=p.slPrice!=null&&(p.side==='BUY'?candle.low<=p.slPrice:candle.high>=p.slPrice),hitTP=p.tpPrice!=null&&(p.side==='BUY'?candle.high>=p.tpPrice:candle.low<=p.tpPrice);if(hitSL)changed=closePosition(p.id,true,p.slPrice,'SL')||changed;else if(hitTP)changed=closePosition(p.id,true,p.tpPrice,'TP')||changed;});if(changed){saveAccount();renderAccount();$('paperMessage').textContent='SL/TP terpicu otomatis pada candle replay.';}}
  function closeFilteredPositions(filter,label,confirmAction=false){
    if(!isReplay()){$('paperMessage').textContent='Tutup posisi hanya tersedia saat Replay aktif.';return;}
    const price=currentPrice(),ids=account.positions.filter(p=>filter(p,netPnlFor(p,price))).map(p=>p.id);
    if(!ids.length){$('paperMessage').textContent='Tidak ada posisi yang memenuhi kriteria '+label+'.';return;}
    if(confirmAction&&!window.confirm('Tutup '+ids.length+' posisi sekaligus?'))return;
    ids.forEach(id=>closePosition(id,true));saveAccount();renderAccount();$('paperMessage').textContent=ids.length+' posisi berhasil ditutup: '+label+'.';
  }
  document.querySelectorAll('[data-paper-side]').forEach(btn=>btn.addEventListener('click',()=>{selectedSide=btn.dataset.paperSide;document.querySelectorAll('[data-paper-side]').forEach(b=>b.classList.toggle('is-selected',b===btn));renderAccount();}));
  $('paperOpen').addEventListener('click',openPosition);
  $('paperOrderType').addEventListener('change',()=>{renderAccount();$('paperMessage').textContent=$('paperOrderType').value==='LIMIT'?'Tentukan harga limit. Garis limit akan muncul di chart setelah order dipasang.':'Market akan membuka posisi pada harga candle replay aktif.';});
  $('paperCloseAll').addEventListener('click',()=>closeFilteredPositions(()=>true,'Close All',true));
  $('paperCloseLong').addEventListener('click',()=>closeFilteredPositions(p=>p.side==='BUY','Close Long'));
  $('paperCloseShort').addEventListener('click',()=>closeFilteredPositions(p=>p.side==='SELL','Close Short'));
  $('paperCloseProfit').addEventListener('click',()=>closeFilteredPositions((p,net)=>net>0,'Close Profit'));
  $('paperCloseLoss').addEventListener('click',()=>closeFilteredPositions((p,net)=>net<0,'Close Loss'));
  $('symbolSelect').addEventListener('change',()=>{loadAccount();renderAccount();});
  $('paperReset').addEventListener('click',()=>{if(!window.confirm('Reset saldo, posisi, dan riwayat untuk instrumen ini?'))return;account={balance:replay().symbol==='USD_IDR'?100000000:10000,positions:[],history:[],pendingOrders:[]};saveAccount();renderAccount();$('paperMessage').textContent='Akun virtual direset ke saldo awal instrumen ini.';});

  function toTime(value){if(replay().interval==='1d'){const d=new Date(value*1000);return{year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate()};}return value;}
  function timeToSeconds(value){if(typeof value==='number')return value;if(value&&typeof value==='object'&&'year'in value)return Math.floor(Date.UTC(value.year,value.month-1,value.day)/1000);return Math.floor(new Date(value).getTime()/1000);}
  function saveDrawings(){write(drawingKey(),drawings);}
  function pointFor(anchor){const x=replay().chart.timeScale().timeToCoordinate(toTime(anchor.time)),y=replay().series.priceToCoordinate(anchor.price);return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;}
  function drawLine(a,b,color='#62d9ff',width=2){if(!a||!b)return;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function drawCanvas(){
    if(!ctx||!overlay)return;const w=overlay.clientWidth,h=overlay.clientHeight;ctx.clearRect(0,0,w,h);
    drawings.concat(draft?[draft]:[]).forEach(d=>{
      const a=pointFor(d.a),b=pointFor(d.b);if(!a||!b)return;
      const selected=d===selectedDrawing,stroke=d.locked?'#f3c96a':'#62d9ff';
      if(d.type==='trend')drawLine(a,b,selected?'#ffffff':stroke,selected?3:2);
      if(d.type==='rect'){const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),rw=Math.abs(b.x-a.x),rh=Math.abs(b.y-a.y);ctx.fillStyle='rgba(98,217,255,.10)';ctx.strokeStyle=selected?'#ffffff':stroke;ctx.lineWidth=selected?2.5:1.5;ctx.fillRect(x,y,rw,rh);ctx.strokeRect(x,y,rw,rh);}
      if(d.type==='fib'){const levels=[0,.236,.382,.5,.618,.786,1],hi=Math.max(d.a.price,d.b.price),lo=Math.min(d.a.price,d.b.price),left=Math.min(a.x,b.x),right=Math.max(a.x,b.x);levels.forEach((level,i)=>{const price=hi-(hi-lo)*level,y=replay().series.priceToCoordinate(price);if(!Number.isFinite(y))return;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(Math.max(left+20,right),y);ctx.strokeStyle=selected?'#ffffff':i===3?'#f3c96a':'rgba(173,196,224,.8)';ctx.lineWidth=i===3?1.8:1;ctx.stroke();ctx.font='10px Inter,sans-serif';ctx.fillStyle='#d9e7fa';ctx.fillText((level*100).toFixed(1)+'% · '+price.toPrecision(6),left+5,y-4);});}
      if(selected){[a,b].forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fillStyle=d.locked?'#f3c96a':'#ffffff';ctx.fill();ctx.strokeStyle='#102033';ctx.lineWidth=1.5;ctx.stroke();});}
    });
  }
  function setCanvasSize(){if(!overlay)return;const rect=chartEl.getBoundingClientRect(),dpr=window.devicePixelRatio||1;overlay.width=Math.max(1,Math.round(rect.width*dpr));overlay.height=Math.max(1,Math.round(rect.height*dpr));overlay.style.width=rect.width+'px';overlay.style.height=rect.height+'px';ctx.setTransform(dpr,0,0,dpr,0,0);drawCanvas();}
  function drawingPoint(e){const rect=chartEl.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,time=replay().chart.timeScale().coordinateToTime(x),price=replay().series.coordinateToPrice(y);if(time==null||!Number.isFinite(price))return null;return{time:timeToSeconds(time),price,x,y};}
  const distanceToSegment=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));};
  function hitDrawing(p){for(let i=drawings.length-1;i>=0;i--){const d=drawings[i],a=pointFor(d.a),b=pointFor(d.b);if(!a||!b)continue;if(Math.hypot(p.x-a.x,p.y-a.y)<=11)return{drawing:d,handle:'a'};if(Math.hypot(p.x-b.x,p.y-b.y)<=11)return{drawing:d,handle:'b'};if(d.type==='trend'&&distanceToSegment(p,a,b)<=9)return{drawing:d,handle:'move'};if(d.type==='rect'&&p.x>=Math.min(a.x,b.x)-7&&p.x<=Math.max(a.x,b.x)+7&&p.y>=Math.min(a.y,b.y)-7&&p.y<=Math.max(a.y,b.y)+7)return{drawing:d,handle:'move'};if(d.type==='fib'&&p.x>=Math.min(a.x,b.x)-5&&p.x<=Math.max(a.x,b.x)+25){const hi=Math.max(d.a.price,d.b.price),lo=Math.min(d.a.price,d.b.price),levels=[0,.236,.382,.5,.618,.786,1];if(levels.some(v=>Math.abs(p.y-replay().series.priceToCoordinate(hi-(hi-lo)*v))<7))return{drawing:d,handle:'move'};}}return null;}
  function syncDrawingToolbar(){
    const lock=$('toggleDrawingLock'),del=$('deleteSelectedDrawing'),status=$('drawToolStatus');
    if(lock){lock.disabled=!selectedDrawing;lock.textContent=selectedDrawing?.locked?'🔒':'🔓';lock.title=selectedDrawing?.locked?'Buka kunci objek':'Kunci objek terpilih';lock.classList.toggle('is-active',!!selectedDrawing?.locked);}
    if(del)del.disabled=!selectedDrawing;
    if(status)status.textContent=activeDrawTool==='select'?(selectedDrawing?(selectedDrawing.locked?'Objek terkunci pada harga/waktu':'Objek dipilih · drag untuk pindah'):'Pilih objek · klik lalu drag'):({trend:'Tarik pada chart untuk membuat trendline',fib:'Tarik pada chart untuk membuat Fibonacci',rect:'Tarik pada chart untuk membuat kotak'}[activeDrawTool]||'Pilih objek');
    chartEl.style.touchAction=(activeDrawTool!=='select'||(selectedDrawing&&!selectedDrawing.locked))?'none':'pan-x pan-y';
  }
  function initDrawings(){
    if(overlay)return;
    chartEl.style.position='relative';
    overlay=document.createElement('canvas');overlay.className='replay-drawing-overlay';overlay.setAttribute('aria-label','Lapisan alat gambar chart');chartEl.appendChild(overlay);ctx=overlay.getContext('2d');
    const stopEvent=e=>{e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();};
    chartEl.addEventListener('pointerdown',e=>{
      if(!replay()?.candles?.length)return;
      const p=drawingPoint(e);if(!p)return;
      if(activeDrawTool!=='select'){
        draft={type:activeDrawTool,a:{time:p.time,price:p.price},b:{time:p.time,price:p.price}};
        dragState={mode:'create',pointerId:e.pointerId};try{chartEl.setPointerCapture(e.pointerId);}catch(_){}
        stopEvent(e);drawCanvas();return;
      }
      const hit=hitDrawing(p);selectedDrawing=hit?.drawing||null;syncDrawingToolbar();drawCanvas();
      if(!hit)return;
      stopEvent(e);
      if(hit.drawing.locked)return;
      dragState={mode:hit.handle==='move'?'move':'handle',handle:hit.handle,drawing:hit.drawing,last:{time:p.time,price:p.price},pointerId:e.pointerId};
      try{chartEl.setPointerCapture(e.pointerId);}catch(_){}
    },true);
    window.addEventListener('pointermove',e=>{
      if(!dragState||e.pointerId!==dragState.pointerId)return;
      const p=drawingPoint(e);if(!p)return;const d=dragState;
      if(d.mode==='create'){draft.b={time:p.time,price:p.price};drawCanvas();}
      else if(d.mode==='handle'){d.drawing[d.handle]={time:p.time,price:p.price};drawCanvas();}
      else if(d.mode==='move'){const dt=p.time-d.last.time,dp=p.price-d.last.price;d.drawing.a.time+=dt;d.drawing.b.time+=dt;d.drawing.a.price+=dp;d.drawing.b.price+=dp;d.last={time:p.time,price:p.price};drawCanvas();}
      stopEvent(e);
    },true);
    const finish=e=>{
      if(!dragState|| (e.pointerId!=null&&e.pointerId!==dragState.pointerId))return;
      if(dragState.mode==='create'&&draft){
        /* Satu gambar per pilihan alat: setelah selesai kembali ke mode pilih (kursor). Tap tanpa tarik dibatalkan dan alat tetap aktif. */
        if(draft.a.time!==draft.b.time||draft.a.price!==draft.b.price){drawings.push(draft);selectedDrawing=draft;releaseDrawTool();}
        draft=null;
      }
      dragState=null;saveDrawings();syncDrawingToolbar();drawCanvas();
      if(e.cancelable)stopEvent(e);
    };
    window.addEventListener('pointerup',finish,true);
    window.addEventListener('pointercancel',e=>{if(!dragState||e.pointerId!==dragState.pointerId)return;draft=null;dragState=null;syncDrawingToolbar();drawCanvas();},true);
    overlay.style.pointerEvents='none';
    setCanvasSize();
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(setCanvasSize).observe(chartEl);
    replay().chart.timeScale().subscribeVisibleLogicalRangeChange(drawCanvas);
  }
  function releaseDrawTool(){
    activeDrawTool='select';
    document.querySelectorAll('[data-draw-tool]').forEach(b=>b.classList.toggle('is-active',b.dataset.drawTool==='select'));
    if(overlay)overlay.classList.remove('is-drawing');
  }
  function chooseDrawTool(tool){
    activeDrawTool=tool;selectedDrawing=null;dragState=null;draft=null;
    document.querySelectorAll('[data-draw-tool]').forEach(b=>b.classList.toggle('is-active',b.dataset.drawTool===activeDrawTool));
    if(overlay)overlay.classList.toggle('is-drawing',activeDrawTool!=='select');
    syncDrawingToolbar();drawCanvas();
  }
  document.querySelectorAll('[data-draw-tool]').forEach(btn=>btn.addEventListener('click',()=>chooseDrawTool(btn.dataset.drawTool)));
  $('toggleDrawingLock').addEventListener('click',()=>{if(!selectedDrawing)return;selectedDrawing.locked=!selectedDrawing.locked;saveDrawings();syncDrawingToolbar();drawCanvas();});
  $('deleteSelectedDrawing').addEventListener('click',()=>{if(!selectedDrawing)return;drawings=drawings.filter(d=>d!==selectedDrawing);selectedDrawing=null;saveDrawings();syncDrawingToolbar();drawCanvas();});
  $('undoDrawing').addEventListener('click',()=>{const removed=drawings.pop();if(removed===selectedDrawing)selectedDrawing=null;saveDrawings();syncDrawingToolbar();drawCanvas();});
  $('clearDrawingObjects').addEventListener('click',()=>{drawings=[];draft=null;selectedDrawing=null;saveDrawings();syncDrawingToolbar();drawCanvas();});
  function loadDrawings(){const key=drawingKey();if(key===currentDrawKey)return;currentDrawKey=key;drawings=read(key,[]);if(!Array.isArray(drawings))drawings=[];selectedDrawing=null;drawCanvas();syncDrawingToolbar();}

  const sma=(data,period)=>{let sum=0;return data.map((c,i)=>{sum+=c.close;if(i>=period)sum-=data[i-period].close;return i>=period-1?{time:c.time,value:sum/period}:null;}).filter(Boolean);};
  const bollinger=data=>{const mid=sma(data,20),upper=[],lower=[];for(let i=19;i<data.length;i++){const slice=data.slice(i-19,i+1),mean=mid[i-19].value,variance=slice.reduce((s,c)=>s+Math.pow(c.close-mean,2),0)/20,dev=Math.sqrt(variance)*2;upper.push({time:data[i].time,value:mean+dev});lower.push({time:data[i].time,value:mean-dev});}return{mid,upper,lower};};
  function addLine(key,color,title,width=2){if(indicatorLines[key])return indicatorLines[key];indicatorLines[key]=replay().chart.addLineSeries({color,lineWidth:width,priceLineVisible:false,lastValueVisible:true,title});return indicatorLines[key];}
  function updateIndicators(data){Object.entries(indicatorLines).forEach(([key,line])=>{if(key.startsWith('sma'))line.setData(sma(data,Number(key.slice(3))));else if(key.startsWith('bb')){const b=bollinger(data);line.setData(key==='bbUpper'?b.upper:key==='bbLower'?b.lower:b.mid);}});}
  function setIndicator(key,enabled){
    if(enabled){if(key.startsWith('sma'))addLine(key,key==='sma20'?'#f5c76b':key==='sma50'?'#63d5c4':'#bc91ff',key.toUpperCase()).setData(sma(replay().candles.slice(0,replay().replayMode?replay().cursor+1:replay().candles.length),Number(key.slice(3))));if(key==='bb'){addLine('bbUpper','#8aa8ff','BB Upper',1);addLine('bbMid','#8aa8ff','BB Mid',1);addLine('bbLower','#8aa8ff','BB Lower',1);}}
    else{(key==='bb'?['bbUpper','bbMid','bbLower']:[key]).forEach(k=>{if(indicatorLines[k]){replay().chart.removeSeries(indicatorLines[k]);delete indicatorLines[k];}});}
    document.querySelector('[data-advanced-indicator="'+key+'"]')?.classList.toggle('is-active',enabled);updateIndicators(replay().candles.slice(0,replay().replayMode?replay().cursor+1:replay().candles.length));
  }
  document.querySelectorAll('[data-advanced-indicator]').forEach(btn=>{const key=btn.dataset.advancedIndicator;if(read('ps-replay-indicators-v1',[]).includes(key))setIndicator(key,true);btn.addEventListener('click',()=>{const active=!!indicatorLines[key]||(key==='bb'&&!!indicatorLines.bbUpper);setIndicator(key,!active);const saved=read('ps-replay-indicators-v1',[]).filter(k=>k!==key);if(!active)saved.push(key);write('ps-replay-indicators-v1',saved);});});

  function rsiData(data,period=14){const out=[];let gains=0,losses=0;for(let i=1;i<data.length;i++){const diff=data[i].close-data[i-1].close,g=Math.max(0,diff),l=Math.max(0,-diff);if(i<=period){gains+=g;losses+=l;if(i<period)continue;gains/=period;losses/=period;}else{gains=(gains*(period-1)+g)/period;losses=(losses*(period-1)+l)/period;}out.push({time:data[i].time,value:losses===0?100:100-(100/(1+gains/losses))});}return out;}
  function emaValues(data,period){const k=2/(period+1);let v=null;return data.map(c=>{v=v===null?c.close:c.close*k+v*(1-k);return v;});}
  function macdData(data){const fast=emaValues(data,12),slow=emaValues(data,26),macd=data.map((c,i)=>fast[i]-slow[i]);let signal=null;const k=2/10,line=[],sig=[],hist=[];macd.forEach((v,i)=>{signal=signal===null?v:v*k+signal*(1-k);if(i>=25){line.push({time:data[i].time,value:v});sig.push({time:data[i].time,value:signal});hist.push({time:data[i].time,value:v-signal});}});return{line,sig,hist};}
  function createOscillator(key){
    if(oscillatorCharts[key])return;const stack=$('oscillatorStack'),panel=document.createElement('section');panel.className='oscillator-panel';panel.id='oscillator-'+key;panel.innerHTML='<div class="oscillator-heading"><b>'+key.toUpperCase()+'</b><button type="button" aria-label="Tutup '+key+'">Tutup ×</button></div><div class="oscillator-chart"></div>';stack.appendChild(panel);panel.querySelector('button').addEventListener('click',()=>toggleOscillator(key,false));
    const host=panel.querySelector('.oscillator-chart'),osc=LightweightCharts.createChart(host,{width:host.clientWidth,height:125,layout:{background:{type:'solid',color:'#0b1426'},textColor:'#9fb2ce'},grid:{vertLines:{color:'rgba(150,180,220,.05)'},horzLines:{color:'rgba(150,180,220,.08)'}},rightPriceScale:{borderColor:'rgba(150,180,220,.15)'},timeScale:{visible:false,borderColor:'rgba(150,180,220,.15)'},handleScroll:false,handleScale:false});
    const lines=key==='rsi'?{main:osc.addLineSeries({color:'#c19cff',lineWidth:2,title:'RSI 14'}),upper:osc.addLineSeries({color:'#71849e',lineStyle:2,lineWidth:1}),lower:osc.addLineSeries({color:'#71849e',lineStyle:2,lineWidth:1})}:{main:osc.addLineSeries({color:'#56d8bd',lineWidth:2,title:'MACD'}),signal:osc.addLineSeries({color:'#f0b75e',lineWidth:2,title:'Signal'}),hist:osc.addHistogramSeries({priceLineVisible:false,base:0})};
    oscillatorCharts[key]={chart:osc,lines,host};new ResizeObserver(()=>osc.applyOptions({width:host.clientWidth})).observe(host);replay().chart.timeScale().subscribeVisibleLogicalRangeChange(range=>{if(range){try{osc.timeScale().setVisibleLogicalRange(range);}catch(_){}}});
  }
  function updateOscillators(data){Object.entries(oscillatorCharts).forEach(([key,o])=>{if(key==='rsi'){const values=rsiData(data);o.lines.main.setData(values);o.lines.upper.setData(values.map(p=>({time:p.time,value:70})));o.lines.lower.setData(values.map(p=>({time:p.time,value:30})));}else{const m=macdData(data);o.lines.main.setData(m.line);o.lines.signal.setData(m.sig);o.lines.hist.setData(m.hist);}});}
  function toggleOscillator(key,enabled){oscillatorVisible[key]=enabled;if(enabled)createOscillator(key);else if(oscillatorCharts[key]){oscillatorCharts[key].host.closest('.oscillator-panel').remove();oscillatorCharts[key].chart.remove();delete oscillatorCharts[key];}document.querySelector('[data-oscillator="'+key+'"]')?.classList.toggle('is-active',enabled);$('oscillatorStack').hidden=!Object.values(oscillatorVisible).some(Boolean);updateOscillators(replay().candles.slice(0,replay().replayMode?replay().cursor+1:replay().candles.length));}
  document.querySelectorAll('[data-oscillator]').forEach(btn=>btn.addEventListener('click',()=>toggleOscillator(btn.dataset.oscillator,!oscillatorVisible[btn.dataset.oscillator])));

  function saveSession(d){if(d&&d.count)write(sessionKey,{symbol:d.symbol,interval:d.interval,date:d.date,cursor:d.cursor,replayMode:d.replayMode});}
  document.addEventListener('ps:replay-update',event=>{
    const d=event.detail;if(!d)return;
    if(d.symbol!==replay().symbol)return;
    if(currentAccountKey!==stateKey()){loadAccount();renderAccount();}
    checkPendingOrders(d.current);
     checkStops(d.current);
    loadDrawings();const visible=replay().candles.slice(0,replay().replayMode?replay().cursor+1:replay().candles.length);
    updateIndicators(visible);updateOscillators(visible);drawCanvas();renderAccount();saveSession(d);
  });
  loadAccount();initDrawings();loadDrawings();renderAccount();updateIndicators(replay().candles);window.addEventListener('resize',setCanvasSize);
})();