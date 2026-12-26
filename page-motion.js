// 取消換頁、重整或目標頁不支援轉場都會跳過動畫，連結依舊照常開啟。
function handleSkippedTransition(transition) {
  transition?.ready.catch(error => {
    if (error.name !== 'AbortError' && error.name !== 'InvalidStateError') throw error;
  });
}
window.addEventListener('pageswap', event => {
  handleSkippedTransition(event.viewTransition);
  const url = event.activation?.entry?.url;
  const fromKeyboard = document.activeElement?.matches('a:focus-visible');
  if (event.viewTransition && (fromKeyboard || (url && new URL('.', url).href !== new URL('.', location.href).href))) {
    event.viewTransition.skipTransition();
  }
});
// 原生跨文件轉場不攔截連結，只有瀏覽紀錄往回走時改為反向。
window.addEventListener('pagereveal', event => {
  const transition = event.viewTransition;
  if (!transition) return;
  handleSkippedTransition(transition);
  const activation = window.navigation?.activation;
  const from = activation?.from;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches ||
      activation?.navigationType === 'reload' ||
      (from?.url && new URL(from.url).pathname === location.pathname)) {
    transition.skipTransition();
    return;
  }
  const back = activation?.navigationType === 'traverse' && from &&
    from.index > activation.entry.index;
  document.documentElement.dataset.pageDirection = back ? 'back' : 'forward';
});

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
