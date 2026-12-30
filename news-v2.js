// 只沿用 script.js 的資料與內文格式。以網址控制分頁，搜尋和捲動位置只留給本次瀏覽。
document.addEventListener('DOMContentLoaded', () => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const body = $('#news-body');
  if (!body) return;
  if (typeof SOUTH_DISTRICT_ANNOUNCEMENTS === 'undefined' || typeof renderAnnouncements !== 'function') {
    body.textContent = '無法載入傳達事項，請檢查網路後重新整理。';
    return;
  }

  // 舊程式在 DOMContentLoaded 時才會依此 id 綁定控制項，等它完成後再借用內文產生器。
  body.id = 'announcements-content';
  const data = SOUTH_DISTRICT_ANNOUNCEMENTS;
  const leader = YOUTH_LEADER_ANNOUNCEMENTS;
  const other = data.others.activities;
  const period = data.month.match(/(\d{4})年(\d+)月份?\s*[(（](\d+)月份?活動執行/);
  const issue = period ? period[1] + '-' + period[2].padStart(2, '0') : data.month;
  if (period) {
    $('#about-title').textContent = (Number(period[1]) + (Number(period[3]) < Number(period[2]) ? 1 : 0)) + '年' + Number(period[3]) + '月活動';
    $('#about .period').textContent = period[1] + ' 年 ' + Number(period[2]) + ' 月區會傳達';
  } else {
    $('#about .period').textContent = data.month;
  }
  const now = Date.now();
  $('#tab-leader').hidden = !(now >= Date.parse(leader.showAfter) &&
    (!leader.hideAfter || now <= Date.parse(leader.hideAfter)));
  const tabs = [...document.querySelectorAll('#announcement-panel [role="tab"]:not([hidden])')];
  const search = $('#news-search'), topic = $('#news-topic');
  const feedback = $('#news-feedback');
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const arrow = '<svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="m7 4 6 6-6 6"/></svg>';
  const button = (text, cls, fn) => {
    const el = node('button', text, cls);
    el.type = 'button';
    el.addEventListener('click', fn);
    return el;
  };
  function urlFor(tab, item) {
    const url = new URL('news.html', location.href);
    url.searchParams.set('tab', tab);
    if (item) {
      url.searchParams.set('item', item);
      url.searchParams.set('issue', issue);
    }
    return window.southRoute?.hrefFor(url) ?? url.href;
  }

  let messageTimer;
  function share(tab, id, title) {
    const url = urlFor(tab, id);
    const action = button('分享', 'news-action news-share', async () => {
      feedback.replaceChildren();
      clearTimeout(messageTimer);
      if (navigator.share) {
        try {
          await navigator.share({title, url});
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        feedback.textContent = '已複製連結';
        messageTimer = setTimeout(() => feedback.replaceChildren(), 2300);
      } catch {
        const link = node('input');
        link.readOnly = true;
        link.value = url;
        link.setAttribute('aria-label', '分享連結');
        feedback.append('請手動複製連結', link, button('關閉', 'news-action', () => {
          feedback.replaceChildren();
          action.focus();
        }));
        link.focus();
        link.select();
      }
    });
    action.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M6 10H4v11h16V10h-2"/></svg>');
    action.setAttribute('aria-label', '分享' + title);
    return action;
  }

  // 主題由本期已確認的文章 ID 分組，新活動未分類時仍出現在完整索引。
  function groupOf(id) {
    if (id.startsWith('exam-results-')) return '教學考試';
    if (id.endsWith('-recruitment')) return '招生';
    if (id.startsWith('exhibit-') || id === 'violin-lecture') return '展覽與音樂';
    if (['periodical-coupon', 'member-service-offer'].includes(id)) return '會員服務';
    if (['college-circle-meeting', 'friendly-general-operation', 'hall-environment', 'december-leaders'].includes(id)) return '會議與會館';
    return '其他';
  }
  const normalize = text => text.normalize('NFKC').replace(/\s/g, '').toLowerCase();
  const topics = other.map(item => {
    const group = item.group || groupOf(item.id);
    const description = node('div');
    description.innerHTML = item.description || '';
    const text = normalize([group, item.title, item.time, item.location, item.target, description.textContent].join(' '));
    return {item, group, text};
  });
  for (const group of new Set(topics.map(row => row.group))) topic.add(new Option(group, group));

  function listTopics() {
    const query = normalize(search.value);
    const filtered = topics.filter(row => (!topic.value || row.group === topic.value) && row.text.includes(query));
    $('#news-count').textContent = filtered.length + ' 篇';
    $('#news-empty').hidden = filtered.length > 0;
    const list = node('ul', '', 'news-index');
    list.setAttribute('aria-label', '主題索引');
    for (const {item} of filtered) {
      const li = node('li');
      const link = node('a', item.title, 'news-topic');
      link.href = urlFor('others', item.id);
      link.dataset.item = item.id;
      link.insertAdjacentHTML('beforeend', arrow);
      link.addEventListener('click', event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate('others', item.id);
      });
      li.append(link);
      list.append(li);
    }
    body.replaceChildren(list);
  }
  function readArticle(item) {
    const bar = node('div', '', 'news-row');
    const back = button('回主題索引', 'news-action news-back', () => closeItem('others', item.id));
    back.insertAdjacentHTML('afterbegin', arrow);
    bar.append(back, share('others', item.id, item.title));
    const article = node('article', '', 'other-item-card');
    const title = node('h2', item.title, 'other-card-title');
    title.tabIndex = -1;
    article.append(title);
    const facts = node('dl');
    for (const [label, value] of [['時間', item.time], ['地點', item.location], ['對象', item.target]]) {
      if (value) facts.append(node('dt', label), node('dd', value));
    }
    const text = node('div', '', 'news-text');
    text.innerHTML = item.description || '';
    article.append(facts, text);
    body.replaceChildren(bar, article);
    return title;
  }

  const routineNames = {
    'respect-ceremony': '活動調整說明',
    'new-year-meeting': '各本部場次',
    'rehearsal-meeting': '彩排流程'
  };
  // 只對照已核實的 3 筆公開行事曆活動，超出行事曆期間時還原純文字。
  function linkSchedules(detail, schedules) {
    const verified = [
      ['大里本部', '2027/1/4（一）19:50', '2027-01-04', '2cd9pq6e8uv27qm68l4gvquokc'],
      ['大興本部', '2027/1/5（二）19:50', '2027-01-05', '4umalho3ddu84df17hf7qvdd25'],
      ['太平本部', '2027/1/7（四）19:50', '2027-01-07', '2dgu6anlaglnpchrofnhjv5m03']
    ];
    const {start, end} = getCalendarDateRange();
    detail.querySelectorAll('.routine-schedule-item span').forEach((time, index) => {
      const row = schedules[index];
      const match = verified.find(([name, date]) => row.name === name && row.date === date);
      if (!match) return;
      const [, , date, event] = match;
      const stamp = Date.parse(date + 'T00:00:00+08:00');
      if (!(stamp >= start && stamp < end)) return;
      const link = node('a', time.textContent);
      link.setAttribute('aria-label', '在行事曆查看' + row.name + '新年勤行會 ' + row.date);
      link.href = 'calendar.html?' + new URLSearchParams({date, event});
      link.insertAdjacentHTML('beforeend', arrow);
      time.replaceWith(link);
    });
  }
  function renderSections(tab, selected) {
    const isLeader = tab === 'leader';
    renderAnnouncements(tab);
    const rows = isLeader ? leader.categories : data.routine;
    const cards = body.querySelectorAll(isLeader ? '.leader-category-accordion' : '.routine-card');
    let opened;
    cards.forEach((card, index) => {
      const row = rows[index];
      const id = isLeader ? row.name : row.id;
      const active = id === selected;
      // 新增的例行活動若暫無舊版細節模板，仍保留標題、時間、摘要與備註。
      const detail = card.querySelector(isLeader ? '.leader-accordion-content' : '.routine-details') || node('div', '', 'routine-details');
      if (!isLeader && !detail.children.length && Array.isArray(row.details?.notes)) {
        const notes = node('ul', '', 'routine-notes-list');
        for (const note of row.details.notes) notes.append(node('li', note));
        detail.append(notes);
      }
      const toggle = button('', isLeader ? 'leader-accordion-header' : 'toggle-details-btn news-action',
        () => active ? closeItem(tab, id) : navigate(tab, id));
      detail.id = 'news-detail-' + index;
      detail.removeAttribute('style');
      detail.hidden = !active;
      toggle.dataset.item = id;
      toggle.setAttribute('aria-expanded', String(active));
      toggle.setAttribute('aria-controls', detail.id);
      card.classList.toggle('active', active);
      if (isLeader) {
        const old = card.querySelector('.leader-accordion-header');
        const icon = old.querySelector('.leader-accordion-icon');
        icon.setAttribute('aria-hidden', 'true');
        toggle.append(icon, node('span', row.heading || row.name, 'leader-accordion-title'));
        if (!row.heading) toggle.append(node('span', row.items.length + ' 則', 'news-amount'));
        const heading = node('h2');
        heading.append(toggle);
        old.replaceWith(heading);
        const bar = node('div', '', 'news-row');
        if (row.name === '創價班') {
          const duty = node('a', '查看創價班執勤表', 'news-action');
          duty.href = 'duty.html';
          duty.insertAdjacentHTML('beforeend', arrow);
          bar.append(duty);
        }
        bar.append(share(tab, id, row.name));
        detail.prepend(bar);
      } else {
        const old = card.querySelector('.toggle-details-btn');
        const label = row.label || (id !== 'respect-ceremony' || row.title.includes('活動調整') ? routineNames[id] : '') || detail.querySelector('.routine-detail-label')?.textContent || row.title;
        toggle.textContent = (active ? '收合' : '看') + label;
        const bar = node('div', '', 'news-row');
        bar.append(toggle);
        if (active) bar.append(share(tab, id, row.title));
        old.replaceWith(bar);
        detail.prepend(card.querySelector('p'));
        card.append(detail);
        const badge = card.querySelector('.routine-badge');
        badge.hidden = !active && row.badge !== '重要通知';
        badge.classList.toggle('news-important', row.badge === '重要通知');
        card.querySelector('h4').replaceWith(node('h2', row.title, 'routine-title'));
        const place = card.querySelector('.routine-time-location span:last-child');
        place.textContent = active ? row.location : row.location.split('：')[0];
        if (id === 'new-year-meeting') linkSchedules(detail, row.details.schedules);
        if (id === 'respect-ceremony') detail.querySelector('.routine-detail-label').textContent = label;
      }
      toggle.insertAdjacentHTML('beforeend', arrow);
      if (active) {
        opened = toggle;
        const back = button('回到索引', 'news-action news-back', () => closeItem(tab, id));
        back.insertAdjacentHTML('afterbegin', arrow);
        detail.append(back);
      }
    });
    return opened;
  }

  const active = () => document.body.dataset.page === 'news';
  const pageTitle = window.southViews?.news.title || document.title;
  function restore() {
    if (!active()) return;
    const saved = history.state?.news || {};
    const params = new URLSearchParams(window.southRoute?.address().search ?? location.search);
    const requested = params.get('tab') || 'routine';
    const current = tabs.find(el => el.dataset.tab === requested) || tabs[0];
    const tab = current.dataset.tab;
    let id = params.get('item');
    let notice = '';
    if (requested !== tab || (params.has('issue') && params.get('issue') !== issue)) {
      id = null;
      notice = '這則傳達已不在本期，請查看目前的分類。';
    }
    for (const el of tabs) {
      el.tabIndex = el === current ? 0 : -1;
      el.classList.toggle('active', el === current);
      el.setAttribute('aria-selected', String(el === current));
    }
    $('#news-pane').setAttribute('aria-labelledby', current.id);
    feedback.replaceChildren();
    const article = tab === 'others' && other.find(item => item.id === id);
    $('#news-tools').hidden = tab !== 'others' || !!article;
    let opened;
    if (tab !== 'others') opened = renderSections(tab, id);
    else if (article) opened = readArticle(article);
    else {
      search.value = saved.search || '';
      topic.value = saved.topic || '';
      listTopics();
    }
    $('#news-results').textContent = tab === 'routine' ? data.routine.length + ' 項例行活動' : tab === 'leader' ? leader.categories.length + ' 個男子部分類' : '';
    const subject = article ? article.title : (tab === 'leader' ? id : data.routine.find(row => row.id === id)?.title);
    document.title = opened && subject ? subject + '｜南區傳達事項' : pageTitle;
    if (id && !opened) notice = '找不到這則傳達，請從本期索引選擇。';
    $('#news-notice').textContent = notice;
    const trigger = [...body.querySelectorAll('[data-item]')].find(el => el.dataset.item === saved.focus);
    if (trigger || opened) (trigger || opened).focus({preventScroll:true});
    if (saved.y != null) window.scrollTo({top:saved.y, behavior:'instant'});
    else if (article) $('#announcement-panel').scrollIntoView({behavior:'instant'});
    else if (opened) opened.closest('.routine-card, .leader-category-accordion').scrollIntoView({behavior:'instant'});
    else if (trigger) trigger.scrollIntoView({block:'nearest', behavior:'instant'});
  }
  function save(focus) {
    if (!active()) return;
    const news = {...history.state?.news, y:window.scrollY, focus};
    if (!$('#news-tools').hidden) Object.assign(news, {search:search.value, topic:topic.value});
    history.replaceState({...history.state, news}, '');
  }
  function navigate(tab, id) {
    const isIndex = !new URLSearchParams(window.southRoute?.address().search ?? location.search).has('item');
    save(id);
    history.pushState({news:{fromIndex:!!id && isIndex, y:id ? null : 0}}, '', urlFor(tab, id));
    restore();
  }
  function closeItem(tab, id) {
    if (history.state?.news?.fromIndex) return history.back();
    history.replaceState({news:{focus:id}}, '', urlFor(tab));
    restore();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') !== 'true') navigate(tab.dataset.tab);
    });
    tab.addEventListener('keydown', event => {
      const target = {Home:0, End:tabs.length-1, ArrowLeft:(index+tabs.length-1)%tabs.length, ArrowRight:(index+1)%tabs.length}[event.key];
      if (target == null) return;
      event.preventDefault();
      tabs[target].focus();
      tabs[target].click();
    });
  });
  function filter() {
    listTopics();
    save();
  }
  search.addEventListener('input', filter);
  topic.addEventListener('change', filter);
  $('#news-clear').addEventListener('click', () => {
    search.value = topic.value = '';
    filter();
    search.focus();
  });
  window.addEventListener('pagehide', () => save(document.activeElement?.dataset.item));
  document.addEventListener('south:leave', () => save(document.activeElement?.dataset.item));
  document.addEventListener('south:enter', restore);
  document.addEventListener('south:news-history', restore);
  restore();
});
