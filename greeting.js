// 首頁照常顯示。人物第一次出現在畫面時自動打招呼一次。
(() => {
  const scene = document.querySelector('#hero .welcome');
  const art = scene?.querySelector('.sunrise-art');
  if (!art?.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const playing = new Set();

  // 支點取自插畫 viewBox 的關節位置，手腕與上臂分開移動。
  function move(part, origin, duration, delay, poses) {
    const layer = art.querySelector('.' + part);
    layer.style.transformOrigin = origin;
    const frames = poses.map(([offset, transform]) => ({
      offset, transform, easing:'cubic-bezier(.42,0,.32,1)'
    }));
    const motion = layer.animate(frames, {duration, delay});
    playing.add(motion);
    motion.oncancel = motion.onfinish = () => playing.delete(motion);
  }
  function stop() {
    playing.forEach(motion => motion.cancel());
    playing.clear();
  }
  function greet() {
    move('friend-wave', '147px 603px', 2060, 0, [
      [0,'rotate(0deg)'],[.14,'rotate(-14deg)'],[.32,'rotate(7deg)'],
      [.51,'rotate(-14deg)'],[.7,'rotate(6deg)'],[.87,'rotate(-6deg)'],[1,'rotate(0deg)']
    ]);
    move('wave-marks','115px 275px', 2060, 0, [
      [0,'translateX(0)'],[.14,'translateX(-40px)'],[.32,'translateX(32px)'],
      [.51,'translateX(-40px)'],[.7,'translateX(29px)'],[.87,'translateX(-24px)'],[1,'translateX(0)']
    ]);
    move('friend-glasses','488px 506px',1550,35,[
      [0,'rotate(0)'],[.39,'rotate(3deg)'],[.76,'rotate(-2deg)'],[1,'rotate(0)']
    ]);
    move('friend-eyes','527px 338px',190,460,[
      [0,'scaleY(1)'],[.48,'scaleY(.16)'],[1,'scaleY(1)']
    ]);
    move('friend-nod','910px 380px',1570,280,[
      [0,'translateY(0) rotate(0)'],[.3,'translateY(36px) rotate(7deg)'],
      [.59,'translateY(0) rotate(-2deg)'],[.79,'translateY(15px) rotate(3deg)'],
      [1,'translateY(0) rotate(0)']
    ]);
    move('friend-blue','1344px 472px',1470,560,[
      [0,'rotate(0)'],[.4,'rotate(-4deg)'],[.8,'rotate(2deg)'],[1,'rotate(0)']
    ]);
    move('friend-pump','1632px 723px',1580,505,[
      [0,'translateY(0) rotate(0)'],[.15,'translateY(10px) rotate(-3deg)'],
      [.39,'translateY(-68px) rotate(8deg)'],[.62,'translateY(-27px) rotate(3deg)'],
      [.78,'translateY(-51px) rotate(6deg)'],[1,'translateY(0) rotate(0)']
    ]);
    move('friend-fist','1721px 548px',1580,505,[
      [0,'rotate(0)'],[.15,'rotate(-3deg)'],[.4,'rotate(5deg)'],[.65,'rotate(-1deg)'],[1,'rotate(0)']
    ]);
    move('pump-marks','1752px 245px',1580,505,[
      [0,'translate(0,0)'],[.15,'translate(-3px,5px)'],[.39,'translate(20px,-79px)'],
      [.62,'translate(8px,-30px)'],[.78,'translate(12px,-57px)'],[1,'translate(0,0)']
    ]);
    const sparkle = [[0,'scale(1) rotate(0)'],[.2,'scale(.66) rotate(-12deg)'],
      [.61,'scale(1.28) rotate(14deg)'],[1,'scale(1) rotate(0)']];
    move('spark-left','278px 164px',970,45,sparkle);
    move('spark-right','1592px 219px',1030,870,sparkle);
  }
  // 等切頁完成後再揮手。捲動、點擊或輪播回到同一張圖都不重播。
  let played = false;
  let visible = !('IntersectionObserver' in window);
  let timer;
  function sync() {
    clearTimeout(timer);
    if (document.hidden || reduced.matches || scene.inert || !visible) {
      stop();
      return;
    }
    if (played || scene.hasAttribute('data-moving')) return;
    timer = setTimeout(() => {
      played = true;
      greet();
    }, 360);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .3;
      sync();
    }, {threshold:.3});
    observer.observe(art);
  }
  new MutationObserver(sync).observe(scene,{attributes:true, attributeFilter:['inert','data-moving']});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  window.addEventListener('pagehide', () => { clearTimeout(timer); stop(); });
  window.addEventListener('pageshow',sync);
  sync();
})();
