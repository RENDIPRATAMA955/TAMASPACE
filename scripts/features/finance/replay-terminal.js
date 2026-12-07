/* Small interaction bridge for the terminal watchlist. */
(() => {
  'use strict';
  const select = document.getElementById('symbolSelect');
  const items = [...document.querySelectorAll('[data-terminal-symbol]')];
  if (!select || !items.length) return;
  const sync = () => items.forEach(item => item.classList.toggle('is-active', item.dataset.terminalSymbol === select.value));
  items.forEach(item => item.addEventListener('click', () => {
    if (select.value === item.dataset.terminalSymbol) return;
    select.value = item.dataset.terminalSymbol;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    sync();
  }));
  select.addEventListener('change', sync);
  sync();
})();
