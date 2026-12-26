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

  // 手機版沿用原表格的文字，避免另外維護一份人員名單。
  const table = document.querySelector('.roster-history table');
  if (table) {
    const list = document.createElement('div');
    list.className = 'roster-list';
    const make = (tag,text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      return el;
    };
    const headers = Array.from(table.tHead.rows[0].cells, th=>th.textContent);
    for (const row of table.tBodies[0].rows) {
      const cells = row.cells;
      const entry = document.createElement('details');
      const title = document.createElement('summary');
      const when = Array.from(cells[1].childNodes, el=>el.textContent.trim()).filter(Boolean).join(' ');
      title.append(make('small', '第 ' + cells[0].textContent + ' 場　' + when), make('b', cells[2].textContent));
      const group = document.createElement('dl');
      for (let i=3; i<cells.length; ++i) {
        const names = Array.from(cells[i].querySelectorAll('span'), el=>el.textContent.trim());
        group.append(make('dt', headers[i]), make('dd', names.length ? names.join('、') : cells[i].textContent.trim()));
      }
      entry.append(title, group);
      list.append(entry);
    }
    table.closest('.roster-history').append(list);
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
