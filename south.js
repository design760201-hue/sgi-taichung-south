// 共用原本 45 天的資料。用台灣日期算出月曆，避免瀏覽裝置的時區影響格位。
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const byId = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dayMs = 86400000;
  const {start,end,label} = getCalendarDateRange();
  const from = +start + 8*3600000, to = +end + 8*3600000;
  const dateKey = stamp => new Date(stamp).toISOString().slice(5,10);
  const firstOfMonth = stamp => {
    const d = new Date(stamp);
    return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1);
  };
  let month = firstOfMonth(from), picked = null;
  const glyph = {
    place:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
  };
  const node = (tag,text,cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  function info(kind,text) {
    const line = node('span');
    line.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+glyph[kind]+'</svg>';
    line.append(document.createTextNode(text));
    return line;
  }
  function drawMonth() {
    const board = $('#date-board');
    const year = new Date(month).getUTCFullYear(), m = new Date(month).getUTCMonth();
    const after = Date.UTC(year,m+1,1);
    const days = new Set(calendarView.events.map(event => event.dateKey));
    const refocus = board.contains(document.activeElement) && document.activeElement.dataset.stamp;
    $('#month-title').textContent = year+' 年 '+(m+1)+' 月';
    $('#prev-month').disabled = month<=from;
    $('#next-month').disabled = after>=to;
    board.replaceChildren();
    for (const letter of '日一二三四五六') board.append(node('span',letter));
    for (let t=month;t<after;t+=dayMs) {
      const d = new Date(t), n=d.getUTCDate();
      const day = node('button',n);
      day.type='button';
      day.dataset.stamp = t;
      day.disabled = t<from || t>=to;
      if (n===1) day.style.gridColumnStart = d.getUTCDay()+1;
      if (t===from) day.setAttribute('aria-current','date');
      const has = !day.disabled && days.has(dateKey(t));
      if (has) day.dataset.event = '';
      day.setAttribute('aria-label',(m+1)+'月'+n+'日'+(has?'，有活動':''));
      day.setAttribute('aria-pressed',String(t===picked));
      board.append(day);
      if (String(t) === refocus) day.focus({preventScroll:true});
    }
  }
  function drawAgenda() {
    drawMonth();
    const box = $('#upcoming');
    box.replaceChildren();
    const selected = picked!==null;
    $('#clear-day').hidden = !selected;
    const d = new Date(picked ?? from);
    $('#agenda-title').textContent = selected ? (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日活動' : '近期活動';
    if (calendarView.error || !calendarView.loaded) {
      box.append(node('p',calendarView.error?'暫時無法載入活動，請稍後再試。':'正在讀取近期活動…'));
      if (calendarView.error) {
        const retry = node('button','重新讀取');
        retry.onclick = () => {
          calendarView.loaded=false;
          calendarView.error=false;
          drawAgenda();
          fetchGoogleCalendarEvents();
        };
        box.append(retry);
      }
      return;
    }
    const events = selected ? calendarView.events.filter(e=>e.dateKey===dateKey(picked)) : calendarView.events.slice(0,3);
    if (!events.length) box.append(node('p',selected?'當天沒有活動。':'目前 45 天內沒有活動。'));
    for (const e of events) {
      const row = node('details'), summary = node('summary');
      const stamp = node('time',(+e.month.split(' ')[0])+'/'+e.day);
      stamp.append(node('small', e.dateKey===dateKey(from)?'今天':e.weekday));
      const main = node('div'), meta = node('div',null,'event-basics');
      meta.append(info('clock',e.time.replace(' - ',' – ')));
      if (e.location) meta.append(info('place',e.location));
      main.append(node('b',e.title.trim()),meta);
      summary.append(stamp,main);
      row.append(summary,node('p',e.desc));
      box.append(row);
    }
  }
  function choose(stamp) {
    picked=stamp;
    if (picked===null) month=firstOfMonth(from);
    drawAgenda();
  }
  function turnMonth(direction) {
    month=firstOfMonth(month+(direction>0?32:-1)*dayMs);
    const first = Math.max(month,from);
    const next = firstOfMonth(month+32*dayMs);
    let chosen=first;
    for (let t=first;t<Math.min(to,next);t+=dayMs) {
      if(calendarView.events.some(e=>e.dateKey===dateKey(t))) {chosen=t;break;}
    }
    choose(chosen);
  }
  function setupCalendar(){
    $('#prev-month').onclick=()=>turnMonth(-1);
    $('#next-month').onclick=()=>turnMonth(1);
    $('#date-board').onclick=event=>{
      const day=event.target.closest('button');
      if (day && !day.disabled) choose(picked===Number(day.dataset.stamp)?null:Number(day.dataset.stamp));
    };
    $('#clear-day').onclick=()=>choose(null);
    $('.full-range').textContent=label;
    document.addEventListener('south:calendar',drawAgenda);
    drawAgenda();
  }

  const panels = new Map();
  function setExpanded(button,open) {
    const panel = byId(button.getAttribute('aria-controls'));
    button.setAttribute('aria-expanded',String(open));
    button.firstElementChild.textContent = open?'收合':button.dataset.label;
    button.classList.toggle('active',open);
    panel.classList.toggle('active',open);
    if(button.id==='calendar-toggle'){
      $('#agenda').hidden=open;
      $('.full-range').style.display=open?'block':'none';
      document.documentElement.classList.toggle('calendar-expanded',open);
      renderCalendarPage();
    }
    if(button.id==='announcements-toggle') $('.bulletin-topics').hidden=open;
  }
  function setupPanels(){
    for(const button of all('.reveal-link')){
      panels.set('#'+button.closest('section').id,button);
      button.onclick=()=>{
        const open=!button.classList.contains('active');
        setExpanded(button,open);
        const target=button.closest('section');
        if(open && button.id==='members-toggle') { $('#members-table-wrapper').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'}); }
        else if(!open || button.id==='calendar-toggle') {
          target.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
        }
      };
    }
    $('.period').textContent=SOUTH_DISTRICT_ANNOUNCEMENTS.month;
    const announceButton = $('#announcements-toggle');
    for(const tab of all('.announcement-tab-btn')){
      const shortcut=node('button',tab.textContent.trim());
      shortcut.append(announceButton.querySelector('svg').cloneNode(true));
      shortcut.type='button';
      shortcut.onclick=()=>{
        setExpanded(announceButton,true);
        tab.click();
        tab.focus({preventScroll:true});
        $('#announcement-panel').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
      };
      $('.bulletin-topics').append(shortcut);
    }
    $('#search-clear-btn').addEventListener('pointerdown',event=>event.preventDefault());
    for (const el of all('.draw-card,#sync-status-bar')) {
      el.tabIndex=0;
      el.setAttribute('role','button');
      el.onkeydown=e=>{
        if(e.key==='Enter' || e.key===' '){e.preventDefault();el.click();}
      };
    }
  }

  function navigation(){
    const menu=$('#mobile-dropdown-menu'), trigger=$('#hamburger');
    function toggle(open){
      trigger.setAttribute('aria-expanded',String(open));
      trigger.classList.toggle('active',open);
      menu.classList.toggle('active',open);
    }
    trigger.onclick=()=>toggle(!trigger.classList.contains('active'));
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && menu.classList.contains('active')){toggle(false);trigger.focus();}
    });
    document.addEventListener('focusin',e=>{if(!$('#main-header').contains(e.target))toggle(false)});
    document.addEventListener('click',e=>{
      const anchor=e.target.closest('a[href^="#"]');
      if(!trigger.contains(e.target))toggle(false);
      if(!anchor || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
      const button=panels.get(anchor.hash);
      if(button && anchor.hash!=='#calendar')setExpanded(button,true);
      if(anchor.hasAttribute('data-preview'))setExpanded($('#calendar-toggle'),false);
      const target=anchor.hash==='#meeting-members'?$('#members-table-wrapper'):byId(anchor.hash.slice(1));
      if(!target)return;
      e.preventDefault();
      if(location.hash!==anchor.hash) history.pushState(null,'',anchor.hash);
      if (!target.hasAttribute('tabindex')) target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
    });
    function restore(){
      const button=panels.get(location.hash);
      if(button && button.id!=='calendar-toggle')setExpanded(button,true);
      const section=byId(location.hash.slice(1));
      if(section) section.scrollIntoView({behavior:'instant',block:'start'});
    }
    if(location.hash)restore();
    window.addEventListener('hashchange',restore);
  }

  // 只捲動短幅插畫，避免讓長清單成為整張合成圖層。
  function motion(){
    const art=$('.sunrise-art'), word=$('.hero-wording'), sunrise=$('#hero');
    const scene=$('.meeting-picture'), chat=$('.conversation-art'), progress=$('.reading-progress');
    const header=$('#main-header'), links=all('.nav-link,.mobile-bottom-nav-item,.sun-link');
    const sections=all('main>section');
    // 燕子的航跡與振翅都由捲動位置決定。靜止時不需要逐幀繪製。
    const bird=document.createElementNS('http://www.w3.org/2000/svg','svg');
    bird.classList.add('swallow');
    bird.setAttribute('viewBox','0 0 74 64');
    bird.setAttribute('aria-hidden','true');
    bird.innerHTML='<g fill="currentColor"><path class="far-wing" d="M24 33 Q35 14 61 5 Q44 16 39 29 L36 34Z"/><path d="M3 32 L12 30 Q16 24 26 28 L40 31 L66 24 L52 33 L69 39 L42 36 Q27 41 13 34Z"/><path class="near-wing" d="M22 32Q33 52 57 61 Q43 50 40 37L32 31Z"/></g>';
    sunrise.querySelector('.banner-slide').append(bird);
    const [far,near]=bird.querySelectorAll('.far-wing,.near-wing');
    const deck=$('#draw-cards-container');
    function fly(t,w,h) {
      const p=limit((t-.01)/.69);
      bird.style.opacity=String(.85*Math.sin(Math.PI*p)**.45);
      if(!p||p===1)return;
      const x=w*(w<=680 ? .96-.67*p : .77-.64*p);
      const y=h*((w<=680 ? .35 : .41)+p*.5-.055*Math.sin(Math.PI*2*p));
      bird.style.transform='translate('+x+'px,'+y+'px) rotate('+(-12+16*Math.cos(p*6))+'deg) scale('+(.5+p)+')';
      const beat=.61+.35*Math.cos(10*Math.PI*p);
      far.setAttribute('transform','translate(0 32) scale(1 '+beat+') translate(0 -32)');
      near.setAttribute('transform','translate(0 32) scale(1 '+(1.38-beat)+') translate(0 -32)');
    }
    let frame=0,active='';
    const limit=v=>Math.max(0,Math.min(1,v));
    function draw(){
      frame=0;
      const h=innerHeight, scroll=scrollY, total=document.documentElement.scrollHeight-h;
      const line=header.offsetHeight + Math.min(h*.23,185);
      let here='';
      for(const s of sections){
        const rect=s.getBoundingClientRect();
        if(rect.height && rect.top<=line && rect.bottom>line)here='#'+s.id;
      }
      if(here!==active){
        active=here;
        for(const a of links){
          const current=a.hash===here;
          a.classList.toggle('active',current);
          if(current)a.setAttribute('aria-current','location');
          else a.removeAttribute('aria-current');
        }
      }
      if(reduce.matches)return;
      progress.style.transform='scaleX('+limit(scroll/Math.max(total,1))+')';
      const hero=sunrise.getBoundingClientRect(), mid=scene.getBoundingClientRect();
      if(hero.bottom>=0){
        const t=limit(scroll/hero.height);
        fly(t,hero.width,hero.height);
        art.style.transform='translateY('+(t*6)+'%) scale('+(1+t*.14)+')';
        word.style.transform='translateY('+(t*-42)+'px)';
      }else if(art.style.transform){art.style.transform='';word.style.transform='';}
      const cards=deck.getBoundingClientRect();
      if (cards.height && cards.top<h && cards.bottom>0) {
        deck.style.setProperty('--spread',limit((h-cards.top)/(h*.37)).toFixed(2));
      }
      if(mid.top<h && mid.bottom>=0){
        const t=limit((h-mid.top)/(h+mid.height));
        chat.style.transform='scale('+(1.09-t*.09)+')';
      }else if(chat.style.transform)chat.style.transform='';
    }
    const request=()=>{if(!frame)frame=requestAnimationFrame(draw);};
    window.addEventListener('scroll',request,{passive:true});
    window.addEventListener('resize',request);
    if('ResizeObserver' in window)new ResizeObserver(request).observe(document.body);
    reduce.addEventListener('change',()=>{
      deck.style.removeProperty('--spread');
      for(const el of [word,art,chat])el.style.transform='';
      request();
    });
    if('IntersectionObserver' in window){
      const enter=new IntersectionObserver(items=>{
        for(const i of items){
          if(!i.isIntersecting)continue;
          if(!reduce.matches)i.target.classList.add('arrive');
          enter.unobserve(i.target);
        }
      },{rootMargin:'0px 0px -5% 0px'});
      all('[data-enter]').forEach(el=>enter.observe(el));
    }
    request();
  }
  document.addEventListener('DOMContentLoaded',()=>{
    setupCalendar();
    setupPanels();
    navigation();
    motion();
  });
})();
