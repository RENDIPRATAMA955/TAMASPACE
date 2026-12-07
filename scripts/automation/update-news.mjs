// Mengambil RSS dari media luar dan menulis data/berita.json. Dijalankan oleh GitHub Actions.
// Hanya judul, ringkasan pendek, tanggal, dan tautan ke sumber yang disimpan.
import { writeFileSync } from 'node:fs';

export const FEEDS = [
  // Bahasa Indonesia — alamat dari halaman RSS resmi ANTARA (https://www.antaranews.com/rss)
  { cat: 'terkini', source: 'ANTARA', url: 'https://www.antaranews.com/rss/terkini.xml' },
  { cat: 'dunia', source: 'ANTARA', url: 'https://www.antaranews.com/rss/dunia.xml' },
  { cat: 'teknologi', source: 'ANTARA', url: 'https://www.antaranews.com/rss/tekno.xml' },
  // Jepang (bahasa Inggris)
  { cat: 'jepang', source: 'Japan Today', url: 'https://japantoday.com/feed' },
  { cat: 'jepang', source: 'The Japan Times', url: 'https://www.japantimes.co.jp/feed/' }
];
const PER_FEED = 12, MAX_PER_CAT = 12;

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const strip = (s) => decode(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (block, name) => { const m = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i')); return m ? m[1] : ''; };

export function parseFeed(xml) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map((b) => {
    let link = strip(tag(b, 'link'));
    if (!link) { const m = b.match(/<link[^>]*href="([^"]+)"/i); link = m ? decode(m[1]) : ''; }
    const date = new Date(strip(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date')));
    let summary = strip(tag(b, 'description') || tag(b, 'summary') || '');
    if (summary.length > 160) summary = summary.slice(0, 157).replace(/\s+\S*$/, '') + '…';
    return { title: strip(tag(b, 'title')), link, summary, date: isNaN(date) ? null : date.toISOString() };
  }).filter((i) => i.title && /^https?:\/\//.test(i.link) && i.date);
}

async function main() {
  const items = [];
  for (const feed of FEEDS) {
    try {
      const res = await fetch(feed.url, { headers: { 'user-agent': 'PratamaSpaceNewsBot/1.0 (+https://github.com/RENDIPRATAMA955/pusatkita)' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      parseFeed(await res.text()).slice(0, PER_FEED).forEach((i) => items.push({ ...i, cat: feed.cat, source: feed.source }));
      console.log('OK  ', feed.source);
    } catch (e) { console.warn('GAGAL', feed.source, e.message); }
  }
  if (!items.length) { console.error('Tidak ada berita terambil; data/berita.json lama dipertahankan.'); return; }
  const out = [];
  for (const cat of ['terkini', 'dunia', 'teknologi', 'jepang']) {
    out.push(...items.filter((i) => i.cat === cat).sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_PER_CAT));
  }
  writeFileSync('data/berita.json', JSON.stringify({ updated: new Date().toISOString(), items: out }, null, 1) + '\n');
  console.log('Tersimpan', out.length, 'berita');
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) main();
