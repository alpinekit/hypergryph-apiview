// Startup failures must be visible even if an ES module fails to load.
(() => {
 const status = document.getElementById('status');
 const show = () => { status.textContent = '页面加载失败，请刷新后重试。'; status.classList.add('error'); };
 const base = new URL('.', document.currentScript?.src || location.href);
 import(new URL('app.js',base).href).catch(show);
})();
