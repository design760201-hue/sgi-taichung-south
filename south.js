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

  function setupEvents() {
    const box = $('#upcoming');
    if (!box) return;
    const board = $('#date-board');
    const list = $('#events-grid');
    const active = () => document.body.dataset.page === 'calendar';
    let params = new URLSearchParams(active() ? location.search : '');
    const dayMs = 86400000;
    let picked = params.get('date');
    let requested = params.get('event');
    let asList = params.get('view') === 'list';
    let revealOnLoad = !!picked || !!requested;
    let from, to, nextChange, timer;
    calendarView.page = Math.max(0, (parseInt(params.get('page'), 10) || 1) - 1);

    const stamp = date => Date.parse(date + 'T00:00:00Z');
    const iso = t => new Date(t).toISOString().slice(0, 10);
    const dateLabel = date => Number(date.slice(5, 7)) + ' 月 ' + Number(date.slice(-2)) + ' 日';
    const inRange = date => stamp(date) >= from && stamp(date) < to && iso(stamp(date)) === date;
    const firstOfMonth = date => stamp(date.slice(0, 7) + '-01');
    const ready = () => calendarView.loaded && !calendarView.error;
    const pages = () => Math.max(1, Math.ceil(calendarView.events.length / CALENDAR_PAGE_SIZE));
    const glyph = {
      place:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.75"/>',
      clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
      share:'<path d="M12 15V3m-4 4 4-4 4 4M7 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/>'
    };

    function info(kind, text) {
      const line = node('span');
      line.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+glyph[kind]+'</svg>';
      line.append(document.createTextNode(text));
      return line;
    }

    function eventParts(e) {
      const date = node('time', Number(e.dateISO.slice(5, 7)) + '/' + e.dateISO.slice(-2));
      date.dateTime = e.dateISO;
      date.append(node('small', stamp(e.dateISO) === from ? '今天' : e.weekday));
      const main = node('div', null, 'event-text');
      const meta = node('div', null, 'event-basics');
      meta.append(info('clock', e.time));
      if (e.location) meta.append(info('place', e.location));
      main.append(node('b', e.title), meta);
      return [date, main];
    }

    // 首頁連結及分享只帶該場的日期和公開識別碼，不帶任何其他查詢參數。
    function eventURL(e) {
      const target = new URL('calendar.html', location.href);
      target.searchParams.set('date', e.dateISO);
      if (e.eventId) target.searchParams.set('event', e.eventId);
      return target.href;
    }

    function saveView() {
      if (!active()) return;
      const url = window.southRoute?.address() ?? new URL(location.href);
      const values = { date: picked, event: requested, view: asList ? 'list' : '', page: asList || calendarView.page ? calendarView.page + 1 : '' };
      for (const [key, value] of Object.entries(values)) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      const href = window.southRoute?.hrefFor(url) ?? url.href;
      if (new URL(href,location.href).href !== location.href) history.replaceState(history.state, '', href);
    }

    function loadMessage(container) {
      container.replaceChildren();
      const message = node('p', calendarView.error ? '暫時無法載入活動，請檢查網路連線。' : '正在讀取活動…');
      message.setAttribute('role', 'status');
      container.append(message);
      if (!calendarView.error) return;
      const retry = node('button', '重新讀取', 'cal-retry');
      retry.type = 'button';
      retry.onclick = () => {
        revealOnLoad = !!picked || !!requested;
        fetchGoogleCalendarEvents();
      };
      container.append(retry);
    }

    function preview(e) {
      const link = node('a', null, 'next-event');
      link.href = eventURL(e);
      link.append(...eventParts(e));
      return link;
    }

    // 原始說明可能有行事曆富文字。只建立文字、換行和已檢查的外部連結。
    function description(text) {
      const p = node('p');
      const template = node('template');
      template.innerHTML = text;
      function append(content) {
        for (const part of content.childNodes) {
          if (part.nodeType === Node.TEXT_NODE) p.append(part.textContent);
          else if (part.tagName === 'BR') p.append('\n');
          else if (part.tagName === 'A' && /^https?:\/\//i.test(part.getAttribute('href'))) {
            const link = node('a', part.textContent || part.href);
            link.href = part.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.append(node('span', '（另開視窗）', 'sr-only'));
            p.append(link);
          } else if (['DIV','P','UL','OL','LI','B','STRONG','EM','I','U','SPAN','FONT'].includes(part.tagName)) {
            append(part);
            if (['DIV','P','LI'].includes(part.tagName)) p.append('\n');
          }
        }
      }
      append(template.content);
      return p;
    }

    function shareAction(e) {
      const actions = node('div', null, 'cal-actions');
      const button = node('button', null, 'share-event');
      button.type = 'button';
      button.append(info('share', e.eventId ? '分享這場' : '分享這天'));
      const result = node('span');
      result.setAttribute('role', 'status');
      actions.append(button, result);
      button.onclick = async () => {
        const url = eventURL(e);
        result.replaceChildren();
        if (navigator.share) {
          try {
            await navigator.share({title:e.title, url});
            return;
          } catch (error) {
            if (error.name === 'AbortError') return;
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          result.textContent = '已複製活動連結';
        } catch {
          const input = node('input');
          input.readOnly = true;
          input.value = url;
          input.setAttribute('aria-label', '活動連結');
          result.append('請手動複製連結', input);
          input.focus();
          input.select();
        }
      };
      return actions;
    }

    // 以原生 details 保留鍵盤行為。更新網址時只採用目前展開的那一場。
    function activity(e) {
      const row = node('details', null, asList ? 'cal-row event-card' : 'cal-row');
      const summary = node('summary');
      summary.append(...eventParts(e));
      row.append(summary);
      if (e.desc) row.append(description(e.desc));
      row.append(shareAction(e));
      row.dataset.date = e.dateISO;
      row.dataset.eventId = e.eventId;
      row.open = !!requested && e.eventId === requested && picked === e.dateISO;
      row.ontoggle = () => {
        if (!row.isConnected) return;
        if (row.open) {
          if (requested && requested === e.eventId && picked === e.dateISO) return;
          for (const other of all('#calendar .cal-row[open]')) if (other !== row) other.open = false;
          const fromOverview = !asList && !picked && e.eventId;
          groupOpen.day = true;
          picked = e.dateISO;
          requested = e.eventId;
          if (asList) markListDate();
          else calendarView.page = Math.floor(calendarView.events.indexOf(e) / CALENDAR_PAGE_SIZE);
          if (fromOverview) {
            // 從近期摘要進入該天時，讓月曆、場次數、鍵盤焦點和網址同時跟上。
            const focused = row.contains(document.activeElement);
            drawAgenda();
            if (focused) $('#upcoming .cal-row[open] > summary')?.focus({preventScroll:true});
          }
          saveView();
          showResult();
        } else if (requested === e.eventId) {
          requested = '';
          saveView();
        }
      };
      return row;
    }

    function drawMonth() {
      const month = firstOfMonth(inRange(picked) ? picked : iso(from));
      const after = firstOfMonth(iso(month + 32 * dayMs));
      const counts = new Map();
      for (const e of calendarView.events) counts.set(e.dateISO, (counts.get(e.dateISO) || 0) + 1);
      const focused = board.contains(document.activeElement) && document.activeElement.dataset.stamp;
      $('#month-title').textContent = iso(month).slice(0, 4) + ' 年 ' + (new Date(month).getUTCMonth() + 1) + ' 月';
      $('#prev-month').disabled = month <= from;
      $('#next-month').disabled = after >= to;
      board.replaceChildren();
      for (const letter of '日一二三四五六') board.append(node('span', letter));
      for (let t = month; t < after; t += dayMs) {
        const d = new Date(t), date = iso(t), count = counts.get(date) || 0;
        const day = node('button', d.getUTCDate());
        day.type = 'button';
        day.dataset.stamp = t;
        day.disabled = t < from || t >= to;
        if (t === month) day.style.gridColumnStart = d.getUTCDay() + 1;
        if (t === from) day.setAttribute('aria-current','date');
        if (count) day.dataset.event = count;
        day.setAttribute('aria-label', dateLabel(date) + '，星期' + '日一二三四五六'[d.getUTCDay()] + (ready() && !day.disabled ? '，' + count + ' 場' : ''));
        day.setAttribute('aria-pressed', String(date === picked));
        board.append(day);
        if (String(t) === focused) day.focus({preventScroll:true});
      }
    }

    // 各區的顯示狀態留在此頁。單場明細仍用原本的 details 和分享網址。
    const groupOpen = {recent:true, day:true, started:false, earlier:false};
    function agendaGroup(key, label, events, heading) {
      const panel = node('div', null, 'agenda-items');
      panel.id = 'agenda-' + key;
      const toggle = node('button', null, 'agenda-fold');
      toggle.type = 'button';
      const name = node('span', label, 'agenda-label');
      if (key === 'started') name.append(node('span', '，', 'sr-only'), node('span', '結束時間未定', 'agenda-context'));
      toggle.append(name, node('span', events.length + ' 場', 'cal-count'));
      toggle.setAttribute('aria-controls', panel.id);
      function setOpen(value) {
        groupOpen[key] = value;
        panel.hidden = !value;
        toggle.setAttribute('aria-expanded', String(value));
      }
      setOpen(groupOpen[key]);
      toggle.onclick = () => setOpen(panel.hidden);
      if (!heading) {
        heading = node('h2', null, 'agenda-other');
        box.append(heading);
      }
      heading.replaceChildren(toggle);
      panel.append(...events.map(activity));
      if (!events.length) panel.append(node('p', picked ? '這天沒有活動，可選擇標有圓點的日期。' : '接下來 45 天暫無新活動。'));
      box.append(panel);
    }

    function drawAgenda(home=false) {
      const now = Date.now();
      const upcoming = [], started = [], earlier = [];
      for (const e of calendarView.events) {
        if (e.end && e.end <= now) earlier.push(e);
        else if (e.hasStartTime && !e.end && e.start <= now) started.push(e);
        else upcoming.push(e);
      }
      const recent = upcoming.slice(0, 3);
      if (home) {
        const homeBox = $('#home-upcoming');
        if (!homeBox) return;
        if (!ready()) return loadMessage(homeBox);
        homeBox.replaceChildren(...recent.map(preview));
        if (!recent.length) homeBox.append(node('p', '接下來 45 天暫無新活動。'));
        return;
      }
      $('.planner').hidden = calendarView.error;
      if (!calendarView.error) drawMonth();
      $('#clear-day').hidden = calendarView.error || !inRange(picked);
      const title = $('#agenda-title');
      $('.agenda-top').hidden = !ready();
      if (!ready()) return loadMessage(box);
      const focusId = document.activeElement.closest('.agenda-fold')?.getAttribute('aria-controls');
      box.replaceChildren();
      if (picked) {
        agendaGroup('day', dateLabel(picked), calendarView.events.filter(e => e.dateISO === picked), title);
      } else {
        agendaGroup('recent', '接下來', recent, title);
        if (started.length) agendaGroup('started', '已開始', started);
        if (earlier.length) agendaGroup('earlier', '今天稍早', earlier);
      }
      if (focusId) {
        const same = all('#day-list .agenda-fold').find(button => button.getAttribute('aria-controls') === focusId);
        (same || title.firstElementChild)?.focus({preventScroll:true});
      }
    }

    function pageForDay(date) {
      const index = calendarView.events.findIndex(e => e.dateISO >= date);
      return index < 0 ? pages() - 1 : Math.floor(index / CALENDAR_PAGE_SIZE);
    }

    function drawList() {
      if (!ready()) return loadMessage(list);
      const total = calendarView.events.length;
      if (!total) return list.replaceChildren(node('p', '這 45 天內暫無活動。'));
      const page = calendarView.page;
      const pager = node('div', null, 'calendar-pagination');
      pager.setAttribute('role', 'navigation');
      pager.setAttribute('aria-label', '活動分頁');
      const status = node('span', '第 ' + (page + 1) + '／' + pages() + ' 頁 · 共 ' + total + ' 場');
      status.setAttribute('role', 'status');
      status.tabIndex = -1;
      function changePage(number, label) {
        const button = node('button', label);
        button.type = 'button';
        button.dataset.calendarPage = number;
        button.disabled = number < 0 || number >= pages();
        button.onclick = () => {
          requested = '';
          calendarView.page = number;
          render();
          const heading = $('.calendar-pagination [role="status"]');
          heading.focus({preventScroll:true});
          $('.cal-heading').scrollIntoView({block:'start', behavior:'instant'});
        };
        return button;
      }
      if (pages() > 1) pager.append(changePage(page - 1, '上一頁'), status, changePage(page + 1, '下一頁'));
      else pager.append(status);
      const events = calendarView.events.slice(page * CALENDAR_PAGE_SIZE, (page + 1) * CALENDAR_PAGE_SIZE);
      list.replaceChildren(pager, ...events.map(activity));
      markListDate();
    }

    function markListDate() {
      for (const row of list.querySelectorAll('.cal-row')) {
        row.classList.toggle('cal-picked', row.dataset.date === picked);
      }
    }

    function restoreSelection() {
      const match = requested && calendarView.events.find(e => e.eventId === requested && (!picked || picked === e.dateISO));
      let notice = '';
      if (picked && !inRange(picked)) {
        notice = stamp(picked) < from ? '此連結的日期已過，以下為目前的活動。' : '此日期不在目前的 45 天內，已顯示近期活動。';
        picked = requested = '';
        revealOnLoad = false;
      } else if (requested && !match) {
        notice = '找不到原場次，活動可能已變更。請核對下方行事曆。';
        requested = '';
      } else if (match) {
        picked = match.dateISO;
        calendarView.page = Math.floor(calendarView.events.indexOf(match) / CALENDAR_PAGE_SIZE);
      } else if (picked && !params.has('page') && revealOnLoad) {
        calendarView.page = pageForDay(picked);
      }
      if (calendarView.page >= pages()) {
        calendarView.page = pages() - 1;
        notice ||= '清單頁數已變更，已顯示最後一頁。';
      }
      $('#calendar-notice').textContent = notice;
      saveView();
    }

    function render() {
      if (!board) return drawAgenda();
      $('#calendar-month').setAttribute('aria-pressed', String(!asList));
      $('#calendar-toggle').setAttribute('aria-pressed', String(asList));
      $('#agenda').hidden = asList;
      list.hidden = !asList;
      list.classList.toggle('active', asList);
      document.documentElement.classList.toggle('calendar-expanded', asList);
      // 收折的 45 天清單不保留活動卡片或合成圖層。
      (asList ? box : list).replaceChildren();
      if (asList) drawList();
      else drawAgenda();
      if (ready()) saveView();
    }

    function showResult() {
      // scroll-padding 會保留頁首、底部捷徑與安全區，只在超出可視範圍時移動。
      const row = $('#calendar .cal-row[open]');
      if (!row) {
        if (!asList) $('.agenda-top').scrollIntoView({block:'nearest', behavior:'instant'});
        return;
      }
      const top = $('#main-header').getBoundingClientRect().bottom;
      const bottom = $('.mobile-bottom-nav')?.getBoundingClientRect().top || innerHeight;
      const space = bottom - top - (asList ? 82 : 16);
      row.scrollIntoView({block:row.offsetHeight > space ? 'start' : 'nearest', behavior:'instant'});
    }

    function choose(date, note = '') {
      groupOpen[date ? 'day' : 'recent'] = true;
      picked = date;
      requested = '';
      revealOnLoad = !ready();
      $('#calendar-notice').textContent = '';
      $('#picked-note').textContent = note;
      calendarView.page = date ? pageForDay(date) : 0;
      render();
      if (date) showResult();
      else {
        $('#calendar-month').focus({preventScroll:true});
        $('.cal-heading').scrollIntoView({block:'start', behavior:'instant'});
      }
    }

    function turnMonth(direction) {
      const current = firstOfMonth(inRange(picked) ? picked : iso(from));
      const month = firstOfMonth(iso(current + (direction > 0 ? 32 : -1) * dayMs));
      const first = calendarView.events.find(e => e.dateISO.slice(0, 7) === iso(month).slice(0, 7));
      const date = first ? first.dateISO : iso(Math.max(month, from));
      choose(date, first ? '已選取本月第一個活動日。' : '已選取本月可查詢的第一天。');
    }

    if (board) {
      $('#prev-month').onclick = () => turnMonth(-1);
      $('#next-month').onclick = () => turnMonth(1);
      $('#clear-day').onclick = () => choose('');
      board.onclick = event => {
        const day = event.target.closest('button');
        if (day && !day.disabled) choose(iso(Number(day.dataset.stamp)));
      };
      board.onkeydown = event => {
        const step = {ArrowRight:1, ArrowLeft:-1, ArrowDown:7, ArrowUp:-7}[event.key];
        if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
        const t = Number(event.target.dataset.stamp) + step * dayMs;
        const next = board.querySelector('[data-stamp="' + t + '"]:enabled');
        if (next) { event.preventDefault(); next.focus(); }
      };
      for (const button of [$('#calendar-month'), $('#calendar-toggle')]) {
        button.onclick = () => {
          if (asList === (button.id === 'calendar-toggle')) return;
          asList = !asList;
          if (!asList && picked) groupOpen.day = true;
          $('#picked-note').textContent = '';
          render();
          if (requested || (!asList && picked)) showResult();
          else $('.cal-heading').scrollIntoView({block:'nearest', behavior:'instant'});
        };
      }
    }

    function update() {
      const {start, end, label} = calendarView.range;
      from = stamp(calendarISO(start));
      to = stamp(calendarISO(end));
      drawAgenda(true);
      if (board) {
        $('.full-range').textContent = label;
        if (active() && ready()) restoreSelection();
      }
      if (active()) render();
      if (active() && board && ready() && revealOnLoad) {
        if (!$('#calendar-notice').textContent) showResult();
        revealOnLoad = false;
      }
      // 讓長時間開著的首頁在活動開始、結束及台灣午夜更新，不輪詢來源。
      clearTimeout(timer);
      const now = Date.now();
      nextChange = +start + dayMs;
      for (const e of calendarView.events) {
        const boundary = e.end || (e.hasStartTime && e.start);
        if (boundary > now) nextChange = Math.min(nextChange, boundary);
      }
      timer = setTimeout(refreshIfNeeded, Math.max(1, nextChange - now + 1));
    }

    function refreshIfNeeded() {
      if (document.hidden || !calendarView.loaded || Date.now() < nextChange) return;
      if (calendarISO(Date.now()) !== iso(from)) fetchGoogleCalendarEvents();
      else update();
    }

    document.addEventListener('south:enter', () => {
      if (!active()) {
        document.documentElement.classList.remove('calendar-expanded');
        return;
      }
      params = new URLSearchParams(window.southRoute?.address().search ?? location.search);
      picked = params.get('date');
      requested = params.get('event');
      asList = params.get('view') === 'list';
      revealOnLoad = !!picked || !!requested;
      calendarView.page = Math.max(0, (parseInt(params.get('page'),10)||1)-1);
      $('#picked-note').textContent = '';
      if (picked) groupOpen.day = true;
      update();
    });
    document.addEventListener('south:calendar', update);
    document.addEventListener('visibilitychange', refreshIfNeeded);
    window.addEventListener('pageshow', refreshIfNeeded);
    update();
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

  // 按下時移動底部膠囊，換頁後與實際網址同步。
  function mobileDock(){
    const bar=$('.mobile-bottom-nav');
    if (!bar) return;
    const links=Array.from(bar.querySelectorAll('a'));
    let current=links.find(a=>a.getAttribute('aria-current')==='page');
    const pill=node('span',null,'dock-pill');
    pill.setAttribute('aria-hidden','true');
    const duration=210;
    const now=()=>performance.timeOrigin+performance.now();
    const position=slot=>'translateX('+(slot*100)+'%)';
    let selected, pointer, slide, rollback;

    function show(link,from=-1,started=now()){
      selected?.removeAttribute('data-chosen');
      selected=link;
      link?.setAttribute('data-chosen','');
      slide?.cancel();
      pill.hidden=!link;
      if (!link) return;
      const to=links.indexOf(link);
      pill.style.transform=position(to);
      const elapsed=now()-started;
      if (from<0 || from===to || elapsed<0 || elapsed>=duration || reduce.matches || !pill.animate) return;
      slide=pill.animate([{transform:position(from)},{transform:position(to)}],{
        duration, easing:'cubic-bezier(0.4, 1, 0.5, 1)'
      });
      slide.currentTime=elapsed;
    }
    function move(link){
      if (link===selected) return;
      let from=links.indexOf(selected);
      // 快速改點時，從膠囊目前的位置轉向，按壓時的整體縮放會相消。
      if (slide?.playState==='running' && selected){
        const rect=pill.getBoundingClientRect();
        if (rect.width) from=(rect.left-links[0].getBoundingClientRect().left)/rect.width;
      }
      show(link,from);
    }
    function release(){
      clearTimeout(rollback);
      pointer=null;
      bar.removeAttribute('data-pressed');
    }
    function cancel(){ release(); move(current); }
    function reset(){ release(); show(current); }
    const modified=e=>e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;

    bar.prepend(pill);
    bar.setAttribute('data-ready','');
    show(current);
    document.addEventListener('south:enter',()=>{
      release();
      current=links.find(a=>a.getAttribute('aria-current')==='page');
      move(current);
    });
    bar.addEventListener('pointerdown',e=>{
      const link=e.target.closest('a');
      if (!link || !e.isPrimary || e.button!==0 || modified(e)) return;
      release();
      pointer=e.pointerId;
      bar.setAttribute('data-pressed','');
      move(link);
    });
    window.addEventListener('pointermove',e=>{
      if (e.pointerId===pointer && !selected.contains(document.elementFromPoint(e.clientX,e.clientY))) cancel();
    },{passive:true});
    window.addEventListener('pointerup',e=>{
      if (e.pointerId!==pointer) return;
      release();
      // 沒有後續 click（拖出、選單、手勢取消）時復原。
      rollback=setTimeout(cancel,350);
    });
    window.addEventListener('pointercancel',e=>{ if (e.pointerId===pointer) cancel(); });
    bar.addEventListener('contextmenu',cancel);
    bar.addEventListener('dragstart',cancel);
    bar.addEventListener('click',e=>{
      const link=e.target.closest('a');
      if (!link || link!==selected || modified(e) || e.defaultPrevented || !e.detail) return cancel();
      release();
      rollback=setTimeout(cancel,5000);
    });
    window.addEventListener('keydown',e=>{ if (e.key==='Escape') reset(); });
    window.addEventListener('blur',reset);
    window.addEventListener('pagehide',reset);
    window.addEventListener('pageshow',e=>{ if (e.persisted) reset(); });
    reduce.addEventListener('change',()=>show(selected));
  }
  mobileDock();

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
    const compact=matchMedia('(max-width:768px)');
    compact.addEventListener('change',()=>{toggle(false);contact.open=false;});
    contact.addEventListener('toggle',()=>{
      if(compact.matches && contact.open) {
        contact.closest('footer').scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'});
      }
    });
    document.addEventListener('click',e=>{
      if(!trigger.contains(e.target)) toggle(false);
      if(e.target.closest('#mobile-dropdown-menu a[href="#contact"]') &&
         !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey){
        e.preventDefault();
        contact.open=true;
        contact.querySelector('summary').focus({preventScroll:true});
        contact.scrollIntoView({block:'end',behavior:'instant'});
      } else if(!compact.matches && !contact.contains(e.target)) contact.open=false;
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
      if(hero?.height && hero.bottom>=0){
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
    document.addEventListener('south:enter',request);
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
