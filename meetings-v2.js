/* 座談會。支部資料只留在記憶體，頁籤內只短暫保留查詢條件與閱讀位置。 */
window.initMeetingsV2 = function initMeetingsV2() {
  const $ = id => document.getElementById(id);
  const root = $('meet-results');
  if (document.body.dataset.page !== 'meetings' || !root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const branch = $('meet-branch'), district = $('meet-district'), search = $('member-search');
  const history = $('meet-history'), active = $('meet-active'), archive = $('meet-archive');
  const branches = [...branch.options].map(option => option.value);
  const roles = ['emcee', 'gosho', 'theme', 'cadre', 'scribe', 'concluder'];
  const headings = [...$('meet-layout').content.querySelectorAll('th')].slice(3,9).map(th => th.textContent);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const format = new Intl.DateTimeFormat('zh-TW', {
    timeZone: 'Asia/Taipei', year:'numeric', month:'2-digit', day:'2-digit',
    hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  });
  const taipeiTime = () => {
    const parts = Object.fromEntries(format.formatToParts(new Date()).map(({type,value})=>[type,value]));
    return parts.year+'-'+parts.month+'-'+parts.day+' '+parts.hour+':'+parts.minute;
  };
  const currentMonth = () => taipeiTime().slice(0,7);
  const periodLabel = str => str ? str.slice(0,4)+' 年 '+Number(str.slice(5))+' 月' : '年月待確認';
  const pad = n => String(n).padStart(2,'0');
  const normalize = text => String(text || '').normalize('NFKC').replace(/\s/g,'').replace(/星期/g,'週').replace(/\(([日一二三四五六])\)/g,'(週$1)').toLowerCase();
  const storage = 'south:meet-query-v2';
  const read = key => {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (_) { return null; }
  };
  const write = (key, state) => {
    try {
      if (state) sessionStorage.setItem(key, JSON.stringify(state));
      else sessionStorage.removeItem(key);
    } catch (_) { /* 無儲存權限仍可查詢。 */ }
  };
  let rows = [], loading = false, backup = false, version = '', period = '', request, rollover;
  const state = () => ({
    branch: branch.value, district: district.value, query: search.value, version,
    y: scrollY, archive: history.open, info: $('meet-info').open, timestamp: Date.now(),
    expanded: [...root.querySelectorAll('.meet-duties[open]')].map(el => el.dataset.group)
  });
  function save() {
    // 不儲存分工、地址或完整查詢結果，不將關鍵字寫入網址。
    if (document.body.dataset.page === 'meetings') write(storage, state());
  }
  function restore() {
    const previous = read(storage);
    write(storage, null);
    if (!previous || Date.now()-previous.timestamp>30*60*1000 || !branches.includes(previous.branch)) return;
    return previous;
  }

  function dateInfo(row) {
    // 不從分頁標題、其他列或電腦年份推測日期。gviz 的月份從 0 起算。
    const value = String(row.sourceDate ?? '').trim();
    const typed = value.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})(?:,(\d{1,2}),(\d{1,2})(?:,\d+){0,2})?\)$/);
    const text = value.match(/^(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})(?!\d)/);
    const trusted = typed || text;
    const display = row.date || '';
    const partial = display.match(/^(?:(?:\d{4})[年/.-])?(\d{1,2})[月/.-](\d{1,2})(?!\d)/);
    let month = '', day = '', clock = '', verified = false;
    if (trusted) {
      const year = Number(trusted[1]), m = Number(trusted[2])+(typed ? 1 : 0), d = Number(trusted[3]);
      const date = new Date(Date.UTC(year,m-1,d));
      const exact = date.getUTCFullYear()===year && date.getUTCMonth()+1===m && date.getUTCDate()===d;
      const printedYear = display.match(/^(\d{4})[年/.-]/);
      const consistent = (!printedYear || Number(printedYear[1])===year) &&
          (!partial || (Number(partial[1])===m && Number(partial[2])===d));
      const pending = /(?:待確認|未定|取消|暫停|改期|延期|另行|[?？])/.test(display);
      if (exact && consistent && !pending) {
        month = year+'-'+pad(m);
        const weekday = '日一二三四五六'[date.getUTCDay()];
        day = year+'/'+m+'/'+d+'（週'+weekday+'）';
        if (display.includes('⚠')) day += '⚠️';
        verified = true;
      }
      if (typed && typed[4] && Number(typed[4])<24 && Number(typed[5])<60) clock = pad(typed[4])+':'+pad(typed[5]);
    } else if (backup || row.supplemented) {
      // 這筆的期別來自已核對的備份，不能據此啟用導航。
      const snapshot = backup ? MEMBERS_BACKUP_PERIOD : '2026-10';
      if (partial && Number(partial[1])===Number(snapshot.slice(5))) {
        month = snapshot;
        day = month.slice(0,4)+'/'+display;
      }
    }
    const hours = display.match(/(?:上午|下午|晚上)?\s*(?:[01]?\d|2[0-3])[:：][0-5]\d(?:\s*[-~～至]\s*\d{1,2}[:：]\d{2})?/);
    if (hours) clock = hours[0].trim();
    if (!day) day = display ? display+'（日期待確認）' : '日期待確認';
    return {month, verified, day, clock:clock || '時間待確認'};
  }

  function mapFor(row) {
    // 保留原表的 Google 地圖連結，其餘以已核對的地址產生查詢。
    try {
      const url = new URL(row.mapUrl);
      if (url.protocol==='https:' && (
        ['maps.app.goo.gl', 'maps.google.com'].includes(url.hostname) ||
        (['www.google.com','www.google.com.tw','goo.gl'].includes(url.hostname) && url.pathname.startsWith('/maps/'))
      )) return url.href;
    } catch (_) {}
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(row.address);
  }

  function details(row) {
    const info = dateInfo(row);
    const isCurrent = !backup && info.verified && info.month===period;
    // 只讓本期、日期和地址都有依據的場次導向地圖。舊地址不作為可搜尋的本期地點。
    const knownAddress = isCurrent && /[路街巷弄號段].*[\d０-９]/.test(row.address)
      && !/(待|未定|另行|取消|暫停|變更|請洽|[?？])/.test(row.address);
    const place = knownAddress ? row.address : '地點待確認';
    const map = knownAddress ? mapFor(row) : '';
    const title = info.day+' · '+info.clock+(row.supplemented ? '（備份補值）' : '');
    const tokens = [row.district, row.group, title, row.date, place, ...roles.map(key=>row[key])];
    const youth = row.youthFeatured && !backup && info.month===period;
    if (youth) tokens.push('青年主打組');
    return {row, title, place, map, youth, month:info.month, words:tokens.map(normalize)};
  }

  function renderGroup(container, data, expanded, main) {
    container.replaceChildren();
    if (!data.length) return;
    const content = $('meet-layout').content.cloneNode(true);
    const cards = content.querySelector('.meet-cards'), tbody = content.querySelector('tbody');
    if (main) {
      content.querySelector('table').id = 'members-table';
      tbody.id = 'members-table-body';
    }
    for (const {row, title, place, map, youth} of data) {
      const card = $('meet-card-template').content.firstElementChild.cloneNode(true);
      card.querySelector('h3').textContent = row.group;
      card.querySelector('.meet-area').textContent = row.district;
      card.querySelector('.meet-date').textContent = title;
      card.querySelector('.meet-place').textContent = place;
      const duties = card.querySelector('details');
      if (!roles.some(key=>row[key])) {
        duties.hidden = true;
        if (!map) card.querySelector('.meet-place').textContent = '地點與分工待確認';
        else card.append(make('p','分工待確認','meet-pending'));
      }
      duties.dataset.group = row.district+'-'+row.group;
      duties.open = expanded.includes(duties.dataset.group);
      const tr = document.createElement('tr');
      const name = make('td','','member-group-cell');
      name.append(make('span',row.group,'member-group-name'));
      if (youth) {
        const badge = make('span','青年主打組','youth-featured-badge');
        name.classList.add('is-youth-featured');
        name.append(badge);
        card.querySelector('h3').after(badge.cloneNode(true));
      }
      tr.append(make('td',row.district),name,make('td',title.replace(' · ','\n')));
      roles.forEach((key,i)=>{
        const value = row[key] || '—';
        tr.append(make('td',value));
        duties.querySelector('dl').append(make('dt',headings[i]),make('dd',value));
      });
      const location = make('td',place);
      if (map) {
        const link = make('a','開啟導航 ↗','map-btn');
        link.href = map;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label',row.group+'開啟導航（另開分頁）');
        location.append(link);
        card.querySelector('.meet-place').append(link.cloneNode(true));
      }
      tr.append(location);
      tbody.append(tr);
      cards.append(card);
    }
    container.append(content);
  }

  function show(saved) {
    const query = normalize(search.value);
    $('search-clear-btn').hidden = !search.value;
    $('meet-clear').hidden = !search.value && !district.value && branch.value===branches[0];
    if (loading) return;
    const found = rows.filter(item=>(!district.value || district.value===item.row.district)
        && (!query || item.words.some(word=>word.includes(query))));
    const onlyEarlier = rows.some(item=>item.month) && rows.every(item=>!item.month || item.month<period);
    const isOld = item => backup || onlyEarlier || Boolean(item.month && item.month<period);
    const prior = found.filter(isOld);
    const recent = found.filter(item=>!isOld(item));
    const scope = [branch.value, district.value].filter(Boolean).join(' · ');
    $('meet-count').textContent = scope+' · '+found.length+' 組';
    const expanded = saved?.expanded || [];
    renderGroup(active, recent, expanded, true);
    renderGroup(archive, prior, expanded, !recent.length);
    history.hidden = !prior.length;
    const oldLabel = prior.some(item=>!item.month) ? '歷史與待確認' : '歷史';
    history.querySelector('summary').textContent = (backup ? '備份' : oldLabel)+'紀錄'+(recent.length?'（'+prior.length+' 組）':'');
    history.open = prior.length>0 && (saved?.archive ?? Boolean(query || district.value));
    $('no-results-message').hidden = !!found.length;
    $('meet-unfilter').hidden = !district.value;
  }

  async function load(saved) {
    const name = branch.value;
    request?.abort();
    const ticket = request = new AbortController();
    const timeout = setTimeout(()=>ticket.abort(),10000);
    loading = true;
    clearTimeout(rollover);
    root.setAttribute('aria-busy','true');
    root.hidden = true;
    $('meet-source').dataset.kind = 'loading';
    $('sync-status-text').textContent = '正在讀取'+name+'安排表…';
    $('meet-read').textContent = '正在讀取雲端原表…';
    $('meet-notice').hidden = $('meet-retry').hidden = true;
    $('meet-count').textContent = '';
    $('meet-other').value = name;
    $('meet-retry').disabled = district.disabled = true;
    district.options.length = 1;
    for (const tab of $('branch-tabs').children) {
      const selected = tab.textContent===name;
      tab.setAttribute('aria-pressed',String(selected));
      tab.classList.toggle('active',selected);
    }
    const access = 'south:meet-access:'+name;
    let records;
    try {
      if (!MEMBERS_SPREADSHEET_ID) throw new Error();
      records = await fetchGoogleSheetsMembers(MEMBERS_SPREADSHEET_ID, name, ticket.signal);
      if (!records.length) throw new Error();
      if (ticket!==request) return;
      backup = false;
      write(access,taipeiTime());
    } catch (_) {
      if (ticket!==request) return;
      records = BRANCH_MEMBERS_MOCK[name] || [];
      backup = true;
    } finally { clearTimeout(timeout); }

    period = currentMonth();
    // 在台灣跨月時停用舊場次的導航，常駐頁面也能重新核對期別。
    const [year,monthIndex] = period.split('-').map(Number);
    const nextMonth = Date.UTC(year,monthIndex,1,-8);
    const checkMonth = ()=>{
      if (period!==currentMonth()) load(state());
      else rollover = setTimeout(checkMonth,Math.min(Math.max(nextMonth-Date.now()+100,1000),2147483647));
    };
    checkMonth();
    rows = records.map(details);
    const months = [...new Set(rows.map(item=>item.month).filter(Boolean))].sort();
    const month = backup ? periodLabel(MEMBERS_BACKUP_PERIOD) : months.map(periodLabel).join('、') || '年月待確認';
    const missing = rows.filter(item=>!item.month).length;
    const kind = backup ? 'backup' : months.length===1 && months[0]===period && !missing ? 'current' : 'pending';
    version = [name, period, ...months, backup].join('|');
    const changed = saved?.version && saved.version!==version;
    const nextPeriod = new Date(Date.UTC(year,monthIndex,1)).toISOString().slice(0,7);
    let stateLabel = '月份待確認';
    if (backup) stateLabel = '備份';
    else if (kind==='current') stateLabel = '本期';
    else if (!missing && months.length===1) {
      if (months[0]<period) stateLabel = '歷史資料';
      else stateLabel = months[0]===nextPeriod ? '下月資料' : '預排資料';
    }
    $('meet-source').dataset.kind = kind;
    $('sync-status-text').textContent = months.length || backup ? month+' · '+stateLabel : month;
    const lastSuccess = backup ? read(access) : taipeiTime();
    if (!changed && saved?.info) $('meet-info').open = true;
    const reset = changed && (saved.query || saved.district);
    $('meet-read').textContent = (backup ? '本機備份' : '雲端原表')+' · '+
      (lastSuccess ? '上次成功讀取 '+lastSuccess.replaceAll('-','/')+'（台灣時間）' : '尚未成功讀取雲端原表');
    const notice = [
      backup ? '讀取失敗，請核對原表' : '',
      missing ? missing+' 組日期待確認' : '',
      reset ? '來源已變更，請重新查詢' : ''
    ].filter(Boolean).join(' · ');
    $('meet-retry').hidden = !backup;
    $('meet-notice').textContent = notice;
    $('meet-notice').hidden = !notice;
    for (const d of new Set(records.map(item=>item.district))) district.add(new Option(d));
    loading = false;
    district.disabled = $('meet-retry').disabled = false;
    district.value = !changed && saved?.district ? saved.district : '';
    if (district.selectedIndex<0) district.value = '';
    if (changed) search.value = '';
    show(changed ? null : saved);
    root.hidden = false;
    root.setAttribute('aria-busy','false');
    if (!changed && saved?.y>0 && !location.hash) {
      requestAnimationFrame(()=>{ if (ticket===request && document.body.dataset.page==='meetings') window.scrollTo({top:saved.y,behavior:'instant'}); });
    }
  }

  if (MEMBERS_SPREADSHEET_ID) $('meet-original').href = 'https://docs.google.com/spreadsheets/d/'+MEMBERS_SPREADSHEET_ID+'/edit';
  for (const name of branches) {
    const tab = make('button',name,'branch-tab');
    tab.type = 'button';
    tab.onclick = ()=>{ branch.value = name; load(); };
    $('branch-tabs').append(tab);
    $('meet-other').add(new Option(name));
  }
  branch.onchange = ()=>load();
  $('meet-other').onchange = () => {
    branch.value = $('meet-other').value;
    (branch.offsetWidth ? branch : $('branch-tabs').children[branch.selectedIndex]).focus();
    load();
  };
  district.onchange = ()=>show();
  search.oninput = ()=>show();
  search.onkeydown = e=>{ if (e.key==='Enter' && !e.isComposing) search.blur(); };
  $('meet-retry').onclick = ()=>load(state());
  $('search-clear-btn').onclick = ()=>{ search.value=''; show(); search.focus(); };
  $('meet-unfilter').onclick = ()=>{ district.value=''; show(); district.focus(); };
  $('meet-clear').onclick = ()=>{
    const resetBranch = branch.value!==branches[0];
    branch.selectedIndex = district.selectedIndex = 0;
    search.value = '';
    write(storage,null);
    if (resetBranch || loading) load(); else show();
    (branch.offsetWidth ? branch : $('branch-tabs').firstElementChild).focus();
  };
  document.addEventListener('south:leave',save);
  document.addEventListener('south:enter',()=>{
    if (document.body.dataset.page === 'meetings' && !loading && currentMonth()!==period) load(state());
  });
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && !loading && currentMonth()!==period) load(state());
  });
  window.addEventListener('pageshow',e=>{
    if (e.persisted && !loading) load(state());
  });
  const saved = restore();
  branch.value = saved?.branch || branches[0];
  search.value = saved?.query || '';
  load(saved);
};
// 表身於取得資料後才建立，沿用原有頁面初始化入口。
document.addEventListener('DOMContentLoaded', initializeMeetingMembers, {once:true});
document.addEventListener('south:enter', initializeMeetingMembers);
