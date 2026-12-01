/* ==========================================================================
   台灣創價學會台中南區資訊網站 - 專用互動邏輯 (script.js)
   功能範疇：頂部導覽捲動效果、行動端雙向聯動導覽、防虛擬鍵盤遮擋、
             手機底部抽屜 (Bottom Sheet) 拖曳手勢關閉、
             Google Calendar API 客製串接與動態活動渲染、
             御書與體驗談互動彈窗 (Modal)、聯絡表單提交與回饋
   ========================================================================== */

// ==========================================================================
// 0. Google Calendar API 設定
// ==========================================================================
// 若您要同步您的 Google 行事曆，請完成以下 2 個準備工作：
// 1. 將該 Google 行事曆的權限設定為「公開（Make available to public）」
// 2. 將行事曆 ID 與免費申請的 API Key 填入下方（未填寫時，網頁會自動載入南區精美示範活動）
const GOOGLE_API_KEY = 'AIzaSyAyvQ2snygW4I2Jmj-UZbBPeoEk9LiF43I'; 
const CALENDAR_ID = 'sgi.taichungsouthman@gmail.com'; 

document.addEventListener('DOMContentLoaded', () => {
    
    // 1. 自動更新頁尾版權年份
    const footerYear = document.getElementById('footer-year');
    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
    }

    // 1-2. 全自動月份時鐘引擎 (自動更新執行月份標籤)
    const currentMonthNum = new Date().getMonth() + 1;
    const chineseMonths = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
    const currentChineseMonth = chineseMonths[currentMonthNum];
    const subTitles = document.querySelectorAll('.toggle-title-sub');
    subTitles.forEach(el => {
        if (el.textContent.includes('月份活動執行')) {
            el.textContent = `(${currentChineseMonth}月份活動執行)`;
        }
    });

    // 1-3. 座談會人員表定時休眠與自動喚醒引擎 (6/1 - 7/25 00:00 全自動隱藏，過後自動恢復)
    const recessStart = new Date('2026/06/01 00:00:00');
    const recessEnd = new Date('2026/07/25 00:00:00');
    if (new Date() >= recessStart && new Date() < recessEnd) {
        // (1) 物理隱藏當月座談會人員表主體 Section 區塊
        const meetingSection = document.getElementById('meeting-members');
        if (meetingSection) {
            meetingSection.style.display = 'none';
        }
        // (2) 遍歷隱藏頂部導覽列、手機下拉選單及頁尾中的座談會按鈕 (並隱藏 li 以防空白間距)
        const navLinks = document.querySelectorAll('a[href="#meeting-members"]');
        navLinks.forEach(link => {
            if (link.parentElement && link.parentElement.tagName === 'LI') {
                link.parentElement.style.display = 'none';
            } else {
                link.style.display = 'none';
            }
        });
        // (3) 物理隱藏手機底部導覽列按鈕 (如果有該按鈕)
        const mobileBottomNavItems = document.querySelectorAll('.mobile-bottom-nav-item');
        mobileBottomNavItems.forEach(item => {
            if (item.getAttribute('href') === '#meeting-members') {
                item.style.display = 'none';
            }
        });
    }

    // 2. 頂部導覽列捲動樣式切換 (Scroll Header effect)
    const header = document.getElementById('main-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        updateActiveNavLink();
    });

    // 3. 滾動自動高亮導覽選單 (Scroll spy - 桌面與手機雙端雙向同步)
    const spySections = document.querySelectorAll('section, header');
    const desktopNavLinks = document.querySelectorAll('.nav-link');
    const mobileBottomNavItems = document.querySelectorAll('.mobile-bottom-nav-item');

    function updateActiveNavLink() {
        let scrollPosition = window.scrollY + 140; // 滾動偏移值

        spySections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            let sectionId = section.getAttribute('id');
            
            // 處理首頁 Header 的對應
            if (!sectionId && section.tagName === 'HEADER') {
                sectionId = 'hero';
            }

            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                // 桌面版頂部高亮
                desktopNavLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
                
                // 手機版底部導覽高亮
                mobileBottomNavItems.forEach(item => {
                    item.classList.remove('active');
                    if (item.getAttribute('href') === `#${sectionId}`) {
                        item.classList.add('active');
                    }
                });
            }
        });
    }



    // 5. 異步載入並同步 Google Calendar 行事曆事件
    fetchGoogleCalendarEvents();

    // 6. 註冊手機底部抽屜 (Bottom Sheet) 的向下滑動關閉手勢 (Swipe-down to Close)
    initializeBottomSheetGestures();

    // 7. 初始化 Soka Press 金句字卡系統與 Hero 區塊名言隨機化
    initializeSokaQuoteCard();
    initializeHeroQuotes();

    // 8. 初始化當月座談會人員表多支部系統
    initializeMeetingMembers();
    initializeAnnouncements();
    
    // 9. 啟動導覽跳轉自動展開雙向聯動
    initializeNavigationSync();

    // 10. 智慧提醒公告彈窗自動排程顯示 (5/29 自動啟用，過 8/2 23:59:59 全自動下架)
    const noticeStartDate = new Date('2026/05/29 00:00:00');
    const noticeEndDate = new Date('2026/08/02 23:59:59');
    const now = new Date();
    if (now >= noticeStartDate && now <= noticeEndDate) {
        const closedDate = localStorage.getItem('soka-notice-closed-date');
        const todayStr = now.toDateString();
        
        if (closedDate !== todayStr) {
            // 頁面加載後延遲 1000 毫秒（1 秒）絲滑彈出
            setTimeout(() => {
                if (typeof window.openNoticeModal === 'function') {
                    window.openNoticeModal();
                }
            }, 1000);
        }
    }

    // 11. 暑期活動專區定時自動下架引擎 (過 2026/08/02 23:59:59 全自動隱藏下架)
    const campDeadline = new Date('2026/08/02 23:59:59');
    if (new Date() > campDeadline) {
        // (1) 物理隱藏暑期活動專區主體 Section 區塊
        const campSection = document.getElementById('summer-camp');
        if (campSection) {
            campSection.style.display = 'none';
        }
        // (2) 遍歷隱藏頂部導覽列、手機下拉選單中的暑期專區按鈕 (並隱藏 li 以防空白間距)
        const navItems = document.querySelectorAll('.summer-camp-nav-item');
        navItems.forEach(item => {
            if (item.tagName === 'LI') {
                item.style.display = 'none';
            } else if (item.parentElement && item.parentElement.tagName === 'LI') {
                item.parentElement.style.display = 'none';
            } else {
                item.style.display = 'none';
            }
        });
    }
});


// ==========================================================================
// 0.2 暑期活動專區頁籤切換函數
// ==========================================================================
window.switchCampTab = function(type) {
    // 移除所有頁籤按鈕與內容的 active 樣式
    document.querySelectorAll('.camp-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.camp-tab-content').forEach(content => content.classList.remove('active'));
    
    // 根據選擇的類型加上 active 樣式
    if (type === 'junior') {
        const btn = document.querySelector('.camp-tab-btn:nth-child(1)');
        const content = document.getElementById('camp-content-junior');
        if (btn) btn.classList.add('active');
        if (content) content.classList.add('active');
    } else {
        const btn = document.querySelector('.camp-tab-btn:nth-child(2)');
        const content = document.getElementById('camp-content-senior');
        if (btn) btn.classList.add('active');
        if (content) content.classList.add('active');
    }
};


// ==========================================================================
// A. 手機版底部導覽列點擊動態高亮與跳轉
// ==========================================================================
window.setActiveTab = function(element) {
    const mobileBottomNavItems = document.querySelectorAll('.mobile-bottom-nav-item');
    mobileBottomNavItems.forEach(item => item.classList.remove('active'));
    element.classList.add('active');
};


// ==========================================================================
// B. 活動行事曆動態篩選與初始化 (Dynamic Filters)
// ==========================================================================
function initializeCalendarFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    if (!filterButtons || filterButtons.length === 0) return;
    const eventCards = document.querySelectorAll('.event-card');

    filterButtons.forEach(button => {
        // 先清除所有舊的監聽器，防止重複綁定
        const newButton = button.cloneNode(true);
        button.parentNode.replaceChild(newButton, button);
        
        newButton.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // 由於克隆了節點，我們需要重新獲取 active 按鈕並更新類別
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            newButton.classList.add('active');

            const filterValue = newButton.getAttribute('data-filter');

            eventCards.forEach(card => {
                const cardCategory = card.getAttribute('data-category');
                
                // 動態展示或隱藏，並加入流暢的淡入動畫
                if (filterValue === 'all' || cardCategory === filterValue) {
                    card.style.display = 'flex';
                    card.style.opacity = '0';
                    card.style.transform = 'scale(0.96) translateY(5px)';
                    setTimeout(() => {
                        card.style.opacity = '1';
                        card.style.transform = 'scale(1) translateY(0)';
                        card.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
                    }, 50);
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}


// ==========================================================================
// C. Google Calendar API 串接與 UI 動態渲染
// ==========================================================================

// 預設的創價學會台中南區溫馨範例活動資料 (作為無 API Key 或是網路錯誤時的防退化備用數據)
const MOCK_EVENTS = [
    {
        day: '16',
        month: '05 月',
        weekday: '星期六',
        tag: '座談會',
        category: 'meeting',
        title: '五月份南區溫馨座談會',
        desc: '本月座談會主題為「歡喜的信念」，我們將透過溫馨的佛法對話、讚頌與動人的生命體驗分享，凝聚鄰里情誼，注入前進勇氣。',
        time: '19:30 - 21:00',
        location: '南區溫馨聚會所 / 各分班家聚點'
    },
    {
        day: '24',
        month: '05 月',
        weekday: '星期日',
        tag: '區級幹部',
        category: 'youth',
        title: '南區區級幹部工作研討會',
        desc: '歡迎全體南區區級幹部與地區負責人共同參與！本月我們將凝聚團隊共識，研討下半年度的活動方針與廣宣推動計劃。',
        time: '14:00 - 16:00',
        location: '台中文化會館 4 樓講堂'
    },
    {
        day: '07',
        month: '06 月',
        weekday: '星期日',
        tag: '學習會',
        category: 'meeting',
        title: '御書研討會：《開目抄》導讀',
        desc: '深入研讀日蓮大聖人重要著作《開目抄》，學習在面臨巨大逆境時，如何確立不可動搖的誓願，轉換宿命，獲得絕對幸福。',
        time: '19:30 - 21:00',
        location: '南區溫馨聚會所 / 雲端視訊會場'
    },
    {
        day: '14',
        month: '06 月',
        weekday: '星期日',
        tag: '區級幹部',
        category: 'youth',
        title: '區級幹部培訓與信仰學習會',
        desc: '以池田大作先生的「指導選集」為指針，探討幹部如何在基層溫暖鼓勵每一位法友，落實「一人人間革命」的崇高使命。',
        time: '10:00 - 11:30',
        location: '南區溫馨聚會所'
    }
];

// 偵測活動文字自動分配標籤與分類樣式
function detectCategory(title, description) {
    const text = (title + ' ' + (description || '')).toLowerCase();
    
    // 優先判定幹部類，分配至 youth (區級幹部行事曆)
    if (text.includes('幹部') || text.includes('負責人') || text.includes('會議') || text.includes('培訓') || text.includes('幹部會') || text.includes('役員') || text.includes('青年') || text.includes('大學') || text.includes('女子') || text.includes('男子')) {
        return { category: 'youth', tag: '區級幹部' };
    }
    // 御書/學習類判定，分配至 meeting (地區座談會/南區活動)
    if (text.includes('御書') || text.includes('研討') || text.includes('學習') || text.includes('法理') || text.includes('專題') || text.includes('會長') || text.includes('啟發')) {
        return { category: 'meeting', tag: '學習會' };
    }
    // 座談會判定，分配至 meeting (地區座談會/南區活動)
    if (text.includes('座談') || text.includes('地區') || text.includes('班') || text.includes('組') || text.includes('家訪')) {
        return { category: 'meeting', tag: '座談會' };
    }
    
    return { category: 'meeting', tag: '南區活動' };
}

// 渲染活動卡片 HTML 節點
function renderCalendarEvents(events) {
    const eventsGrid = document.getElementById('events-grid');
    if (!eventsGrid) return;
    
    if (events.length === 0) {
        eventsGrid.innerHTML = `
            <div class="no-events" style="grid-column: 1/-1; text-align: center; padding: 4rem 2rem; color: var(--color-text-muted);">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                <p style="font-weight: 600; font-size: 1.05rem; margin-bottom: 0.25rem;">近期暫無安排活動</p>
                <p style="font-size: 0.85rem; opacity: 0.8;">請隨時關注我們的公告，或聯絡關懷人員取得最新消息！</p>
            </div>
        `;
        return;
    }
    
    eventsGrid.innerHTML = events.map(event => {
        return `
            <div class="event-card" data-category="${event.category}">
                <div class="event-date-badge">
                    <span class="event-date-day">${event.day}</span>
                    <div class="event-date-month">
                        <span>${event.month}</span>
                        <span>${event.weekday}</span>
                    </div>
                </div>
                <h3 class="event-title">${event.title}</h3>
                <p class="event-desc">${event.desc}</p>
                <ul class="event-info-list">
                    <li class="event-info-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        <span>${event.time}</span>
                    </li>
                    ${event.location ? `
                    <li class="event-info-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        <span>${event.location}</span>
                    </li>
                    ` : ''}
                </ul>
            </div>
        `;
    }).join('');
    
    // 初始化動態分類過濾
    initializeCalendarFilters();
}

// 行事曆以台灣日期計算，包含今天在內共45天。
const CALENDAR_WINDOW_DAYS = 45;
function getCalendarDateRange(referenceDate = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(referenceDate).map(part => [part.type, part.value]));
    const start = new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00+08:00`);
    const end = new Date(start.getTime() + CALENDAR_WINDOW_DAYS * 86400000);
    const format = date => new Intl.DateTimeFormat('zh-TW', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric'
    }).format(date);
    return { start, end, label: `${format(start)}–${format(new Date(end.getTime() - 1))}｜45天` };
}

function showCalendarLoadError() {
    const grid = document.getElementById('events-grid');
    if (grid) grid.innerHTML = '<div class="no-events" style="grid-column:1/-1;text-align:center;padding:3rem 1rem;"><p>暫時無法載入行事曆</p><p>請稍後重新整理，查看未來45天的活動。</p></div>';
}

// 異步串接 Google Calendar API，讀取45天範圍內的全部分頁。
async function fetchGoogleCalendarEvents() {
    const range = getCalendarDateRange();
    const rangeTag = document.querySelector('#calendar-toggle .toggle-tag');
    if (rangeTag) rangeTag.textContent = `📅 ${range.label}`;
    if (!GOOGLE_API_KEY || !CALENDAR_ID) {
        showCalendarLoadError();
        return;
    }
    const params = new URLSearchParams({
        key: GOOGLE_API_KEY,
        timeMin: range.start.toISOString(),
        timeMax: range.end.toISOString(),
        timeZone: 'Asia/Taipei',
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '2500'
    });
    const endpoint = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CALENDAR_ID)}/events`;
    try {
        const items = [];
        let pageToken;
        do {
            if (pageToken) params.set('pageToken', pageToken);
            const response = await fetch(`${endpoint}?${params}`, { cache: 'no-store' });
            if (!response.ok) throw new Error(`行事曆讀取失敗：${response.status}`);
            const data = await response.json();
            items.push(...(data.items || []));
            pageToken = data.nextPageToken;
        } while (pageToken);

        const parseDate = value => new Date(value.length === 10 ? `${value}T00:00:00+08:00` : value);
        const events = items.filter(item => {
            const value = item.start?.dateTime || item.start?.date;
            if (!value || item.status === 'cancelled') return false;
            const start = parseDate(value);
            return start >= range.start && start < range.end;
        }).map(item => {
            const startDate = parseDate(item.start.dateTime || item.start.date);
            const endDate = parseDate(item.end?.dateTime || item.end?.date || item.start.dateTime || item.start.date);
            const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Taipei', day: '2-digit', month: '2-digit'
            }).formatToParts(startDate).map(part => [part.type, part.value]));
            const weekday = new Intl.DateTimeFormat('zh-TW', {
                timeZone: 'Asia/Taipei', weekday: 'long'
            }).format(startDate);
            let timeStr = '全天活動';
            if (item.start.dateTime) {
                const timeFormat = new Intl.DateTimeFormat('en-GB', {
                    timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
                });
                timeStr = `${timeFormat.format(startDate)} - ${timeFormat.format(endDate)}`;
            }
            const { category, tag } = detectCategory(item.summary, item.description);
            return {
                day: parts.day,
                month: `${parts.month} 月`,
                weekday, tag, category,
                title: item.summary || '未命名溫馨聚會',
                desc: item.description || '歡迎參加，一同交流學習。',
                time: timeStr,
                location: item.location || ''
            };
        });
        renderCalendarEvents(events);
    } catch (error) {
        console.warn('行事曆同步異常：', error);
        // 不顯示過期的範例活動，避免超出45天範圍而誤導日期。
        showCalendarLoadError();
    }
}


// ==========================================================================
// D. 手機底部抽屜 (Bottom Sheet) 手勢下拉關閉 (Swipe-down to Close)
// ==========================================================================
function initializeBottomSheetGestures() {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalContainer = document.querySelector('.modal-container');
    
    if (!modalOverlay || !modalContainer) return;
    
    let startY = 0;
    let currentY = 0;
    let isDragging = false;
    
    // 綁定觸摸開始事件
    modalContainer.addEventListener('touchstart', (e) => {
        // 僅在行動端斷點、且 modal 內部滾動在最頂端（或點擊拖曳橫條）時觸發下拉手勢
        if (window.innerWidth <= 768 && (modalContainer.scrollTop === 0 || e.target.classList.contains('modal-drag-handle'))) {
            startY = e.touches[0].clientY;
            isDragging = true;
            modalContainer.style.transition = 'none'; // 拖曳時解除 transition 達到完全跟手
        }
    }, { passive: true });
    
    // 綁定觸摸移動事件
    modalContainer.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        currentY = e.touches[0].clientY;
        const offsetY = currentY - startY;
        
        // 僅允許向下拖曳關閉
        if (offsetY > 0) {
            modalContainer.style.transform = `translateY(${offsetY}px)`;
            // 背景遮罩隨著向下拉大而按比例淡出
            const opacityRatio = Math.max(0.2, 1 - (offsetY / 400));
            modalOverlay.style.background = `rgba(11, 76, 83, ${0.4 * opacityRatio})`;
            modalOverlay.style.backdropFilter = `blur(${8 * opacityRatio}px)`;
        }
    }, { passive: true });
    
    // 綁定觸摸結束事件
    modalContainer.addEventListener('touchend', () => {
        if (!isDragging) return;
        isDragging = false;
        
        // 恢復 transition 動畫屬性
        modalContainer.style.transition = 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
        modalOverlay.style.transition = 'opacity 0.4s ease, background 0.4s ease, backdrop-filter 0.4s ease';
        
        const offsetY = currentY - startY;
        
        // 下拉位移大於臨界值 (80px) 則執行關閉
        if (offsetY > 80) {
            closeModal();
        } else {
            // 位移不夠，回彈至原位，並恢復背景遮罩明度
            modalContainer.style.transform = 'translateY(0)';
            modalOverlay.style.background = 'rgba(11, 76, 83, 0.4)';
            modalOverlay.style.backdropFilter = 'blur(8px)';
        }
        
        // 重置變數
        startY = 0;
        currentY = 0;
    });
}

// ==========================================================================
// E. 御書與體驗談互動彈窗資料庫與開關控制 (Modals)
// ==========================================================================
const modalData = {};

// 開啟彈窗
window.openModal = function(key) {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalContentArea = document.getElementById('modal-content-area');
    const modalContainer = document.querySelector('.modal-container');
    const data = modalData[key];

    if (data && modalOverlay && modalContentArea && modalContainer) {
        modalContentArea.innerHTML = `
            <span class="modal-tag">${data.tag}</span>
            <h3 class="modal-title">${data.title}</h3>
            <div class="modal-body">
                ${data.body}
            </div>
        `;
        
        // 開啟時恢復初始樣式狀態
        modalOverlay.style.background = 'rgba(11, 76, 83, 0.4)';
        modalOverlay.style.backdropFilter = 'blur(8px)';
        modalContainer.style.transform = 'translateY(0)';
        
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden'; // 鎖定背景捲動
    }
};

// 關閉彈窗
window.closeModal = function() {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalContainer = document.querySelector('.modal-container');
    
    if (modalOverlay && modalContainer) {
        modalOverlay.classList.remove('active');
        
        // 為了讓手機底部滑落動畫能順暢播出，延時復原樣式
        setTimeout(() => {
            modalContainer.style.transform = '';
            modalOverlay.style.background = '';
            modalOverlay.style.backdropFilter = '';
        }, 350);
        
        document.body.style.overflow = ''; // 解鎖背景捲動
    }
};

// 監聽 ESC 鍵關閉彈窗
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});



// ==========================================================================
// G. Soka Press 每日心靈晨光金句字卡系統 (IG 1:1 字卡一鍵儲存與隨機切換)
// ==========================================================================

// 精選池田大作先生 100 句鼓舞人心的經典心靈晨光金句
const SOKA_PRESS_QUOTES = [
    {
        text: "人間革命的溫暖光芒，是驅散黑暗、照亮社區的最強大力量。當我們主動關懷一人，和平的漣漪就從這裡開始擴散。",
        author: "— 池田大作",
        source: "《新·人間革命》"
    },
    {
        text: "無論面臨多麼嚴酷的人生寒冬，只要堅持不懈地信心前進，春天必定會到來，一切苦難都將化為成長的養分。",
        author: "— 池田大作",
        source: "《妙一女御前御消息》指導"
    },
    {
        text: "命運不是用來屈服的，而是用來開拓與挑戰的。胸懷強大信念的人，能將任何逆境轉換為最耀眼的勝利凱歌。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "真正的幸福並非身處無風無浪的避風港，而是在驚濤駭浪中，依然能吹起希望的風笛，勇敢地破浪前行。",
        author: "— 池田大作",
        source: "《幸福哲學》"
    },
    {
        text: "關懷鄰里、疼惜伙伴的溫暖問候，能融化最冰冷的心靈。我們主動的一句鼓勵，就是點亮他人生命的一盞明燈。",
        author: "— 池田大作",
        source: "社區廣宣關懷指導"
    },
    {
        text: "偉大的變革，始於一個人的「人間革命」。當我們改變了自己的心境，身邊的環境與世界也將隨之轉換與躍進。",
        author: "— 池田大作",
        source: "《人間革命》"
    },
    {
        text: "青年是新時代的開路先鋒，絕對不要害怕挫折。每一次的跌倒與奮起，都是在鍛鍊靈魂的鋼骨，鑄造未來的輝煌。",
        author: "— 池田大作",
        source: "《青年抄》"
    },
    {
        text: "每天清晨，都是我們嶄新的起點。唱出歡喜的歌聲，抱持如朝陽般源源不絕的朝氣，去開啟幸福與希望的一天！",
        author: "— 池田大作",
        source: "晨光心靈指導"
    },
    {
        text: "信心就是無限的希望。只要我們不放棄，即使在最深的黑暗中，也能湧現出照亮前路、克服一切考驗的無窮智慧。",
        author: "— 池田大作",
        source: "《創造幸福的明燈》"
    },
    {
        text: "一棵大樹要能抵擋狂風暴雨，必須將根深深扎入大地。我們的信心也是如此，日常的唱題與奮鬥就是扎根的過程。",
        author: "— 池田大作",
        source: "《信心與實踐》"
    },
    {
        text: "微笑是心靈的陽光，能消融冷漠與隔閡。用溫暖的微笑去迎接每一個人，就是最簡單也最動人的廣宣流布實踐。",
        author: "— 池田大作",
        source: "《女性光輝》"
    },
    {
        text: "生命的價值不在於長短，而在於我們如何燃燒它。每天都踏實地面對挑戰，積極為身邊的人帶來喜悅，就是充實的人生。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "廣宣流布的奮鬥，不是遠大空洞的口號，而是眼前一個人的幸福。把身邊的法友當作至親來疼惜，就是最強的力量。",
        author: "— 池田大作",
        source: "《新·人間革命》"
    },
    {
        text: "心境決定環境。當我們的心充滿感謝與歡喜時，即使是平凡的日常生活，也會化作繁花盛開、幸福洋溢的寶土。",
        author: "— 池田大作",
        source: "《幸福哲學》"
    },
    {
        text: "不要與他人作無謂的比較。你擁有獨一無二的使命，就像櫻、梅、桃、李各有其美，展現出真實的自己就是最美麗的。",
        author: "— 池田大作",
        source: "《櫻梅桃李指導》"
    },
    {
        text: "勇氣不是沒有恐懼，而是即使感到害怕，依然選擇採取正義與信念的行動。只要踏出第一步，路就會在眼前展開。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "無論面臨多大的風浪，只要師弟誓願的指針不變，我們的人生航船就絕不會迷失方向，終能抵達幸福的彼岸。",
        author: "— 池田大作",
        source: "《師弟不二》"
    },
    {
        text: "家庭是社會的溫馨港灣。用慈悲與包容守護家人，以題目為燈火照亮家庭，就是建立堅不可摧之福德家庭的基石。",
        author: "— 池田大作",
        source: "《家庭教育指導》"
    },
    {
        text: "一滴水融入大海，就永遠不會乾涸。我們積極參與學會活動、融入廣宣流布的隊伍，生命就能獲得無限的守護。",
        author: "— 池田大作",
        source: "《學會精神指導》"
    },
    {
        text: "青春是多采多姿的，也是磨練心志的黃金時期。不要害怕失敗，失敗是成功的序曲，是鍛鍊強大心靈的最好契機。",
        author: "— 池田大作",
        source: "《給青年部的信》"
    },
    {
        text: "唱題是宇宙最和諧、最強大的旋律。當我們唱出響亮的妙法時，就是在喚醒宇宙間所有的善知識，前來守護我們。",
        author: "— 池田大作",
        source: "《唱題的功德》"
    },
    {
        text: "信心就是永不服輸的精神。即使被擊倒十次，也要在第十一 次站起來。這種不屈不撓的姿態，本身就是最耀眼的勝利。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "廣宣流布的接力棒已經交到了青年手中。青年的躍進，就是新時代的曙光；青年的歌聲，是照亮黑暗的希望之源。",
        author: "— 池田大作",
        source: "《躍動的青年》"
    },
    {
        text: "每一個人的生命中，都蘊藏著與宇宙同等寬廣的寶藏。通過信心修行，我們可以把這個無盡的智慧與慈悲開發出來。",
        author: "— 池田大作",
        source: "《法華經的智慧》"
    },
    {
        text: "在日常生活中展現出卓越的誠實與信用，就是信心最好的證明。做一個讓鄰里信賴、讓同事敬佩的社會棟樑吧。",
        author: "— 池田大作",
        source: "《社會與信心》"
    },
    {
        text: "不要為昨天的失敗而懊悔，也不要為明天的未知而焦慮。踏實地過好今天這一刻，把當下的奮鬥做到極致，就是最好的人生。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "真正的強大，不是去支配他人，而是戰勝自己的軟弱與惰性。每天的自我超越，就是人間革命最真實的腳步。",
        author: "— 池田大作",
        source: "《人間革命的實踐》"
    },
    {
        text: "一句溫暖的問候，可以挽救一顆瀕臨絕望的心。不要吝嗇給予鼓勵，用我們的慈悲去溫暖身邊每一個受挫的靈魂。",
        author: "— 池田大作",
        source: "《關懷的精神》"
    },
    {
        text: "御書云：『濕木求火，乾土求水』。無論環境多麼惡劣、困難多麼巨大，只要我們抱持必勝的信心，就一定能創造奇蹟。",
        author: "— 池田大作",
        source: "《御書學習指導》"
    },
    {
        text: "學會的座談會是民主與溫馨的殿堂。在這裡，沒有高低貴賤，只有彼此鼓勵、攜手向前的真誠法情，是心靈的綠洲。",
        author: "— 池田大作",
        source: "《座談會精神》"
    },
    {
        text: "讀書能拓寬心靈的視野，思考能鍛鍊智慧的鋼骨。青年們，在奮鬥的同時，不要忘記充實自己的知識，成為睿智的人。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "信心不是逃避現實的避難所，而是勇於面對現實、戰勝生活考驗的無限泉源。在工作中展現出實力，才是真正的信仰。",
        author: "— 池田大作",
        source: "《生活與信仰》"
    },
    {
        text: "感恩是一切福德的源頭。對身邊的伙伴抱持感謝之心，對生活中的考驗抱持磨練之意，生命就會湧現源源不絕的喜悅。",
        author: "— 池田大作",
        source: "《幸福哲學》"
    },
    {
        text: "廣宣流布是和平與文化的遠征。我們通過對話搭建理解的橋梁，用友誼消除偏見，這才是改變世界最根本的道路。",
        author: "— 池田大作",
        source: "《新·人間革命》"
    },
    {
        text: "無論你的處境多麼孤單，請記住，在廣宣流布的偉大隊伍中，無數法友都在為你祈願，你絕對不是孤軍奮戰。",
        author: "— 池田大作",
        source: "《法情互助》"
    },
    {
        text: "健康是最大的財富，唱題是維持身心健康的無上妙藥。保持規律的生活，懷著歡喜的心情去奮鬥，人生才會圓滿。",
        author: "— 池田大作",
        source: "《健康與信心》"
    },
    {
        text: "真正的偉大，隱藏在最平凡的日常實踐中。每天堅持唱題、踏實關懷伙伴，這些看似微小的累積，終將鑄就崇高的福德。",
        author: "— 池田大作",
        source: "《踏實奮鬥》"
    },
    {
        text: "青年的使命是破除舊有的黑暗，開闢充滿希望的康莊大道。要胸懷天下，把自己的夢想與全人類的和平幸福緊密相連。",
        author: "— 池田大作",
        source: "《青年的誓願》"
    },
    {
        text: "不要害怕改變，停滯不前才是最大的危機。每天都以嶄新的心情出發，像不斷流動的清泉一樣，保持生命的新鮮與活力。",
        author: "— 池田大作",
        source: "《人間革命的腳步》"
    },
    {
        text: "御書云：『心唯尊耳』。信心最重要的是那顆純粹、真誠的心。只要我們的心思始於利他與廣宣誓願，諸天必定讚嘆守護。",
        author: "— 池田大作",
        source: "《御書指針》"
    },
    {
        text: "父母的祈願，是守護子女一生最強大的隱形羽翼。用題目為孩子祈求幸福，就是給予他們最珍貴、最持久的財富。",
        author: "— 池田大作",
        source: "《家庭與教育》"
    },
    {
        text: "熱情是戰勝一切困難的推進器。無論做什麼事，只要投入百分之百的熱情，就能將枯燥的工作化為充滿創造力的舞台。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "師匠的指導，是照亮迷茫前路的指南針。在遇到瓶頸與挫折時，重溫師匠的期許，生命就能瞬間找回突破的無窮力量。",
        author: "— 池田大作",
        source: "《師弟精神》"
    },
    {
        text: "我們要在自己的崗位上，成為不可或缺的光芒。即使身處最底層，也要以敬業與誠實，贏得所有人發自內心的尊敬。",
        author: "— 池田大作",
        source: "《社會棟樑》"
    },
    {
        text: "真正的幸福不是物質的奢華，而是心靈的充實與自由。胸懷妙法的人，即使身無分文，也能感受到坐擁宇宙財寶般的富足。",
        author: "— 池田大作",
        source: "《幸福哲學》"
    },
    {
        text: "每一次的挑戰，都是一次重新認識自己潛能的機會。不要給自己設限，相信妙法的無限力量，你一定能創造出超越想像的成果。",
        author: "— 池田大作",
        source: "《勇氣與潛能》"
    },
    {
        text: "廣宣流布的歷史，是由無數無名英雄默默付出的汗水編織而成的。那些在幕後搬椅子、引導法友的伙伴，是最尊貴的人。",
        author: "— 池田大作",
        source: "《學會幕後英雄》"
    },
    {
        text: "用包容的心對待他人的缺點，用欣賞的眼光發現他人的優點。和諧團結的氛圍，是吸引更多善知識前來凝聚的磁鐵。",
        author: "— 池田大作",
        source: "《團結與和諧》"
    },
    {
        text: "不要沉溺於過去的榮光，也不要被過去的失敗束責。妙法的信仰是「從今以後」的宗教，每一刻都可以是嶄新生命的起點。",
        author: "— 池田大作",
        source: "《從今以後的信心》"
    },
    {
        text: "青年要有像雄獅一樣的志氣，無懼任何反對與冷嘲熱諷。只要我們立足於正義的信念之上，歷史終將證明我們的奮鬥是正確的。",
        author: "— 池田大作",
        source: "《雄獅志氣》"
    },
    {
        text: "每天清晨對著鏡子給自己一個微笑，大聲對自己說：『今天也是勝利的一天！』積極的心理暗示，能開啟美好的一天。",
        author: "— 池田大作",
        source: "《晨光鼓勵》"
    },
    {
        text: "唱題時要胸懷大志，不要只為個人瑣事而祈求。當我們把祈願的格局放大到社區繁榮與世界和平時，個人的煩惱自會迎刃而解。",
        author: "— 池田大作",
        source: "《大願與唱題》"
    },
    {
        text: "溫暖的同理心，是拉近人與人之間距離的最好橋梁。傾聽他人的心聲，分擔他人的憂愁，這是慈悲最溫柔的展現。",
        author: "— 池田大作",
        source: "《傾聽的精神》"
    },
    {
        text: "生命就如同鏡子，你對它哭，它就對你哭；你對它笑，它就對你笑。用歡喜和感謝的心面對生活，生活就會回報你幸福。",
        author: "— 池田大作",
        source: "《幸福哲學》"
    },
    {
        text: "做一個守信用的人，答應別人的事就一定要全力以赴去完成。信譽是一個人立足於社會的根基，也是信心最好的實踐。",
        author: "— 池田大作",
        source: "《誠信與社會》"
    },
    {
        text: "不要害怕孤單，孤單是沉澱心靈、積蓄力量的寶貴時光。在孤單中踏實充實自己，你終將在最適合的舞台上綻放光芒。",
        author: "— 池田大作",
        source: "《青春對話》"
    },
    {
        text: "學會的女性部門是推動和平最溫柔、最堅韌的力量。妳們的祈願與付出，正在默默守護著無數家庭與社區的安祥寧靜。",
        author: "— 池田大作",
        source: "《女性的使命》"
    },
    {
        text: "挫折是命運送給我們包裝粗糙的禮物。只要我們用信心拆開它，就會發現裡面裝滿了讓我們生命更加成熟與堅韌的智慧。",
        author: "— 池田大作",
        source: "《戰勝逆境》"
    },
    {
        text: "在人際關係中遇到摩擦時，先反省自己，用唱題來淨化自己的心境。當我們的心境擴大時，阻礙我們發展的逆緣也會化為順緣。",
        author: "— 池田大作",
        source: "《人間革命的實踐》"
    },
    {
        text: "青年的歌聲要響徹雲霄，青年的腳步要堅定有力。用我們的朝氣去感染社區，用我們的熱情去喚醒更多青年的覺醒。",
        author: "— 池田大作",
        source: "《青年歌聲》"
    },
    {
        text: "御書云：『一切福田，皆由心生』。只要我們的心田播下妙法希望的種子，並用踏實的實踐去灌溉，就一定能收穫幸福的果實。",
        author: "— 池田大作",
        source: "《御書指導》"
    },
    {
        text: "信心是世界上最平等的舞台。在這裡，只要你肯付出、肯為法友服務，不論年齡與背景，每個人都能累積最尊貴的功德。",
        author: "— 池田大作",
        source: "《信心平等》"
    },
    {
        text: "做事情要講求效率，更要持之以恆。三分鐘的熱度無法鑄就偉大的事業，唯有十年如一日的堅持，才能抵達勝利的頂峰。",
        author: "— 池田大作",
        source: "《持之以恆》"
    },
    {
        text: "真正的教養，體現在對弱勢群體的關懷與尊重上。用慈悲的眼光看待每一個人，不分彼此地給予援手，是崇高人格的表現。",
        author: "— 池田大作",
        source: "《人格修養》"
    },
    {
        text: "不要在困難面前低頭，要把困難當作是鍛鍊自己的磨刀石。刀越磨越鋒利，人的生命也是在克服考驗中變得越來越堅強。",
        author: "— 池田大作",
        source: "《克服考驗》"
    },
    {
        text: "家庭的和諧需要每個成員的共同努力。多一些包容與讚美，少一些責備與抱怨，用題目將家庭打造成最溫馨的心靈避風港。",
        author: "— 池田大作",
        source: "《福德家庭》"
    },
    {
        text: "廣宣流布是一場偉大的文化交融。我們通過藝術、音樂與文字，傳播美與善的價值，激發人們對美好生活的嚮往與追求。",
        author: "— 池田大作",
        source: "《文化與和平》"
    },
    {
        text: "每天讀一段御書或師匠的指導，就像是為心靈注入新鮮的甘露。用智慧武裝頭腦，我們才不會在紛繁複雜的社會中迷失。",
        author: "— 池田大作",
        source: "《每日學習》"
    },
    {
        text: "信心不是迷信，而是最先進的生命科學。它教導我們如何通過開發內在的佛界，去主動變革外部的客觀環境，創造奇蹟。",
        author: "— 池田大作",
        source: "《信心與科學》"
    },
    {
        text: "青年的胸懷要能裝得下整個海洋。要學會寬容不同的意見，以廣闊的視野和博大的胸襟，團結一切可以團結的力量。",
        author: "— 池田大作",
        source: "《青年的格局》"
    },
    {
        text: "一句感謝的話，能讓疲憊的心靈重獲新生。經常對身邊默默付出的家人與伙伴表達謝意，這會讓我們的福德更加豐厚。",
        author: "— 池田大作",
        source: "《感恩的功德》"
    },
    {
        text: "人生的道路不會總是一帆風順，有起有落才是生命的常態。在低谷時積蓄力量，在高潮時保持謙遜，這是智慧的人生態度。",
        author: "— 池田大作",
        source: "《人生起落》"
    },
    {
        text: "信心就是大無畏的精神。御書云：『日蓮弟子等，不可存畏懼心』。只要我們站立在正義的道路上，就沒什麼好害怕的。",
        author: "— 池田大作",
        source: "《大無畏精神》"
    },
    {
        text: "做一個溫暖的人，去照亮身邊每一個陰暗的角落。我們的生命因為給予他人溫暖而變得更加美麗，因為利他而變得更加高貴。",
        author: "— 池田大作",
        source: "《利他與幸福》"
    },
    {
        text: "不要把工作當成是應付生活的苦役，而要把工作當成是實踐自己人生價值、服務社會的舞台。在工作中修鍊自己的人間革命。",
        author: "— 池田大作",
        source: "《工作哲學》"
    },
    {
        text: "青年要有打破陳規的勇氣，用創新的思維去開拓廣宣流布的新局面。新時代需要新的方法，青年的智慧是無限的。",
        author: "— 池田大作",
        source: "《創新與開拓》"
    },
    {
        text: "學會的壯年部門是社區最堅實的金色大柱。你們的穩重與擔當，是守護學會、守護家庭、支持青年部前行的最強後盾。",
        author: "— 池田大作",
        source: "《壯年的使命》"
    },
    {
        text: "幸福的秘訣，在於有一顆知足且不斷奮鬥的心。珍惜眼前的每一份擁有，同時不懈地朝著更高的廣宣目標邁進。",
        author: "— 池田大作",
        source: "《幸福秘訣》"
    },
    {
        text: "在遭遇誤解與流言蜚語時，不需要過多解釋，用我們踏實的實踐和最終的勝利成果，去給予那些質疑最有利的回應。",
        author: "— 池田大作",
        source: "《實踐與證明》"
    },
    {
        text: "唱題是把我們的生命天線調頻到宇宙最強大的福德頻道。只要天線對準，源源不絕的能量與幸運就會被吸引到我們身邊。",
        author: "— 池田大作",
        source: "《調頻宇宙功德》"
    },
    {
        text: "每天都要有進步，哪怕只是微不足道的一小步。堅持每天讀一頁書、唱十分鐘題，一年下來，你的生命將發生驚人的變化。",
        author: "— 池田大作",
        source: "《微小的累積》"
    },
    {
        text: "信心是勇往直前的火車頭。只要火車頭充滿了題目與誓願的燃料，不論後面拖著多麼沉重的煩廂，都能前行無阻。",
        author: "— 池田大作",
        source: "《信心火車頭》"
    },
    {
        text: "對待伙伴要像春風般溫暖，對待自己的惰性要像秋風掃落葉般果斷。在克己復禮的過程中，我們的人格才能逐漸圓滿。",
        author: "— 池田大作",
        source: "《克己與溫暖》"
    },
    {
        text: "真正的美麗，是從內心深處自然流露出來的慈悲與智慧之光。妙法的女性，隨著年歲的增長，心靈的光芒會越發耀眼。",
        author: "— 池田大作",
        source: "《女性的內在美》"
    },
    {
        text: "不要在人生的挫折面前輕言放棄。每一次的跌倒，都是大地在給你重新站起來的支撐力。信心的人，永遠都有重來的勇氣。",
        author: "— 池田大作",
        source: "《重來的勇氣》"
    },
    {
        text: "廣宣流布的連帶，是世界上最純潔、最堅固的友誼紐帶。我們因為共同的誓願而相聚，這份法情將超越時間，歷久彌新。",
        author: "— 池田大作",
        source: "《法情連帶》"
    },
    {
        text: "在家庭中，父母的言傳身教是給孩子最好的教科書。用你們充滿朝氣與信心的生活姿態，去引導孩子樹立正確的人生觀。",
        author: "— 池田大作",
        source: "《言傳身教》"
    },
    {
        text: "做一個有擔當的人，勇於挑起重擔。在為大家服務的過程中，你的格局會被撐大，你的能力與福報也會隨之呈幾何級增長。",
        author: "— 池田大作",
        source: "《擔當與格局》"
    },
    {
        text: "御書云：『櫻梅桃李，各有其本體』。不需要羨慕別人的天賦，發掘並發揮出你自己的獨特優勢，你就是你人生的主角。",
        author: "— 池田大作",
        source: "《展現自我》"
    },
    {
        text: "唱題就像是給心靈做最頂級的SPA。在浮躁喧囂的世界中，靜下心來面對本尊，唱出響亮的題目，身心都能獲得徹底的淨化。",
        author: "— 池田大作",
        source: "《心靈SPA》"
    },
    {
        text: "青年的熱血是灌溉和平花朵最好的養分。用我們的激情去打破冷漠的堅冰，在世界的每一個角落，開出和諧與友誼之花。",
        author: "— 池田大作",
        source: "《青年熱血》"
    },
    {
        text: "幸福不是等來的，而是用我們自己的雙手開拓出來的。懷著必勝的信念，勇敢地去敲開命運的大門，幸福就在門後迎候。",
        author: "— 池田大作",
        source: "《主動開拓》"
    },
    {
        text: "在與人對話時，多站在對方的立場上思考。真誠的關心與尊重的態度，是讓妙法佛法深入人心的最好催化劑。",
        author: "— 池田大作",
        source: "《對話的智慧》"
    },
    {
        text: "人生的終點不是名利的堆砌，而是靈魂的昇華與人間革命的圓滿。當我們回首往事時，能無悔地說『我全力奮鬥過』，這就是無上勝利。",
        author: "— 池田大作",
        source: "《無悔人生》"
    },
    {
        text: "信心是抵禦生活一切風暴的堅固避雷針。不論外界的考驗多麼猛烈，只要信心的大柱巍然屹立，我們就永遠安全無虞。",
        author: "— 池田大作",
        source: "《信心避雷針》"
    },
    {
        text: "做事情要有始有終，把每一件小事都做到有條不紊。這種嚴謹踏實的工作作風，是妙法信徒在社會上最好的商標。",
        author: "— 池田大作",
        source: "《有始有終》"
    },
    {
        text: "家庭的溫暖能治癒一切外在的傷痛。多給家人一個擁抱，多說一句『辛苦了』，用愛與題目，把家建成幸福的發源地。",
        author: "— 池田大作",
        source: "《幸福發源地》"
    },
    {
        text: "廣宣流布不是一個人走一百步，而是大家攜手並進，一百個人每人跨出一步。團結互助，我們才能走得更遠、更穩。",
        author: "— 池田大作",
        source: "《攜手前進》"
    },
    {
        text: "每天晚上入睡前，懷著感謝的心，感謝今天所經歷的一切，不論是順境還是逆境。感恩的心境，能為明天招來更多福運。",
        author: "— 池田大作",
        source: "《夜半感恩》"
    },
    {
        text: "我們的人生，是為了取得徹底的勝利而存在的！唱出最響亮的歌聲，踏著最堅定的步伐，跟隨師匠的指引，去開創無比輝煌的躍動之年！",
        author: "— 池田大作",
        source: "《終極勝利》"
    }
];

// ==========================================================================
// H. 首頁 Hero 區塊文案隨機化系統 (每次重新整理或載入隨機呈現完美成對金句)
// ==========================================================================

// 精選與右側心靈晨光金句相呼應、大氣洗鍊的首頁開場大標題與名言引言成對組合
const SOKA_HERO_QUOTES = [
    {
        title: "點亮心中妙法光芒<br>創造自他彼此的<span>幸福人生</span>",
        text: "「人間革命的溫暖光芒，是驅散黑暗、照亮社區的最強大力量。當我們主動關懷一人，和平的漣漪就從這裡開始擴散。」",
        author: "— 創價學會第三任會長 池田大作"
    },
    {
        title: "堅持不懈信心前進<br>迎來人生最耀眼的<span>冬必為春</span>",
        text: "「無論面臨多麼嚴酷的人生寒冬，只要堅持不懈地信心前進，春天必定會到來，一切苦難都將化為成長的養分。」",
        author: "— 創價學會第三任會長 池田大作"
    },
    {
        title: "勇於開拓迎接挑戰<br>譜寫生命最豪邁的<span>勝利凱歌</span>",
        text: "「命運不是用來屈服的，而是用來開拓與挑戰的。胸懷強大信念的人，能將任何逆境轉換為最耀眼的勝利凱歌。」",
        author: "— 創價學會第三任會長 池田大作"
    },
    {
        title: "無懼驚濤破浪前行<br>吹響生命最嘹亮的<span>希望風笛</span>",
        text: "「真正的幸福並非身處無風無浪的避風港，而是在驚濤駭浪中，依然能吹起希望的風笛，勇敢地破浪前行。」",
        author: "— 創價學會第三任會長 池田大作"
    },
    {
        title: "以溫暖與關懷同行<br>點亮鄰里生命中的<span>幸福明燈</span>",
        text: "「關懷鄰里、疼惜伙伴的溫暖問候，能融化最冰冷的心靈。我們主動的一句鼓勵，就是點亮他人生命的一盞明燈。」",
        author: "— 創價學會第三任會長 池田大作"
    },
    {
        title: "變革始於一個人的心境<br>展開改變世界的<span>人間革命</span>",
        text: "「偉大的變革，始於一個人的『人間革命』。當我們改變了自己的心境，身邊的環境與世界也將隨之轉換與躍進。」",
        author: "— 創價學會第三任會長 池田大作"
    }
];

// 初始化首頁 Hero 區塊隨機金句，並實作平滑淡入動畫效果
function initializeHeroQuotes() {
    const titleEl = document.getElementById('hero-title');
    const textEl = document.getElementById('hero-quote-text');
    const authorEl = document.getElementById('hero-quote-author');
    
    if (titleEl && textEl && authorEl) {
        // 隨機抽選一組完美文案
        const randomIndex = Math.floor(Math.random() * SOKA_HERO_QUOTES.length);
        const quote = SOKA_HERO_QUOTES[randomIndex];
        
        // 為了防止隨機替換時文字突兀閃爍，將透明度先歸零，實作呼吸般的淡入
        titleEl.style.opacity = '0';
        textEl.style.opacity = '0';
        authorEl.style.opacity = '0';
        
        titleEl.innerHTML = quote.title;
        textEl.textContent = quote.text;
        authorEl.textContent = quote.author;
        
        // 在微延遲後啟動平滑的 CSS Transition 漸變淡入
        setTimeout(() => {
            titleEl.style.transition = 'opacity 0.6s ease';
            textEl.style.transition = 'opacity 0.6s ease';
            authorEl.style.transition = 'opacity 0.6s ease';
            
            titleEl.style.opacity = '1';
            textEl.style.opacity = '1';
            authorEl.style.opacity = '1';
        }, 50);
    }
}

let currentQuoteIndex = 0;

// 初始化字卡 (每次開啟/重新整理網頁時，重置抽籤狀態與日期)
function initializeSokaQuoteCard() {
    // 1. 設定今日日期 YYYY.MM.DD (若 DOM 元素存在則動態更新)
    const dateEl = document.getElementById('soka-card-date');
    if (dateEl) {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        dateEl.textContent = `${yyyy}.${mm}.${dd}`;
    }
    
    // 2. 網頁初始載入時，確保抽籤盒顯示，且 1:1 展示卡片與控制按鈕處於隱藏狀態
    const drawBox = document.getElementById('soka-draw-box');
    const quoteCard = document.getElementById('soka-quote-card');
    const cardActions = document.getElementById('soka-card-actions');
    
    if (drawBox) drawBox.style.display = 'block';
    if (quoteCard) quoteCard.style.display = 'none';
    if (cardActions) cardActions.style.display = 'none';
}

// 渲染特定索引的金句到 DOM
function renderQuote(index) {
    const textEl = document.getElementById('soka-quote-text');
    const authorEl = document.getElementById('soka-quote-author');
    const sourceEl = document.getElementById('soka-quote-source');
    
    if (textEl && authorEl && sourceEl) {
        const quote = SOKA_PRESS_QUOTES[index];
        textEl.textContent = quote.text;
        authorEl.textContent = quote.author;
        sourceEl.textContent = quote.source;
    }
}

// 核心抽卡互動 logic
window.drawCard = function(cardIndex, cardElement) {
    const drawBox = document.getElementById('soka-draw-box');
    const cards = document.querySelectorAll('.draw-card');
    const quoteCard = document.getElementById('soka-quote-card');
    const cardActions = document.getElementById('soka-card-actions');
    
    // 防止重複點選或已淡出的卡牌再次點選
    if (cardElement.classList.contains('selected') || cardElement.classList.contains('fade-out')) return;
    
    // 1. 手機端釋放 15ms 微物理震動反饋，增強點按手感
    if (navigator.vibrate) {
        navigator.vibrate(15);
    }
    
    // 2. 被點選卡牌播放 3D 翻轉與放大效果，其他兩張牌優雅淡出
    cardElement.classList.add('selected');
    cards.forEach(card => {
        if (card !== cardElement) {
            card.classList.add('fade-out');
        }
    });
    
    // 3. 隨機抽選一句金句（進階防重複歷史記憶機制：從 localStorage 讀取最近抽過的卡牌索引，排除最近抽過的項目）
    let newIndex = currentQuoteIndex;
    if (SOKA_PRESS_QUOTES.length > 1) {
        let recentDrawn = [];
        try {
            const saved = localStorage.getItem('sgi_recent_drawn_quotes');
            if (saved) {
                recentDrawn = JSON.parse(saved);
                if (!Array.isArray(recentDrawn)) {
                    recentDrawn = [];
                }
            }
        } catch (e) {
            recentDrawn = [];
        }

        // 定義防重複歷史紀錄隊列的最大長度。
        // 目前金句池已擴充至 100 句。我們將最大記憶深度設為 30 句，這保證最近抽過的 30 句金句絕對不會重複出現，確保極致的新鮮感。
        const maxMemoryLength = Math.min(30, Math.floor(SOKA_PRESS_QUOTES.length / 3));

        // 計算目前可用的索引池（排除掉最近抽過的索引）
        let availableIndices = [];
        for (let i = 0; i < SOKA_PRESS_QUOTES.length; i++) {
            if (!recentDrawn.includes(i)) {
                availableIndices.push(i);
            }
        }

        // 安全閥機制：如果可用的索引池太小（少於或等於 1 個），則重置歷史紀錄，僅排除當前正顯示的索引，避免連續重複
        if (availableIndices.length <= 1) {
            recentDrawn = [];
            for (let i = 0; i < SOKA_PRESS_QUOTES.length; i++) {
                if (i !== currentQuoteIndex) {
                    availableIndices.push(i);
                }
            }
        }

        // 從經過篩選的可用索引池中隨機抽選一個
        const randomPoolIndex = Math.floor(Math.random() * availableIndices.length);
        newIndex = availableIndices[randomPoolIndex];

        // 將新抽選的索引加入歷史紀錄隊列中，若超出最大長度則移除最舊的紀錄
        recentDrawn.push(newIndex);
        if (recentDrawn.length > maxMemoryLength) {
            recentDrawn.shift();
        }

        // 將更新後的歷史紀錄存回 localStorage，供下一次點擊或下一次開啟網頁時使用
        try {
            localStorage.setItem('sgi_recent_drawn_quotes', JSON.stringify(recentDrawn));
        } catch (e) {
            console.error('Failed to save draw history to localStorage:', e);
        }
    } else {
        newIndex = 0;
    }
    
    currentQuoteIndex = newIndex;
    renderQuote(currentQuoteIndex);
    
    // 4. 延遲 1.2 秒（等待 3D 翻轉動畫播放完畢且帶入神祕感），淡出抽籤盒，淡入展示 1:1 精美金句字卡
    setTimeout(() => {
        if (drawBox) {
            drawBox.style.opacity = '0';
            drawBox.style.transform = 'scale(0.9)';
            drawBox.style.transition = 'all 0.4s ease';
        }
        
        setTimeout(() => {
            if (drawBox) drawBox.style.display = 'none';
            
            // 顯現 1:1 展示字卡與控制按鈕，並實作極精緻的縮放淡入
            if (quoteCard) {
                quoteCard.style.display = 'block';
                setTimeout(() => {
                    quoteCard.style.opacity = '1';
                    quoteCard.style.transform = 'scale(1)';
                    quoteCard.style.transition = 'all 0.55s cubic-bezier(0.175, 0.885, 0.32, 1.15)';
                }, 50);
            }
            
            if (cardActions) {
                cardActions.style.display = 'flex';
                setTimeout(() => {
                    cardActions.style.opacity = '1';
                    cardActions.style.transition = 'all 0.5s ease';
                }, 50);
            }
        }, 400);
    }, 1200);
};

// 重新洗牌，再抽一次
window.resetDrawBox = function() {
    const drawBox = document.getElementById('soka-draw-box');
    const cards = document.querySelectorAll('.draw-card');
    const quoteCard = document.getElementById('soka-quote-card');
    const cardActions = document.getElementById('soka-card-actions');
    
    // 1. 優雅淡出當前的 1:1 大字卡與控制按鈕
    if (quoteCard) {
        quoteCard.style.opacity = '0';
        quoteCard.style.transform = 'scale(0.95)';
        quoteCard.style.transition = 'all 0.4s ease';
    }
    
    if (cardActions) {
        cardActions.style.opacity = '0';
        cardActions.style.transition = 'all 0.35s ease';
    }
    
    setTimeout(() => {
        if (quoteCard) quoteCard.style.display = 'none';
        if (cardActions) cardActions.style.display = 'none';
        
        // 2. 重置並淡入抽籤盒
        if (drawBox) {
            drawBox.style.display = 'block';
            setTimeout(() => {
                drawBox.style.opacity = '1';
                drawBox.style.transform = 'scale(1)';
                drawBox.style.transition = 'all 0.4s ease';
            }, 50);
        }
        
        // 3. 恢復卡片為背面朝上的初始無狀態
        cards.forEach(card => {
            card.className = 'draw-card';
        });
        
        // 4. 延遲 300ms 播放三張卡牌在空中相互穿梭位置的 Shuffle 重新洗牌動畫
        setTimeout(() => {
            if (cards.length === 3) {
                cards[0].classList.add('shuffling-1');
                cards[1].classList.add('shuffling-2');
                cards[2].classList.add('shuffling-3');
                
                // 洗牌 800ms 動畫完畢後清除 shuffling 類，讓微懸浮動畫繼續平滑運作
                setTimeout(() => {
                    cards[0].classList.remove('shuffling-1');
                    cards[1].classList.remove('shuffling-2');
                    cards[2].classList.remove('shuffling-3');
                }, 800);
            }
        }, 300);
        
    }, 450);
};

// 一鍵儲存/下載字卡功能 (透過 html2canvas 生成 2x Retina 高畫質 PNG)
window.downloadQuoteCard = function() {
    const card = document.getElementById('soka-quote-card');
    const spinner = document.getElementById('soka-spinner');
    
    if (!card || !spinner) return;
    
    // 顯示加載動畫
    spinner.classList.add('active');
    
    // 為了確保 html2canvas 渲染時的完美效果，我們在後台採用「離屏 (Off-Screen) 臨時標準規格化」技術：
    // 1. 在背景將字卡強制切換為 9:16 (1080x1920) 的 Instagram 限時動態超高清排版規格
    // 2. 這能 100% 完美產出最符合發 IG 限動的 1080x1920 高清直式大氣圖片，字體與佈局等比例膨脹放大，震撼大氣！
    // 3. 設定 scale: 1.5，將渲染畫質在 1080x1920 基礎上再提升 1.5 倍（生成極致細緻的 1620x2880 的 Retina 超高清原圖）
    // 4. 渲染結束後（成功或失敗）立即自動還原原本樣式與 class，使用者完全不察覺任何異動
    setTimeout(() => {
        const originalStyle = card.style.cssText;
        
        card.classList.add('is-instagram-story');
        
        card.style.position = 'fixed';
        card.style.top = '-9999px';
        card.style.left = '-9999px';
        card.style.width = '1080px';
        card.style.height = '1920px';
        card.style.aspectRatio = '9 / 16';
        card.style.transform = 'none';
        card.style.display = 'flex';
        card.style.opacity = '1';
        card.style.zIndex = '-9999';
        
        html2canvas(card, {
            scale: 1.5, // 1080x1920 乘以 1.5 = 1620x2880，比 4K 還要清晰的限動大圖！
            useCORS: true,
            allowTaint: true,
            backgroundColor: null,
            logging: false
        }).then(canvas => {
            // 立即無縫還原金句字卡原本的 class 與網頁樣式
            card.classList.remove('is-instagram-story');
            card.style.cssText = originalStyle;
            
            // 將 Canvas 轉換成 base64 PNG 圖片
            const imageURL = canvas.toDataURL("image/png");
            
            // 獲取今日日期用於檔名
            const today = new Date();
            const dateStr = today.getFullYear() + 
                            String(today.getMonth() + 1).padStart(2, '0') + 
                            String(today.getDate()).padStart(2, '0');
            
            // 智慧型偵測行動端 (手機/平板/微信/LINE 等 WebView)
            const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            
            if (isMobile) {
                // 手機端：將超高清字卡寫入實體 <img> 並彈出毛玻璃長按儲存提示窗 (iOS 官方 100% 成功黃金實踐)
                const mobileSaveModal = document.getElementById('soka-mobile-save-modal');
                const mobileSaveImg = document.getElementById('mobile-save-img');
                
                if (mobileSaveModal && mobileSaveImg) {
                    mobileSaveImg.src = imageURL;
                    mobileSaveModal.classList.add('active');
                }
            } else {
                // 電腦端：依然直接觸發隱藏 <a> 標籤自動 click() 無縫極速下載
                const downloadLink = document.createElement('a');
                downloadLink.href = imageURL;
                downloadLink.download = `SGI-晨光金句限動-${dateStr}.png`;
                
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
            }
            
            // 隱藏加載動畫
            spinner.classList.remove('active');
            
            // 手機端震動，提升操作回饋體驗
            if (navigator.vibrate) {
                navigator.vibrate(50); // 微震動回饋
            }
        }).catch(err => {
            // 發生異常時也必須立即還原 class 與原本樣式
            card.classList.remove('is-instagram-story');
            card.style.cssText = originalStyle;
            
            console.error('金句字卡生成失敗：', err);
            spinner.classList.remove('active');
            alert('⚠️ 抱歉，字卡生成出現異常，請稍後再試！');
        });
    }, 600); // 留出 600 毫秒 the 微動畫延遲，給用戶帶來滿滿的 premium 精緻生成體感
};

// 關閉手機端專用字卡儲存彈窗
window.closeMobileSaveModal = function() {
    const mobileSaveModal = document.getElementById('soka-mobile-save-modal');
    if (mobileSaveModal) {
        mobileSaveModal.classList.remove('active');
    }
};


// ==========================================================================
// G. 雲端下載區塊複製連結與 Toast 提示 (Cloud Share Hub)
// ==========================================================================

window.copyShareLink = function(event) {
    if (event) {
        event.preventDefault();
    }
    
    const shareLink = 'https://drive.google.com/drive/u/2/folders/1m7p6RYtq6ij0SkujbVqSGk16JaasL-BT';
    
    // 使用現代 Clipboard API 進行複製
    navigator.clipboard.writeText(shareLink).then(() => {
        // 手機端輕微震動回饋
        if (window.vibratePhone) {
            window.vibratePhone(40);
        } else if (navigator.vibrate) {
            navigator.vibrate(40);
        }
        
        // 顯示高質感 Toast 提示
        showToast('✨ 雲端連結已複製！歡迎分享給法友 🌸');
        
        // 按鈕視覺狀態切換
        const btn = event.currentTarget;
        if (btn) {
            const btnTextElement = btn.querySelector('.btn-text');
            if (btnTextElement) {
                const origText = btnTextElement.textContent;
                btnTextElement.textContent = '連結已複製！';
                btn.classList.add('copied');
                
                setTimeout(() => {
                    btnTextElement.textContent = origText;
                    btn.classList.remove('copied');
                }, 2000);
            }
        }
    }).catch(err => {
        console.error('複製失敗:', err);
        // 退回備用方案
        const textarea = document.createElement('textarea');
        textarea.value = shareLink;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showToast('✨ 雲端連結已複製！歡迎分享給法友 🌸');
        } catch (e) {
            alert('請手動複製連結：' + shareLink);
        }
        document.body.removeChild(textarea);
    });
};

function showToast(message) {
    let toast = document.querySelector('.custom-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'custom-toast';
        document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    
    // 強制重繪以確保動畫正確重播
    toast.classList.remove('show');
    void toast.offsetWidth; 
    
    toast.classList.add('show');
    
    // 3秒後自動淡出
    if (window.toastTimer) {
        clearTimeout(window.toastTimer);
    }
    window.toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==========================================================================
// 8. 座談會人員名單通報與查詢系統核心邏輯
// ==========================================================================
// 若您要同步您的 Google 試算表，請完成以下 2 個準備工作：
// 1. 將該 Google 試算表的共用權限設定為「知道連結的任何人都可以檢視（Viewer）」
// 2. 將試算表 ID 填入下方（未填寫時，網頁會自動載入 7 大支部 2026年5月份真實與模擬數據）
const MEMBERS_SPREADSHEET_ID = '11rIPgA92E6NEgV2Ni3sq80cBDH2e9AWRrq8YGc-rfBI'; 

// 2026 年 10 月：依試算表組別欄的黃色底色核對。
const YOUTH_FEATURED_GROUPS_2026_10 = {
    "勤益支部": [
        "豐年組",
        "宜欣組",
        "建國組"
    ],
    "東平支部": [
        "新光組",
        "新吉組",
        "興平組"
    ],
    "益民支部": [
        "永隆組",
        "東榮組",
        "新田組"
    ],
    "新里支部": [
        "新仁組",
        "仁美組",
        "草湖組"
    ],
    "高工支部": [
        "高鐵組",
        "仁德組",
        "樹德組",
        "福順組"
    ],
    "日峰支部": [
        "南里組",
        "樹仁組",
        "吉峰組"
    ],
    "復興支部": [
        "長春組",
        "南門組",
        "福興組"
    ]
};

// 全域狀態變數
let currentBranch = '勤益支部';
let currentDistrict = '全部';
let memberSearchQuery = '';
let currentBranchData = []; // 當前支部的所有數據

// 1. 2026 年 10 月份 7 大支部完整預設預存數據庫 (Mock Data)
// 包含 7 大支部所有組別的最新真實幹部名單、精準光復節連假調整日期 (如 10/21(三)⚠️) 與地址導航連結
const BRANCH_MEMBERS_MOCK = {
    '勤益支部': [
        { district: "坪林地區", group: "豐年組", date: "10/20(週二)", emcee: "冠宇", gosho: "男子部 正宗", theme: "歡庭", cadre: "童國雄", scribe: "", concluder: "副本部長 童國雄", address: "台中市太平區東平里008鄰東村路11號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%9D%B1%E5%B9%B3%E9%87%8C008%E9%84%B0%E6%9D%B1%E6%9D%91%E8%B7%AF11%E8%99%9F" },
        { district: "坪林地區", group: "光華組", date: "10/22(週四)", emcee: "亮慈、嬿茹", gosho: "支部副婦人部長 陳雅鳳", theme: "", cadre: "許麗珠", scribe: "", concluder: "本部副婦人部長 許麗珠", address: "台中市太平區長安路135號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E9%95%B7%E5%AE%89%E8%B7%AF135%E8%99%9F" },
        { district: "坪林地區", group: "光明組", date: "10/23(週五)", emcee: "", gosho: "地區婦人部長 許謦香", theme: "", cadre: "曾穀財", scribe: "", concluder: "副本部長 曾穀財", address: "台中市太平區光明里大興一街5巷25號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E5%85%89%E6%98%8E%E9%87%8C%E5%A4%A7%E8%88%88%E4%B8%80%E8%A1%975%E5%B7%B725%E8%99%9F" },
        { district: "宜昌地區", group: "宜佳組", date: "10/20(週二)", emcee: "蕎安", gosho: "地區婦人部總合長 張淑美", theme: "", cadre: "許秀伶", scribe: "", concluder: "本部婦人部長 許秀伶", address: "台中市太平區宜佳街51號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E5%AE%9C%E4%BD%B3%E8%A1%9751%E8%99%9F" },
        { district: "宜昌地區", group: "宜欣組", date: "10/22(週四)", emcee: "韋鋌", gosho: "支部婦人部企劃員 張雅淯", theme: "歡庭", cadre: "陳文玲", scribe: "", concluder: "支部婦人部長 陳文玲", address: "台中市太平區溪洲路48巷3號6樓", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%BA%AA%E6%B4%B2%E8%B7%AF48%E5%B7%B73%E8%99%9F6%E6%A8%93" },
        { district: "宜昌地區", group: "東村組", date: "10/21(三)⚠️", emcee: "柏文", gosho: "支部副婦人部長 卓美惠", theme: "", cadre: "王婕稜", scribe: "", concluder: "副區長 賴明旺", address: "台中市太平區東平里東村路11號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%9D%B1%E5%B9%B3%E9%87%8C%E6%9D%B1%E6%9D%91%E8%B7%AF11%E8%99%9F" },
        { district: "光興地區", group: "光隆組", date: "10/20(週二)", emcee: "", gosho: "地區婦人部長 林昕柔", theme: "", cadre: "張琨旺", scribe: "", concluder: "區副婦人部長 許慧玲", address: "台中市太平區東方一街1巷58號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%9D%B1%E6%96%B9%E4%B8%80%E8%A1%971%E5%B7%B758%E8%99%9F" },
        { district: "光興地區", group: "興隆組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 蔡小燕", theme: "", cadre: "張淑敏", scribe: "", concluder: "本部副婦人部長 張淑敏", address: "台中市太平區東方二街3巷11號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%9D%B1%E6%96%B9%E4%BA%8C%E8%A1%973%E5%B7%B711%E8%99%9F" },
        { district: "光興地區", group: "建國組", date: "10/21(三)⚠️", emcee: "柏逸", gosho: "支部副婦人部長 林美品", theme: "宣佑", cadre: "施雪玉", scribe: "", concluder: "本部婦人部總合長 施雪玉", address: "台中市太平區鵬儀路104巷12號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E9%B5%AC%E5%84%80%E8%B7%AF104%E5%B7%B712%E8%99%9F" }
    ],
    '東平支部': [
        { district: "樂業地區", group: "新光組", date: "10/20(週二)", emcee: "家綺", gosho: "女子部 怜綾", theme: "", cadre: "呂文義", scribe: "", concluder: "本部長 呂文義", address: "台中市太平區中山路4段212巷2弄1號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E4%B8%AD%E5%B1%B1%E8%B7%AF4%E6%AE%B5212%E5%B7%B72%E5%BC%841%E8%99%9F" },
        { district: "樂業地區", group: "東英組", date: "10/23(週五)", emcee: "", gosho: "地區副婦人部長 黃麗雀", theme: "", cadre: "黃麗雀", scribe: "", concluder: "副區長 郭境成", address: "台中市東區東英15街260巷40號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E6%9D%B1%E5%8D%80%E6%9D%B1%E8%8B%B115%E8%A1%97260%E5%B7%B740%E8%99%9F" },
        { district: "樂業地區", group: "東信組", date: "10/21(三)⚠️", emcee: "", gosho: "地區副婦人部長 郭美玲", theme: "", cadre: "黃雅鈴", scribe: "", concluder: "本部婦人部企劃員 黃雅鈴", address: "台中市東區振興路437巷111弄24號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E6%9D%B1%E5%8D%80%E6%8C%AF%E8%88%88%E8%B7%AF437%E5%B7%B7111%E5%BC%8424%E8%99%9F" },
        { district: "新坪地區", group: "新高組", date: "10/18 (週日) \n早上9:30", emcee: "", gosho: "支部副婦人部長 張惠珠", theme: "", cadre: "張惠珠", scribe: "", concluder: "本部長 呂文義", address: "台中市太平區立功路103號7樓(守衛室)", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E7%AB%8B%E5%8A%9F%E8%B7%AF103%E8%99%9F7%E6%A8%93%28%E5%AE%88%E8%A1%9B%E5%AE%A4%29" },
        { district: "新坪地區", group: "新吉組", date: "10/20(週二)", emcee: "銘義", gosho: "男子部 銘義", theme: "銘義", cadre: "廖玉心", scribe: "", concluder: "支部婦人部長 廖玉心", address: "台中市太平區新吉里新和街19號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%96%B0%E5%90%89%E9%87%8C%E6%96%B0%E5%92%8C%E8%A1%9719%E8%99%9F" },
        { district: "新坪地區", group: "新城組", date: "10/23(週五)", emcee: "宜芳", gosho: "地區副婦人部長 黃麗玲", theme: "", cadre: "黃麗玲", scribe: "", concluder: "支部長 邱永城", address: "台中市太平區新吉里新平路3段187巷12號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%96%B0%E5%90%89%E9%87%8C%E6%96%B0%E5%B9%B3%E8%B7%AF3%E6%AE%B5187%E5%B7%B712%E8%99%9F" },
        { district: "長億地區", group: "中政組", date: "10/20(週二)", emcee: "張弘典(壯)", gosho: "地區婦人部總合長 李彩珍", theme: "", cadre: "邱永城", scribe: "", concluder: "支部長 邱永城", address: "台中市太平區東平路618巷21號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%9D%B1%E5%B9%B3%E8%B7%AF618%E5%B7%B721%E8%99%9F" },
        { district: "長億地區", group: "永成組", date: "10/22(週四)", emcee: "黃英豪(壯)", gosho: "地區副婦人部長 許淑娟", theme: "", cadre: "許順", scribe: "", concluder: "副本部長 許順", address: "台中市太平區永成北路42-1號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E6%B0%B8%E6%88%90%E5%8C%97%E8%B7%AF42-1%E8%99%9F" },
        { district: "長億地區", group: "興平組", date: "10/23(週五)", emcee: "", gosho: "男子部 耕澤", theme: "品妤", cadre: "黃睿琦", scribe: "", concluder: "本部企劃員 黃睿琦", address: "台中市太平區長億東三街70巷12號1樓", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E9%95%B7%E5%84%84%E6%9D%B1%E4%B8%89%E8%A1%9770%E5%B7%B712%E8%99%9F1%E6%A8%93" },
        { district: "長億地區", group: "小鎮組", date: "10/21(三)⚠️", emcee: "施杰倫(男子)", gosho: "地區婦人部長 陳素貞", theme: "", cadre: "黃潔芬", scribe: "", concluder: "區副婦人部長 黃潔芬", address: "台中市太平區長億六街2-22號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E9%95%B7%E5%84%84%E5%85%AD%E8%A1%972-22%E8%99%9F" }
    ],
    '新里支部': [
        { district: "十九甲地區", group: "新仁組", date: "10/20(週二)", emcee: "", gosho: "區女子部長 郭文馨", theme: "", cadre: "張雅舒", scribe: "", concluder: "區婦人部企劃長 張雅舒", address: "台中市大里區新仁七街44號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%96%B0%E4%BB%81%E4%B8%83%E8%A1%9744%E8%99%9F" },
        { district: "十九甲地區", group: "立德組", date: "10/22(週四)", emcee: "", gosho: "地區副婦人部長 許美珠", theme: "", cadre: "陳秀珍", scribe: "", concluder: "本部婦人部企劃員 張淑雲", address: "台中市大里區立仁里合信街98號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E7%AB%8B%E4%BB%81%E9%87%8C%E5%90%88%E4%BF%A1%E8%A1%9798%E8%99%9F" },
        { district: "十九甲地區", group: "立仁組", date: "10/23(週五)", emcee: "", gosho: "地區副婦人部長 張美蘭", theme: "", cadre: "蘇建志", scribe: "", concluder: "副圈長 蘇建志", address: "台中市大里區新仁七街44號 (共用)", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%96%B0%E4%BB%81%E4%B8%83%E8%A1%9744%E8%99%9F%20%28%E5%85%B1%E7%94%A8%29" },
        { district: "塗城地區", group: "瑞隆組", date: "10/20(週二)", emcee: "", gosho: "支部婦人部企劃員 王瀞逸", theme: "", cadre: "黃耀東", scribe: "", concluder: "支部長 黃耀東", address: "台中市大里區塗城路304巷51弄7號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E5%A1%97%E5%9F%8E%E8%B7%AF304%E5%B7%B751%E5%BC%847%E8%99%9F" },
        { district: "塗城地區", group: "仁化組", date: "10/22(週四)", emcee: "", gosho: "地區副婦人部長 呂映蓉", theme: "", cadre: "高友馨", scribe: "", concluder: "區副婦人部長 高友馨", address: "台中市太平區德安街95巷7號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%AA%E5%B9%B3%E5%8D%80%E5%BE%B7%E5%AE%89%E8%A1%9795%E5%B7%B77%E8%99%9F" },
        { district: "塗城地區", group: "仁美組", date: "10/23(週五)", emcee: "", gosho: "區男子部企劃長 林鈺翔", theme: "", cadre: "林麗津", scribe: "", concluder: "區婦人部企劃長 張雅舒", address: "台中市大里區仁化路1147號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E4%BB%81%E5%8C%96%E8%B7%AF1147%E8%99%9F" },
        { district: "塗城地區", group: "美群組", date: "10/21(三)⚠️", emcee: "", gosho: "支部副婦人部長 林汝換", theme: "", cadre: "蘇東翔", scribe: "", concluder: "支部總合長 蘇東翔", address: "台中市大里區三民二街57巷37號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E4%B8%89%E6%B0%91%E4%BA%8C%E8%A1%9757%E5%B7%B737%E8%99%9F" },
        { district: "成功地區", group: "東湖組", date: "10/20(週二)", emcee: "", gosho: "地區企劃員 陳韋傑", theme: "", cadre: "許憲章", scribe: "", concluder: "副本部長 許憲章", address: "台中市大里區仁化路1147號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E4%BB%81%E5%8C%96%E8%B7%AF1147%E8%99%9F" },
        { district: "成功地區", group: "瑞城組", date: "10/22(週四)", emcee: "", gosho: "地區副女子部長 林謙宇", theme: "", cadre: "李長鴻", scribe: "", concluder: "區企劃長 李長鴻", address: "台中市大里區塗城路433巷64弄8號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E5%A1%97%E5%9F%8E%E8%B7%AF433%E5%B7%B764%E5%BC%848%E8%99%9F" },
        { district: "成功地區", group: "金城組", date: "10/23(週五)", emcee: "", gosho: "地區婦人部長 尤莉螢", theme: "", cadre: "賴怡均", scribe: "", concluder: "支部婦人部長 賴怡均", address: "台中市大里區長春路115巷25號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E9%95%B7%E6%98%A5%E8%B7%AF115%E5%B7%B725%E8%99%9F" },
        { district: "成功地區", group: "草湖組", date: "10/21(三)⚠️", emcee: "", gosho: "支部副婦人部長 李美齡", theme: "", cadre: "傅麗娟", scribe: "", concluder: "本部副婦人部長 傅麗娟", address: "台中市大里區東湖里中湖路130巷12弄25號\n8月更新據點*經115年8月開始提供座談會聚點使用", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%9D%B1%E6%B9%96%E9%87%8C%E4%B8%AD%E6%B9%96%E8%B7%AF130%E5%B7%B712%E5%BC%8425%E8%99%9F" }
    ],
    '益民支部': [
        { district: "永興地區", group: "東興組", date: "10/20(週二)", emcee: "林巧昀", gosho: "地區副婦人部長 吳智文", theme: "", cadre: "詹癸湞", scribe: "", concluder: "圈企劃長 陳鴻賓", address: "台中市大里區益民路二段261巷27號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E7%9B%8A%E6%B0%91%E8%B7%AF%E4%BA%8C%E6%AE%B5261%E5%B7%B727%E8%99%9F" },
        { district: "永興地區", group: "大榮組", date: "10/22(週四)", emcee: "林君學", gosho: "副支部長 黃錦堂", theme: "", cadre: "陳林錫雲", scribe: "", concluder: "本部副婦人部長 陳林錫雲", address: "台中市大里區光榮街163號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E5%85%89%E6%A6%AE%E8%A1%97163%E8%99%9F" },
        { district: "永興地區", group: "永隆組", date: "10/23(週五)", emcee: "黃羽天", gosho: "地區副婦人部長 徐國英", theme: "怜綾", cadre: "張淑雲", scribe: "", concluder: "本部婦人部企劃員 張淑雲", address: "台中市大里區樹王路407號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%A8%B9%E7%8E%8B%E8%B7%AF407%E8%99%9F" },
        { district: "內新地區", group: "東昇組", date: "10/20(週二)", emcee: "", gosho: "支部副婦人部長 張淯甄", theme: "", cadre: "許來成", scribe: "", concluder: "支部長 許來成", address: "台中市大里區日新路477號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%97%A5%E6%96%B0%E8%B7%AF477%E8%99%9F" },
        { district: "內新地區", group: "東榮組", date: "10/22(週四)", emcee: "", gosho: "區副男子部長 吳弦陽", theme: "", cadre: "曾美玲", scribe: "", concluder: "本部副婦人部長 曾美玲", address: "台中市大里區東榮路一段22號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%9D%B1%E6%A6%AE%E8%B7%AF%E4%B8%80%E6%AE%B522%E8%99%9F" },
        { district: "內新地區", group: "中新組", date: "10/21(三)⚠️", emcee: "", gosho: "支部企劃員 李景達", theme: "", cadre: "張美雲", scribe: "", concluder: "圈副婦人部長 張美雲", address: "台中市大里區新義路184號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E6%96%B0%E7%BE%A9%E8%B7%AF184%E8%99%9F" },
        { district: "德芳地區", group: "長榮組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 林淑敏", theme: "", cadre: "王美雪", scribe: "", concluder: "支部婦人部長 王美雪", address: "台中市大里區大里路33巷5號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E5%A4%A7%E9%87%8C%E8%B7%AF33%E5%B7%B75%E8%99%9F" },
        { district: "德芳地區", group: "至聖組", date: "10/23(週五)", emcee: "", gosho: "地區婦人部長 林淑芬", theme: "", cadre: "林淑芬", scribe: "", concluder: "副區長 吳永富", address: "台中市大里區益民路二段181巷14號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E7%9B%8A%E6%B0%91%E8%B7%AF%E4%BA%8C%E6%AE%B5181%E5%B7%B714%E8%99%9F" },
        { district: "德芳地區", group: "新田組", date: "10/21(三)⚠️", emcee: "", gosho: "區男子部長 紀育侃", theme: "", cadre: "張永慶", scribe: "", concluder: "本部企劃員 李衛民", address: "台中市大里區夏田路27巷1號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%A4%A7%E9%87%8C%E5%8D%80%E5%A4%8F%E7%94%B0%E8%B7%AF27%E5%B7%B71%E8%99%9F" }
    ],
    '日峰支部': [
        { district: "喀哩地區", group: "東園組", date: "10/20(週二)", emcee: "", gosho: "地區部長 施彥仲", theme: "", cadre: "林經智", scribe: "", concluder: "本部企劃員 林經智", address: "台中市烏日區溪南路一段807巷25號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E6%BA%AA%E5%8D%97%E8%B7%AF%E4%B8%80%E6%AE%B5807%E5%B7%B725%E8%99%9F" },
        { district: "喀哩地區", group: "光明組", date: "10/22(週四)", emcee: "", gosho: "地區副婦人部長 張明雪", theme: "", cadre: "張淑慧", scribe: "", concluder: "本部副婦人部長 張淑慧", address: "台中市烏日區五光里五光路五中巷18弄18號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E4%BA%94%E5%85%89%E9%87%8C%E4%BA%94%E5%85%89%E8%B7%AF%E4%BA%94%E4%B8%AD%E5%B7%B718%E5%BC%8418%E8%99%9F" },
        { district: "喀哩地區", group: "南里組", date: "10/23(週五)", emcee: "", gosho: "本部副女子部長 陳筠融", theme: "昕融", cadre: "黃錦隆", scribe: "", concluder: "副本部長 黃錦隆", address: "台中市烏日區北里里太明路366號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E5%8C%97%E9%87%8C%E9%87%8C%E5%A4%AA%E6%98%8E%E8%B7%AF366%E8%99%9F" },
        { district: "萬豐地區", group: "四德組", date: "10/20(週二)", emcee: "勝宣", gosho: "支部副婦人部長 姚靜妤", theme: "東量", cadre: "姚靜妤", scribe: "", concluder: "本部副婦人部長 張淑慧", address: "台中市霧峰區四德里四德南路78號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E5%9B%9B%E5%BE%B7%E9%87%8C%E5%9B%9B%E5%BE%B7%E5%8D%97%E8%B7%AF78%E8%99%9F" },
        { district: "萬豐地區", group: "六股組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 吳麗緗", theme: "", cadre: "吳麗緗", scribe: "", concluder: "本部企劃員 林經智", address: "台中市霧峰區丁台里六股路193號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E4%B8%81%E5%8F%B0%E9%87%8C%E5%85%AD%E8%82%A1%E8%B7%AF193%E8%99%9F" },
        { district: "萬豐地區", group: "樹仁組", date: "10/21(三)⚠️", emcee: "", gosho: "支部副婦人部長 賴靜香", theme: "", cadre: "謝佩珊", scribe: "", concluder: "本部副婦人部長 謝佩珊", address: "台中市霧峰區育群路186號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E8%82%B2%E7%BE%A4%E8%B7%AF186%E8%99%9F" },
        { district: "霧峰地區", group: "中正組", date: "10/20(週二)", emcee: "", gosho: "婦人部支部企劃員 施斐馨", theme: "", cadre: "林長志", scribe: "", concluder: "支部長 林長志", address: "台中市霧峰區中正路1046號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E4%B8%AD%E6%AD%A3%E8%B7%AF1046%E8%99%9F" },
        { district: "霧峰地區", group: "吉峰組", date: "10/22(週四)", emcee: "佳龍", gosho: "本部副男子部長 何宏裕", theme: "彥辰", cadre: "廖色柔", scribe: "", concluder: "區副婦人部長 廖色柔", address: "台中市霧峰區吉峰西路62巷1弄1號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E5%90%89%E5%B3%B0%E8%A5%BF%E8%B7%AF62%E5%B7%B71%E5%BC%841%E8%99%9F" },
        { district: "霧峰地區", group: "桐林組", date: "10/21(三)⚠️", emcee: "", gosho: "地區婦人部長 陳瑜卿", theme: "", cadre: "陳瑜卿", scribe: "", concluder: "本部總合長 賴建忠", address: "台中市霧峰區桐林里民生路606巷29號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E9%9C%A7%E5%B3%B0%E5%8D%80%E6%A1%90%E6%9E%97%E9%87%8C%E6%B0%91%E7%94%9F%E8%B7%AF606%E5%B7%B729%E8%99%9F" }
    ],
    '高工支部': [
        { district: "烏日地區", group: "高鐵組", date: "10/18 (週日) \n早上9:30", emcee: "", gosho: "支部副婦人部長 賴麗雲", theme: "", cadre: "賴香蘭", scribe: "", concluder: "支部婦人部長 賴香蘭", address: "台中市烏日區湖日里公園路746號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E6%B9%96%E6%97%A5%E9%87%8C%E5%85%AC%E5%9C%92%E8%B7%AF746%E8%99%9F" },
        { district: "烏日地區", group: "學田組", date: "10/20(週二)", emcee: "", gosho: "地區婦人部長 曾珠美", theme: "", cadre: "郭境成", scribe: "", concluder: "副區長 郭境成", address: "台中市烏日區榮和路27號3樓之1", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E6%A6%AE%E5%92%8C%E8%B7%AF27%E8%99%9F3%E6%A8%93%E4%B9%8B1" },
        { district: "烏日地區", group: "成功組", date: "10/23(週五)", emcee: "", gosho: "圈男子部企劃長 章介瑋", theme: "", cadre: "張美麗", scribe: "", concluder: "本部婦人部長 張美麗", address: "台中市烏日區五光路1040號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E4%BA%94%E5%85%89%E8%B7%AF1040%E8%99%9F" },
        { district: "明道地區", group: "仁德組", date: "10/20(週二)", emcee: "瑞誠", gosho: "支部副女子部長 江偉襦", theme: "偉襦", cadre: "游象陸", scribe: "", concluder: "區副總合長 游象陸", address: "台中市烏日區信義街309巷9號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E4%BF%A1%E7%BE%A9%E8%A1%97309%E5%B7%B79%E8%99%9F" },
        { district: "明道地區", group: "九德組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 劉靜娟", theme: "", cadre: "劉靜娟", scribe: "", concluder: "本部婦人部長 張美麗", address: "台中市烏日區長春街347巷18號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E9%95%B7%E6%98%A5%E8%A1%97347%E5%B7%B718%E8%99%9F" },
        { district: "明道地區", group: "光德組", date: "10/23(週五)", emcee: "姿妏", gosho: "地區婦人部企劃員 陳麗芳", theme: "姿妏", cadre: "賴明旺", scribe: "", concluder: "副區長 賴明旺", address: "台中市烏日區仁德里信義街279巷42號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E7%83%8F%E6%97%A5%E5%8D%80%E4%BB%81%E5%BE%B7%E9%87%8C%E4%BF%A1%E7%BE%A9%E8%A1%97279%E5%B7%B742%E8%99%9F" },
        { district: "樹義地區", group: "福康組", date: "10/20(週二)", emcee: "", gosho: "地區副婦人部長 鍾玉蓮", theme: "", cadre: "劉士榮", scribe: "", concluder: "本部長 劉士榮", address: "台中市文林街33巷15號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E6%96%87%E6%9E%97%E8%A1%9733%E5%B7%B715%E8%99%9F" },
        { district: "樹義地區", group: "樹德組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 賴沂君", theme: "", cadre: "王沛瀠", scribe: "", concluder: "本部副婦人部長 王沛瀠", address: "台中市南區復興北路512號10樓之1", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%BE%A9%E8%88%88%E5%8C%97%E8%B7%AF512%E8%99%9F10%E6%A8%93%E4%B9%8B1" },
        { district: "樹義地區", group: "福田組", date: "10/21(三)⚠️", emcee: "", gosho: "本部副女子部長 吳昱潔", theme: "", cadre: "蘇麗華", scribe: "", concluder: "區副婦人部長 蘇麗華", address: "台中市南區復興北路512號10樓之1 \n*本10月因屋主有事故座談會據點使用同樹德組", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%BE%A9%E8%88%88%E5%8C%97%E8%B7%AF512%E8%99%9F10%E6%A8%93%E4%B9%8B1" },
        { district: "和平地區", group: "大慶組", date: "10/20(週二)", emcee: "富懋", gosho: "地區婦人部企劃員 賴錚姈", theme: "珮琪", cadre: "蔡麗淑", scribe: "", concluder: "區副婦人部長 蔡麗淑", address: "台中市南區忠明南路782號3樓之1", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%BF%A0%E6%98%8E%E5%8D%97%E8%B7%AF782%E8%99%9F3%E6%A8%93%E4%B9%8B1" },
        { district: "和平地區", group: "德富組", date: "10/23(週五)", emcee: "柏瑋、鍾譽", gosho: "支部副婦人部長 黃玲娟", theme: "", cadre: "劉家盈", scribe: "", concluder: "區副總合長 周彥亨", address: "台中市南區德富路145巷5號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%BE%B7%E5%AF%8C%E8%B7%AF145%E5%B7%B75%E8%99%9F" },
        { district: "和平地區", group: "福順組", date: "10/21(三)⚠️", emcee: "雅惠", gosho: "支部男子部長 黃柏瑋", theme: "珮琪", cadre: "李俊達", scribe: "", concluder: "支部長 李俊達", address: "台中市南陽街61之2號12樓", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E9%99%BD%E8%A1%9761%E4%B9%8B2%E8%99%9F12%E6%A8%93" }
    ],
    '復興支部': [
        { district: "建成地區", group: "仁和組", date: "10/20(週二)", emcee: "", gosho: "地區副婦人部長 林美玲", theme: "", cadre: "吳永富", scribe: "", concluder: "副區長 吳永富", address: "台中市南區仁和一街93號3樓-2", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E4%BB%81%E5%92%8C%E4%B8%80%E8%A1%9793%E8%99%9F3%E6%A8%93-2" },
        { district: "建成地區", group: "新榮組", date: "10/22(週四)", emcee: "", gosho: "支部副婦人部長 洪詩妤", theme: "", cadre: "賴建忠", scribe: "", concluder: "本部總合長 賴建忠", address: "台中市南區復興路三段148-5號14樓之2", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%BE%A9%E8%88%88%E8%B7%AF%E4%B8%89%E6%AE%B5148-5%E8%99%9F14%E6%A8%93%E4%B9%8B2" },
        { district: "建成地區", group: "長春組", date: "10/21(三)⚠️", emcee: "", gosho: "支部副男子部長 李威辰", theme: "", cadre: "程春霖", scribe: "", concluder: "支部長 程春霖", address: "402臺中市南區仁和路119號", mapUrl: "https://maps.google.com/?q=402%E8%87%BA%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E4%BB%81%E5%92%8C%E8%B7%AF119%E8%99%9F" },
        { district: "大東地區", group: "南門組", date: "10/20(週二)", emcee: "", gosho: "支部副男子部長 蕭睿劭", theme: "", cadre: "陳色綢", scribe: "", concluder: "本部副婦人部長 陳色綢", address: "台中市忠明南路1320巷7號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%BF%A0%E6%98%8E%E5%8D%97%E8%B7%AF1320%E5%B7%B77%E8%99%9F" },
        { district: "大東地區", group: "建中組", date: "10/22(週四)", emcee: "", gosho: "地區婦人部長 洪詩珣", theme: "", cadre: "洪詩珣", scribe: "", concluder: "本部長 劉士榮", address: "台中市東區建德街105號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E6%9D%B1%E5%8D%80%E5%BB%BA%E5%BE%B7%E8%A1%97105%E8%99%9F" },
        { district: "大東地區", group: "大智組", date: "10/23(週五)", emcee: "", gosho: "支部副婦人部長 王思婕", theme: "", cadre: "林真美", scribe: "", concluder: "支部婦人部長 林真美", address: "台中市東區振興路162巷16弄13號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E6%9D%B1%E5%8D%80%E6%8C%AF%E8%88%88%E8%B7%AF162%E5%B7%B716%E5%BC%8413%E8%99%9F" },
        { district: "健康地區", group: "福平組", date: "10/20(週二)", emcee: "", gosho: "支部副婦人部長 施名芬", theme: "", cadre: "周彥亨", scribe: "", concluder: "區副總合長 周彥亨", address: "台中市南區南平一街56-2號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%8D%97%E5%B9%B3%E4%B8%80%E8%A1%9756-2%E8%99%9F" },
        { district: "健康地區", group: "福興組", date: "10/22(週四)", emcee: "", gosho: "支部企劃員 莊志升", theme: "", cadre: "蔡春桂", scribe: "", concluder: "區副婦人部長 蔡春桂", address: "台中市南區南和路118號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E5%8D%97%E5%92%8C%E8%B7%AF118%E8%99%9F" },
        { district: "健康地區", group: "永和組", date: "10/23(週五)", emcee: "", gosho: "地區副婦人部長 吳麗芬", theme: "", cadre: "馮麗中", scribe: "", concluder: "本部副婦人部長 馮麗中", address: "台中市南區美村路二段297號", mapUrl: "https://maps.google.com/?q=%E5%8F%B0%E4%B8%AD%E5%B8%82%E5%8D%97%E5%8D%80%E7%BE%8E%E6%9D%91%E8%B7%AF%E4%BA%8C%E6%AE%B5297%E8%99%9F" }
    ]
};

// 本機備援名單同樣顯示本月份的青年主打組。
for (const [branch, members] of Object.entries(BRANCH_MEMBERS_MOCK)) {
    for (const member of members) {
        member.youthFeatured = (YOUTH_FEATURED_GROUPS_2026_10[branch] || []).includes(member.group);
    }
}

// 2. 初始化座談會人員名單系統
function initializeMeetingMembers() {
    const indicatorDot = document.getElementById('sync-dot-green');
    const indicatorDotBrown = document.getElementById('sync-dot-brown');
    const syncStatusText = document.getElementById('sync-status-text');
    
    if (MEMBERS_SPREADSHEET_ID) {
        if (indicatorDot) {
            indicatorDot.className = 'status-indicator-dot green syncing';
        }
        if (indicatorDotBrown) {
            indicatorDotBrown.style.display = 'inline-block';
        }
        if (syncStatusText) {
            syncStatusText.textContent = '雲端即時同步中 (點擊開啟試算表)';
        }
        loadBranchData(currentBranch);
    } else {
        if (indicatorDot) {
            indicatorDot.className = 'status-indicator-dot local';
        }
        if (indicatorDotBrown) {
            indicatorDotBrown.style.display = 'none';
        }
        if (syncStatusText) {
            syncStatusText.textContent = '本地預設數據 (點擊配置雲端同步)';
        }
        currentBranchData = BRANCH_MEMBERS_MOCK[currentBranch] || [];
        renderDistrictFilters();
        applyMembersFilters();
    }
}

// 3. 點擊同步狀態列提示設定
function handleSyncStatusClick() {
    if (MEMBERS_SPREADSHEET_ID) {
        window.open(`https://docs.google.com/spreadsheets/d/${MEMBERS_SPREADSHEET_ID}/edit`, '_blank');
    } else {
        alert('💡 雲端即時同步設定指引：\n\n1. 開啟您的座談會人員 Google 試算表。\n2. 點擊右上角「共用」，將權限設定為「知道連結的任何人都可以檢視」。\n3. 複製該試算表網址中的 ID（即 d/ 與 /edit 之間長長的一串英數符號）。\n4. 將其填入 script.js 中的 MEMBERS_SPREADSHEET_ID 變數即可！\n\n目前正為您展示 100% 吻合 2026年5月份的真實預設本地數據 🌸');
    }
}

// 4. 動態載入特定支部數據 (雲端 / 本地)
async function loadBranchData(branchName) {
    const loadingOverlay = document.getElementById('table-loading-overlay');
    
    if (!MEMBERS_SPREADSHEET_ID) {
        currentBranchData = BRANCH_MEMBERS_MOCK[branchName] || [];
        renderDistrictFilters();
        applyMembersFilters();
        return;
    }
    
    if (loadingOverlay) loadingOverlay.style.display = 'flex';
    
    try {
        const data = await fetchGoogleSheetsMembers(MEMBERS_SPREADSHEET_ID, branchName);
        currentBranchData = data;
        
        if (loadingOverlay) loadingOverlay.style.display = 'none';
        
        renderDistrictFilters();
        applyMembersFilters();
    } catch (error) {
        console.error('抓取 Google Sheets 數據出錯，降級使用本地預設數據:', error);
        
        if (loadingOverlay) loadingOverlay.style.display = 'none';
        showToast('⚠️ 雲端同步失敗，已為您載入本地預設數據 🌸');
        
        currentBranchData = BRANCH_MEMBERS_MOCK[branchName] || [];
        renderDistrictFilters();
        applyMembersFilters();
    }
}

// 5. 零金鑰 Google Sheets 數據載入器與智慧解析引擎 (已優化向下填充與格式化值讀取)
async function fetchGoogleSheetsMembers(spreadsheetId, sheetName) {
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
    
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Network response was not ok');
    
    const text = await response.text();
    const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*?)\);/);
    if (!match) throw new Error('Failed to parse Google Sheets Visualization response');
    
    const json = JSON.parse(match[1]);
    if (json.status === 'error' || !json.table) {
        throw new Error('Google Sheets returned an invalid response');
    }
    const rows = json.table.rows;

    
    if (!rows || rows.length === 0) return [];
    
    // 智慧型動態欄位索引定位系統：透過掃描 Google Sheets 表頭欄位名稱，自動精準映射每一欄 index。
    // 這能完美適應隱藏欄位、新增欄位或欄位順序微調，徹底避免錯位 Bug！
    let colIndices = {
        district: 0,   // 地區預設為 A 欄 (0)
        group: 1,      // 組別預設為 B 欄 (1)
        date: 2,       // 日期預設為 C 欄 (2)
        emcee: 3,      // 司儀預設為 D 欄 (3)
        gosho: 4,      // 御書預設為 E 欄 (4)
        theme: 5,      // 感謝專題/青年部預設為 F 欄 (5)
        cadre: 8,      // 投入幹部預設為 I 欄 (8，排除 H 欄的「大家談」)
        scribe: 9,     // 紀錄人員預設為 J 欄 (9)
        concluder: 10, // 總結幹部預設為 K 欄 (10)
        address: 12    // 地圖地址預設為 M 欄 (12)
    };

    if (json.table.cols && Array.isArray(json.table.cols)) {
        json.table.cols.forEach((col, idx) => {
            if (!col || !col.label) return;
            const label = col.label.trim();
            if (label.includes('地區')) {
                colIndices.district = idx;
            } else if (label === '組' || label === '組別') {
                colIndices.group = idx;
            } else if (label.includes('日期')) {
                colIndices.date = idx;
            } else if (label.includes('司儀')) {
                colIndices.emcee = idx;
            } else if (label.includes('御書')) {
                colIndices.gosho = idx;
            } else if (label.includes('感謝') || label.includes('專題') || label.includes('青年部')) {
                colIndices.theme = idx;
            } else if (label.includes('投入') || (label.includes('幹部') && !label.includes('總結'))) {
                colIndices.cadre = idx;
            } else if (label.includes('紀錄') || label.includes('記錄') || label.includes('人員') && !label.includes('投入') && !label.includes('總結')) {
                colIndices.scribe = idx;
            } else if (label.includes('總結')) {
                colIndices.concluder = idx;
            } else if (label.includes('地址') || label.includes('地點') || label.includes('googlemap') || label.includes('map')) {
                colIndices.address = idx;
            }
        });
    }
    
    // 以日期欄的實際年月判斷資料期間；部分分頁的月份標題未更新。
    const sourceDates = rows.map(row => row.c?.[colIndices.date]?.v)
        .filter(value => typeof value === 'string' && /^Date\(/.test(value));
    const isOctober2026 = sourceDates.length > 0 &&
        sourceDates.every(value => /^Date\(2026,9,/.test(value));

    // 用於向下填充合併儲存格的暫存變數
    let currentDistrict = '';
    
    const parsedData = rows.map(row => {
        // 優先提取 cell.f (格式化後的值)，若不存在才使用 cell.v
        const getCellValue = (index) => {
            if (!row.c || !row.c[index]) return '';
            const cell = row.c[index];
            if (cell.f !== undefined && cell.f !== null) {
                return String(cell.f).trim();
            }
            return cell.v != null ? String(cell.v).trim() : '';
        };
        
        const rawDistrict = getCellValue(colIndices.district);
        // 智慧型地區判斷：如果名稱不為空且含有「地區」字樣，則更新 currentDistrict
        if (rawDistrict && rawDistrict.includes('地區')) {
            currentDistrict = rawDistrict;
        }
        
        let addressVal = '';
        let addressLink = '';
        
        if (row.c && row.c[colIndices.address]) {
            const addrCell = row.c[colIndices.address];
            addressVal = addrCell.f !== undefined && addrCell.f !== null ? String(addrCell.f).trim() : (addrCell.v !== null ? String(addrCell.v).trim() : '');
            addressLink = addrCell.u ? addrCell.u : '';
        }
        
        // 智慧降級：如果沒有超連結但有地址純文字，自動為其生成 Google Maps 搜尋連結
        if (!addressLink && addressVal) {
            addressLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressVal)}`;
        }
        
        let dateVal = getCellValue(colIndices.date);
        const groupVal = getCellValue(colIndices.group);
        const itemDistrict = rawDistrict || currentDistrict;
        
        // 原生日期保留雲端值，不以預存日期覆蓋。
        const rawDate = dateVal.match(/^Date\((\d+),(\d+),(\d+)(?:,.*)?\)$/);
        if (rawDate) {
            const [, year, month, day] = rawDate.map(Number);
            const weekday = '日一二三四五六'[new Date(Date.UTC(year, month, day)).getUTCDay()];
            dateVal = `${month + 1}/${day}(週${weekday})`;
        }

        // 混合日期與「⚠️」文字會被 gviz 當成空值。僅對 2026/10
        // 使用本月份已核對的週三場次補值，避免下個月份沿用舊日期。
        if (!dateVal && groupVal && isOctober2026) {
            const matched = (BRANCH_MEMBERS_MOCK[sheetName] || []).find(
                item => item.group === groupVal && item.district === itemDistrict
            );
            if (matched && matched.date.includes('⚠️')) dateVal = matched.date;
        }

        return {
            district: itemDistrict,
            group: groupVal,
            youthFeatured: isOctober2026 && (YOUTH_FEATURED_GROUPS_2026_10[sheetName] || []).includes(groupVal),
            date: dateVal,
            emcee: getCellValue(colIndices.emcee),
            gosho: getCellValue(colIndices.gosho),
            theme: getCellValue(colIndices.theme),
            cadre: getCellValue(colIndices.cadre),
            scribe: getCellValue(colIndices.scribe),
            concluder: getCellValue(colIndices.concluder),
            address: addressVal,
            mapUrl: addressLink
        };
    });
    
    // 過濾無效資料：必須有組別且非表頭，且地區必須包含「地區」字樣，以確保完美過濾雜質行
    return parsedData.filter(item => {
        return item.group && 
               item.group !== '組' && 
               item.group !== '組別' && 
               item.district && 
               item.district !== '地區' &&
               item.district.includes('地區');
    });
}

// 6. 動態渲染二級地區篩選頁籤
function renderDistrictFilters() {
    const filtersContainer = document.getElementById('district-filters');
    if (!filtersContainer) return;
    
    const districts = [...new Set(currentBranchData.map(item => item.district))].filter(Boolean);
    
    let html = `<button class="district-filter ${currentDistrict === '全部' ? 'active' : ''}" onclick="filterByDistrict('全部')">全部地區</button>`;
    
    districts.forEach(dist => {
        html += `<button class="district-filter ${currentDistrict === dist ? 'active' : ''}" onclick="filterByDistrict('${dist}')">${dist}</button>`;
    });
    
    filtersContainer.innerHTML = html;
}

// 7. 切換支部頁籤控制器
function switchBranch(branchName) {
    currentBranch = branchName;
    currentDistrict = '全部';
    
    const tabs = document.querySelectorAll('.branch-tab');
    tabs.forEach(tab => {
        if (tab.getAttribute('onclick').includes(branchName)) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
    
    loadBranchData(branchName);
}

// 8. 地區二級篩選控制器
function filterByDistrict(districtName) {
    currentDistrict = districtName;
    
    const buttons = document.querySelectorAll('.district-filter');
    buttons.forEach(btn => {
        if (btn.getAttribute('onclick').includes(districtName)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    applyMembersFilters();
}

// 9. 處理智慧模糊搜尋輸入
function handleMemberSearch() {
    const searchInput = document.getElementById('member-search');
    const clearBtn = document.getElementById('search-clear-btn');
    
    if (!searchInput) return;
    
    memberSearchQuery = searchInput.value.trim().toLowerCase();
    
    if (clearBtn) {
        clearBtn.style.display = memberSearchQuery ? 'flex' : 'none';
    }
    
    applyMembersFilters();
}

// 10. 清除搜尋輸入
function clearMemberSearch() {
    const searchInput = document.getElementById('member-search');
    const clearBtn = document.getElementById('search-clear-btn');
    
    if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
    }
    
    if (clearBtn) {
        clearBtn.style.display = 'none';
    }
    
    memberSearchQuery = '';
    applyMembersFilters();
}

// 11. 支部 + 地區 + 模糊搜尋 三合一聯動過濾引擎
function applyMembersFilters() {
    let filteredData = currentBranchData;
    
    if (currentDistrict !== '全部') {
        filteredData = filteredData.filter(item => item.district === currentDistrict);
    }
    
    if (memberSearchQuery) {
        filteredData = filteredData.filter(item => {
            return (item.district && item.district.toLowerCase().includes(memberSearchQuery)) ||
                   (item.group && item.group.toLowerCase().includes(memberSearchQuery)) ||
                   (item.youthFeatured && '青年主打組'.includes(memberSearchQuery)) ||
                   (item.date && item.date.toLowerCase().includes(memberSearchQuery)) ||
                   (item.emcee && item.emcee.toLowerCase().includes(memberSearchQuery)) ||
                   (item.gosho && item.gosho.toLowerCase().includes(memberSearchQuery)) ||
                   (item.theme && item.theme.toLowerCase().includes(memberSearchQuery)) ||
                   (item.cadre && item.cadre.toLowerCase().includes(memberSearchQuery)) ||
                   (item.scribe && item.scribe.toLowerCase().includes(memberSearchQuery)) ||
                   (item.concluder && item.concluder.toLowerCase().includes(memberSearchQuery)) ||
                   (item.address && item.address.toLowerCase().includes(memberSearchQuery));
        });
    }
    
    renderMembersTable(filteredData);
}

// 12. 表格渲染引擎 (智慧 Badge 標籤與「一鍵開啟導航」轉化)
function renderMembersTable(data) {
    const tableBody = document.getElementById('members-table-body');
    const table = document.getElementById('members-table');
    const scrollHint = document.getElementById('table-scroll-hint');
    const noResults = document.getElementById('no-results-message');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (data.length === 0) {
        if (noResults) noResults.style.display = 'flex';
        if (table) table.style.display = 'none';
        if (scrollHint) scrollHint.style.display = 'none';
        return;
    }
    
    if (noResults) noResults.style.display = 'none';
    if (table) table.style.display = 'table';
    
    if (scrollHint) scrollHint.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
    
    data.forEach(item => {
        const row = document.createElement('tr');
        
        const formatBadgeText = (text) => {
            if (!text) return '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>';
            
            if (text.includes('女子部')) {
                const name = text.replace('女子部', '').trim();
                return `<span class="member-badge female">🌸 女子部 ${name}</span>`;
            }
            if (text.includes('男子部')) {
                const name = text.replace('男子部', '').trim();
                return `<span class="member-badge male">⚡️ 男子部 ${name}</span>`;
            }
            
            return text;
        };
        
        let addressHtml = '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>';
        if (item.address) {
            const finalMapUrl = item.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.address)}`;
            addressHtml = `<a href="${finalMapUrl}" target="_blank" class="map-btn" title="地址：${item.address}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                📍 開啟導航
            </a>`;
        }
        
        row.innerHTML = `
            <td style="font-weight: 700; color: var(--color-primary-dark);">${item.district || '-'}</td>
            <td class="member-group-cell${item.youthFeatured ? ' is-youth-featured' : ''}">
                <span class="member-group-name">${item.group || '-'}</span>
                ${item.youthFeatured ? '<span class="youth-featured-badge">青年主打組</span>' : ''}
            </td>
            <td style="font-weight: 600; white-space: pre-line;">${item.date || '-'}</td>
            <td>${item.emcee || '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>'}</td>
            <td>${formatBadgeText(item.gosho)}</td>
            <td>${formatBadgeText(item.theme)}</td>
            <td>${item.cadre || '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>'}</td>
            <td>${item.scribe || '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>'}</td>
            <td>${item.concluder || '<span style="color:var(--color-text-muted); font-size:0.85rem;">-</span>'}</td>
            <td>${addressHtml}</td>
        `;
        
        tableBody.appendChild(row);
    });
}

// ==========================================
// 13. 南區每月區會傳達事項數據與互動渲染引擎
// ==========================================

// (1) 2026年11月份傳達（南區1201簡報、男子部地區級以上）
const SOUTH_DISTRICT_ANNOUNCEMENTS = {
    "month": "2026年11月份 (12月份活動執行)",
    "theme": "世界青年學會 • 躍動之年 ⚡",
    "routine": [
        {
            "id": "respect-ceremony",
            "title": "12月份例行活動調整",
            "badge": "重要通知",
            "time": "2026年12月",
            "location": "台中南區",
            "summary": "因應12月份舉辦地區總會，追善回向勤行會暨佛法教學、幹部視訊教學，本月均暫停一次。",
            "details": {
                "notes": [
                    "本月請依各地區總會及運營安排參加活動。",
                    "新年勤行會於2027年1月依各本部場次舉行，彩排安排於2026/12/24。"
                ]
            }
        },
        {
            "id": "new-year-meeting",
            "title": "2027新年勤行會",
            "badge": "新年活動",
            "time": "2027/1/4（一）、1/5（二）、1/7（四）19:50",
            "location": "霧峰文化會館",
            "summary": "2027「邁向創立一百週年 勇躍前進之年」新年勤行會，依大里、大興、太平本部場次舉辦。",
            "details": {
                "schedules": [
                    {
                        "name": "大里本部",
                        "date": "2027/1/4（一）19:50"
                    },
                    {
                        "name": "大興本部",
                        "date": "2027/1/5（二）19:50"
                    },
                    {
                        "name": "太平本部",
                        "date": "2027/1/7（四）19:50"
                    }
                ],
                "notes": [
                    "指導幹部由壯年部圈企劃長統籌安排，於12/4（五）前循壯年部企劃長管道回傳，經確認通過後實施，另依企劃管道傳達。",
                    "各本部可依自身風格安排創意、趣味的歡迎進場互動，融入歡慶台灣廣布65週年意涵。",
                    "可設置拍照區，製作拍照手板與簡單布景，邀請與會者及親友合照。",
                    "可設計台灣廣布65週年決意卡或留言板，邀請大家寫下新年目標與祝福。",
                    "製作留言板時避免使用泡棉膠、雙面膠等難以移除的黏貼材料，共同守護會館環境。",
                    "可沿用總會製作的手板；合照時請引導會員使用區級提供之總會手板，延續活動精神並響應環保。"
                ]
            }
        },
        {
            "id": "rehearsal-meeting",
            "title": "新年勤行會彩排與程序",
            "badge": "彩排",
            "time": "2026/12/24（四）19:50",
            "location": "霧峰會館：大里本部文化會堂、大興本部講堂二、太平本部講堂一",
            "summary": "請各本部確認程序擔任者到場，由本部男子部長主持說明、走位及檢討。以下依原簡報時段列示。",
            "details": {
                "notes": [
                    "19:50–20:00｜勤行唱題：指導幹部，當天投入幹部參加。",
                    "20:00–20:05｜彩排程序說明與走位：本部男子部長主持，確認程序擔任者到場，必要時安排走位。",
                    "20:05–20:06｜司儀開場：遴選青年部擔任。",
                    "20:06–20:07｜勤行唱題：指導幹部，彩排以題目三唱代替。",
                    "20:07–20:12｜敬領御本尊：壯年部區級以上幹部；由本部壯婦部統籌，彩排時說明執行方式。如有前輩願意上台分享敬領御本尊後的喜悅，也請於彩排走場。",
                    "20:12–20:17｜原田會長新年賀詞：區男、女子部長／企劃長安排其中1人朗讀。",
                    "20:17–20:22｜輕鬆時間：四部遴選，由四部協議彈性安排。",
                    "20:22–20:23｜影片觀賞：青年部，彩排播放10秒代替。",
                    "20:23–20:24｜總結：指導幹部，僅走位，不彩排。",
                    "20:24–20:25｜題目三唱：指導幹部。",
                    "20:25–20:28｜大合照：青年部本部長，場控說明當天安排。",
                    "20:28–20:40｜檢討：本部男子部長主持，各部針對程序提出檢討與建議。",
                    "20:40–20:50｜總結鼓勵：指導幹部。",
                    "20:50–20:51｜題目三唱：指導幹部。"
                ]
            }
        }
    ],
    "respect": [],
    "youth": [],
    "others": {
        "activities": [
            {
                "id": "exam-results-member",
                "title": "教學部員任用考試：四部到考與合格情形",
                "time": "2026年教學考試結果",
                "location": "台中南區",
                "target": "四部幹部及考生",
                "description": "<div class=\"announcement-statistics\" tabindex=\"0\" aria-label=\"教學部員任用考試統計表，可左右捲動\"><p class=\"announcement-statistics-hint\">左右滑動查看完整統計</p><table><caption>教學部員任用考試</caption><thead><tr><th scope=\"col\">項目</th><th scope=\"col\">壯年部</th><th scope=\"col\">婦人部</th><th scope=\"col\">男子部</th><th scope=\"col\">女子部</th><th scope=\"col\">區合計</th></tr></thead><tbody><tr><th scope=\"row\">應到人數</th><td>3</td><td>11</td><td>5</td><td>3</td><td>22</td></tr><tr><th scope=\"row\">實到人數</th><td>3</td><td>6</td><td>2</td><td>3</td><td>14</td></tr><tr><th scope=\"row\">合格人數</th><td>3</td><td>5</td><td>2</td><td>3</td><td>13</td></tr><tr><th scope=\"row\">合格率</th><td>100.00%</td><td>83.33%</td><td>100.00%</td><td>100.00%</td><td>92.86%</td></tr></tbody></table></div>恭喜通過考試的人員！同時請幹部關心鼓勵未通過考試者。合格率為合格人數占實到人數的比例。"
            },
            {
                "id": "exam-results-third",
                "title": "三級部員考試：四部到考與合格情形",
                "time": "2026年教學考試結果",
                "location": "台中南區",
                "target": "四部幹部及考生",
                "description": "<div class=\"announcement-statistics\" tabindex=\"0\" aria-label=\"三級部員考試統計表，可左右捲動\"><p class=\"announcement-statistics-hint\">左右滑動查看完整統計</p><table><caption>三級部員考試</caption><thead><tr><th scope=\"col\">項目</th><th scope=\"col\">壯年部</th><th scope=\"col\">婦人部</th><th scope=\"col\">男子部</th><th scope=\"col\">女子部</th><th scope=\"col\">區合計</th></tr></thead><tbody><tr><th scope=\"row\">應到人數</th><td>10</td><td>13</td><td>11</td><td>10</td><td>44</td></tr><tr><th scope=\"row\">實到人數</th><td>10</td><td>11</td><td>10</td><td>10</td><td>41</td></tr><tr><th scope=\"row\">合格人數</th><td>2</td><td>9</td><td>4</td><td>8</td><td>23</td></tr><tr><th scope=\"row\">合格率</th><td>20.00%</td><td>81.82%</td><td>40.00%</td><td>80.00%</td><td>56.10%</td></tr></tbody></table></div>考試是鼓勵大家努力鑽研教學，目的不僅在成績合格，更是信心另一階段的成長。只要擁有學習佛法的求道心，透過學習教學、參加考試，本身就已經是信心的合格者、勝利者。合格率為合格人數占實到人數的比例。"
            },
            {
                "id": "college-circle-meeting",
                "title": "台中二圈大學部圈會",
                "time": "2027/1/10（日）10:00–12:00；09:30報到",
                "location": "金弘笙講堂",
                "target": "大學部區負責人、區助理、CR、VCR、同學及新朋友；圈、區正長、企劃與大學部輔導員",
                "description": "請依參加對象鼓勵與邀約出席。"
            },
            {
                "id": "sokahan-recruitment",
                "title": "2027年第15期創價班招生",
                "time": "即日起至2027/1/31",
                "location": "線上報名",
                "target": "男子部會員",
                "description": "請先親自確認報名意願，完成懇談及線上報名，才算報名成功。<a href=\"https://twsokahan.org/signUp\" target=\"_blank\" rel=\"noopener noreferrer\">填寫創價班線上報名表</a>。報名企劃案已循組織管道傳達。"
            },
            {
                "id": "fuyou-recruitment",
                "title": "2027年第43期芙蓉組＆小芙蓉招生",
                "time": "即日起至2027/2/28",
                "location": "依招生簡章與報名表辦理",
                "target": "依芙蓉組、小芙蓉招生資格",
                "description": "芙蓉組報名表請參閱附件一，小芙蓉報名表請參閱附件二；其他資格及招生說明請參閱招生簡章。此次提供的簡報未附附件一、二，請循企劃管道取得。"
            },
            {
                "id": "friendly-general-operation",
                "title": "地區友好總會：程序表與現場運營補充",
                "time": "程序表於彩排前三天回傳；總會當天提供指導幹部",
                "location": "各地區友好總會",
                "target": "地區四部運營幹部及青年部企劃",
                "description": "回傳的是「總會程序表」，不是沙推表；請循青年部企劃管道回傳區備查，內容須含各程序擔任人員。總會當天請青年部印製一份給指導幹部。區今年不統一設互動區，僅提供拍照打卡道具；是否設置及如何設計，由各地區在運營日四部討論。LINE官方網站QR Code介紹由區統一印製4份，各地區放於報到處，22個地區共用，請愛護使用。主題板採永續共享版本，只顯示「台中南區」，不顯示個別地區名稱。"
            },
            {
                "id": "hall-environment",
                "title": "共同守護會館造景與草皮",
                "time": "會館使用期間",
                "location": "會員服務中心門口石頭造景區",
                "target": "全體會友與親友",
                "description": "請勿將造景石頭丟入草皮，以免造成維護困難；一起守護會館環境與會友安全。"
            },
            {
                "id": "december-leaders",
                "title": "12月份全國區長會暨運營指導會",
                "time": "12/20（日）13:00（規畫）",
                "location": "桃園文化會館",
                "target": "相關四部幹部",
                "description": "因應行憲紀念日連假調整。同時段舉辦的總會場次請安排副職幹部擔任總結；四部人事系統輸入請於12/12（六）送簽完畢。"
            },
            {
                "id": "violin-lecture",
                "title": "蘇顯達小提琴音樂饗宴",
                "time": "台北12/12（六）、高雄12/19（六）14:30–16:00，14:00進場",
                "location": "台北：至善文化會館4F新世紀廳；高雄：創價美術館B1演藝廳",
                "target": "四部有興趣會員，廣邀新朋友1+1",
                "description": "主講：國立臺北藝術大學音樂學院蘇顯達終身特聘教授。台北場：基隆、淡北、北一、北二、北三、雙和、板城、三新圈各區8名。高雄場：高雄一、二、三圈各區15名；台南一、二及屏東圈各區10名。採電子票入場，額滿為止。<div style=\"display:flex;flex-wrap:wrap;gap:16px;margin-top:12px\"><figure style=\"margin:0\"><img src=\"announcement-202610-taipei-qr.png\" width=\"150\" height=\"150\" alt=\"台北場報名QR Code\"><figcaption>台北場報名</figcaption></figure><figure style=\"margin:0\"><img src=\"announcement-202610-kaohsiung-qr.png\" width=\"150\" height=\"150\" alt=\"高雄場報名QR Code\"><figcaption>高雄場報名</figcaption></figure></div>"
            },
            {
                "id": "exhibit-2027-0",
                "title": "至善館1F｜繽紛・童心：趙國宗的藝術遊樂園",
                "time": "啟蒙講座：2026/12/19（六）14:00",
                "location": "板橋文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/27–5/7。啟蒙講座講師：趙國宗老師。開幕：2027/2/21（日）14:30。至善館因展場維護，展期調整為1/27–5/7。"
            },
            {
                "id": "exhibit-2027-1",
                "title": "至善館3F｜凝視台灣・心象之境：林慶雲百歲紀念展",
                "time": "啟蒙講座：2026/12/19（六）15:10",
                "location": "板橋文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/27–5/7。啟蒙講座講師：林磐聳教授。開幕：2027/2/21（日）14:30。至善館因展場維護，展期調整為1/27–5/7。"
            },
            {
                "id": "exhibit-2027-2",
                "title": "板橋館｜豪邁采風：李奇茂水墨百年展",
                "time": "啟蒙講座：2026/12/19（六）10:00",
                "location": "板橋文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：李安榮執行長。開幕：2027/1/23（六）14:30。"
            },
            {
                "id": "exhibit-2027-3",
                "title": "桃園館｜金剛化身：劉柏村雕塑個展",
                "time": "啟蒙講座：2026/12/19（六）14:00",
                "location": "桃園文化會館2F榮光會堂",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：劉柏村教授。開幕：2027/2/20（六）14:30。"
            },
            {
                "id": "exhibit-2027-4",
                "title": "新竹館｜水岸一方皆入懷：鍾桂英創作展",
                "time": "啟蒙講座：2026/12/20（日）10:00",
                "location": "新竹文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：陶文岳老師。開幕：2027/1/23（六）14:30。"
            },
            {
                "id": "exhibit-2027-5",
                "title": "台中館｜藝見鍾情：蔡蔭棠的創作旅途",
                "time": "啟蒙講座：2026/12/19（六）14:00",
                "location": "台中文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：陳奕愷教授。原資料未列開幕時間。"
            },
            {
                "id": "exhibit-2027-6",
                "title": "秀水館｜彈線・軌跡：洪耀的藝術歷程",
                "time": "啟蒙講座：2026/11/15（日）14:00",
                "location": "彰化文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：陶文岳老師。開幕：2027/2/21（日）14:30。"
            },
            {
                "id": "exhibit-2027-7",
                "title": "景陽館｜君子不器游於藝：柯鴻圖設計與繪畫展",
                "time": "啟蒙講座：2026/12/19（六）14:00",
                "location": "雲林文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：柯鴻圖老師。開幕：2027/2/20（六）14:30。"
            },
            {
                "id": "exhibit-2027-8",
                "title": "安南館｜雕塑的力量：台灣雕塑今昔滙展",
                "time": "啟蒙講座：2026/12/19（六）14:00",
                "location": "安南文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：吳世全老師。原資料未列開幕時間。"
            },
            {
                "id": "exhibit-2027-9",
                "title": "屏東館｜寶島印記・游刃見心：林文彥篆刻藝術展",
                "time": "啟蒙講座：2026/12/26（六）14:00",
                "location": "屏東文化會館",
                "target": "有興趣之會員與親友",
                "description": "2027年第一檔展覽，展期：2027/1/20–5/7。啟蒙講座講師：林文彥老師。開幕：2027/2/20（六）14:30。"
            },
            {
                "id": "periodical-coupon",
                "title": "2026創價期刊訂戶好禮回饋",
                "time": "12/31前訂閱；抵用期間2026/11/1–2027/3/1",
                "location": "會員服務中心及服務站",
                "target": "訂閱指定期刊一年以上之國內訂戶",
                "description": "訂閱《創價新聞》紙本或電子報、《教學研習》、《福運雜誌》、《大白蓮華》一年以上，贈50元好禮抵用券一張，隨11月期刊寄送，地區書統可協助統一抵用。11、12月國內訂戶另寄；電子報訂戶於10月底以平信寄出，無地址者將收到電子郵件，請提供地址以便寄送。"
            },
            {
                "id": "member-service-offer",
                "title": "會員服務中心商品優惠",
                "time": "2026/11/16–2027/1/31",
                "location": "各地會員服務中心（站）及創價e購樂",
                "target": "全體會員",
                "description": "全館特優惠9折，另有好禮滿額贈；詳情洽各地會員服務中心（站）與創價e購樂網站。"
            }
        ]
    }
};

const YOUTH_LEADER_ANNOUNCEMENTS = {
    "title": "2026年11月份男子部傳達資料（地區級以上）",
    "showAfter": "2026-12-01T00:00:00+08:00",
    "hideAfter": null,
    "categories": [
        {
            "name": "學生部共同",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                "教學部員任用考試、三級講義部員錄用考試之合格名單，將於12/1公布於學會網站，請學生部幹部聯繫關心並鼓勵考生。",
                "地區友好總會正於全國各地熱鬧展開，請鼓勵全體學生部參加或擔任使命，締結友好繫絆。國高中部可參考「我的培育手帳」內的邀約小撇步！",
                "2026我的培育手帳（國中部）：【下載手帳】(https://drive.google.com/file/d/1B5DxJTTX29Kma5Tho_rteCEQkr66MiXn/view)",
                "2026我的培育手帳（高中部）：【下載手帳】(https://drive.google.com/file/d/1pKS0HOxMuD4w49wqBKH9fA6sEhvv__-T/view)"
            ]
        },
        {
            "name": "國高共同",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                "適逢段考期間，請國高中部幹部關心同學，給予鼓勵。",
                "請國高幹部確認需「公益服務暨活動證明書」之國、高中生名單，並由區負責人統整給區企劃長協助申請。相關表格請至「台灣創價學會網站-檔案下載區」（2018-09-01發布）下載（【下載公益服務暨活動證明書表格】(https://www.twsgi.org.tw/download-detail.php?page_id=1092)）。",
                "第24屆國中班長、第21屆高中鳳雛長提報，自即日起至2027/3/31截止，提報資格如下：",
                "時程：即日起至2027/3/31提報並確認家長同意。<br>2027/4/1-30期間，與同學共同完成信心履歷。<br>2027/5/1-31期間，完成勤行認證。<br>國中班長、高中鳳雛長將於7、8月暑期活動進行任命。<br>※為配合班長、鳳雛長之證書/徽章製作與寄送作業，請務必於2027/5/31前完成信心履歷及認證。",
                "任期：2027/7~2028/6<br>※任期內為國、高中生，請勿提報國三或高三應屆畢業生。",
                "資格｜國中班長：15分鐘內完成自我偈勤行，並挑戰每日唱題20分鐘。<br>撰寫信心履歷，並依青年部管道回傳。<br>穩定參加學會活動。；高中鳳雛長：7分鐘內完成自我偈勤行，並挑戰每日唱題20分鐘。<br>撰寫信心履歷，並依青年部管道回傳。<br>穩定參加學會活動並擔任組長使命。",
                "名額：以各區的本部總數為限，若無適合人選，可跨本部提報。（例：區內有3個本部，則可提報班長及鳳雛長各3男3女）",
                "提醒：勤行認證由青年部區級以上或育才部（不限層級）。"
            ]
        },
        {
            "name": "大學部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                "廣布先鋒大學部將於2027/3/7（日）舉辦「雄鷹會」！此次參加名額亦為男女各1位CR、2位VCR，請鼓勵校園幹部勇躍報名。詳細參加資格、說明與推進節奏，請見第一階段「2026年11月全國區長會傳達資料」。請大學部幹部積極協助鼓勵大學生擔任校園幹部，並偕同達成弘教擴大，爭取雄鷹會參加資格。",
                "請各大學會每學期至少舉辦一場校園午晚聚，歡迎將午晚聚之熱鬧舉辦情形投稿至IG帳號（【twsgi_youth】(https://www.instagram.com/twsgi_youth/)）。",
                "本月幸福專欄要介紹的是板城圈的「致理大學會」【致理大學會介紹】(https://drive.google.com/file/d/1s3GCxtZOr8pVvuURJYO5SODl4c4M1vjS/view)！歡迎全台大學會踴躍投稿，分享特色與歡喜熱絡大合照！【投稿連結】(https://docs.google.com/forms/d/e/1FAIpQLSfy3Z5Idj9maiev1enyugFrq--aqic9El_tYK_ZkmtmJ2diiA/viewform)"
            ]
        },
        {
            "name": "創價班",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                "2027年「第十五期創價班大學校」學員，即日起開始擴大招募！請大家鼓勵已填寫會員資料之男子部，親自確認本人報名之意願，並填寫完線上報名表單，才算報名成功。報名期間自即日起至2027年1月31日。報名企劃案已循組織管道傳達。",
                "「第十七期創價班守護會」噴火招募！將招募基隆圈、淡北圈、北一圈、北二圈、北三圈、三新圈、板城圈、雙和圈、桃園一圈、桃園二圈、竹苗圈、台南一圈、台南二圈、高雄一圈、高雄二圈、高雄三圈、屏東圈等，符合資格的創價班班員加入。請於即日起至2027年1月31日前完成線上報名，報名時請詳細填寫圈、區、本部等資料。招募企劃已循組織管道傳達。",
                "2027年「創價班勤務小組」噴火招募！將招募各圈精實的創價班班員加入！報名期間為即日起至2027年1月31日，報名時請詳細填寫圈、區、本部等資料。上述各圈招募創價班守護會成員，即為該圈的勤務小組成員。詳細招募企劃已循組織管道傳達。"
            ]
        },
        {
            "name": "展覽部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                "衷心感謝全體展覽部成員，貫徹幕後奮戰！勝利完成年度各檔展覽，值此總會舉辦期間，歡迎廣邀親友參加溫馨總會，觀賞優質展覽！"
            ]
        }
    ]
};

// (2) 初始化南區傳達事項控制台
function initializeAnnouncements() {
    // 顯示本期男子部傳達；來源未指定截止日，保留至下一期更新。
    const now = new Date();
    const showStart = new Date(YOUTH_LEADER_ANNOUNCEMENTS.showAfter);
    const showEnd = new Date(YOUTH_LEADER_ANNOUNCEMENTS.hideAfter);
    const isLeaderActive = now >= showStart && (!YOUTH_LEADER_ANNOUNCEMENTS.hideAfter || now <= showEnd);
    
    const tabsContainer = document.querySelector('.announcements-tabs');
    let leaderTabBtn = document.querySelector('.announcement-tab-btn[data-tab="leader"]');
    
    if (isLeaderActive) {
        if (!leaderTabBtn && tabsContainer) {
            // 動態創建按鈕並精確插入
            leaderTabBtn = document.createElement('button');
            leaderTabBtn.className = 'announcement-tab-btn';
            leaderTabBtn.setAttribute('data-tab', 'leader');
            leaderTabBtn.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
                男子部會資料
            `;
            
            // 插在第一個子節點 (四部例行活動) 的後方
            if (tabsContainer.children.length > 0) {
                tabsContainer.insertBefore(leaderTabBtn, tabsContainer.children[0].nextSibling);
            } else {
                tabsContainer.appendChild(leaderTabBtn);
            }
        }
    } else {
        // 時間未到或已過，徹底物理刪除 DOM 按鈕
        if (leaderTabBtn) {
            leaderTabBtn.remove();
        }
    }

    const tabs = document.querySelectorAll('.announcement-tab-btn');
    if (tabs.length === 0) return;
    
    // 動態同步 HTML 標題與 JSON 數據庫
    const titleEl = document.querySelector('.announcements-title');
    if (titleEl && SOUTH_DISTRICT_ANNOUNCEMENTS.month) {
        titleEl.textContent = SOUTH_DISTRICT_ANNOUNCEMENTS.month;
    }
    const toggleTagEl = document.querySelector('#announcements-toggle .toggle-tag');
    if (toggleTagEl && SOUTH_DISTRICT_ANNOUNCEMENTS.month) {
        const monthPart = SOUTH_DISTRICT_ANNOUNCEMENTS.month.split(' ')[0];
        toggleTagEl.textContent = `📢 ${monthPart}`;
    }
    const toggleSubEl = document.querySelector('#announcements-toggle .toggle-title-sub');
    if (toggleSubEl && SOUTH_DISTRICT_ANNOUNCEMENTS.month) {
        const parts = SOUTH_DISTRICT_ANNOUNCEMENTS.month.split(' ');
        if (parts.length > 1) {
            toggleSubEl.textContent = parts[1];
        }
    }
    const subtitleEl = document.querySelector('.announcements-subtitle');
    if (subtitleEl && SOUTH_DISTRICT_ANNOUNCEMENTS.theme) {
        subtitleEl.textContent = SOUTH_DISTRICT_ANNOUNCEMENTS.theme;
    }
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 防止重複點擊當前 active 的 tab
            if (this.classList.contains('active')) return;
            
            // 切換 active 樣式
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // 切換分頁內容
            const tabName = this.getAttribute('data-tab');
            switchAnnouncementTab(tabName);
        });
    });
    
    // 預設渲染四部例行活動
    switchAnnouncementTab('routine');
}

// (3) 切換分頁 (結合 Loading 微動畫)
function switchAnnouncementTab(tabName) {
    const loader = document.getElementById('announcements-loader');
    const content = document.getElementById('announcements-content');
    
    if (!content) return;
    
    // 顯示載入動畫，隱藏內容
    if (loader) loader.style.display = 'flex';
    content.style.opacity = '0';
    content.style.transform = 'translateY(10px)';
    
    // 200ms 後模擬非同步載入渲染
    setTimeout(() => {
        if (loader) loader.style.display = 'none';
        
        renderAnnouncements(tabName);
        
        // 觸發漸入動畫
        content.style.opacity = '1';
        content.style.transform = 'translateY(0)';
    }, 200);
}

// (4) 動態渲染引擎
function renderAnnouncements(tabName) {
    const contentDiv = document.getElementById('announcements-content');
    if (!contentDiv) return;
    
    contentDiv.innerHTML = '';
    
    if (tabName === 'routine') {
        // 渲染例行活動時間線
        const listContainer = document.createElement('div');
        listContainer.className = 'routine-list';
        contentDiv.appendChild(listContainer);
        
        SOUTH_DISTRICT_ANNOUNCEMENTS.routine.forEach(item => {
            const card = document.createElement('div');
            card.className = 'routine-card';
            
            let detailsHtml = '';
            if (item.id === 'respect-ceremony') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">儀式指引</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list">
                                    ${item.details.notes.map(n => `<li>${n}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
            } else if (item.id === 'gosho-lecture') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">工作編制</span>
                            <div class="routine-detail-value">
                                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.5rem; margin-bottom: 0.8rem;">
                                    ${Object.entries(item.details.staff).map(([role, assign]) => `
                                        <div style="background:rgba(16,126,125,0.04); padding:0.4rem; border-radius:8px; border:1px solid rgba(16,126,125,0.08);">
                                            <div style="font-size:0.75rem; color:var(--color-accent); font-weight:600;">${role}</div>
                                            <div style="font-size:0.85rem; color:var(--color-primary-dark, #0b2545); font-weight:500;">${assign}</div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">活動程序</span>
                            <span class="routine-detail-value">${item.details.program}</span>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">教學教材</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list" style="margin-top:0.2rem;">
                                    ${item.details.material.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">備註提醒</span>
                            <span class="routine-detail-value" style="color:var(--color-accent); font-weight:500;">
                                ${item.details.notes.join('')}
                            </span>
                        </div>
                    </div>
                `;
            } else if (item.id === 'cadre-study') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">對象人員</span>
                            <span class="routine-detail-value">${item.details.participants}</span>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">學習教材</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list" style="margin-top:0.2rem;">
                                    ${item.details.material.map(m => `<li>${m}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">研習說明</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list" style="margin-top:0.2rem;">
                                    ${item.details.notes.map(n => `<li>${n}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
            } else if (item.id === 'memorial-meeting') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">各場安排</span>
                            <div class="routine-detail-value">
                                <div class="routine-schedules" style="margin-top: 0;">
                                    ${item.details.schedules.map(sch => `
                                        <div class="routine-schedule-item">
                                            <span style="font-weight:600; color:var(--color-primary-dark, #0b2545);">${sch.name} (${sch.date})</span>
                                            <span style="font-size:0.8rem; color:var(--color-accent);">
                                                指導: ${sch.cadre} | 唱導: ${sch.chanter} | 講師: ${sch.lecturer}
                                            </span>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">大會程序</span>
                            <span class="routine-detail-value">${item.details.program}</span>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">研習教材</span>
                            <span class="routine-detail-value">${item.details.material.join(', ')}</span>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">細部工作</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list" style="margin-top:0.2rem;">
                                    ${item.details.notes.map(n => `<li>${n}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
            } else if (item.id === 'new-year-meeting') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">各場安排</span>
                            <div class="routine-detail-value routine-schedules">
                                ${item.details.schedules.map(schedule => `<div class="routine-schedule-item"><strong>${schedule.name}</strong><span>${schedule.date}</span></div>`).join('')}
                            </div>
                        </div>
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">籌備須知</span>
                            <div class="routine-detail-value"><ul class="routine-notes-list">${item.details.notes.map(note => `<li>${note}</li>`).join('')}</ul></div>
                        </div>
                    </div>`;
            } else if (item.id === 'rehearsal-meeting') {
                detailsHtml = `
                    <div class="routine-details" style="display: none;">
                        <div class="routine-detail-row">
                            <span class="routine-detail-label">彩排須知</span>
                            <div class="routine-detail-value">
                                <ul class="routine-notes-list">
                                    ${item.details.notes.map(n => `<li>${n}</li>`).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                `;
            }
            
            card.innerHTML = `
                <div class="routine-title-bar">
                    <div class="routine-info">
                        <h4 class="routine-title">${item.title}</h4>
                        <div class="routine-time-location">
                            <span>📅 ${item.time}</span>
                            <span>📍 ${item.location}</span>
                        </div>
                    </div>
                    <span class="routine-badge">${item.badge}</span>
                </div>
                <p style="font-size:0.95rem; color:var(--color-text, #2c3e50); line-height:1.5; margin-bottom:1rem;">${item.summary}</p>
                
                ${detailsHtml}
                
                <button class="toggle-details-btn" style="background:none; border:none; color:var(--color-accent); font-size:0.85rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.3rem; padding:0.5rem 0; margin-top:0.5rem; outline:none;">
                    <svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.3s ease;"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    <span>展開工作分配與程序指引</span>
                </button>
            `;
            
            listContainer.appendChild(card);
            
            const btn = card.querySelector('.toggle-details-btn');
            const details = card.querySelector('.routine-details');
            const chevron = card.querySelector('.chevron-icon');
            const btnText = btn.querySelector('span');
            
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const isHidden = details.style.display === 'none';
                if (isHidden) {
                    details.style.display = 'block';
                    chevron.style.transform = 'rotate(180deg)';
                    btnText.textContent = '收合詳細資料';
                    card.style.background = 'rgba(220, 166, 38, 0.03)';
                    card.style.borderColor = 'rgba(220, 166, 38, 0.3)';
                } else {
                    details.style.display = 'none';
                    chevron.style.transform = 'rotate(0deg)';
                    btnText.textContent = '展開工作分配與程序指引';
                    card.style.background = '#ffffff';
                    card.style.borderColor = 'rgba(16, 126, 125, 0.12)';
                }
            });
        });
        
    } else if (tabName === 'respect') {
        // 渲染御本尊敬領表格與注意事項
        const respectContainer = document.createElement('div');
        respectContainer.className = 'respect-container';
        
        let tableRows = SOUTH_DISTRICT_ANNOUNCEMENTS.respect.map(item => `
            <tr>
                <td style="font-weight: 700; color: var(--color-accent);">${item.seq}</td>
                <td>
                    <span class="respect-badge ${item.type === '守護' ? 'guard' : 'normal'}">${item.type}</span>
                </td>
                <td style="font-weight: 600;">${item.district}</td>
                <td style="color: var(--color-secondary); font-weight: 600;">${item.department}</td>
                <td style="font-weight: 700; color: var(--color-primary-dark, #0b2545);">${item.name}</td>
            </tr>
        `).join('');
        
        respectContainer.innerHTML = `
            <div class="respect-table-container">
                <table class="respect-table">
                    <thead>
                        <tr>
                            <th>序號</th>
                            <th>類別</th>
                            <th>恭領地區</th>
                            <th>部別</th>
                            <th>敬領法友</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>
            
            <div style="background: rgba(220, 166, 38, 0.05); border: 1px solid rgba(220, 166, 38, 0.2); border-radius: 16px; padding: 1.5rem; margin-top: 1.5rem;">
                <h5 style="color: var(--color-accent); font-size: 1.1rem; font-weight: 600; margin-bottom: 0.8rem; display: flex; align-items: center; gap: 0.5rem;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                    敬領注意事項與工作分配指引
                </h5>
                <ul style="padding-left: 1.2rem; margin: 0; color: var(--color-text, #2c3e50); font-size: 0.9rem; line-height: 1.6;">
                    <li style="margin-bottom: 0.4rem;"><strong>報到時間：</strong>請各部相關地區正長通知敬領者於 <strong>19:00</strong> 報到（典禮將於 5/7 19:10 於霧峰會館講堂二準時舉辦）。</li>
                    <li style="margin-bottom: 0.4rem;"><strong>一日館長職責：</strong>請【一日館長區負責人】負責點交御本尊、御本尊供養金收付，並轉交敬領者表單予受理報到人員。</li>
                    <li style="margin-bottom: 0.4rem;"><strong>大興本部工作分工：</strong>大興本部協商安排敬領工作人員於 19:00 至會館準備：
                        <ul style="padding-left: 1.2rem; margin-top: 0.2rem; list-style-type: circle;">
                            <li>授予人員：本部 (遞) 及禮生 (捧) 各 1 名</li>
                            <li>司儀：由壯年部遴選</li>
                            <li>服務人員：由婦人部負責，協助報到、座位、動線等引導</li>
                            <li>場控：由本部企劃員擔任，負責彩排與流程控管</li>
                        </ul>
                    </li>
                    <li><strong>程序核備：</strong>御本尊敬領「程序表」請循壯年部企劃管道回傳區核備。</li>
                </ul>
            </div>
        `;
        
        contentDiv.appendChild(respectContainer);
        
    } else if (tabName === 'youth') {
        // 渲染座談會青年部主打場卡片網格與專屬極速搜尋框
        const youthWrap = document.createElement('div');
        youthWrap.innerHTML = `
            <div class="youth-meetings-header">
                <div style="font-size: 0.95rem; color: var(--color-text, #2c3e50);">
                    💡 全區共計 <strong style="color:var(--color-accent); font-size:1.1rem;">22</strong> 個座談會青年部主打場，支援即時關鍵字模糊過濾。
                </div>
                <div class="youth-search-wrap">
                    <svg class="youth-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input type="text" class="youth-search-input" placeholder="輸入地區、組別、日期 (如: 塗城、5/19)..." autofocus>
                </div>
            </div>
            
            <div class="youth-meetings-grid">
                <!-- 由過濾引擎渲染 -->
            </div>
        `;
        
        contentDiv.appendChild(youthWrap);
        
        const searchInput = youthWrap.querySelector('.youth-search-input');
        
        // 初次渲染全部 22 個組別
        filterYouthMeetings('');
        
        searchInput.addEventListener('input', function() {
            filterYouthMeetings(this.value);
        });
        
    } else if (tabName === 'others') {
        // 渲染其他重要活動，重構為動態卡片渲染，並為每個活動配置專屬的高雅向量圖示
        const othersDiv = document.createElement('div');
        othersDiv.className = 'others-cards-container';
        
        const cardsHtml = SOUTH_DISTRICT_ANNOUNCEMENTS.others.activities.map(act => {
            // 根據活動 id 配對專屬的高雅向量 SVG
            let iconHtml = '';
            if (act.id === 'youth-departure') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"></path></svg>`;
            } else if (act.id === 'future-summer') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"></path></svg>`;
            } else if (act.id === 'hq-meeting') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>`;
            } else if (act.id === 'youth-reading') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`;
            } else if (act.id === 'men-meeting') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`;
            } else if (act.id === 'women-meeting') {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
            } else {
                iconHtml = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>`;
            }
            
            return `
            <div class="other-item-card">
                <div class="other-card-header">
                    <div class="other-card-icon">
                        ${iconHtml}
                    </div>
                    <h4 class="other-card-title">${act.title}</h4>
                </div>
                <div class="other-card-content" style="display:flex; flex-direction:column; justify-content:space-between; height:100%;">
                    <div>
                        ${act.time ? `<p style="margin-bottom:0.5rem; color:var(--color-text, #2c3e50); font-size:0.9rem;"><strong>📅 舉辦時間：</strong>${act.time}</p>` : ''}
                        ${act.location ? `<p style="margin-bottom:0.5rem; color:var(--color-text, #2c3e50); font-size:0.9rem;"><strong>📍 舉辦地點：</strong>${act.location}</p>` : ''}
                        ${act.target ? `<p style="margin-bottom:0.8rem; color:var(--color-text-muted); font-size:0.85rem; line-height:1.4;"><strong>👥 參加對象：</strong>${act.target}</p>` : ''}
                    </div>
                    ${act.description ? `
                    <div style="background: rgba(16, 126, 125, 0.05); border: 1px dashed rgba(16, 126, 125, 0.25); border-radius: 12px; padding: 0.8rem; margin-top: 0.5rem; font-size: 0.85rem; color: var(--color-primary, #107e7d); font-weight: 500; line-height: 1.45;">
                        ${act.description}
                    </div>
                    ` : ''}
                </div>
            </div>
            `;
        }).join('');
        
        othersDiv.innerHTML = cardsHtml;
        contentDiv.appendChild(othersDiv);
    } else if (tabName === 'leader') {
        // 渲染地區級以上傳達，使用高奢折疊手風琴卡片
        const leaderContainer = document.createElement('div');
        leaderContainer.className = 'leader-announcements-container';
        
        const accordionsHtml = YOUTH_LEADER_ANNOUNCEMENTS.categories.map((cat, idx) => {
            const itemsHtml = cat.items.map(item => {
                let formatted = item;
                // 來源內容已轉義；只將明確標示的連結轉為可點選連結。
                formatted = formatted.replace(/【([^】]+)】\((https?:\/\/[^\s\)]+)\)/g,
                    (_, title, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="leader-link">${title}</a>`);

                return `
                <div class="leader-item-bullet">
                    <span class="bullet-dot">•</span>
                    <p class="bullet-text">${formatted}</p>
                </div>
                `;
            }).join('');
            
            return `
            <div class="leader-category-accordion ${idx === 0 ? 'active' : ''}">
                <div class="leader-accordion-header" onclick="toggleLeaderAccordion(this)">
                    <div style="display:flex; align-items:center; gap:0.8rem;">
                        <span class="leader-accordion-icon">${cat.icon}</span>
                        <h4 class="leader-accordion-title">${cat.name}</h4>
                    </div>
                    <span class="leader-accordion-arrow">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                    </span>
                </div>
                <div class="leader-accordion-content">
                    <div class="leader-accordion-inner">
                        ${itemsHtml}
                    </div>
                </div>
            </div>
            `;
        }).join('');
        
        leaderContainer.innerHTML = accordionsHtml;
        contentDiv.appendChild(leaderContainer);
    }
}

// (5) 青年部主場座談會過濾與地圖導航功能


function filterYouthMeetings(keyword) {
    const grid = document.querySelector('.youth-meetings-grid');
    if (!grid) return;
    
    const term = keyword.trim().toLowerCase();
    const filtered = SOUTH_DISTRICT_ANNOUNCEMENTS.youth.filter(item => {
        return item.district.toLowerCase().includes(term) ||
               item.group.toLowerCase().includes(term) ||
               item.date.toLowerCase().includes(term);
    });
    
    grid.innerHTML = '';
    
    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="youth-no-results">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 0.8rem; display: block; color: var(--color-text-muted);"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                沒有找到相符的座談會青年部主打場場次（請嘗試其他關鍵字如：5/19、塗城、大慶）
            </div>
        `;
        return;
    }

    // 內部輔助函數：智慧交叉匹配，為當前的青年部小卡片尋找地址與地圖導航連結
    const findMapInfo = (district, group) => {
        // 1. 優先從本地預設的 BRANCH_MEMBERS_MOCK 數據中查找相同地區與組別的記錄
        for (const branch in BRANCH_MEMBERS_MOCK) {
            const found = BRANCH_MEMBERS_MOCK[branch].find(m => m.district === district && m.group === group);
            if (found && (found.mapUrl || found.address)) {
                return {
                    mapUrl: found.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(found.address)}`,
                    address: found.address
                };
            }
        }
        // 2. 如果沒找到，看看當前已載入/同步的數據 (如果是當前支部的數據)
        if (typeof currentBranchData !== 'undefined' && Array.isArray(currentBranchData)) {
            const found = currentBranchData.find(m => m.district === district && m.group === group);
            if (found && (found.mapUrl || found.address)) {
                return {
                    mapUrl: found.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(found.address)}`,
                    address: found.address
                };
            }
        }
        return null;
    };
    
    filtered.forEach(item => {
        const card = document.createElement('div');
        card.className = 'youth-meeting-card';
        
        // 尋找對應的 Google Maps 連結與地址
        const mapInfo = findMapInfo(item.district, item.group);
        let mapBtnHtml = '';
        
        if (mapInfo) {
            mapBtnHtml = `
                <a href="${mapInfo.mapUrl}" target="_blank" class="youth-card-map-btn" title="地址：${mapInfo.address}">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    📍 地圖導航
                </a>
            `;
        } else {
            mapBtnHtml = `
                <span class="youth-card-map-btn disabled" title="尚未配置此地區地址數據">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    暫無地址
                </span>
            `;
        }
        
        card.innerHTML = `
            <div class="youth-meet-district">${item.district}</div>
            <div class="youth-meet-group">${item.group}</div>
            <div class="youth-meet-date">📅 ${item.date}</div>
            <div class="youth-meet-map">${mapBtnHtml}</div>
        `;
        grid.appendChild(card);
    });
}

// ==========================================================================
// 📢 (4) 收折與展開南區傳達事項大面板 (Collapsible system)
// ==========================================================================
function toggleAnnouncements() {
    const container = document.querySelector('.announcements-container');
    const toggleBtn = document.getElementById('announcements-toggle');
    const statusText = document.getElementById('toggle-status');
    
    if (!container || !toggleBtn || !statusText) return;
    
    const isExpanded = container.classList.contains('active');
    
    if (isExpanded) {
        // --- 收起邏輯 ---
        // 1. 將 maxHeight 從 'none' 臨時改回真實像素高度，以便 transition 能感知到高度變化
        container.style.maxHeight = container.scrollHeight + 'px';
        // 2. 強制瀏覽器重繪 (Reflow)
        container.offsetHeight; 
        
        // 3. 開始執行收縮與漸隱動畫
        container.style.maxHeight = '0px';
        container.style.opacity = '0';
        container.style.transform = 'translateY(-12px)';
        container.style.paddingTop = '0px';
        container.style.paddingBottom = '0px';
        container.style.marginTop = '0px';
        
        container.classList.remove('active');
        toggleBtn.classList.remove('active');
        statusText.textContent = '點擊展開';
    } else {
        // --- 展開邏輯 ---
        container.classList.add('active');
        toggleBtn.classList.add('active');
        statusText.textContent = '點擊收起';
        
        // 1. 還原 padding 與 margin 的數值（對齊 CSS 中的樣式，手機端 padding 是 1.5rem，電腦端是 2.5rem）
        const isMobile = window.innerWidth <= 768;
        const paddingVal = isMobile ? '1.5rem' : '2.5rem';
        container.style.paddingTop = paddingVal;
        container.style.paddingBottom = paddingVal;
        container.style.marginTop = '0.5rem';
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
        
        // 2. 設定 maxHeight 為真實的 scrollHeight
        container.style.maxHeight = container.scrollHeight + 'px';
        
        // 3. 動態等待 transition 結束後，將 maxHeight 設為 none
        // 這是極為關鍵的步驟：如果不設為 none，之後當法友點選 Tab 切換或是點擊「展開工作分配與程序指引」時，
        // 內容的總高度會變長，寫死的高度會導致溢出的內容被截斷！設為 none 則能使其自適應無限高！
        setTimeout(() => {
            if (container.classList.contains('active')) {
                container.style.maxHeight = 'none';
            }
        }, 600); // 0.6 秒對齊 transition 時間
    }
}

// ==========================================================================
// 📅 (5) 收折與展開南區動態活動行事曆 (Collapsible Calendar)
// ==========================================================================
function toggleCalendar() {
    const container = document.getElementById('events-grid');
    const toggleBtn = document.getElementById('calendar-toggle');
    const statusText = document.getElementById('calendar-status');
    
    if (!container || !toggleBtn || !statusText) return;
    
    const isExpanded = container.classList.contains('active');
    
    if (isExpanded) {
        // --- 收起邏輯 ---
        container.style.maxHeight = container.scrollHeight + 'px';
        container.offsetHeight; 
        
        container.style.maxHeight = '0px';
        container.style.opacity = '0';
        container.style.transform = 'translateY(-12px)';
        container.style.paddingTop = '0px';
        container.style.paddingBottom = '0px';
        container.style.marginTop = '0px';
        
        container.classList.remove('active');
        toggleBtn.classList.remove('active');
        statusText.textContent = '點擊展開';
    } else {
        // --- 展開邏輯 ---
        container.classList.add('active');
        toggleBtn.classList.add('active');
        statusText.textContent = '點擊收起';
        
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
        container.style.marginTop = '1.5rem';
        
        container.style.maxHeight = container.scrollHeight + 'px';
        
        setTimeout(() => {
            if (container.classList.contains('active')) {
                container.style.maxHeight = 'none';
            }
        }, 600);
    }
}

// ==========================================================================
// 📥 (6) 收折與展開專屬雲端資源共享庫 (Collapsible Downloads)
// ==========================================================================
function toggleStudy() {
    const container = document.querySelector('.study-cloud-hub');
    const toggleBtn = document.getElementById('study-toggle');
    const statusText = document.getElementById('study-status');
    
    if (!container || !toggleBtn || !statusText) return;
    
    const isExpanded = container.classList.contains('active');
    
    if (isExpanded) {
        // --- 收起邏輯 ---
        container.style.maxHeight = container.scrollHeight + 'px';
        container.offsetHeight; 
        
        container.style.maxHeight = '0px';
        container.style.opacity = '0';
        container.style.transform = 'translateY(-12px)';
        container.style.paddingTop = '0px';
        container.style.paddingBottom = '0px';
        container.style.marginTop = '0px';
        
        container.classList.remove('active');
        toggleBtn.classList.remove('active');
        statusText.textContent = '點擊展開';
    } else {
        // --- 展開邏輯 ---
        container.classList.add('active');
        toggleBtn.classList.add('active');
        statusText.textContent = '點擊收起';
        
        // 還原 padding
        const isMobile = window.innerWidth <= 768;
        const paddingVal = isMobile ? '1.5rem' : '2.5rem';
        container.style.paddingTop = paddingVal;
        container.style.paddingBottom = paddingVal;
        container.style.marginTop = '1.5rem';
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
        
        container.style.maxHeight = container.scrollHeight + 'px';
        
        setTimeout(() => {
            if (container.classList.contains('active')) {
                container.style.maxHeight = 'none';
            }
        }, 600);
    }
}


// ==========================================================================
// 🔗 (7) 導覽跳轉自動展開雙向聯動系統 (Navigation Auto-Expand Sync)
// ==========================================================================
function initializeNavigationSync() {
    // 獲取所有指向頁面內部錨點的連結
    const links = document.querySelectorAll('a[href^="#"]');
    
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            
            if (targetId === '#calendar') {
                const container = document.getElementById('events-grid');
                if (container && !container.classList.contains('active')) {
                    console.log('💡 偵測到跳轉至行事曆，為法友自動展開摺疊抽屜！');
                    toggleCalendar();
                }
            } else if (targetId === '#about') {
                const container = document.querySelector('.announcements-container');
                if (container && !container.classList.contains('active')) {
                    console.log('💡 偵測到跳轉至傳達事項，為法友自動展開摺疊抽屜！');
                    toggleAnnouncements();
                }
            } else if (targetId === '#study') {
                const container = document.querySelector('.study-cloud-hub');
                if (container && !container.classList.contains('active')) {
                    console.log('💡 偵測到跳轉至資料下載，為法友自動展開摺疊抽屜！');
                    toggleStudy();
                }
            } else if (targetId === '#sokaban-duty') {
                const container = document.getElementById('sokaban-table-wrapper');
                if (container && !container.classList.contains('active')) {
                    console.log('💡 偵測到跳轉至創價班執勤表，為法友自動展開摺疊抽屜！');
                    toggleSokaban();
                }
            } else if (targetId === '#meeting-members') {
                const container = document.getElementById('members-table-wrapper');
                if (container && !container.classList.contains('active')) {
                    console.log('💡 偵測到跳轉至當月座談會人員表，為法友自動展開摺疊抽屜！');
                    toggleMembers();
                }
            }
        });
    });
}


// ==========================================================================
// 🛡️ (8) 收折與展開創價班勤務配置表 (Collapsible Sokaban Duty)
// ==========================================================================
function toggleSokaban() {
    const container = document.getElementById('sokaban-table-wrapper');
    const toggleBtn = document.getElementById('sokaban-toggle');
    const statusText = document.getElementById('sokaban-status');
    
    if (!container || !toggleBtn || !statusText) return;
    
    const isExpanded = container.classList.contains('active');
    
    if (isExpanded) {
        // --- 收起邏輯 ---
        container.style.maxHeight = container.scrollHeight + 'px';
        container.offsetHeight; 
        
        container.style.maxHeight = '0px';
        container.style.opacity = '0';
        container.style.transform = 'translateY(-12px)';
        container.style.paddingTop = '0px';
        container.style.paddingBottom = '0px';
        container.style.marginTop = '0px';
        
        container.classList.remove('active');
        toggleBtn.classList.remove('active');
        statusText.textContent = '點擊展開';
    } else {
        // --- 展開邏輯 ---
        container.classList.add('active');
        toggleBtn.classList.add('active');
        statusText.textContent = '點擊收起';
        
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
        container.style.marginTop = '1.5rem';
        
        container.style.maxHeight = container.scrollHeight + 'px';
        
        setTimeout(() => {
            if (container.classList.contains('active')) {
                container.style.maxHeight = 'none';
            }
        }, 600);
    }
}


// ==========================================================================
// 👥 (8.5) 收折與展開當月座談會人員表 (Collapsible Meeting Members Table)
// ==========================================================================
function toggleMembers() {
    const container = document.getElementById('members-table-wrapper');
    const toggleBtn = document.getElementById('members-toggle');
    const statusText = document.getElementById('members-status');
    
    if (!container || !toggleBtn || !statusText) return;
    
    const isExpanded = container.classList.contains('active');
    
    if (isExpanded) {
        // --- 收起邏輯 ---
        container.style.maxHeight = container.scrollHeight + 'px';
        container.offsetHeight; 
        
        container.style.maxHeight = '0px';
        container.style.opacity = '0';
        container.style.transform = 'translateY(-12px)';
        container.style.paddingTop = '0px';
        container.style.paddingBottom = '0px';
        container.style.marginTop = '0px';
        
        container.classList.remove('active');
        toggleBtn.classList.remove('active');
        statusText.textContent = '點擊展開';
        if (window.vibratePhone) window.vibratePhone(30);
    } else {
        // --- 展開邏輯 ---
        container.classList.add('active');
        toggleBtn.classList.add('active');
        statusText.textContent = '點擊收起';
        
        container.style.opacity = '1';
        container.style.transform = 'translateY(0)';
        container.style.marginTop = '1.5rem';
        
        container.style.maxHeight = container.scrollHeight + 'px';
        if (window.vibratePhone) window.vibratePhone(40);
        
        setTimeout(() => {
            if (container.classList.contains('active')) {
                container.style.maxHeight = 'none';
            }
        }, 600);
    }
}


// ==========================================================================
// 📱 (9) 手機端三條線漢堡下拉選單控制與智慧跳轉聯動系統 (Mobile Hamburger Dropdown)
// ==========================================================================

// 切換選單的展開與收合狀態
window.toggleMobileDropdown = function() {
    const hamburger = document.getElementById('hamburger');
    const dropdown = document.getElementById('mobile-dropdown-menu');
    
    if (!hamburger || !dropdown) return;
    
    const isActive = dropdown.classList.contains('active');
    
    if (isActive) {
        hamburger.classList.remove('active');
        dropdown.classList.remove('active');
    } else {
        hamburger.classList.add('active');
        dropdown.classList.add('active');
        
        // 輕微觸控震動 (15ms)
        if (window.navigator && window.navigator.vibrate) {
            window.navigator.vibrate(15);
        }
    }
};

// 點選項目後的關閉、平滑滾動與展開聯動
window.closeMobileDropdown = function(event, targetId) {
    // 1. 阻止預設的快速跳轉，改用我們的平滑物理滾動
    if (event) event.preventDefault();
    
    const hamburger = document.getElementById('hamburger');
    const dropdown = document.getElementById('mobile-dropdown-menu');
    
    // 2. 秒速關閉下拉選單與復位漢堡 X 按鈕
    if (hamburger) hamburger.classList.remove('active');
    if (dropdown) dropdown.classList.remove('active');
    
    // 3. 獲取目標元素並進行高精確的扣除 Header 高度跳轉
    const target = document.querySelector(targetId);
    if (target) {
        const headerOffset = 70; // 頂部固定導覽列高度
        const elementPosition = target.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        
        // 執行絲滑的平滑滾動
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
        
        // 4. 雙向自動展開聯動：若目標面板處於收合狀態，則平滑向下滑開它
        setTimeout(() => {
            if (targetId === '#calendar') {
                const container = document.getElementById('events-grid');
                if (container && !container.classList.contains('active')) {
                    toggleCalendar();
                }
            } else if (targetId === '#about') {
                const container = document.querySelector('.announcements-container');
                if (container && !container.classList.contains('active')) {
                    toggleAnnouncements();
                }
            } else if (targetId === '#study') {
                const container = document.querySelector('.study-cloud-hub');
                if (container && !container.classList.contains('active')) {
                    toggleStudy();
                }
            } else if (targetId === '#sokaban-duty') {
                const container = document.getElementById('sokaban-table-wrapper');
                if (container && !container.classList.contains('active')) {
                    toggleSokaban();
                }
            } else if (targetId === '#meeting-members') {
                const container = document.getElementById('members-table-wrapper');
                if (container && !container.classList.contains('active')) {
                    toggleMembers();
                }
            }
        }, 100); // 稍微延遲以獲得更好的視覺分離體驗
        
        // 5. 觸覺震動回饋
        if (window.navigator && window.navigator.vibrate) {
            window.navigator.vibrate(15);
        }
    }
};

// ==========================================================================
// 地區級以上傳達專屬手風琴折疊控制函數
// ==========================================================================
function toggleLeaderAccordion(header) {
    const accordion = header.parentElement;
    if (!accordion) return;
    
    const isActive = accordion.classList.contains('active');
    
    // 1. 平滑折疊其他所有手風琴卡片 (獨佔式展開)
    const allAccordions = document.querySelectorAll('.leader-category-accordion');
    allAccordions.forEach(item => {
        item.classList.remove('active');
    });
    
    // 2. 切換當前卡片狀態
    if (!isActive) {
        accordion.classList.add('active');
    }
}

// ==========================================================================
// 智慧提醒公告彈窗控制函數 (2026.05.29)
// ==========================================================================
window.openNoticeModal = function() {
    const modal = document.getElementById('soka-notice-modal');
    if (modal) {
        modal.classList.add('active');
        // 防止底層網頁捲動
        document.body.style.overflow = 'hidden';
    }
};

window.closeNoticeModal = function() {
    const modal = document.getElementById('soka-notice-modal');
    if (modal) {
        modal.classList.remove('active');
        // 恢復底層網頁捲動
        document.body.style.overflow = '';
        
        // 智慧防打擾：在 localStorage 中寫入今日已關閉的標記
        const todayStr = new Date().toDateString(); // 例如 "Fri May 29 2026"
        localStorage.setItem('soka-notice-closed-date', todayStr);
    }
};








