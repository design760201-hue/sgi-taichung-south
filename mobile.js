(() => {
  'use strict';
  const copy = document.querySelector('#copy-folder');
  if (copy) {
    copy.addEventListener('click', async () => {
      const url = document.querySelector('#folder-root').href;
      const field = document.querySelector('#folder-url');
      const message = document.querySelector('#copy-status');
      try {
        await navigator.clipboard.writeText(url);
        field.hidden = true;
        message.textContent = '已複製總資料夾連結';
      } catch {
        field.value = url;
        field.hidden = false;
        message.textContent = '請選取下方連結並手動複製。';
        field.focus();
        field.select();
      }
    });
  }

  const dialog = document.querySelector('#soka-mobile-save-modal');
  if (!dialog) return;
  const closeBtn = dialog.querySelector('.mobile-save-close-btn');
  const saveBtn = document.querySelector('#btn-save-quote');
  const native = typeof dialog.showModal === 'function';
  const toggleBackground = value => {
    if (native) return;
    for (const el of document.querySelectorAll('body > :is(header,main,nav,footer,.skip-to)')) el.inert=value;
  };
  let opened = false;
  function show() {
    if (opened) return;
    opened = true;
    dialog.classList.add('active');
    document.documentElement.classList.add('saving-card');
    toggleBackground(true);
    if (native) dialog.showModal();
    else {
      dialog.setAttribute('open','');
      dialog.setAttribute('role','dialog');
    }
    dialog.querySelector('.mobile-save-body').scrollTop = 0;
    closeBtn.focus({preventScroll:true});
  }
  function hide() {
    if (!opened) return;
    opened = false;
    if (native && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    dialog.classList.remove('active');
    document.documentElement.classList.remove('saving-card');
    toggleBackground(false);
    saveBtn.focus({preventScroll:true});
    const r=saveBtn.getBoundingClientRect();
    const dock=document.querySelector('.mobile-bottom-nav');
    const limit=dock?.offsetHeight ? dock.getBoundingClientRect().top : innerHeight;
    if (r.top < document.querySelector('#main-header').offsetHeight || r.bottom > limit)
      saveBtn.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  window.openMobileSaveModal = () => {
    if (opened) return;
    show();
    // 瀏覽器的返回鍵只關閉儲存視窗，保留已抽到的卡。
    try { history.pushState({...history.state,savingCard:true},''); } catch {}
  };
  window.closeMobileSaveModal = () => {
    if (!opened) return;
    hide();
    if (history.state?.savingCard) history.back();
  };
  window.addEventListener('popstate', e => {
    if (e.state?.savingCard && document.querySelector('#mobile-save-img').hasAttribute('src')) show();
    else hide();
  });
  dialog.addEventListener('click', e => { if (e.target === dialog) window.closeMobileSaveModal(); });
  dialog.addEventListener('cancel', e => { e.preventDefault(); window.closeMobileSaveModal(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); window.closeMobileSaveModal(); }
    if (e.key !== 'Tab') return;
    const last = dialog.querySelector('.btn-soka-close-modal');
    if (e.shiftKey && e.target === closeBtn) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && e.target === last) { e.preventDefault(); closeBtn.focus(); }
  });
})();

// 只在執勤頁讀取當月班表。以台灣時間切月，不沿用其他月份名單。
(() => {
  const list = document.querySelector('#duty-days');
  if (!list) return;
  const sources = {
    '2027-01': { id:'1icG2wL2HFqbuqsfG7NuUvFHcRcaCET3TPE1k3SmYC54', sheet:'116.01月創價班班表' }
  };
  const status = document.querySelector('#duty-status');
  const retry = document.querySelector('#duty-retry');
  const taipei = () => new Date(Date.now()+8*3600000).toISOString().slice(0,7);
  let request, timer, shown;
  function el(tag,text) {
    const node = document.createElement(tag);
    node.textContent = text || '';
    return node;
  }
  function readRows(text,year,month) {
    const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);/);
    const data = match && JSON.parse(match[1]);
    if (data?.status !== 'ok') throw Error('sheet');
    const rows = data.table.rows.map(row=>row.c.map(cell=>String(cell?.f ?? cell?.v ?? '').trim()));
    const head = rows.findIndex(row=>row[1]==='執勤日期' && row[2]==='活動名稱' && row[3]?.includes('負責人') && row[4]?.includes('內場') && row[5]?.includes('外場'));
    if (head<0) throw Error('header');
    const entries = [];
    for (const [order,date,title,lead,inside,outside] of rows.slice(head+1)) {
      if (!/^\d+$/.test(order) || (!date && !title)) continue;
      const parts = date.replace('元月','1月').match(/^(?:(\d{4})[年/-])?(\d{1,2})[月/-](\d{1,2})日?$/);
      if (!parts || !title) throw Error('date');
      const day = Number(parts[3]);
      if (Number(parts[1] || year)!==year || Number(parts[2])!==month) continue;
      const when = new Date(Date.UTC(year,month-1,day));
      if (when.getUTCDate()!==day) throw Error('day');
      entries.push({day,title,when,lead,inside,outside});
    }
    return entries.sort((a,b)=>a.day-b.day);
  }
  // 勤務表只有日期。逐場比對南區傳達的活動時間，避免替未確認場次設定提醒。
  const timings = {
    '2027-01-04': '大里本部新年勤行會',
    '2027-01-05': '大興本部新年勤行會',
    '2027-01-07': '太平本部新年勤行會'
  };
  const files = [];
  const stamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g,'');
  function fold(line) {
    const encoder = new TextEncoder();
    let result='', length=0;
    for (const char of line) {
      const bytes=encoder.encode(char).length;
      if (length+bytes>75) { result+='\r\n '; length=1; }
      result+=char;
      length+=bytes;
    }
    return result;
  }
  function addCalendars(card,row) {
    const day=row.when.toISOString().slice(0,10);
    if (timings[day]!==row.title) {
      card.append(el('p','時間待確認，確認後即可加入行事曆。'));
      return;
    }
    const title='創價班執勤｜'+row.title;
    const location='霧峰文化會館';
    const start=new Date(day+'T19:20:00+08:00');
    const end=new Date(start.getTime()+90*60000);
    const details='請於 19:20 到場，活動 19:50 開始。行程暫留 90 分鐘，結束時間以現場為準。請留意最新勤務表。';
    const info=el('p','19:20 到場 · 19:50 開始｜'+location);
    card.querySelector('h3').after(info);
    const ics=[
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Taichung South//Soka Duty//ZH-TW',
      'CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:soka-'+day+'@design760201-hue.github.io',
      'DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),
      'SUMMARY:'+title,'LOCATION:'+location,'DESCRIPTION:'+details,
      'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT1H','DESCRIPTION:創價班執勤提醒',
      'END:VALARM','END:VEVENT','END:VCALENDAR',''
    ].map(fold).join('\r\n');
    const apple=el('a','Apple 行事曆');
    apple.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    files.push(apple.href);
    apple.dataset.dutyDate=day;
    apple.download=day+'-創價班執勤.ics';
    const google=el('a','Google 行事曆');
    google.href='https://calendar.google.com/calendar/render?'+new URLSearchParams({
      action:'TEMPLATE',text:title,dates:stamp(start)+'/'+stamp(end),ctz:'Asia/Taipei',location,details
    });
    google.target='_blank';
    google.rel='noopener noreferrer';
    const buttons=el('div');
    buttons.className='duty-calendars';
    for (const link of [apple,google]) {
      link.setAttribute('aria-label',row.title+'加入 '+link.textContent);
      buttons.append(link);
    }
    card.append(buttons,el('p','Apple 已設提前 1 小時提醒。Google 請在儲存前選擇「1 小時前」通知。'));
  }
  function render(entries,month) {
    let section, previous;
    const fragment = document.createDocumentFragment();
    for (const row of entries) {
      const date = month+'/'+row.day+'（週'+'日一二三四五六'[row.when.getUTCDay()]+'）';
      if (previous!==row.day) {
        previous=row.day;
        section=el('section');
        section.append(el('h2',date));
        fragment.append(section);
      }
      const card=el('article'), roles=el('dl');
      for (const [role,names] of [['負責人（會後鼓勵）',row.lead],['內場',row.inside],['外場學員',row.outside]]) {
        const value=el('dd');
        for (const name of (names || '待確認').split(/[、，,\n]+/)) value.append(el('span',name.trim()));
        const label=el('dt',role);
        if (role.startsWith('負責人')) {
          label.textContent='負責人';
          label.append(el('small','會後鼓勵'));
        }
        roles.append(label,value);
      }
      card.append(el('h3',row.title),roles);
      addCalendars(card,row);
      section.append(card);
    }
    list.replaceChildren(fragment);
    // 提醒信只帶日期，讀到當月班表才定位，下載仍由本人點選。
    const params=new URLSearchParams(location.search);
    if (params.get('calendar')==='apple') {
      const target=Array.from(list.querySelectorAll('[data-duty-date]')).find(a=>a.dataset.dutyDate===params.get('date'));
      if (target) {
        target.classList.add('from-reminder');
        target.focus({preventScroll:true});
        target.closest('section').scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    status.textContent=entries.length ? '共 '+entries.length+' 場' : '本月勤務尚未公布';
  }
  function stop() {
    clearTimeout(timer);
    request?.abort();
    request=null;
  }
  async function refresh() {
    stop();
    if (document.body.dataset.page!=='duty') return;
    const key=shown=taipei(), [year,month]=key.split('-').map(Number);
    const next=Date.UTC(year,month,1)-8*3600000;
    timer=setTimeout(check,Math.min(2147483647,next-Date.now()+100));
    document.querySelector('#duty-period').textContent=year+' 年 '+month+' 月';
    retry.hidden=true;
    for (const url of files.splice(0)) URL.revokeObjectURL(url);
    list.replaceChildren();
    const source=sources[key];
    if (!source) { status.textContent='本月勤務尚未公布'; return; }
    status.textContent='正在讀取勤務表…';
    const job=request=new AbortController();
    const timeout=setTimeout(()=>job.abort(),12000);
    try {
      const url='https://docs.google.com/spreadsheets/d/'+source.id+'/gviz/tq?tqx=out:json&headers=0&range=A1:F10&sheet='+encodeURIComponent(source.sheet);
      const response=await fetch(url,{signal:job.signal,credentials:'omit',cache:'no-store'});
      if (!response.ok) throw Error('network');
      const rows=readRows(await response.text(),year,month);
      if (job===request && taipei()===key) render(rows,month);
    } catch {
      if (job===request) {
        status.textContent='勤務表讀取失敗，請稍後再試。';
        retry.hidden=false;
      }
    } finally { clearTimeout(timeout); }
  }
  function check() {
    if (document.body.dataset.page==='duty') refresh();
  }
  document.addEventListener('south:enter',check);
  document.addEventListener('south:leave',stop);
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden && taipei()!==shown) check(); });
  window.addEventListener('pageshow',event=>{if(event.persisted) check();});
  retry.addEventListener('click',refresh);
  check();
})();
