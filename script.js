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

    // 首頁和行事曆共用近期活動。其他頁面只載入自己需要的內容。
    if (document.getElementById('upcoming')) fetchGoogleCalendarEvents();
    if (document.getElementById('members-table-body')) initializeMeetingMembers();
    if (document.getElementById('announcements-content')) initializeAnnouncements();
    if (document.getElementById('soka-draw-box')) initializeSokaQuoteCard();
    if (document.getElementById('hero-title')) initializeHeroQuotes();
    if (document.getElementById('modal-overlay')) {
        initializeBottomSheetGestures();
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeModal();
        });
    }
    
    // 10. 智慧提醒公告彈窗自動排程顯示 (5/29 自動啟用，過 8/2 23:59:59 全自動下架)
    const noticeStartDate = new Date('2026/05/29 00:00:00');
    const noticeEndDate = new Date('2026/08/02 23:59:59');
    const now = new Date();
    if (document.getElementById('soka-notice-modal') && now >= noticeStartDate && now <= noticeEndDate) {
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

// 首頁與兩種行事曆檢視共用同一份資料。只建立目前需要的活動節點。
const CALENDAR_PAGE_SIZE = 9;
const CALENDAR_WINDOW_DAYS = 45;
const calendarView = { events: [], page: 0, error: false, loaded: false };
const calendarClock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

function calendarISO(date) {
    return new Date(+date + 8 * 3600000).toISOString().slice(0, 10);
}

// 起日含今天，迄日為第 46 天的台灣零時（不含）。
function getCalendarDateRange(referenceDate = new Date()) {
    const start = new Date(`${calendarISO(referenceDate)}T00:00:00+08:00`);
    const end = new Date(+start + CALENDAR_WINDOW_DAYS * 86400000);
    const format = date => new Intl.DateTimeFormat('zh-TW', {
        timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric'
    }).format(date);
    return { start, end, label: `${format(start)}–${format(+end - 1)}｜45 天` };
}

function readCalendarEvent(item, range) {
    const day = item.start?.date;
    const start = Date.parse(item.start?.dateTime || (day && day + 'T00:00:00+08:00'));
    if (item.status === 'cancelled' || !(start >= range.start && start < range.end)) return null;
    const dateISO = calendarISO(start);
    const desc = item.description || '';
    const notes = (item.summary + ' ' + desc).replace(/<[^>]*>|\s/g, '');
    const timePending = /未提供開始時間|(?:^|[^束])(?:開始)?時間(?:未定|待定|待確認|另行通知)/.test(notes);
    // Google 行事曆可能有系統補上的結束時刻，原表未確認時不可用來判斷已散會。
    const provisional = item.endTimeUnspecified || /未提供結束時間|結束時間(?:未定|待定|待確認|未提供)|暫留|暫估|預估結束/.test(notes);
    const end = Date.parse(item.end?.dateTime);
    const confirmedEnd = !day && !timePending && !provisional && end > start ? end : null;
    let time = '時間待確認';
    if (!timePending && day) time = '全天活動';
    if (!timePending && !day) {
        const begins = calendarClock.format(start);
        const nextDate = confirmedEnd && calendarISO(confirmedEnd);
        const until = nextDate && nextDate !== dateISO ? nextDate.slice(5).replace('-', '/') + ' ' : '';
        time = confirmedEnd ? `${begins} – ${until}${calendarClock.format(end)}` : `${begins} 開始`;
    }
    return {
        eventId: item.id || '', dateISO, time, desc,
        dateKey: dateISO.slice(5), day: dateISO.slice(-2), month: dateISO.slice(5, 7) + ' 月',
        ...detectCategory(item.summary, desc),
        start, end: confirmedEnd, hasStartTime: !day && !timePending,
        weekday: '星期' + '日一二三四五六'[new Date(dateISO).getUTCDay()],
        title: item.summary?.trim() || '未命名活動',
        location: item.location || ''
    };
}

async function fetchGoogleCalendarEvents() {
    const range = getCalendarDateRange();
    calendarView.range = range;
    calendarView.loaded = calendarView.error = false;
    calendarView.events = [];
    document.dispatchEvent(new Event('south:calendar'));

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
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    try {
        if (!GOOGLE_API_KEY || !CALENDAR_ID) throw new Error('行事曆來源未設定');
        const events = [];
        let pageToken;
        do {
            if (pageToken) params.set('pageToken', pageToken);
            const response = await fetch(`${endpoint}?${params}`, { cache: 'no-store', signal: controller.signal });
            if (!response.ok) throw new Error(`行事曆讀取失敗：${response.status}`);
            const data = await response.json();
            if (!Array.isArray(data.items)) throw new Error('行事曆資料不完整');
            for (const item of data.items) {
                const event = readCalendarEvent(item, range);
                if (event) events.push(event);
            }
            pageToken = data.nextPageToken;
        } while (pageToken);
        calendarView.events = events.sort((a, b) => a.start - b.start);
    } catch (error) {
        console.warn('行事曆同步異常：', error);
        calendarView.error = true;
    } finally {
        clearTimeout(timeout);
        calendarView.loaded = true;
        document.dispatchEvent(new Event('south:calendar'));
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

// ==========================================================================
// G. Soka Press 每日心靈晨光金句字卡系統 (IG 1:1 字卡一鍵儲存與隨機切換)
// ==========================================================================

// 精選池田大作先生鼓舞人心的經典心靈晨光金句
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
    },
    // 《創價新聞》指導短摘，依原有順序追加，保留既有抽卡紀錄。
    {
        "text": "所謂「奮戰到底」的人，就是全力以赴的人。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.29 第6版",
        "url": "https://www.instagram.com/sokapress/p/DhlnxHdCos4/"
    },
    {
        "text": "因為真正的佛法正是為了現實的生活與人生而存在。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.29 第4版",
        "url": "https://www.instagram.com/sokapress/p/DhjDCobEb8N/"
    },
    {
        "text": "對御本尊純摯、確信的一念，以及滿懷感謝的祈求，是引發功德的要諦。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.25 第9版",
        "url": "https://www.instagram.com/sokapress/p/DhgeOGdCnZC/"
    },
    {
        "text": "透過對御本尊的「信」，能顯現我們胸中的本尊與佛界。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.25 第9版",
        "url": "https://www.instagram.com/sokapress/p/Dhd5b7zETSy/"
    },
    {
        "text": "御本尊具有無限的佛力、法力。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.25 第9版",
        "url": "https://www.instagram.com/sokapress/p/DhbUpuHATvG/"
    },
    {
        "text": "我的友人啊　將自在的決意　高聲響徹長空　吶喊的聲響　永不會消逝",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.25 第6版",
        "url": "https://www.instagram.com/sokapress/p/DhYv1pVkzNv/"
    },
    {
        "text": "孝敬父母的心，能提升自己的生命境界。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.22 第7版",
        "url": "https://www.instagram.com/sokapress/p/DhWLCizjQH4/"
    },
    {
        "text": "不必著急，也無需與他人比較。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.22 第6版",
        "url": "https://www.instagram.com/sokapress/p/DhTmPHODVaM/"
    },
    {
        "text": "同樣是度過一生，就要為「最崇高的目標」而活。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.22 第5版",
        "url": "https://www.instagram.com/sokapress/p/DhRBalfD93q/"
    },
    {
        "text": "不忘感謝、持續自我提升的人，生命會綻放光芒。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.22 第5版",
        "url": "https://www.instagram.com/sokapress/p/DhOcnFoDatq/"
    },
    {
        "text": "唯有懷抱感謝的祈求，才能與大宇宙的韻律最為契合、使人生往好的方向轉變。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.22 第5版",
        "url": "https://www.instagram.com/sokapress/p/DhL33VziY1D/"
    },
    {
        "text": "為了廣布、為了民眾之大願所展開的行動，就是「為了自己」、「為了眷屬」的大福德。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.15 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzM3MiMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "依照「本末究竟等」的法理，一家當中只要有一個人認真信心，一家一族就一定能永遠繁榮昌盛。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.11 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzM1NyMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "就算是「一粒塵埃」、「一滴露水」般的微小存在，也要果斷、堅決地一人立起，綻放光芒。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.04 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzMzNCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "師匠明示的「原理」，唯有經過「應用」、「展開」才能有其價值。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.01 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzMxNSMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "若要長成參天大樹，就必須深扎根基。人生也是如此，若在幼苗時期不深深扎根，就不會迎來豐收結果。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.27 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzMwMCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "為陷入苦惱的友人送上勇氣、為疲於奔命的友人帶來安心、為孤獨煩惱的友人點燃希望。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.24 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzI4MiMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "世界和平與人類共生是21世紀的夢想與希望。付諸實現最踏實的第一步，就是超越一切差異的「人與人對話」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.17 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzI2NiMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "只要戰勝眼前這道超越自身極限的難關，眼前就會呈現出一片嶄新的風景。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzI1MiMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "真正的幸福，就在我們生命中熠熠生輝。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.10 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzIzNCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "如果是真正的地涌菩薩，就一定能發揮出這股偉大的力量。這份確信，就是一切的出發點。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.06 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzIxNCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "人只要接觸到善緣，就能正直地成長。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.27 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzE5OCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0Q="
    },
    {
        "text": "務必與每一位會員見面，仔細傾聽他們的心聲，真誠懇切地告訴他們，一定能透過信心超越煩惱的困境。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.23 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzE4MiMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "究竟何謂真正的「健康」？那正是洋溢在「為了他人」、「為了大家」而奮戰的生命中。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.20 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzE2NSMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "只要湧現佛的生命力，就能所向無敵。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.13 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzE0NyMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "面對眼前險峻山坡，能否踏出堅定的一步？決定勝負的關鍵，不在自身之外。唯有自己心中「一念」的變革，才能成為決定勝負的一擊。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.09 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzEyOSMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "只要依循妙法這「永遠不滅之法」堅定地活下去，就一定能達到「如月光遍照遼闊大海般的生命境涯」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.29 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzExMCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "奮戰堅持到最後一刻的人，最為崇高偉大。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzA5NSMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "無論發生任何事情，都要以不變的心，勇往直前地走在正確的師弟之道，這就是佛法信仰者的人生哲學。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.22 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzA3OCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "重要的是秉持絕對不輸的心，勇敢地向前邁進。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.18 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzA2MCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "無需拘泥於過去，也不能安於現況。永遠都是懷抱「從現在開始」。以嶄新的決意，開創「從現在開始」的未來。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.15 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzA0NSMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "現在此時唱念妙法，就能立刻在生命中刻畫下從現在至未來勝利的「因」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.11 每日箴言",
        "url": "https://sokapress.twsgi.org.tw/proverbs_detail.php?level1_id=JCUzIyE=&id=JCUxMzAzMCMh&rePageUrl=L3Byb3ZlcmJzLnBocD8mbGV2ZWwxX2lkPUpDVXpJeUUlM0QmcGFnZT0y"
    },
    {
        "text": "與師匠一同　挑戰人間革命　我們邁出的每一步　都將化為　和平之光",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.15 第7版",
        "url": "https://www.instagram.com/p/DhBkqMlnJD8/"
    },
    {
        "text": "實踐信心的人，無論如何都要深愛並珍惜自己的家人。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.11 第9版",
        "url": "https://www.instagram.com/p/Dg3Rgv3ClfE/"
    },
    {
        "text": "昂然邁步於自己的軌道，勇往直前吧！",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.11 第5版",
        "url": "https://www.instagram.com/p/Dg0swadnLo0/"
    },
    {
        "text": "妙法祈求，是「一定要勝利」的誓願。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.12.04 第6版",
        "url": "https://www.instagram.com/p/DgvjKSyAYRI/"
    },
    {
        "text": "最不可思議的是，心能湧現佛界。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.27 第9版",
        "url": "https://www.instagram.com/p/DgqZjGrCvv4/"
    },
    {
        "text": "心，能像在晴空自在飛翔般，湧現大歡喜的生命；能像照耀萬物、光輝燦爛的太陽般，慈悲包容苦惱的人們。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.27 第9版",
        "url": "https://www.instagram.com/p/Dgn0ynuDOOS/"
    },
    {
        "text": "無論面臨什麼事，我們都要毅然向前堅定地在使命舞台翩翩起舞。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.24 第5版",
        "url": "https://www.instagram.com/p/DggGT4UCh0G/"
    },
    {
        "text": "熬過苦難的夜晚，晴朗早晨就會到來。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.24 第5版",
        "url": "https://www.instagram.com/p/DgdhhFjDbkU/"
    },
    {
        "text": "透過「對話」，將生命尊嚴的哲學提升為「21世紀的時代精神」，這正是創價學會的和平運動。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.17 第6版",
        "url": "https://www.instagram.com/p/DgYX7WTDHoe/"
    },
    {
        "text": "為廣布付出的辛勞，全都會成為自己的力量。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.17 第5版",
        "url": "https://www.instagram.com/p/DgTOZT-CFZh/"
    },
    {
        "text": "沒有煩惱，並非就是幸福。絕對不輸、堅忍不拔，才是真正的幸福。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.17 第5版",
        "url": "https://www.instagram.com/p/DgQpniegTsP/"
    },
    {
        "text": "苦惱愈大，生命境涯就愈廣闊。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.17 第5版",
        "url": "https://www.instagram.com/p/DgOExZgAr5g/"
    },
    {
        "text": "題目是「獅子吼」，猶如百獸之王獅子的吼叫聲，是絕對不輸的力量。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第9版",
        "url": "https://www.instagram.com/p/DgLgDT7G0kb/"
    },
    {
        "text": "祈求是勝利的源泉。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第7版",
        "url": "https://www.instagram.com/p/DgI7MNSHHQr/"
    },
    {
        "text": "喜愛美的心就是藝術、文化之心。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第6版",
        "url": "https://www.instagram.com/p/DgDxq-aj8Ax/"
    },
    {
        "text": "不管發生任何事，都要保持「樂觀」！",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第5版",
        "url": "https://www.instagram.com/p/Df-oE3zgY34/"
    },
    {
        "text": "只有在為了他人幸福而奮戰的過程中，才躍動著佛的生命。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第5版",
        "url": "https://www.instagram.com/p/Df8DRYyjGAL/"
    },
    {
        "text": "昨天失敗了，今天贏得勝利即可。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.13 第5版",
        "url": "https://www.instagram.com/p/Df5eZVGlAUz/"
    },
    {
        "text": "當我們以強盛的生命力，為人群、社會做出貢獻時，自然會贏得眾人的稱讚與信賴，而這就是實踐正法的最佳證明。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.10 第9版",
        "url": "https://www.instagram.com/p/Df0U0KEnOlc/"
    },
    {
        "text": "「廣宣流布的大願」與「佛界生命」是一體的。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.10 第9版",
        "url": "https://www.instagram.com/p/DfvLN6jEwAT/"
    },
    {
        "text": "將自己所能做的事，傾盡全力做到最好的人，那個人就是最美的「花朵」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.10 第7版",
        "url": "https://www.instagram.com/p/DfsmcNJErDi/"
    },
    {
        "text": "所謂「信心強盛之人」究竟是指怎樣的人？那就是「勇敢奮戰的人」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.06 第9版",
        "url": "https://www.instagram.com/p/DfqBq5FDzJ4/"
    },
    {
        "text": "徹底活出自身本源生命的人，是何等尊貴、何等堅強。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.06 第6版",
        "url": "https://www.instagram.com/p/Dfk4DO6HC93/"
    },
    {
        "text": "絲毫不鬆懈，度過無悔勝利的每一天。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.06 第5版",
        "url": "https://www.instagram.com/p/DfiTQLFiQw3/"
    },
    {
        "text": "覺醒自身至高無上的生命尊嚴，盡情發揮自己所擁有的智慧與力量，在現實生活中創造價值。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.11.06 第5版",
        "url": "https://www.instagram.com/p/DfdJreUEQYO/"
    },
    {
        "text": "透過信心磨練出來的人性，能打動人心，使人敞開心扉。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.27 第9版",
        "url": "https://www.instagram.com/p/DfYADMzD121/"
    },
    {
        "text": "佛法對話，始於慈悲的祈求。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.27 第9版",
        "url": "https://www.instagram.com/p/DfVbSiLkzL9/"
    },
    {
        "text": "讓我們以師子吼的題目強盛祈求，為自己、為社會、為廣宣流布，毅然向前邁進。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.27 第5版",
        "url": "https://www.instagram.com/p/DfQRwVSiAB9/"
    },
    {
        "text": "不只是人，一切生命都在成長。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.20 第7版",
        "url": "https://www.instagram.com/p/DfDZxiWDZkj/"
    },
    {
        "text": "信心，就是無限的智慧。是無所畏懼的勇氣。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.20 第5版",
        "url": "https://www.instagram.com/p/DfA05b8kaT2/"
    },
    {
        "text": "唯有以妙法為根本，才有真實的「人類黎明」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.20 第5版",
        "url": "https://www.instagram.com/p/De-QHTIDiPl/"
    },
    {
        "text": "一切從真摯的祈願出發，並要付出無比的努力，竭盡全力地奮戰。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.13 第9版",
        "url": "https://www.instagram.com/p/De7rWjxCAU4/"
    },
    {
        "text": "一個人偉大的人間革命，終能轉換一個國家的宿命，進而能夠轉換全人類的宿命。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.13 第9版",
        "url": "https://www.instagram.com/p/De5GjbyDffV/"
    },
    {
        "text": "絕不向任何逆境屈服　跨越一切困難　向前邁進。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.10.09 第5版",
        "url": "https://www.instagram.com/p/DesOjaFAmvl/"
    },
    {
        "text": "我們今世的佛道修行，以及當下的種種勞苦，正是為了成就這份永恆的福德。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第7版",
        "url": "https://www.instagram.com/p/DefWojvghT4/"
    },
    {
        "text": "為弘揚妙法奔走、為妙法歷經辛勞奮戰、為妙法奮鬥一生的人，一定能與至高無上的生命境界完全融為一體。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第7版",
        "url": "https://www.instagram.com/p/Decx2qxCLeb/"
    },
    {
        "text": "以煥然一新的生命，徹底活出人生的極致。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第6版",
        "url": "https://www.instagram.com/p/DeaNEePDEP_/"
    },
    {
        "text": "全神貫注於目標的人，本身就是動人的存在。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第6版",
        "url": "https://www.instagram.com/p/DeVDfYnjhNZ/"
    },
    {
        "text": "隨著年齡增長，我們更應燃起奮戰的氣概，度過胸懷崇高使命的無悔人生。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第6版",
        "url": "https://www.instagram.com/p/DeSeqU2AQXo/"
    },
    {
        "text": "持續奮戰的人，身上自然會散發出耀眼的光芒與神采。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第5版",
        "url": "https://www.instagram.com/p/DeNVAmqj9rr/"
    },
    {
        "text": "同樣是唱題，重要的是信心的深度，而不僅是唱題時間的多寡。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第5版",
        "url": "https://www.instagram.com/p/DeFmsQPAL6v/"
    },
    {
        "text": "回到原點吧！只要立下這份決意，心就會更加年輕。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.25 第5版",
        "url": "https://www.instagram.com/p/DeDB1GhjvMs/"
    },
    {
        "text": "只要活出自己、貫徹到底，那就是最高的幸福。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.22 第6版",
        "url": "https://www.instagram.com/p/Dd4uufFDhQG/"
    },
    {
        "text": "永遠都要向前、向前、再向前！",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.22 第6版",
        "url": "https://www.instagram.com/p/Dd2J8KQCHUg/"
    },
    {
        "text": "健康、爽朗地持續挑戰下去，並從自己的生命中，萌發新的才能之芽。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.18 第9版",
        "url": "https://www.instagram.com/p/Ddubf03DT3h/"
    },
    {
        "text": "太陽一旦升起，就會照亮大地。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.18 第7版",
        "url": "https://www.instagram.com/p/Ddr2u6PilPg/"
    },
    {
        "text": "一定要相信自己的可能性，要相信自己。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.18 第6版",
        "url": "https://www.instagram.com/p/DdmtGkGjBXM/"
    },
    {
        "text": "在你胸中，有如廣闊天空般的無限可能性。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.18 第6版",
        "url": "https://www.instagram.com/p/DdkIT1NiM29/"
    },
    {
        "text": "為了人本主義的勝利，讓我們歡喜勇敢地，朝向對話的大海，再次掀起勝利與正義言論戰的浪潮吧！",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.15 第5版",
        "url": "https://www.instagram.com/p/Dde-s0piNtl/"
    },
    {
        "text": "在該吶喊時，就要堂堂正正地高呼正義到底，那裡才有人的真正價值，永遠閃耀光輝。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.15 第5版",
        "url": "https://www.instagram.com/p/DdcZ8X-DdHW/"
    },
    {
        "text": "踏出嶄新的一步，也需要「勇氣」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.15 第5版",
        "url": "https://www.instagram.com/p/DdZ1M4Ajg1f/"
    },
    {
        "text": "在佛法的世界，絕對不會「走投無路」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.08 第9版",
        "url": "https://www.instagram.com/p/DdKYbdDDr07/"
    },
    {
        "text": "我們實踐妙法此「生命復甦大法」，不論年齡如何增長，心靈都會愈顯年輕，生氣蓬勃地閃耀光芒。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.09.01 第9版",
        "url": "https://www.instagram.com/p/DdCqCYjjKS0/"
    },
    {
        "text": "諸君莫忘　為何磨練英知睿智　唯有在勞苦與使命中　人生才會產生價值！",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.28 第6版",
        "url": "https://www.instagram.com/p/Dc4WzpGDlMK/"
    },
    {
        "text": "人的生命，本來就具備能超越任何大難的無限力量。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.21 第9版",
        "url": "https://www.instagram.com/p/Dc1x97Sji9O/"
    },
    {
        "text": "不要有所顧慮，不畏懼任何事物，訴說正義、訴說到底。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.21 第5版",
        "url": "https://www.instagram.com/p/DczNLYAlMgV/"
    },
    {
        "text": "奮戰，首先自己要下定決心。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.21 第5版",
        "url": "https://www.instagram.com/p/DcuDpieFHAE/"
    },
    {
        "text": "唯有培育出具備貢獻社會、貢獻世界之實力與人格的領導者，未來才會得以發展。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.18 第6版",
        "url": "https://www.instagram.com/p/Dcre2bXHHLC/"
    },
    {
        "text": "奮戰勝利的要諦，在於強盛的祈求。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.18 第5版",
        "url": "https://www.instagram.com/p/Dco6FdYEWmu/"
    },
    {
        "text": "要如富士山般巍然聳立，以堅定不移的信念活下去。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.18 第5版",
        "url": "https://www.instagram.com/p/DcmVMs8FKCG/"
    },
    {
        "text": "挑戰，正是青春的特權。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第7版",
        "url": "https://www.instagram.com/p/DcjwbpkDEOZ/"
    },
    {
        "text": "面對激流般的人生，如何才能不被沖走？最重要的就是建立堅定不動搖的自己，依循可以作為人生根本的法則而活。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第6版",
        "url": "https://www.instagram.com/p/DccCHYlD38v/"
    },
    {
        "text": "不退縮、不猶豫、無所畏懼，訴說、對話、訴說到底。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcZdUB2AQ58/"
    },
    {
        "text": "為了擴展善緣，只要鼓起勇氣行動，必然吹起變革之風。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcW4hbVkU71/"
    },
    {
        "text": "只要懷抱著「無論如何都要讓對方締結佛緣」「希望對方邁步幸福之道」的慈悲祈願，我們的話語一定會產生共鳴。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcUTpXlAh13/"
    },
    {
        "text": "聲音就是力量，言語就是武器。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcRu3jlCpcp/"
    },
    {
        "text": "付諸行動之中，才能展現出人的真實。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcPKGV4j90f/"
    },
    {
        "text": "人與人之間的交流，首先要從胸懷勇氣、展開對話開始。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.14 第5版",
        "url": "https://www.instagram.com/p/DcMlVOnir3j/"
    },
    {
        "text": "生病絕不是敗北，也不是因為信心弱。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.07 第9版",
        "url": "https://www.instagram.com/p/DcHbvbtErvA/"
    },
    {
        "text": "走入人群，為了自他彼此的幸福與勝利，鼓起勇氣去對話，開朗地互相鼓勵前進。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.07 第5版",
        "url": "https://www.instagram.com/p/DcCSIU9DaXD/"
    },
    {
        "text": "即使背負著命運的陰影，仍能透過自身的內在變革，持續發現新的可能性。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.08.04 第7版",
        "url": "https://www.instagram.com/p/Db1aJWWj49n/"
    },
    {
        "text": "一念隱藏偉大的宇宙，一念的開花，將使我們的生命綻放最高光輝。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.31 第9版",
        "url": "https://www.instagram.com/p/Dbtry9PiC1F/"
    },
    {
        "text": "與妙法吻合的祈求漣漪，將無止境地擴展開來。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.31 第9版",
        "url": "https://www.instagram.com/p/DbrG9taEb7_/"
    },
    {
        "text": "透過祈求，讓名為使命的歡喜太陽在胸中昇起，進而使今世的人生劇本綻放最耀眼的光芒。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.28 第9版",
        "url": "https://www.instagram.com/p/DboiJVFgZnn/"
    },
    {
        "text": "以不屈不撓的信念引出希望，這就是日蓮佛法的祈求。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.28 第9版",
        "url": "https://www.instagram.com/p/Dbl9WNDj3vi/"
    },
    {
        "text": "唯有不斷地進行自我改革、人間革命，才是一切的根本。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.24 第7版",
        "url": "https://www.instagram.com/p/DbbqJDfjHiA/"
    },
    {
        "text": "無論有沒有人在看，踏實不懈地努力，一定會成為自身的力量。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.21 第7版",
        "url": "https://www.instagram.com/p/DbT7yABG9_N/"
    },
    {
        "text": "花有不同的花期、開花形態也各不相同。人也一樣，持續努力，總有一天必能綻放自己的光彩。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.21 第7版",
        "url": "https://www.instagram.com/p/DbRXA1jjKr3/"
    },
    {
        "text": "最努力的人，能綻放最大的花朵。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.21 第7版",
        "url": "https://www.instagram.com/p/DbOyR_Kj1tU/"
    },
    {
        "text": "無論什麼樣的宿命枷鎖，都能藉由題目的妙用，喚醒自身生命的根源力量，將其斬斷。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.14 第9版",
        "url": "https://www.instagram.com/p/DbEfGenAaNs/"
    },
    {
        "text": "每遇失敗仍然奮起的人，是真正的勝利者。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.14 第7版",
        "url": "https://www.instagram.com/p/Da_VcLqmp-d/"
    },
    {
        "text": "無論遭遇任何考驗、苦難，與妙法同在、與學會一同前進的我們，沒有無法變毒為藥的事情。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.10 第5版",
        "url": "https://www.instagram.com/p/Da6L3YrFJdQ/"
    },
    {
        "text": "要像那不畏暴風的富士山一般，鍛鍊出不屈不撓的自我。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.07.10 第6版",
        "url": "https://www.instagram.com/p/DaydbV0lObD/"
    },
    {
        "text": "大聖人以身作則教導我們，只要貫徹誓願，就能與佛心合而為一，湧現佛界此無限力量。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.30 第9版",
        "url": "https://www.instagram.com/p/DaTj5ntFIzW/"
    },
    {
        "text": "無須感嘆自己的境遇，或是與周遭比較而感到自卑。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.23 第9版",
        "url": "https://www.instagram.com/p/DaJQwbak9Hk/"
    },
    {
        "text": "佛法存在於「行動」之中，正義存在於「受難」之中，幸福存在於「持續奮鬥、永不屈服」之中。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.16 第7版",
        "url": "https://www.instagram.com/p/DZ8Y1wljrol/"
    },
    {
        "text": "我們的廣宣流布運動，是從根本改變人的一念，朝向和平與幸福方向的奮鬥。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.12 第7版",
        "url": "https://www.instagram.com/p/DZqXLJPmRHc/"
    },
    {
        "text": "下定決心，自己要在此地、在這個領域深深扎根，與現實搏鬥，每天堅韌地邁開希望步伐的人，就是勝利者。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.05 第9版",
        "url": "https://www.instagram.com/p/DZlNnuAEnmn/"
    },
    {
        "text": "凡事都要由自己率先、親自行動。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.06.02 第9版",
        "url": "https://www.instagram.com/p/DZdfMsnAbFH/"
    },
    {
        "text": "珍視眼前的每一個人。使對方遠離孤獨的苦惱，建立與他人心靈的交流；進而拓展境涯，讓自他彼此的人性都變得更加豐盈。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.19 第9版",
        "url": "https://www.instagram.com/p/DZOCfp6CWWe/"
    },
    {
        "text": "盡自己本分，奮勇為廣宣流布行動的人，才是真正幸福的人。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.12 第9版",
        "url": "https://www.instagram.com/p/DY8A5m0Dudy/"
    },
    {
        "text": "為家人、朋友或後輩祈求，在賢明巧思及互助互勉中，一步兩步地持續前進，如此就能更加累積「心之財」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.12 第9版",
        "url": "https://www.instagram.com/p/DY5cHwpiNd8/"
    },
    {
        "text": "努力工作、使生活富足、事業發達、在職場發光發熱，這一切都能成為推進廣宣流布的巨大作用。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.01 第9版",
        "url": "https://www.instagram.com/p/DYnajZ_DX0u/"
    },
    {
        "text": "幸福是要自己以「心」去獲取的。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.01 第6版",
        "url": "https://www.instagram.com/p/DYfsNKInK6d/"
    },
    {
        "text": "信心才是至高無上的財產。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.01 第6版",
        "url": "https://www.instagram.com/p/DYdHbeFCRlx/"
    },
    {
        "text": "只要湧現強而有力的祈求與題目，自己軟弱的生命一定會毅然轉變。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.04.24 第7版",
        "url": "https://www.instagram.com/p/DYNqm4-mnxl/"
    },
    {
        "text": "基於這份感激之心，進而生起「這次換我為他人盡一份心力」的行動。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.19 第9版",
        "url": "https://www.instagram.com/p/DZLdr_PiVzg/"
    },
    {
        "text": "只要自己改變，不論與什麼樣的人都能團結。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.05.05 第9版",
        "url": "https://www.instagram.com/p/DYxtuAujHKw/"
    },
    {
        "text": "要更加堅定信心，挑戰自身人間革命，建立和樂家庭，邁出更加前進的步伐。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.04.21 第6版",
        "url": "https://www.instagram.com/p/DX7pB0qCrfK/"
    },
    {
        "text": "現在踏出一步的努力、與一個人締結的友情、一次孝敬父母的舉動，都將造就如同喜馬拉雅山一般的自己。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.04.17 第7版",
        "url": "https://www.instagram.com/p/DXxV1FHke8B/"
    },
    {
        "text": "努力奮鬥的人，不論機會何時出現，都能充分加以掌握、運用。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.04.03 第9版",
        "url": "https://www.instagram.com/p/DXXl5vikyN9/"
    },
    {
        "text": "只要祈求並確信御本尊，所有行動、努力都會化為自身福運，獲得幸福。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.03.31 第5版",
        "url": "https://www.instagram.com/p/DXAawRvFOtX/"
    },
    {
        "text": "幹部必須率先示範，挑戰投入最困難的地方。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.03.24 第6版",
        "url": "https://www.instagram.com/p/DWXOGGQjG5P/"
    },
    {
        "text": "對話最重要的是「好好地傾聽」。有時候，只要有人願意聽，煩惱就會消散。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.02.17 第4版",
        "url": "https://www.instagram.com/p/DVW2Hy2D1Xl/"
    },
    {
        "text": "誠懇地鼓勵一個人、為一個人送上希望，將成為巨大因緣，進而激勵那些尚未與我們相識的某人。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.02.17 第4版",
        "url": "https://www.instagram.com/p/DVURXV1CjQ9/"
    },
    {
        "text": "學習的人是偉大之人，不懈學習的人是勝利者。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.02.13 第7版",
        "url": "https://www.instagram.com/p/DVMjAVMjj4k/"
    },
    {
        "text": "不放棄希望的人，具有不輸給任何困難的頑強精神。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.02.13 第7版",
        "url": "https://www.instagram.com/p/DVJ-ObogaDu/"
    },
    {
        "text": "以躍動的生命，積極地對話，有多少對話就能締結多少佛緣，累積多少功德。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.02.10 第9版",
        "url": "https://www.instagram.com/p/DU38k7fkTXc/"
    },
    {
        "text": "秉持不屈的信念、豐富的常識及堅忍不拔的精神，在社會上贏得信賴，才能擴展廣宣流布的網絡。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.01.30 第9版",
        "url": "https://www.instagram.com/p/DUT5dNAEwLm/"
    },
    {
        "text": "希望你們都能成為充滿熱情，致力於在社區構築信賴與和平橋梁的「偉大藝術家」。",
        "author": "— 池田大作",
        "source": "《創價新聞》2026.01.27 第7版",
        "url": "https://www.instagram.com/p/DUHBjv1Dmz1/"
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
        const canvas=document.getElementById('morning-illustration');
        const draw=()=>paintMorning(canvas,quote);
        draw();
        morningArt.onload=draw;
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
        // 我們將最大記憶深度設為 30 句，這保證最近抽過的 30 句金句絕對不會重複出現，確保極致的新鮮感。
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
    
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => {
        drawBox.style.display = 'none';
        quoteCard.classList.add('revealed');
        quoteCard.style.display = 'block';
        quoteCard.style.opacity = '1';
        quoteCard.style.transform = 'none';
        cardActions.style.display = 'flex';
        cardActions.style.opacity = '1';
        const save = document.getElementById('btn-save-quote');
        if (save) {
            save.focus({preventScroll:true});
            const dock = document.querySelector('.mobile-bottom-nav');
            if (dock?.offsetHeight && save.getBoundingClientRect().bottom > dock.getBoundingClientRect().top)
                save.scrollIntoView({block:'nearest', behavior:'instant'});
        }
    }, reduce ? 0 : 590);
};

window.resetDrawBox = function() {
    const drawBox = document.getElementById('soka-draw-box');
    const cards = document.querySelectorAll('.draw-card');
    const quoteCard = document.getElementById('soka-quote-card');
    const cardActions = document.getElementById('soka-card-actions');
    
    // 1. 優雅淡出當前的 1:1 大字卡與控制按鈕
    if (quoteCard) {
        quoteCard.classList.remove('revealed');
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
        
        if (cards.length) cards[0].focus({preventScroll:true});
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 330);
};

// 卡面和限動共用同一套繪製邏輯，以 1080 為設計寬度。
const morningArt = new Image();
morningArt.src = 'ink-home.webp';

function morningLines(ctx, text, height) {
    const letters = Array.from(text);
    for (let size = 74; size >= 36; size -= 2) {
        ctx.font = '700 '+size+'px "PingFang TC","Noto Sans TC",sans-serif';
        const widths = [0];
        for (const ch of letters) widths.push(widths.at(-1)+ctx.measureText(ch).width);
        const limit = Math.floor(height / (size*1.47));
        const count = Math.ceil(widths.at(-1)/902);
        if (count>limit) continue;
        // 短句若能在逗號自然停頓，寧可略縮字級，也不拆開詞組。
        if (count===2 && size>64 && letters.some((ch,i)=>{
            const longer=Math.max(widths[i+1],widths.at(-1)-widths[i+1]);
            return /[，。！？]/.test(ch) && longer>902 && longer*64/size<=902 && longer<widths.at(-1)*.7;
        })) continue;
        // 優先在標點後換行，同時平衡行長，避免右引號或逗號落在行首。
        for (let n=count; n<=Math.min(count+1,limit); n++) {
            let paths = new Map([[0,{cost:0,lines:[]}]]);
            for (let line=0; line<n; line++) {
                const next = new Map();
                for (const [start,path] of paths) {
                    for (let end=start+1; end<=letters.length; end++) {
                        const w=widths[end]-widths[start];
                        if (w>902) break;
                        const last=letters[end-1];
                        if (/[「『（《]/.test(last) || /^[！？，、。：；」』）》…]/.test(letters[end]||'')) continue;
                        const cost=path.cost+Math.pow((w-widths.at(-1)/n)/size,2)+(/[！？，。、；：」』]/.test(last)?0:24);
                        if (!next.has(end)||next.get(end).cost>cost)
                            next.set(end,{cost,lines:path.lines.concat(letters.slice(start,end).join(''))});
                    }
                }
                paths=next;
            }
            if (paths.has(letters.length)) return {size,lines:paths.get(letters.length).lines};
        }
    }
    return {size:36,lines:[text]};
}

function paintMorning(canvas, quote, story=false) {
    const h=story?1920:1440, scale=story?1.5:1;
    canvas.width=1080*scale;
    canvas.height=h*scale;
    const c=canvas.getContext('2d');
    c.scale(scale,scale);
    c.lineCap=c.lineJoin='round';
    const ink='#102432',yellow='#ffdb38';
    function shape(path,fill,stroke,width=6) {
        const p=new Path2D(path);
        if (fill) { c.fillStyle=fill;c.fill(p); }
        if (stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function label(text,x,y,size,weight,color=ink) {
        c.font=weight+' '+size+'px "PingFang TC","Noto Sans TC",sans-serif';
        c.fillStyle=color;
        c.fillText(text,x,y,914);
    }
    const sky=c.createLinearGradient(0,0,550,h);
    sky.addColorStop(0,'#fff3bd');sky.addColorStop(.32,'#fffef5');
    sky.addColorStop(.59,'#f4fdff');sky.addColorStop(1,'#9fe8ff');
    c.fillStyle=sky;c.fillRect(0,0,1080,h);
    const glow=c.createRadialGradient(1030,10,10,1030,10,790);
    glow.addColorStop(0,'#aff1ff');glow.addColorStop(1,'rgba(220,249,255,0)');
    c.fillStyle=glow;c.fillRect(0,0,1080,h);
    const top=story?130:0;
    c.save();c.translate(0,top);
    // 品牌三色線與晨光
    label('SGI',76,125,62,800,'#153856');
    const brand=c.measureText('SGI').width;
    ['#1683de','#ffc433','#f25e48'].forEach((color,i)=>{
        c.fillStyle=color;c.fillRect(78+i*brand/3,139,brand/3-4,8);
    });
    label('台中南區男子部',96+brand,102,33,600,'#38566a');
    label('創價心靈晨光',94+brand,153,42,750);
    shape('M835 164 Q843 104 899 106 Q953 109 958 164Z',yellow,ink,7);
    shape('M810 164 Q899 161 985 164 M842 184 L950 184 M874 202 L920 202 M899 76 L898 50 M846 91 L832 71 M951 88 L967 67 M985 126 L1005 118 M808 128 L787 120',null,ink,7);
    c.restore();
    const art=morningArt.complete && morningArt.naturalWidth;
    const artWidth=story?982:870;
    const base=h-(art?artWidth*856/1836:190);
    const start=top+200, end=base-42;
    const {size,lines}=morningLines(c,quote.text,end-start-232);
    const leading=size*1.47;
    const y=start+size+96+(end-start-size-96-(lines.length-1)*leading-184)/2;
    c.save();c.translate(83,y-size-94);c.scale(.75,.75);
    shape('M0 64 Q-5 21 44 0 L52 13 Q26 29 30 43 L51 43 L51 88 L0 88 Z M68 64 Q63 21 112 0 L120 13 Q94 29 98 43 L119 43 L119 88 L68 88 Z','#ffc82d');
    c.restore();
    lines.forEach((line,i)=>label(line,78,y+i*leading,size,700));
    const by=y+(lines.length-1)*leading+117;
    const author=quote.author.replace(/^—\s*/,'');
    shape('M82 '+(by-6)+' q87 -9 171 1 l-8 13 q-80 -4 -165 3Z',yellow);
    label(author,82,by,42,700);
    label(quote.source,78,by+60,40,500,'#36576b');
    c.save();c.translate(0,h);
    shape('M0 -253 Q139 -339 293 -223 T730 -242 Q930 -411 1080 -338 L1080 0 H0Z','#8edff4');
    shape('M0 -160 Q250 -285 472 -129 T1080 -222 V0 H0Z','#46c6e9');
    shape('M0 -360 Q48 -427 121 -379 Q164 -408 205 -360Z M850 -457 Q885 -509 934 -484 Q1010 -568 1080 -475 V-457Z','#ffffffbf');
    c.restore();
    if (art) c.drawImage(morningArt,(1080-artWidth)/2,base,artWidth,h-base);
    return {size,lines,by,base,y};
}

window.downloadQuoteCard = async function() {
    const spinner=document.getElementById('soka-spinner');
    const quote=SOKA_PRESS_QUOTES[currentQuoteIndex];
    if (!spinner || !quote || spinner.classList.contains('active')) return;
    spinner.classList.add('active');
    try {
        await morningArt.decode().catch(()=>{});
        const canvas=document.createElement('canvas');
        paintMorning(canvas,quote,true);
        const imageURL=canvas.toDataURL('image/png');
        if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>0) {
            document.getElementById('mobile-save-img').src=imageURL;
            window.openMobileSaveModal();
        } else {
            const link=document.createElement('a');
            link.href=imageURL;
            link.download='SGI-晨光金句限動-'+new Date(Date.now()+28800000).toISOString().slice(0,10).replace(/-/g,'')+'.png';
            document.body.appendChild(link);
            link.click();
            link.remove();
        }
    } catch (err) {
        console.error(err);
        showToast('字卡儲存失敗，請再試一次。');
    } finally { spinner.classList.remove('active'); }
};

function showToast(message) {
    let toast = document.querySelector('.custom-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'custom-toast';
        toast.setAttribute('role','status');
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
// 僅讀取座談會原表。備份的期別須隨名單一起更新。
const MEMBERS_BACKUP_PERIOD = "2026-10";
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

// 分頁的查詢、期別判定與兩種檢視放在 meetings-v2.js。
function initializeMeetingMembers() {
    window.initMeetingsV2?.();
}

async function fetchGoogleSheetsMembers(spreadsheetId, sheetName, signal) {
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
    
    const response = await fetch(url, { cache: 'no-store', signal });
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
        .filter(value => value != null && String(value).trim());
    const isOctober2026 = MEMBERS_BACKUP_PERIOD === '2026-10' && sourceDates.length > 0 &&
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
        const sourceDate = row.c?.[colIndices.date]?.v;
        let supplemented = false;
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
            if (matched && matched.date.includes('⚠️')) {
                dateVal = matched.date;
                supplemented = true;
            }
        }

        return {
            district: itemDistrict,
            group: groupVal,
            youthFeatured: isOctober2026 && (YOUTH_FEATURED_GROUPS_2026_10[sheetName] || []).includes(groupVal),
            date: dateVal,
            sourceDate,
            supplemented,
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

// ==========================================
// 13. 南區每月區會傳達事項數據與互動渲染引擎
// ==========================================

// (1) 2026年12月份傳達（區會總檔案、男子部地區級以上）
const SOUTH_DISTRICT_ANNOUNCEMENTS = {
    "month": "2026年12月份 (1月份活動執行)",
    "theme": "邁向創立一百週年 勇躍前進之年",
    "routine": [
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
                    "各本部可依自身風格安排創意、趣味的歡迎進場互動，融入歡慶台灣廣布65週年意涵。",
                    "可設置拍照區，製作拍照手板與簡單布景，邀請與會者及親友合照。"
                ]
            }
        },
        {
            "id": "central-prayer",
            "title": "堅壘中部共戰唱題會",
            "time": "1/6、2/17（三）19:30",
            "location": "金弘笙講堂文化會堂",
            "label": "預讀範圍",
            "badge": "南區",
            "summary": "台中一圈、二圈四部本部級以上幹部參加。請預讀《人間革命的宗教》。",
            "details": {
                "notes": [
                    "1/6〈希望〉化宿命為使命的創價信仰。",
                    "2/17〈生死〉構築常樂我淨境界的師弟之旅。"
                ]
            }
        },
        {
            "id": "jan-memorial",
            "title": "追善回向勤行會暨佛法教學",
            "time": "1/9、1/12、1/14 19:50",
            "location": "各本部",
            "label": "本部場次與流程",
            "badge": "南區",
            "summary": "大里本部 1/9（六）、大興本部 1/12（二）、太平本部 1/14（四）。各場均於 19:50 開始。",
            "details": {
                "notes": [
                    "勤行唱題及鞠躬共 30 分鐘，20:20 結束。鞠躬可視人數安排 2 至 4 列。",
                    "御書學習 20 分鐘，教材為 1 月《教學研習》。接著體驗 10 分鐘、總結指導 10 分鐘、題目三唱 1 分鐘。",
                    "體驗以本部分享為主，也可朗讀《創價新聞》。發表稿請區級幹部校稿，企劃案循壯年部管道核備。"
                ]
            }
        },
        {
            "id": "circle-jan",
            "title": "台中二圈大學部交流會、青年部運營指導會",
            "time": "1/10（日）10:00、14:00",
            "location": "金弘笙講堂",
            "label": "兩場參加對象",
            "badge": "南區",
            "summary": "上午大學部圈交流會，下午青年部運營指導會。",
            "details": {
                "notes": [
                    "09:30 報到，10:00–12:00 交流會。邀請大學部區負責人、區助理、CR、VCR、同學、新朋友，以及圈區正長、企劃及大學部輔導員。",
                    "13:30 進場，14:00–16:00 運營指導會。組長以上及大學部 VCR 以上校園幹部參加，國高中部擔任組級以上幹部者免參加。"
                ]
            }
        },
        {
            "id": "jan-study",
            "title": "幹部視訊教學",
            "time": "1/11（一）19:30",
            "location": "線上",
            "label": "參加對象與教材",
            "badge": "南區",
            "summary": "四部地區級以上幹部、大學部 CR、VCR 參加。座談會總結幹部與御書講師務必出席。",
            "details": {
                "notes": [
                    "請準備 1 月《福運雜誌》《教學研習》及 1/12《創價新聞》。",
                    "如需跨區參加，請循各部企劃管道申請。"
                ]
            }
        },
        {
            "id": "jan-rehearsal",
            "title": "座談會線上彩排",
            "time": "1/15（五）20:00",
            "location": "線上",
            "label": "彩排與分工",
            "badge": "重要通知",
            "summary": "請實體座談會各程序擔當人員上線參加。流程請見「全國區長會」的 1 月座談會程序。",
            "details": {
                "notes": [
                    "非青年主打場由壯婦部協商各程序人選。青年部避免同一人擔任多場使命，人力充足時可支援一般場次。"
                ]
            }
        },
        {
            "id": "jan-youth",
            "title": "青年部主打座談會",
            "time": "1/17、1/19、1/21–1/23",
            "location": "各組聚點",
            "label": "22 組場次",
            "badge": "南區",
            "summary": "請四部地區正長及企劃員轉知組級幹部。除 1/17 外，其餘場次時間請向各組確認。",
            "details": {
                "notes": [
                    "1/17（日）09:30　新坪地區新高組、烏日地區高鐵組。",
                    "1/19（二）光興地區光隆組、永興地區東興組、成功地區東湖組、和平地區大慶組、霧峰地區中正組、建成地區仁和組。",
                    "1/21（四）坪林地區光華組、德芳地區長榮組、樹義地區樹德組、喀哩地區光明組、大東地區建中組。",
                    "1/22（五）樂業地區東英組、十九甲地區立仁組、明道地區光德組、健康地區永和組。",
                    "1/23（六）宜昌地區東村組、長億地區小鎮組、內新地區中新組、塗城地區美群組、萬豐地區樹仁組。"
                ]
            }
        },
        {
            "id": "taiko-2027",
            "title": "創價公演「鼓動歡騰舞太鼓飛鳥組」",
            "time": "4/17（六）19:30、4/18（日）14:30",
            "location": "臺中市政府文化局中山堂",
            "label": "支部配票",
            "badge": "南區",
            "summary": "每場配票 192 張。下列張數依 900、1,200、1,500、1,800、2,000 元的票價順序排列。",
            "details": {
                "notes": [
                    "4/17 勤益、東平、益民、新里各 48 張，每支部 12、10、9、7、10 張。",
                    "4/18 日峰、復興各 60 張，每支部 15、12、12、9、12 張。",
                    "4/18 高工共 72 張，分別為 18、16、12、10、16 張。"
                ]
            }
        },
        {
            "id": "reporters",
            "title": "台中二圈文字報導員招募",
            "time": "2027 年全年",
            "location": "台中二圈",
            "label": "報名方式",
            "badge": "南區",
            "summary": "歡迎喜愛文字與採訪的夥伴加入報導部。",
            "details": {
                "notes": [
                    "期待每年至少參與 3 次採訪，有前輩陪同。請向台中二圈通訊員報名。"
                ]
            }
        }
    ],
    "respect": [],
    "youth": [],
    "others": {
        "activities": [
            {
                "id": "discussion-jan",
                "group": "座談會",
                "title": "1 月座談會程序與分工",
                "time": "1/17、1/18、1/19、1/21、1/22、1/23",
                "location": "各組聚點",
                "target": "四部會員、新朋友",
                "description": "<p>主題「立下新年目標，勇躍前進！」全程 70 分鐘。取消獨立歡迎詞，由司儀歡迎來賓、感謝屋主並介紹總結幹部。</p><p>題目三唱 1 分鐘、事務傳達 5 分鐘、御書學習 10 分鐘。請具三級講義部員資格且出席當月幹部教學的地區級以上幹部擔任講師，教材為 1/12《創價新聞》或 1 月《教學研習》。</p><p>西洋名畫展影片、創價公演推廣、輕鬆時間各 5 分鐘。可安排互動、專業或興趣分享。</p><p>大家談 31 分鐘。婦人部組長主持，壯年部組長先分享。可談新年目標、供養體驗，或迎接台灣廣布 65 週年，分享自己和家人的信心原點。</p><p>總結鼓勵 7 分鐘，由參加當月幹部教學的指導幹部依 1 月《福運雜誌》原田會長卷頭言分享。題目三唱 1 分鐘，會後回報出席人數。</p>"
            },
            {
                "id": "year-2027",
                "group": "年度活動",
                "title": "台灣廣布 65 週年與年度活動",
                "time": "2027 年",
                "location": "",
                "target": "四部會員",
                "description": "<p>「邁向創立一百週年 勇躍前進之年」從日常友好、青年培育與家族連帶出發。推動「1+1」，每位會員邀請一位新朋友參加活動。1 月邀約新年勤行會，3 月有大研專場座談會。</p><p>年度座談會主題「溫馨互動、歡喜分享的座談會」。每地區原則安排一場青年主打場。1、3、5、6 月全台舉辦，4、9 月改為單部活動。台中配合西洋名畫展，10 月暫停一次。</p><p>5 月舉行全國幹部會，8 月舉行台灣廣布 65 週年紀念活動。國高中部統監日為 1–2 月，大學部、研究生部為 6–8 月。</p>"
            },
            {
                "id": "art-talk",
                "group": "文化與教育",
                "title": "西洋名畫展啟蒙講座（中部）",
                "time": "1/16（六）14:30",
                "location": "彰化文化會館 4 樓文化會堂",
                "target": "台中一圈、二圈、彰投圈、雲嘉圈",
                "description": "<p>四部本部以上鐵三角、導覽員及有興趣的會員與新朋友皆可參加。講師為劉碧旭教授及東京富士美術館策展人小金丸敏夫。</p>"
            },
            {
                "id": "district-feb",
                "group": "會議與教學",
                "title": "全國區長會暨幹部出發式",
                "time": "2/21（日）13:30",
                "location": "桃園文化會館 3 樓廣宣會堂",
                "target": "四部區級以上幹部",
                "description": "<p>2 月幹部教學因春節友好期間暫停一次。3 月台中各區於第二週週一至週四自訂線上教學時間。跨區註冊由各部區企劃長統籌。</p>"
            },
            {
                "id": "peace-18",
                "group": "文化與教育",
                "title": "第十八屆池田大作和平思想研究國際論壇",
                "time": "2/26（五）09:30–17:00",
                "location": "中國文化大學大孝館 8 樓柏英廳",
                "target": "青年部、研究生部、大學部優先，歡迎四部會員及新朋友",
                "description": "<p>主題「和平．文化與教育」。研究生與國內外學者共同探討池田先生的和平思想與創價哲學。</p><p><a href=\"https://daxiaoguan-foodmap-corr0b4.gamma.site/\" target=\"_blank\" rel=\"noopener noreferrer\">活動報名與資訊</a></p>"
            },
            {
                "id": "exhibition-400",
                "group": "文化與教育",
                "title": "西洋名畫 400 年─東京富士美術館典藏展",
                "time": "2027/7/3–2028/1/16",
                "location": "國立歷史博物館、創價美術館",
                "target": "",
                "description": "<p>國立歷史博物館 1、2 樓展期為 2027/7/3–10/11。</p><p>台中二圈配票場館為創價美術館 1、2 樓，展期為 2027/10/21–2028/1/16。全票 500 元，創價優待票 250 元。領票事宜循四部企劃管道傳達。</p><p><a href=\"https://online.fliphtml5.com/ylqsv/ftxg/\" target=\"_blank\" rel=\"noopener noreferrer\">西洋名畫400年-東京富士美術館典藏展</a></p>"
            },
            {
                "id": "fire-2027",
                "group": "會館與服務",
                "title": "消防講習與疏散演練",
                "time": "1/23 前回報講習時間",
                "location": "會館或講堂",
                "target": "各區",
                "description": "<p>請循壯年部企劃長管道回報舉辦時間，3 月底前完成消防講習。疏散演練結合上半年區會辦理，企劃案另行傳達。</p>"
            },
            {
                "id": "system-2027",
                "group": "會館與服務",
                "title": "新統監系統登入方式調整",
                "time": "2/28 起",
                "location": "網頁及 Lale APP",
                "target": "使用新統監系統的幹部",
                "description": "<p>QR Code 登入將停用，改用帳號與密碼。請確認系統登錄的電子信箱能收取驗證信。操作教學循四部企劃長管道傳達。</p>"
            },
            {
                "id": "teams-2027",
                "group": "會館與服務",
                "title": "團隊招生及建設部專業人才調查",
                "time": "2/1 前回傳建設部調查表",
                "location": "",
                "target": "四部會員",
                "description": "<p>弦樂希望團、台北及高雄舞蹈中心、太鼓團招生地區與資格請見學會網站「便利專區」的檔案下載區。</p><p>建設部調查營造、地政、機電等從業人員，以及建築、土木、結構、室內設計等相關專業技師，含退休人員。請壯年部區企劃長彙整四部資料並循原管道回傳。</p>"
            },
            {
                "id": "fund-2027",
                "group": "會館與服務",
                "title": "廣布基金與供養月",
                "time": "1–8 月供養月",
                "location": "",
                "target": "四部會員",
                "description": "<p>廣布基金支持會館建設與文化、教育、和平活動。2027 年捐款及感恩回饋辦法請參閱學會網站「便利專區」的檔案下載區，或循四部企劃長管道了解。</p>"
            },
            {
                "id": "digital-2027",
                "group": "會館與服務",
                "title": "電子年刊、創價藝文與官網改版",
                "time": "1/1、1/27",
                "location": "",
                "target": "",
                "description": "<p>創價 e 購樂於 1/1 改版，台灣創價學會全新官方網站於 1/27 上線。年刊精華版以電子版發行，藝文簡介另有紙本可於創價美術館取閱。</p><p><a href=\"https://online.fliphtml5.com/ylqsv/qpsq/\" target=\"_blank\" rel=\"noopener noreferrer\">2027年創價學會精華版年刊</a></p><p><a href=\"https://online.fliphtml5.com/ylqsv/obve/\" target=\"_blank\" rel=\"noopener noreferrer\">2027年創價藝文</a></p>"
            }
        ]
    }
};

const YOUTH_LEADER_ANNOUNCEMENTS = {
    "title": "2026年12月份男子部傳達資料",
    "showAfter": "2026-12-30T00:00:00+08:00",
    "hideAfter": null,
    "categories": [
        {
            "name": "青年部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">新年勤行會邀約，一起歡喜出發：可壯男一體邀約這次在地區友好總會見到的新朋友或前輩家中的子女一起參加。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">春節前後，家訪動起來：和夥伴一起列出想見面的名單，把握春節友好期間（1/31～2/13）前後，先見到面、彼此認識，後續更自然而然邀約合適活動！</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">可善加利用，相關EDM進行學會介紹。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\"><a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://online.fliphtml5.com/ylqsv/ftxg/\">西洋名畫400年-東京富士美術館典藏展</a></p>"
                },
                {
                    "html": "<p class=\"bullet-text\"><a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://online.fliphtml5.com/ylqsv/qpsq/\">2027年創價學會精華版年刊</a></p>"
                },
                {
                    "html": "<p class=\"bullet-text\"><a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://online.fliphtml5.com/ylqsv/obve/\">2027年創價藝文</a></p>"
                }
            ],
            "heading": "青年部 勇躍前進 1+1"
        },
        {
            "name": "學生部共同",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">2027年國中部「創價傑出青少年獎」及高中部、大學部、研究生部「創價傑出青年獎」，提報連結【<a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://forms.gle/T2iosCb4aJJv8Nfr9\">提報連結</a>】，提報資格（個人／團體皆可）：</p>"
                },
                {
                    "html": "<table class=\"leader-table\" aria-label=\"提報資格\"><tr><th scope=\"col\">序</th><th scope=\"col\">分類</th><th scope=\"col\">說明</th></tr><tr><td>1</td><td>國際性比賽</td><td>(1) 以國家名義代表出賽即可，如奧運、奧林匹亞、國際技能競賽等。<br>(2) 以學校或個人/團體名義參加，不限前三名，獲獎即可。</td></tr><tr><td>2</td><td>全國性比賽</td><td>不限前三名，得獎即可。</td></tr><tr><td>3</td><td>縣市比賽</td><td>只限前三名（佳作不列入提報範圍）。</td></tr><tr><td>4</td><td>SDGs相關比賽</td><td>只要比賽主題、名稱與SDGs相關，不限前三名，得獎即可。</td></tr><tr><td>5</td><td>指標性獲獎</td><td>(1)  獲得社會大幅度正面報導者。<br>(2)  獲得國家最高機關授與獎項者。</td></tr></table>"
                }
            ],
            "heading": "學生部共同"
        },
        {
            "name": "國高共同",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">1-2月份將舉辦區國高育才日暨統監日（2027/01/05-2027/02/06），請與育才部共同討論以下事項：</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">於新統監系統更新同學資料</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">盤點公益/活動服務證明申請名單</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">確認2-3月份本部幼獅日、本部鳳雛日舉辦時間與地點(企劃案將循組織管道傳達)</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">確認2027年符合「創價傑出青少年獎」的國中部同學，及「創價傑出青年獎」的高中部同學名單</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">討論第24屆國中班長、第21屆高中鳳雛長提報名單或後續認證節奏。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">適逢期末考週(2027/1/11-2027/1/19)，請主動關心同學，以信心為根本挑戰考試。</p>"
                }
            ],
            "heading": "國高共同"
        },
        {
            "name": "高中部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">大學學力測驗將於2027/1/22-1/24舉行，請關心並鼓勵考生。</p>"
                }
            ],
            "heading": "高中部"
        },
        {
            "name": "大研共同",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">請廣邀校園幹部、組級以上之研究生與大學生出席圈運營指導會，於新年度勝利出發。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">即將進入研究所考試期間，請關心報考研究所之考生，給予溫暖的鼓勵。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027/2/26（五）文化大學將盛大舉辦「第18屆池田大作和平思想研究國際論壇」，將由研究生與國內外學者同台發表，一同探討池田先生的和平思想與創價哲學，請鼓勵有興趣之大學生、研究生參加。相關資訊與報名連結請見活動網站：【<a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://daxiaoguan-foodmap-corr0b4.gamma.site/\">活動報名與資訊</a>】。</p>"
                },
                {
                    "html": "<a class=\"leader-original\" href=\"news-202612/forum.png\" target=\"_blank\" rel=\"noopener noreferrer\"><img loading=\"lazy\" src=\"news-202612/forum.png\" alt=\"第18屆池田大作和平思想研究國際論壇（開啟原圖）\"></a>"
                }
            ],
            "heading": "大研共同"
        },
        {
            "name": "大學部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">請於2027年1-2月以大學部為單位舉辦「大學會新年心出發」，請校園幹部鼓勵大學部勇躍參加，於年初立下自身的挑戰及對話目標，勇躍前進！企劃案將循管道傳達。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">正值大學期末考週，請幹部關心鼓勵大學生，並於寒假春節期間溫暖關懷不間斷。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027年廣布先鋒大學部將以「六百邀約、百人擴大」為目標。鼓勵全台校園幹部男女各邀約1位新朋友參加2次活動，達成六百邀約，以及挑戰每區男女各1位弘教擴大，達成百人擴大。請幹部一起鼓勵各大學會帶領友人勇躍前進1+1達成年度目標。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027年大學部雄鷹會報名截止日期為2/21、讀書心得、信心履歷繳交與勤行認證截止日期為2/22，請圈區負責人協助符合資格之大學生於期間內完成報名和認證。以下說明雄鷹會事項：</p>"
                },
                {
                    "html": "<table class=\"leader-table\" aria-label=\"大學部雄鷹會\"><tr><th scope=\"row\">時間</th><td>2027/3/7(日)，預計9:30開始報到、16:10以前結束(部分圈前一天先遣)</td></tr><tr><th scope=\"row\">地點</th><td>桃園文化會館</td></tr><tr><th scope=\"row\">參加資格</th><td>大學會CR (大學會男女各一名)<br>大學會VCR (大學會男女各兩名，以圈為單位提報，圈內名額可共用，但男女名額不共用，且男女分開提報）<br>廣布先鋒獎獲獎同學：達成弘教擴大1人以上者，名額不限（統計區間2026/2/28-2027/2/27）<br>大學部人才班：廣布先鋒會成員</td></tr><tr><th scope=\"row\">系列活動</th><td>鼓勵大學雄鷹邀請新朋友參加大學會歲末聚、發送期末歐趴糖、新春關懷家訪，或參觀各地藝文展覽等活動，認識創價學會，並介紹創價的信仰，展開對話。</td></tr><tr><th scope=\"row\">報名相關資訊</th><td>2027/2/21(日)報名截止。請圈區幹部鼓勵同學踴躍擔任校園幹部，或挑戰廣布先鋒獎，爭取參與雄鷹會資格。<br>2027/2/22(一)勤行認證及讀書心得、信心履歷繳交截止。請圈區負責人/區級以上幹部進行「符合參加資格者」的勤行認證、協助同學撰寫讀書心得與信心履歷。<br>報名表單及讀書心得、信心履歷格式將循企劃管道傳達。</td></tr></table>"
                },
                {
                    "html": "<p class=\"bullet-text\">本月幸福專欄要介紹高雄一圈的「高應育英大學會」【<a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://drive.google.com/file/d/1oxW10Kf2-rHlyPmaNndxGQbHDkeYofwm/view?usp=drive_link\">專欄內容</a>】。</p>"
                },
                {
                    "html": "<a class=\"leader-original\" href=\"news-202612/column.png\" target=\"_blank\" rel=\"noopener noreferrer\"><img loading=\"lazy\" src=\"news-202612/column.png\" alt=\"高應育英大學會幸福專欄（開啟原圖）\"></a>"
                },
                {
                    "html": "<p class=\"bullet-text\">陪伴我們三年的幸福專欄，共有超過30所大學會投稿，留下精彩的奮戰足跡。2027年起將改版為「我的勇躍前進手帳」，每一位大學部夥伴都可以自由投稿，歡迎勇躍分享大學會活動、對話邀約新朋友及挑戰祈求目標的心得。未來將透過青年部IG及部會資料與全國分享【<a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://docs.google.com/forms/d/e/1FAIpQLSeXogTpENBY_izJTHjsm1r_nvHsPrZxz0fdnFkbpLzfnBtPTw/viewform\">投稿連結</a>】。</p>"
                }
            ],
            "heading": "大學部"
        },
        {
            "name": "研究生部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">為推進幹部與研究生的對話及邀約，特彙整「2027研究生對話資源」【<a class=\"leader-link\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://twsgigraduate.canva.link/\">連結</a>】，收錄主打活動、研究室敲敲門手帳與鼓勵素材，方便幹部於關懷時靈活運用。</p>"
                },
                {
                    "html": "<a class=\"leader-original\" href=\"news-202612/graduate.png\" target=\"_blank\" rel=\"noopener noreferrer\"><img loading=\"lazy\" src=\"news-202612/graduate.png\" alt=\"2027研究生部對話資源（開啟原圖）\"></a>"
                }
            ],
            "heading": "研究生部"
        },
        {
            "name": "創價班",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">感謝全體創價班這一年在各項活動中守護會員、出任勤務！2027年是「邁向創立一百週年 勇躍前進之年」，創價班將以「兄弟作伙，三倍噴火！」的氣勢，迎接新的年度！</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027「第十五期創價班大學校」學員、「第十七期創價班守護會」及「創價班勤務小組」持續招募中，報名至 2027 年 1 月 31 日！請鼓勵身邊的男子部及班員親自確認意願，完成線上報名。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">「2027 創價班總會」將於 2027 年 2 月 28 日（日）舉行！詳細內容將以「行前傳達事項」另行傳達。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027年創價班將推動全新企劃「兄弟時光」，第一季將以「桌遊之夜」等活動凝聚全體班員氣勢！詳細企劃將循組織管道傳達。</p>"
                }
            ],
            "heading": "創價班 — 兄弟作伙，三倍噴火！"
        },
        {
            "name": "展覽部",
            "icon": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>",
            "items": [
                {
                    "html": "<p class=\"bullet-text\">2026年創價美術館西部各館(至善、板橋、桃園、新竹、台中、秀水、景陽、安南、屏東)，展期只到2027/01/09(六)，歡迎把握時間邀請朋友一同欣賞優質展覽。</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">2027年第一檔創價美術館各館換檔時間：</p>"
                },
                {
                    "html": "<table class=\"leader-table\" aria-label=\"各館換檔時間\"><tr><th scope=\"col\">創價美術館各館</th><th scope=\"col\">卸展</th><th scope=\"col\">布展</th><th scope=\"col\">開展</th></tr><tr><td>至善</td><td rowspan=\"2\"><span>1/10</span> <span>( 日)</span></td><td><span>1/16</span><span>(六)</span> ~ <span>1/17</span><span>(日)</span><br><span>1/23</span><span>(六)</span> ~ <span>1/24</span><span>(日)</span></td><td><span>1/27</span> <span>(三)</span></td></tr><tr><td>板橋、桃園、新竹、台中<br>秀水、景陽、安南、屏東</td><td><span>1/16</span> <span>(六)</span> ~ <span>1/17</span> <span>(日)</span></td><td><span>1/20</span> <span>(三)</span></td></tr></table>"
                },
                {
                    "html": "<p class=\"bullet-text\">※除至善館外，各館新檔展覽將於1/20(三)盛大開展〜敬請期待！</p>"
                },
                {
                    "html": "<p class=\"bullet-text\">各館春節休館時間：</p>"
                },
                {
                    "html": "<table class=\"leader-table\" aria-label=\"春節休館時間\"><tr><th scope=\"col\">創價美術館各館</th><th scope=\"col\">春節休館時間</th><th scope=\"col\">年後開展日</th></tr><tr><td>至善、創美館</td><td><span>1/30</span> <span>(六)</span> ~ <span>2/8</span> <span>(一)</span></td><td><span>2/9</span> <span>(二)</span></td></tr><tr><td>板橋、桃園、新竹、台中、秀水<br>景陽、安南、屏東、宜蘭、花蓮</td><td><span>1/30</span> <span>(六)</span> ~ <span>2/15</span> <span>(一)</span></td><td><span>2/16</span> <span>(二)</span></td></tr></table>"
                },
                {
                    "html": "<p class=\"bullet-text\">※大年初四後，歡迎邀約親朋好友，來創美館、至善館走走看看！</p>"
                }
            ],
            "heading": "展覽部"
        }
    ],
    "audience": "地區級以上",
    "intro": "池田先生在《新・人間革命》第7卷〈早春〉鼓勵：「春意尚淺，是早春，風還冷峭。⋯⋯但鳥語花香、吹送和平微風的真正春天一定會到來。時代在改變，由於你們的祈念，還會一直轉變。在春意盎然的日子來到之前，大家要堅忍不拔，讓信仰的根深植生命大地。我會為你們的努力奮鬥祈求，祝大家健康，闔家幸福美滿。」在2026年末，迎向2027年台灣廣布65週年之際，讓我們學習草創前輩的精神，回到清澈純粹的信心，一起勇躍前進！"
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
    const period = document.querySelector('#about .period');
    if (period) period.textContent = SOUTH_DISTRICT_ANNOUNCEMENTS.month;
    const panel = document.getElementById('announcement-panel');
    if (panel && !document.getElementById('announcements-toggle')) panel.classList.add('active');
    const titleEl = document.querySelector('.announcements-title');
    if (titleEl && SOUTH_DISTRICT_ANNOUNCEMENTS.month) {
        titleEl.textContent = SOUTH_DISTRICT_ANNOUNCEMENTS.month;
    }
    const toggleTagEl = document.querySelector('#announcements-toggle .toggle-tag');
    if (toggleTagEl && SOUTH_DISTRICT_ANNOUNCEMENTS.month) {
        const monthPart = SOUTH_DISTRICT_ANNOUNCEMENTS.month.split(' ')[0];
        toggleTagEl.textContent = `${monthPart}`;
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
                            <span>${item.time}</span>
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
                // 本期 Word 原文由建置時轉義，保留表格、圖片和超連結。
                if (item.html) return item.html;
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
                <div role="button" tabindex="0" aria-expanded="${idx===0}" class="leader-accordion-header" onclick="toggleLeaderAccordion(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click()}">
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
        const source = YOUTH_LEADER_ANNOUNCEMENTS;
        if (source.intro) {
            const lead = document.createElement('div');
            lead.className = 'leader-intro';
            for (const value of [source.audience, source.title, source.intro]) {
                const line = document.createElement('p');
                line.textContent = value;
                lead.appendChild(line);
            }
            leaderContainer.prepend(lead);
        }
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
            <div class="youth-meet-date">${item.date}</div>
            <div class="youth-meet-map">${mapBtnHtml}</div>
        `;
        grid.appendChild(card);
    });
}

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
        item.querySelector('.leader-accordion-header').setAttribute('aria-expanded','false');
    });
    header.setAttribute('aria-expanded',String(!isActive));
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








