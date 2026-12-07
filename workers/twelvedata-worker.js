/* Twelve Data cross-rate candle proxy for USD/IDR.
   Cloudflare Worker secret required: TWELVE_DATA_API_KEY.
   Never put the API key in frontend files or this repository. */
const PAIRS = {
  USD_IDR: { base: 'USD', quote: 'IDR', label: 'USD/IDR' },
  JPY_IDR: { base: 'JPY', quote: 'IDR', label: 'JPY/IDR' }
};
const INTERVALS = new Set(['1min','5min','15min','30min','1h','4h','1day']);
const cors = {
  'Access-Control-Allow-Origin': 'https://rendipratama955.github.io',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};
const json = (body, status=200, extra={}) => Response.json(body, {
  status, headers: { ...cors, 'Cache-Control': 'no-store', ...extra }
});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET' || url.pathname !== '/candles') return json({ error: 'Not found' }, 404);
    if (!env.TWELVE_DATA_API_KEY) return json({ error: 'Worker belum memiliki Secret TWELVE_DATA_API_KEY.' }, 503);
    const pair = PAIRS[url.searchParams.get('instrument') || ''];
    if (!pair) return json({ error: 'Instrumen tidak diizinkan. Gunakan USD_IDR.' }, 400);
    const interval = url.searchParams.get('interval') || '1min';
    if (!INTERVALS.has(interval)) return json({ error: 'Timeframe tidak didukung.' }, 400);
    const start = new Date(url.searchParams.get('start') || '');
    const end = new Date(url.searchParams.get('end') || Date.now());
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) ||
        start.getTime() > end.getTime() || end.getTime() > Date.now() + 60000) {
      return json({ error: 'Rentang tanggal tidak valid.' }, 400);
    }
    const apiUrl = new URL('https://api.twelvedata.com/time_series/cross');
    apiUrl.search = new URLSearchParams({
      base: pair.base, quote: pair.quote,
      base_type: 'Physical Currency', quote_type: 'Physical Currency',
      interval,
      start_date: start.toISOString().slice(0,19).replace('T',' '),
      end_date: end.toISOString().slice(0,19).replace('T',' '),
      timezone: 'UTC', outputsize: '5000', format: 'JSON', apikey: env.TWELVE_DATA_API_KEY
    }).toString();
    try {
      const upstream = await fetch(apiUrl.toString(), { headers: { Accept: 'application/json' } });
      const payload = await upstream.json();
      if (!upstream.ok || payload.status === 'error' || !Array.isArray(payload.values)) {
        const message = payload.message || payload.error || 'Twelve Data tidak menyediakan candle untuk pasangan/timeframe ini.';
        return json({ error: message, providerStatus: upstream.status }, upstream.status >= 400 ? upstream.status : 422);
      }
      const candles = payload.values.map(row => ({
        time: Math.floor(Date.parse(row.datetime.endsWith('Z') ? row.datetime : row.datetime + 'Z') / 1000),
        open: Number(row.open), high: Number(row.high),
        low: Number(row.low), close: Number(row.close)
      })).filter(c => Number.isFinite(c.time) &&
        [c.open,c.high,c.low,c.close].every(Number.isFinite) &&
        [c.open,c.high,c.low,c.close].every(v => v > 0))
        .sort((a,b) => a.time-b.time);
      if (!candles.length) return json({ error: 'Tidak ada candle valid pada rentang tanggal tersebut.' }, 422);
      return json({ instrument: pair.label, interval, source: 'Twelve Data time_series/cross', candles }, 200, {
        'Cache-Control': 'public, max-age=30'
      });
    } catch {
      return json({ error: 'Tidak dapat terhubung ke Twelve Data.' }, 502);
    }
  }
};
