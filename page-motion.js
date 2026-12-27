// 點按只標記目前控制項，交由原生 click、連結和 details 改變狀態。
(() => {
  const enabled = matchMedia('(max-width:768px) and (prefers-reduced-motion:no-preference)');
  const root = document.documentElement;
  let press, releaseTimer;
  function release() {
    clearTimeout(releaseTimer);
    press?.element.removeAttribute('data-press');
    press = null;
  }
  function reset() {
    release();
    delete root.dataset.touchUi;
  }
  addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button || !enabled.matches) return;
    release();
    root.dataset.touchUi = '';
    const element = event.target.closest('a,button,summary,select,.draw-card');
    if (!element || element.matches(':disabled') || element.closest('.mobile-bottom-nav')) return;
    press = {element, x:event.clientX, y:event.clientY, id:event.pointerId, time:performance.now()};
    element.setAttribute('data-press', '');
  }, {passive:true,capture:true});
  addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) release();
  }, {passive:true,capture:true});
  addEventListener('pointerup', event => {
    if (press?.id !== event.pointerId) return;
    // 輕點也能看見回饋，操作本身不等待動畫。
    const remaining = 100 - (performance.now() - press.time);
    if (remaining > 0) releaseTimer = setTimeout(release, remaining);
    else release();
  }, {passive:true,capture:true});
  addEventListener('pointercancel', release, true);
  addEventListener('contextmenu', release);
  addEventListener('blur', release);
  addEventListener('keydown', reset, true);
  addEventListener('pagehide', reset);
  enabled.addEventListener('change', reset);
})();

// 空閒時只預取同站導覽的靜態 HTML，不執行頁內程式或讀取活動資料。
function warmNavigation() {
  const connection = navigator.connection;
  if (location.protocol === 'file:' || connection?.saveData || /2g/.test(connection?.effectiveType)) return;
  const links = document.querySelectorAll('#main-header a[href$=".html"]');
  const urls = new Set(Array.from(links, link => link.href));
  for (const href of urls) {
    const url = new URL(href);
    if (url.origin !== location.origin || url.pathname === location.pathname ||
        (location.pathname.endsWith('/') && url.pathname.endsWith('/index.html'))) continue;
    try {
      const key = 'south:prefetch:' + url.pathname;
      if (Date.now() - Number(sessionStorage.getItem(key)) < 300000) continue;
      sessionStorage.setItem(key, Date.now());
    } catch { return; }
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.fetchPriority = 'low';
    hint.href = href;
    document.head.append(hint);
  }
}
window.addEventListener('load', () => {
  if ('requestIdleCallback' in window) requestIdleCallback(warmNavigation);
  else setTimeout(warmNavigation, 800);
}, {once:true});
