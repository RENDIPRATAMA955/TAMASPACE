/* OANDA candle proxy for Cloudflare Workers.
   Set secrets: OANDA_ACCOUNT_ID, OANDA_API_TOKEN.
   Optional variable: OANDA_ENV=practice or live.
   This Worker serves XAU/USD only; IDR pairs use a separate official data feed. */
const ALLOWED = new Set(['XAU_USD']);
const GRANULARITIES = new Set(['M1','M5','M15','M30','H1','H4','D']);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null,{headers:cors});
    if (request.method !== 'GET' || url.pathname !== '/candles') return Response.json({error:'Not found'},{status:404,headers:cors});
    if (!env.OANDA_ACCOUNT_ID || !env.OANDA_API_TOKEN) return Response.json({error:'Worker belum dikonfigurasi dengan OANDA_ACCOUNT_ID dan OANDA_API_TOKEN.'},{status:503,headers:cors});
    const instrument = url.searchParams.get('instrument') || '';
    const granularity = url.searchParams.get('granularity') || 'M1';
    const from = url.searchParams.get('from') || '';
    const count = Math.min(1000,Math.max(1,Number(url.searchParams.get('count')||1000)));
    if (!ALLOWED.has(instrument)) return Response.json({error:'Worker OANDA ini hanya melayani XAU_USD.'},{status:400,headers:cors});
    if (!GRANULARITIES.has(granularity)) return Response.json({error:'Timeframe tidak didukung.'},{status:400,headers:cors});
    const fromDate = new Date(from);
    if (!from || !Number.isFinite(fromDate.getTime()) || fromDate.getTime()>Date.now()) return Response.json({error:'Tanggal mulai tidak valid.'},{status:400,headers:cors});
    const host = env.OANDA_ENV === 'live' ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';
    const apiUrl = new URL(host+'/v3/accounts/'+encodeURIComponent(env.OANDA_ACCOUNT_ID)+'/instruments/'+instrument+'/candles');
    apiUrl.search = new URLSearchParams({price:'M',granularity,count:String(count),from:fromDate.toISOString()}).toString();
    try {
      const upstream = await fetch(apiUrl.toString(),{headers:{Authorization:'Bearer '+env.OANDA_API_TOKEN,Accept:'application/json'}});
      const payload = await upstream.json();
      if (!upstream.ok) return Response.json({error:payload.errorMessage||'OANDA API error',upstreamStatus:upstream.status},{status:upstream.status,headers:cors});
      return Response.json({instrument:payload.instrument,granularity:payload.granularity,candles:payload.candles||[]},{headers:{...cors,'Cache-Control':'public, max-age=30'}});
    } catch (error) {
      return Response.json({error:'Tidak dapat terhubung ke OANDA.'},{status:502,headers:cors});
    }
  }
};