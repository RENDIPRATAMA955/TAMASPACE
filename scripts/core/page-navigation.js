/* PRATAMA SPACE — setiap halaman dibuka dari atas (termasuk Safari di iPhone).
   Tab bawah dan perpindahan halaman ditangani app-shell.js dan app-shell.css. */
(() => {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  const resetPageScroll = () => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  };

  const enterPage = () => {
    // Jangan menimpa lompatan ke bagian tertentu, misalnya workspace.html#timer.
    if (location.hash) return;
    resetPageScroll();
    requestAnimationFrame(() => {
      resetPageScroll();
      requestAnimationFrame(resetPageScroll);
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", enterPage, { once: true });
  } else {
    enterPage();
  }

  window.addEventListener("pageshow", enterPage);
})();
