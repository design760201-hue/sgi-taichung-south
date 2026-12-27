// 每個網址仍有自己的 HTML。只在全部本機版面已就緒時接手站內導覽。
(() => {
  'use strict';
  const views = window.southViews;
  const main = document.querySelector('#page-main');
  const body = document.body;
  let active = body.dataset.page;
  if (!views?.[active] || !history.pushState) return;
  const base = new URL('.', location.href);
  const routes = new Map(Object.keys(views).map(name => [new URL(name+'.html',base).pathname, name]));
  routes.set(base.pathname,'index');
  // 本機檔案預覽只能改變 hash。正式站仍使用各頁的 .html 網址。
  const local = location.protocol === 'file:';
  const address = () => {
    if (local && location.hash.startsWith('#/')) {
      const target = new URL(location.hash.slice(2),base);
      if (target.protocol === 'file:' && routes.has(target.pathname)) return target;
    }
    return new URL(location.href);
  };
  const hrefFor = url => local ? '#/'+url.pathname.split('/').pop()+url.search : url.href;
  window.southRoute = {address,hrefFor};
  const legacy = new Map(Object.entries({
    '#calendar':'calendar','#about':'news','#meeting-members':'meetings',
    '#sokaban-duty':'duty','#study':'downloads','#morning':'morning'
  }));
  const emit = name => document.dispatchEvent(new Event('south:'+name));
  const sections = new Map();
  // 只解析本站建置時產生的固定 HTML，網址與雲端資料不能進入模板。
  const template = document.createElement('template');
  for (const [name, view] of Object.entries(views)) {
    let nodes;
    if (name === active) nodes = [...main.children];
    else {
      template.innerHTML = view.content;
      nodes = [...template.content.children];
    }
    for (const node of nodes) {
      node.dataset.view = name;
      node.hidden = name !== active;
    }
    if (name !== active) main.append(...nodes);
    sections.set(name,nodes);
    delete view.content;
  }
  for (const [name,id] of [['news','modal-overlay'],['morning','soka-mobile-save-modal']]) {
    if (!document.getElementById(id)) {
      template.innerHTML = views[name].modal;
      body.append(template.content);
    }
  }
  const contactTitle = document.querySelector('.contact summary');
  if (!contactTitle.querySelector('.contact-extra')) {
    const more = document.createElement('span');
    more.className = 'contact-extra';
    more.textContent = '與學會官網';
    contactTitle.append(more);
  }
  const links = document.querySelectorAll('#main-header a[href$=".html"], .mobile-bottom-nav a');
  const meta = document.querySelector('meta[name="description"]');
  function cardTools() {
    if (active !== 'morning' || document.querySelector('script[data-card-tools]')) return;
    const script = document.createElement('script');
    script.dataset.cardTools = '';
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    script.onerror = () => script.remove();
    document.head.append(script);
  }
  cardTools();
  history.scrollRestoration = 'manual';
  function display(name, returning) {
    if (name === active && returning) {
      if (active === 'news') emit('news-history');
      return;
    }
    const y = returning ? history.state?.southY : 0;
    const focused = document.activeElement;
    if (main.contains(focused)) focused.blur();
    for (const node of sections.get(active)) node.hidden = true;
    active = name;
    body.dataset.page = name;
    for (const node of sections.get(name)) node.hidden = false;
    document.title = views[name].title;
    meta.content = views[name].description;
    for (const a of links) {
      if (routes.get(a.pathname) === name) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    document.querySelector('#hamburger').setAttribute('aria-expanded','false');
    document.querySelector('#hamburger').classList.remove('active');
    document.querySelector('#mobile-dropdown-menu').classList.remove('active');
    document.querySelector('.contact').open = false;
    if (!focused.closest('.mobile-bottom-nav,#main-header') || focused.closest('#mobile-dropdown-menu')) {
      main.focus({preventScroll:true});
    }
    window.scrollTo({top:0,behavior:'instant'});
    emit('enter');
    if (y > 0) window.scrollTo({top:y,behavior:'instant'});
    cardTools();
  }
  function navigate(url,name) {
    if (name===active && address().href===url.href) {
      window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    emit('leave');
    try {
      history.replaceState({...history.state,southY:scrollY},'');
      history.pushState({},'',hrefFor(url));
    } catch {
      location.assign(url.href);
      return;
    }
    display(name,false);
  }
  document.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const a=event.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target!=='_self')) return;
    const url=new URL(a.href,location.href);
    if (url.origin!==location.origin || url.hash || !routes.has(url.pathname)) return;
    event.preventDefault();
    navigate(url,routes.get(url.pathname));
  });
  function restore() {
    const name = routes.get(address().pathname);
    if (name==='index' && legacy.has(location.hash)) {
      const page = legacy.get(location.hash);
      history.replaceState({},'',page+'.html'+location.search);
      display(page,false);
    } else if (name) display(name,true);
  }
  window.addEventListener('popstate',restore);
  if (local && location.hash.startsWith('#/')) {
    window.addEventListener('DOMContentLoaded',restore,{once:true});
  }
})();
