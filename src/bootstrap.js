// Startup failures must be visible even if an ES module fails to load.
(() => {
 const status = document.getElementById('status');
 const show = () => { status.textContent = '页面初始化失败。请确认 GitHub Actions 部署成功、刷新缓存（Ctrl+F5），并检查控制台是否有脚本加载错误。'; status.classList.add('error'); };
 const base = new URL('.', document.currentScript?.src || location.href);
 import(new URL('app.js',base).href).catch(show);
})();
