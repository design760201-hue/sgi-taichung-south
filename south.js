// 共用原本 45 天的資料。用台灣日期算出月曆，避免瀏覽裝置的時區影響格位。
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const node = (tag,text,cls) => {
    const el=document.createElement(tag);
    if (text != null) el.textContent=text;
    if (cls) el.className=cls;
    return el;
  };

  function setupEvents(){
    const box=$('#upcoming');
    if (!box) return;
    const isCalendar=!!$('#date-board');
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
    const params = new URLSearchParams(location.search);
    const incoming = Date.parse((params.get('date') || '')+'T00:00:00Z');
    let requested = null;
    if (isCalendar && incoming>=from && incoming<to) {
      month = firstOfMonth(incoming);
      picked = incoming;
      requested = params.get('event');
    }

    function eventParts(e) {
      const stamp = node('time',(+e.month.split(' ')[0])+'/'+e.day);
      stamp.dateTime = e.dateISO;
      stamp.append(node('small',e.dateKey===dateKey(from)?'今天':e.weekday));
      const main = node('div',null,'event-text'), meta = node('div',null,'event-basics');
      meta.append(info('clock',e.time.replace(' - ',' – ')));
      if(e.location) meta.append(info('place',e.location));
      main.append(node('b',e.title.trim()),meta);
      return [stamp,main];
    }

    // 首頁只列出三場，標題直接連到行事曆該日該場。
    function preview(e) {
      const link = node('a',null,'next-event');
      const target = new URLSearchParams({date:e.dateISO});
      if(e.eventId) target.set('event',e.eventId);
      link.href='calendar.html?'+target;
      link.append(...eventParts(e));
      return link;
    }

    function drawAgenda() {
      box.replaceChildren();
      const selected = picked!==null;
      if(isCalendar) {
        drawMonth();
        $('#clear-day').hidden=!selected;
        const d=new Date(picked ?? from);
        $('#agenda-title').textContent=selected?(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日活動':'近期活動';
      }
      if(calendarView.error || !calendarView.loaded) {
        box.append(node('p',calendarView.error?'暫時無法載入活動。':'正在讀取近期活動…'));
        if(calendarView.error) {
          const retry=node('button','重新讀取');
          retry.type='button';
          retry.onclick=()=>{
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
      if(!events.length) box.append(node('p',selected?'當天沒有活動。':'目前 45 天內沒有活動。'));
      if(!isCalendar) {
        box.append(...events.map(preview));
        return;
      }
      for(const e of events) {
        const row=node('details'), summary=node('summary');
        summary.append(...eventParts(e));
        row.append(summary,node('p',e.desc));
        if(requested && requested===e.eventId) row.open=true;
        box.append(row);
      }
      if(requested) {
        // 從首頁點進同一天的不同場次時，手機直接看到所選活動。
        const match=box.querySelector('[open]');
        if(match && match.getBoundingClientRect().bottom > innerHeight-72) {
          match.scrollIntoView({block:'start',behavior:'instant'});
        }
        requested=null;
      }
    }
    function choose(stamp) {
      picked=stamp;
      requested=null;
      if(picked===null) month=firstOfMonth(from);
      const url=new URL(location.href);
      url.searchParams.delete('event');
      if(picked===null) url.searchParams.delete('date');
      else url.searchParams.set('date',new Date(picked).toISOString().slice(0,10));
      if (location.protocol!=='file:') history.replaceState(null,'',url);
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
    if(isCalendar) {
      $('#prev-month').onclick=()=>turnMonth(-1);
      $('#next-month').onclick=()=>turnMonth(1);
      $('#date-board').onclick=event=>{
        const day=event.target.closest('button');
        if(day && !day.disabled) choose(picked===Number(day.dataset.stamp)?null:Number(day.dataset.stamp));
      };
      $('#clear-day').onclick=()=>choose(null);
      $('.full-range').textContent=label;
      const toggle=$('#calendar-toggle');
      toggle.onclick=()=>{
        const list=toggle.getAttribute('aria-expanded')!=='true';
        toggle.setAttribute('aria-expanded',String(list));
        $('#calendar-status').textContent=list?'返回月曆':'查看 45 天活動';
        toggle.classList.toggle('active',list);
        $('#events-grid').classList.toggle('active',list);
        $('#agenda').hidden=list;
        document.documentElement.classList.toggle('calendar-expanded',list);
        renderCalendarPage();
        window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
      };
    }
    document.addEventListener('south:calendar',drawAgenda);
    drawAgenda();
  }

  function setupControls(){
    $('#search-clear-btn')?.addEventListener('pointerdown',event=>event.preventDefault());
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
    const contact=$('.contact');
    document.addEventListener('click',e=>{
      if(!trigger.contains(e.target)) toggle(false);
      if(!contact.contains(e.target)) contact.open=false;
    });
    contact.addEventListener('keydown',e=>{
      if(e.key==='Escape') { contact.open=false; contact.querySelector('summary').focus(); }
    });
    window.addEventListener('pageshow',e=>{ if(e.persisted) toggle(false); });
  }

  // 只捲動短幅插畫，避免讓長清單成為整張合成圖層。
  function motion(){
    const art=$('.sunrise-art'), word=$('.hero-wording'), sunrise=$('#hero');
    const scene=$('.meeting-picture'), chat=$('.conversation-art'), progress=$('.reading-progress');
    // 燕子的航跡與振翅都由捲動位置決定。靜止時不需要逐幀繪製。
    const bird=document.createElementNS('http://www.w3.org/2000/svg','svg');
    bird.classList.add('swallow');
    bird.setAttribute('viewBox','0 0 74 64');
    bird.setAttribute('aria-hidden','true');
    bird.innerHTML='<g fill="currentColor"><path class="far-wing" d="M24 33 Q35 14 61 5 Q44 16 39 29 L36 34Z"/><path d="M3 32 L12 30 Q16 24 26 28 L40 31 L66 24 L52 33 L69 39 L42 36 Q27 41 13 34Z"/><path class="near-wing" d="M22 32Q33 52 57 61 Q43 50 40 37L32 31Z"/></g>';
    sunrise?.querySelector('.banner-slide').append(bird);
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
    let frame=0;
    const limit=v=>Math.max(0,Math.min(1,v));
    function draw(){
      frame=0;
      const h=innerHeight, scroll=scrollY, total=document.documentElement.scrollHeight-h;
      if(reduce.matches)return;
      progress.style.transform='scaleX('+limit(scroll/Math.max(total,1))+')';
      const hero=sunrise?.getBoundingClientRect(), mid=scene?.getBoundingClientRect();
      if(hero?.bottom>=0){
        const t=limit(scroll/hero.height);
        fly(t,hero.width,hero.height);
        art.style.transform='translateY('+(t*6)+'%) scale('+(1+t*.14)+')';
        word.style.transform='translateY('+(t*-42)+'px)';
      }else if(art?.style.transform){art.style.transform='';word.style.transform='';}
      const cards=deck?.getBoundingClientRect();
      if (cards?.height && cards.top<h && cards.bottom>0) {
        deck.style.setProperty('--spread',limit((h-cards.top)/(h*.37)).toFixed(2));
      }
      if(mid?.top<h && mid.bottom>=0){
        const t=limit((h-mid.top)/(h+mid.height));
        chat.style.transform='scale('+(1.09-t*.09)+')';
      }else if(chat?.style.transform)chat.style.transform='';
    }
    const request=()=>{if(!frame)frame=requestAnimationFrame(draw);};
    window.addEventListener('scroll',request,{passive:true});
    window.addEventListener('resize',request);
    if('ResizeObserver' in window)new ResizeObserver(request).observe(document.body);
    reduce.addEventListener('change',()=>{
      deck?.style.removeProperty('--spread');
      for(const el of [word,art,chat])if(el)el.style.transform='';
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
    navigation();
    setupControls();
    setupEvents();
    motion();
  });
})();
