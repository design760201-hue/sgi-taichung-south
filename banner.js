(() => {
  'use strict';
  const hero = document.querySelector('#hero');
  if (!hero) return;
  const track = hero.querySelector('.banner-track');
  const eventBanner = hero.querySelector('#friendship-banner');
  if (!eventBanner) return;
  // 台灣時間 12/27 全日有效，過期後不載入活動圖片。
  const end = Date.parse(eventBanner.dataset.end);
  eventBanner.remove();
  if (!(Date.now() < end)) return;

  track.append(eventBanner.content);
  const slides = [...track.querySelectorAll('.banner-slide')];
  const home = slides[0];
  home.setAttribute('role', 'group');
  home.setAttribute('aria-roledescription', '橫幅');
  home.setAttribute('aria-label', '第 1 張，共 2 張');
  hero.tabIndex = 0;
  hero.setAttribute('aria-roledescription', '輪播');
  hero.setAttribute('aria-describedby', 'banner-hint');

  const lifetime = new AbortController();
  const on = (target, type, handler, options) =>
    target.addEventListener(type, handler, {...options, signal:lifetime.signal});
  const status = hero.querySelector('#banner-status');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 5000;
  let current = 0;
  let paused = reduce.matches;
  let onScreen = true;
  let hovering = false;
  let keyboardFocus = false;
  let timer, animation, drag, observer, deadlineTimer;
  let suppressClick = false;

  function schedule() {
    clearTimeout(timer);
    if (lifetime.signal.aborted) return;
    if (!paused && onScreen && !document.hidden && !hovering && !keyboardFocus && !drag && !animation) {
      timer = setTimeout(() => move(1, false), interval);
    }
  }

  function select(index, announce) {
    current = index;
    slides.forEach((slide, i) => {
      slide.setAttribute('aria-hidden', String(i !== index));
      slide.toggleAttribute('inert', i !== index);
    });
    if (announce) {
      const active = slides[index];
      const name = active.querySelector('h1')?.textContent || active.querySelector('img').alt;
      status.textContent = active.getAttribute('aria-label') + '，' + name;
    }
  }

  // 只在切換時並排顯示相鄰的兩張。首尾銜接也沿同一方向移動。
  function beside(direction) {
    const other = (current + direction + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.toggleAttribute('data-moving', i === current || i === other);
      slide.style.transform = i === other ? 'translateX(' + direction * 100 + '%)' : '';
    });
    return other;
  }

  function settle() {
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    for (const slide of slides) {
      slide.style.transform = '';
      slide.removeAttribute('data-moving');
    }
    track.style.transform = '';
    schedule();
  }

  function glide(from, to) {
    clearTimeout(timer);
    const travel = Math.abs(to - from);
    if (reduce.matches || travel < .003 || !track.animate) { settle(); return; }
    animation = track.animate(
      [from, to].map(t => ({transform:'translateX(' + (t * 100) + '%)'})),
      {duration:Math.max(180, 620 * travel), easing:'cubic-bezier(.24,.72,.18,1)', fill:'forwards'}
    );
    animation.onfinish = settle;
  }

  function move(direction, announce = true, offset = 0) {
    if (drag || lifetime.signal.aborted) return;
    if (Date.now() >= end) { retire(); return; }
    if (animation) settle();
    const next = beside(direction);
    select(next, announce);
    glide(offset, -direction);
  }

  on(hero, 'keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (track.contains(e.target)) hero.focus({preventScroll:true});
      move(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === ' ' && e.target === hero) {
      e.preventDefault();
      if (e.repeat) return;
      paused = !paused;
      status.textContent = paused ? '已暫停輪播' : '已繼續輪播';
      schedule();
    }
  });

  // 水平才接手，縱向捲動和雙指縮放仍交給瀏覽器。
  on(track, 'pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    if (animation) settle();
    suppressClick = false;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, at:e.timeStamp, width:track.clientWidth, dx:0, side:0};
    schedule();
  });
  on(window, 'pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.side) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.1) { drag = null; schedule(); return; }
      track.setPointerCapture(e.pointerId);
      track.classList.add('dragging');
      suppressClick = true;
    }
    drag.dx = Math.max(-1, Math.min(1, dx / drag.width));
    const side = dx < 0 ? 1 : -1;
    if (side !== drag.side) { drag.side = side; beside(side); }
    track.style.transform = 'translateX(' + (drag.dx * 100) + '%)';
  }, {passive:true});

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const {dx, at, width, side} = drag;
    drag = null;
    track.classList.remove('dragging');
    if (!side) { schedule(); return; }
    const pixels = Math.abs(dx) * width;
    const flick = pixels > 23 && pixels / Math.max(1,e.timeStamp - at) > .42;
    if (e.type === 'pointerup' && (pixels >= Math.min(width * .17,100) || flick)) {
      move(side, true, dx);
    } else glide(dx,0);
    setTimeout(() => { suppressClick = false; }, 350);
  }
  on(window, 'pointerup', release);
  on(window, 'pointercancel', release);
  // 手指從內層圖片移交給輪播時，忽略原元素冒泡上來的事件。
  on(track, 'lostpointercapture', e => { if (e.target === track) release(e); });
  on(track, 'click', e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
  }, {capture:true});
  on(track, 'dragstart', e => e.preventDefault());

  // 停在互動區時給使用者閱讀與點選的時間。
  for (const el of track.querySelectorAll('a')) {
    on(el, 'pointerenter', e => {
      if (e.pointerType === 'mouse') { hovering = true; schedule(); }
    });
    on(el, 'pointerleave', () => { hovering = false; schedule(); });
  }
  on(hero, 'focusin', e => {
    keyboardFocus = track.contains(e.target);
    schedule();
  });
  on(hero, 'focusout', () => { keyboardFocus = false; schedule(); });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= .25;
      schedule();
    }, {threshold:[0,.25]});
    observer.observe(hero);
  }
  on(reduce, 'change', () => {
    if (reduce.matches) { paused = true; if (animation) settle(); }
    schedule();
  });

  // 到期時即使正在滑動、暫停或播放第二張，也只保留原來的晨光首頁。
  function retire() {
    lifetime.abort();
    observer?.disconnect();
    clearTimeout(deadlineTimer);
    if (drag && track.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id);
    drag = null;
    track.classList.remove('dragging');
    settle();
    select(0, false);
    slides[1].remove();
    status.remove();
    hero.querySelector('#banner-hint').remove();
    for (const name of ['role','aria-roledescription','aria-label']) home.removeAttribute(name);
    for (const name of ['tabindex','aria-roledescription','aria-describedby']) hero.removeAttribute(name);
  }

  function checkDeadline() {
    clearTimeout(deadlineTimer);
    const remaining = end - Date.now();
    if (remaining <= 0) { retire(); return; }
    deadlineTimer = setTimeout(checkDeadline, Math.min(remaining, 2147483647));
    schedule();
  }
  on(document, 'visibilitychange', checkDeadline);
  on(window, 'pageshow', checkDeadline);
  checkDeadline();
})();
