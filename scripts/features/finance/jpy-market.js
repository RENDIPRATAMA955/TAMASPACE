/* JPY/IDR rate published on the official Smiles Japan website.
   The static JSON is refreshed by GitHub Actions; no Cloudflare worker is used. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const rateEl = $('jpyIdrRate');
  const statusEl = $('jpyMarketStatus');
  const updatedEl = $('jpyMarketUpdated');
  const amountEl = $('jpyConvertAmount');
  const directionEl = $('jpyConvertDirection');
  const resultEl = $('jpyConvertResult');
  const refreshEl = $('jpyRefreshRate');
  if (!rateEl || !amountEl || !directionEl || !resultEl) return;

  const RATE_ENDPOINT = './data/smiles-jpy-idr.json';
  let jpyToIdr = null;

  const number = (value, digits = 4) => new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: digits, minimumFractionDigits: 0
  }).format(value);
  const money = (value, currency) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency, maximumFractionDigits: 2
  }).format(value);

  function calculate() {
    const amount = Number(amountEl.value);
    if (!Number.isFinite(amount) || amount < 0 || jpyToIdr === null) {
      resultEl.textContent = jpyToIdr === null ? 'Menunggu data kurs Smiles…' : 'Masukkan jumlah yang valid';
      return;
    }
    const converted = directionEl.value === 'JPY_IDR' ? amount * jpyToIdr : amount / jpyToIdr;
    resultEl.textContent = directionEl.value === 'JPY_IDR'
      ? money(converted, 'IDR') : money(converted, 'JPY');
  }

  async function loadRate() {
    if (refreshEl) refreshEl.disabled = true;
    if (statusEl) {
      statusEl.classList.remove('is-error');
      statusEl.lastChild.textContent = ' MEMUAT SMILES';
    }

    try {
      const response = await fetch(RATE_ENDPOINT + '?t=' + Date.now(), {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);

      const data = await response.json();
      const rate = Number(data && data.rate);
      if (!Number.isFinite(rate) || rate <= 0 || data.base !== 'JPY' || data.quote !== 'IDR') {
        throw new Error('Format data kurs tidak valid');
      }

      jpyToIdr = rate;
      rateEl.textContent = 'Rp ' + number(jpyToIdr, 4);
      if (statusEl) {
        statusEl.classList.remove('is-error');
        statusEl.lastChild.textContent = ' SMILES';
      }

      const sourceUpdated = data.source_updated || 'waktu pembaruan tidak tersedia';
      const fetchedAt = data.fetched_at_utc ? new Date(data.fetched_at_utc) : null;
      const checkedText = fetchedAt && !Number.isNaN(fetchedAt.getTime())
        ? ' · diperiksa ' + fetchedAt.toLocaleString('id-ID', {
            dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tokyo'
          }) + ' JST'
        : '';
      if (updatedEl) {
        updatedEl.textContent = 'Sumber: Smiles Japan · pembaruan sumber: ' + sourceUpdated + checkedText +
          ' · Kurs publik; nilai final transaksi mengikuti aplikasi Smiles.';
      }
      calculate();
    } catch (error) {
      if (statusEl) {
        statusEl.classList.add('is-error');
        statusEl.lastChild.textContent = ' DATA GAGAL';
      }
      if (updatedEl) {
        updatedEl.textContent = 'Data Smiles belum dapat dimuat. Periksa koneksi atau coba perbarui kembali.';
      }
      if (jpyToIdr === null) rateEl.textContent = '—';
      calculate();
    } finally {
      if (refreshEl) refreshEl.disabled = false;
    }
  }

  amountEl.addEventListener('input', calculate);
  directionEl.addEventListener('change', calculate);
  if (refreshEl) refreshEl.addEventListener('click', loadRate);
  loadRate();
  // Check the published JSON periodically; GitHub Actions refreshes it every 15 minutes.
  window.setInterval(loadRate, 15 * 60 * 1000);
})();
