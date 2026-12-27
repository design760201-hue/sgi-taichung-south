// 將首頁三位夥伴的向量五官接到側身姿勢，另繪左臂及手勢。圖形只使用本站固定路徑。
(() => {
  'use strict';
  let duty;
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const mobile = matchMedia('(max-width:768px)');
  if (!Element.prototype.animate) return;

  // 正面五官以雙眼中點為原點；髮型和衣服區分三位夥伴。
  const hair = {
    glasses: `<path fill="#0c151b" d="M-162 4 L-179 -8Q-210 -54 -200 -115L-220 -91Q-206 -160 -143 -199Q-108 -233 -52 -232Q6 -278 74 -235Q144 -235 178 -166Q215 -120 180 -9L158 9 148 -71Q114 -96 94 -149Q87 -104 32 -84Q50 -117 38 -151Q9 -96 -55 -78L-43 -123Q-98 -78 -134 -77Z"/>
      <path d="M-157 -129 Q-135 -173 -103 -180 M-124 -128 Q-102 -158 -81 -163" fill="none" stroke="white" stroke-width="8"/>`,
    yellow: `<path fill="#0c151b" d="M-161 7L-187 -15Q-207 -17 -224 -49L-201 -47Q-222 -92 -207 -127L-229 -107Q-219 -151 -177 -170Q-200 -187 -197 -209Q-167 -188 -124 -219Q-45 -279 33 -238Q103 -261 156 -205Q187 -179 216 -192Q215 -170 195 -151Q220 -130 218 -94L200 -111Q211 -51 180 -12L162 9Q155 -63 125 -86Q91 -100 75 -149Q59 -174 32 -162Q-1 -183 -9 -133Q-19 -88 -70 -71Q-49 -103 -70 -131Q-86 -92 -139 -71Z"/>
      <path d="M-158 -162Q-135 -167 -106 -196M-128 -152Q-103 -165 -86 -184M117 -190Q137 -165 160 -162" fill="none" stroke="white" stroke-width="8"/>`,
    blue: `<path fill="#0c151b" d="M-165 12 L-183 -16 Q-211 -63 -192 -114 L-218 -106 Q-209 -143 -167 -165 L-190 -178 L-137 -187 L-158 -218 L-88 -207 L-112 -241 Q-68 -241 -12 -213 L-26 -249 Q18 -243 56 -208 L56 -239 Q98 -231 121 -190 L139 -219 Q161 -197 160 -160 L195 -174 L184 -137 L211 -147 Q206 -113 191 -97 Q211 -58 182 -11 L161 12 L144 -71 Q116 -96 80 -102 L92 -80 Q35 -98 19 -120 L30 -88 Q-13 -93 -44 -119 L-41 -91 Q-89 -96 -112 -122 L-139 -72Z"/>
      <path fill="none" stroke="#fff" stroke-width="8" d="M-84 -171Q-62 -175 -30 -154M-68 -146Q-54 -145 -39 -135"/>`
  };
  function face(friend) {
    const style = friend === 'duty' ? 'blue' : friend;
    const glasses = style === 'glasses';
    return `<g class="friend-${style}">
      <path d="M-165 -10 C-215 -41 -237 38 -193 69 Q-177 81 -158 78
        C-132 158 -63 201 0 201 C67 201 136 151 157 78
        C221 81 234 -31 166 -10 L155 -135 L65 -198 L-97 -178 L-145 -165Z"/>
      ${hair[style]}
      <g fill="none" stroke-width="11">
        <path d="M-194 18 Q-176 12 -173 40 M194 18 Q176 12 173 40 M-2 22 Q-10 40 1 45"/>
        <path d="M-105 -53 Q-78 -76 -45 -60 M45 -60 Q77 -76 105 -53"/>
      </g>
      ${glasses ? `<g fill="none" stroke-width="13">
        <path d="M-157 -2L-125 0 M-16 -3Q0 -14 16 -3 M125 0L157 -2"/>
        <circle cx="-71" cy="5" r="53"/><circle cx="71" cy="5" r="53"/></g>` : ''}
      <g class="friend-eyes" stroke="none" fill="#0c151b">
        ${[-1,1].map(side => `<g transform="translate(${side*69} 6)">
          <g class="peek-eye"><ellipse rx="15" ry="21"/><circle fill="white" cx="-4" cy="-7" r="5"/></g>
        </g>`).join('')}
      </g>
      <path fill="#ffda32" stroke-width="11" d="M-58 83 Q0 95 58 83 C47 166 -46 166 -58 83Z"/>
    </g>`;
  }
  // 執勤表沿用短髮夥伴的笑臉。胸章依制服照片簡化，避免小尺寸文字糊成一團。
  const blazer = '#09616a';
  const breastBadge = `<g class="duty-badge" transform="translate(163 332) scale(.93)" stroke-width="7">
    <path fill="#ffd967" d="M0 -73 Q20 -58 54 -57 L54 -10 Q54 36 0 58 Q-54 36 -54 -10 L-54 -57 Q-20 -58 0 -73Z"/>
    <path fill="#132e49" stroke="none" d="M0 -59 Q19 -47 42 -46 L42 -10 Q42 24 0 44 Q-42 24 -42 -10 L-42 -46 Q-19 -47 0 -59Z"/>
    <path fill="none" stroke="#fffced" stroke-width="12" d="M24 -28 C11 -46 -25 -37 -21 -19 C-18 -2 21 -14 21 6 C21 22 -9 31 -25 13"/>
    <path fill="#ffe782" d="M-55 29 Q0 57 55 29 L51 55 Q0 78 -51 55Z"/>
  </g>`;
  const dutyFront = `<g stroke-width="11">
    <path d="M-78 -165 L-92 -13 Q8 101 109 -12 L86 -175Z"/>
    <path d="M-113 -18 L10 326 L128 -19 L13 42Z"/>
    <path fill="#0b565d" d="M-10 95 L-40 220 L14 324 L63 216 L33 95Z"/>
    <path fill="#d2eee7" stroke="none" d="M-13 131 L34 105 L42 137 L-22 176Z M-33 214 L50 166 L56 199 L-18 245Z M-2 273 L31 255 L12 306Z"/>
    <path fill="#107079" d="M-31 69 L12 44 L55 69 L35 107 L-10 107Z"/>
    <path d="M-96 -48 L13 43 L-53 120 L-124 -1Z M112 -49 L13 43 L78 120 L139 0Z"/>
    <path fill="#147580" d="M-124 -13 L-215 57 L-173 75 L-193 97 L17 332 Q-63 171 -124 -13Z"/>
    <path fill="#147580" d="M138 -13 L234 44 L190 66 L211 86 L14 333 Q93 140 138 -13Z"/>
    <path fill="none" d="M13 333 Q44 513 186 776 M108 249 L222 247 M143 609 L252 606"/>
    <circle cx="158" cy="55" r="12" fill="#ffdb62" stroke-width="6"/>
    <g fill="#ffda57" stroke-width="9">
      <circle cx="43" cy="367" r="20"/><circle cx="91" cy="501" r="20"/>
    </g>
    <path stroke="#fff7ce" stroke-width="6" d="M35 365 L40 360 M83 499 L88 494"/>
    ${breastBadge}
  </g>`;
  const uniformCuff = `<g>
    <path class="peek-cuff" d="M-62 -373 Q0 -359 62 -373 Q68 -375 69 -366 L72 -312
      Q0 -291 -72 -312 L-69 -366 Q-68 -375 -62 -373Z" stroke-width="12"/>
    <path fill="${blazer}" d="M-73 -289 L-77 -346 Q0 -328 77 -346 L73 -289"/>
    <g fill="#ffdb62" stroke-width="7">
      <circle cx="47" cy="-307" r="11"/><circle cx="49" cy="-268" r="11"/>
    </g>
  </g>`;
  // 以頸部為原點，肩膀、衣襬與身體一起向右傾。
  const shirt = 'M-400 1140V54L-146 -5Q-22 93 115 0Q253 19 302 101C305 289 309 399 288 555Q278 754 228 1022L195 1150Z';
  const outfits = {
    duty: `<path fill="${blazer}" d="M-110 -5 L-265 69 L-249 217 Q-177 460 -68 653 L179 1085 L430 1085 L430 47 L110 -9Z"/>`,
    glasses: `
      <path d="${shirt}"/>
      <clipPath id="news-shirt"><path d="${shirt}"/></clipPath>
      <path clip-path="url(#news-shirt)" fill="none" stroke-width="24" d="M-360 96Q-115 125 53 108M-360 203Q-4 232 324 212M-340 302Q-25 334 331 324M-303 416Q-63 436 338 438M-258 522Q49 548 320 549M-180 635Q71 654 310 659M-158 740Q20 766 294 768M-100 858L271 877M-56 970L268 980"/>
    `,
    yellow: `
      <path fill="#ffda32" d="M-400 1150V63L-233 10Q-245 -70 -170 -88L163 -101Q216 -92 218 -58Q255 -40 238 29Q311 90 301 243C297 458 246 668 270 753L240 790 260 818 196 1125Z"/>
    `,
    blue: `
      <path fill="#48bfea" d="M-399 1160V73Q-302 23 -177 6L-116 -35 137 -43 216 5Q311 88 301 235Q288 568 228 1033L232 1163Z"/>
    `
  };
  const collars = {
    duty: dutyFront,
    glasses: `
      <path d="M-147 -8Q-136 111 4 121Q126 127 157 10L91 -48 -62 -52Z"/>
      <path d="M-90 -169Q-81 -64 -109 13C-90 104 103 121 118 16L83 -166Z"/>
    `,
    yellow: `
      <path d="M-86 -176L-110 40 0 145 142 30 89 -185Z"/>
      <path fill="none" d="M-106 53Q-26 117 118 46"/>
      <path fill="#ffda32" d="M-23 176Q-189 87 -232 9Q-213 -41 -112 -43L-102 37 -152 13 0 151Q81 94 169 6Q141 6 117 23L112 -58Q228 -92 237 30Q169 129 30 180"/>
      <path d="M-96 159Q-97 134 -69 146Q-60 151 -66 179Q-89 337 -72 412Q-64 438 -85 445Q-111 449 -108 419Q-121 303 -96 159Z
               M63 157Q66 135 88 139Q103 143 99 162Q79 292 94 397Q98 427 81 433Q58 434 58 410Q37 302 63 157Z" stroke-width="11"/>
      <path fill="none" d="M-99 403L-76 401M61 389L91 386M205 691L240 738M-116 667L97 687Q134 800 231 870L205 976M143 751L190 807M230 800L183 784M90 967L214 974"/>
    `,
    blue: `
      <path d="M-114 -144L-103 38 -122 930 115 940 145 96 86 -173Z"/>
      <path fill="none" d="M-112 52Q-5 148 131 57M-102 93Q20 177 113 111M112 200Q162 580 85 948M-91 180L-69 908"/>
      <path fill="#48bfea" d="M-127 -32Q-205 15 -233 150L-162 117 -86 194Q-123 60 -127 -32ZM111 -51Q214 -6 259 154L171 122 112 210Q152 59 111 -51Z"/>
      <g fill="white" stroke-width="10">
        <circle cx="156" cy="270" r="11"/><circle cx="172" cy="435" r="12"/>
        <circle cx="173" cy="600" r="12"/><circle cx="160" cy="762" r="12"/>
      </g>
      <path fill="none" d="M223 658L248 699M217 766L186 813M176 354L237 374"/>
    `
  };
  // 掌心朝外的左手。腕關節是局部原點，拇指在橈側，掌根藏在袖口內。
  const palm = `<g class="friend-wave" stroke-width="13">
    <path d="M-39 54 C-37 14 -38 0 -52 -12
      C-76 -31 -83 -59 -103 -79 C-115 -92 -120 -106 -110 -114
      C-99 -123 -83 -114 -71 -100 Q-52 -77 -51 -95
      C-51 -121 -67 -166 -70 -194 C-73 -219 -45 -224 -39 -199
      L-22 -137 Q-16 -118 -16 -137 L-22 -222
      C-24 -248 6 -250 10 -225 Q15 -184 15 -138
      Q16 -124 20 -137 L32 -205 C38 -232 65 -225 64 -202
      Q62 -172 51 -119 Q50 -107 57 -119 L80 -157
      C92 -178 116 -163 107 -144 C100 -126 80 -95 77 -81
      C73 -65 70 -42 53 -22 Q36 -3 39 54 Z"/>
    <path fill="none" stroke-width="10" d="M-55 -89 Q-24 -74 -21 -41"/>
  </g>`;
  // 肘與肩接近等高，前臂立在臉旁。上下臂在肘心相接，共用半徑 100 的外緣。
  const upper = 'M284 682 Q365 695 451 718 Q562 750 680 748 A100 100 0 0 1 680 948 Q539 948 374 907 Q383 865 354 821';
  const sleeve = 'M-115 -16 Q-94 -55 -97 -117 C-98 -183 -76 -263 -69 -320 L69 -320 C79 -211 101 -131 100 0 A100 100 0 0 1 0 100';
  function portrait(friend) {
    const jacket = friend === 'blue';
    const uniform = friend === 'duty';
    const striped = friend === 'glasses';
    const color = {glasses:'#fff', yellow:'#ffda32', blue:'#48bfea', duty:blazer}[friend];
    const width = uniform ? 990 : 900;
    // 僅反轉動作方向，五官和前襟再反轉一次，確保左胸徽章和 S 字正向。
    const torso = uniform ? 'translate(328 632) rotate(15) scale(-1 1)' : 'translate(173 632) rotate(24)';
    const shoulder = uniform ? 'M309 660 Q380 682 458 709 Q584 750 680 748 A100 100 0 0 1 680 948 Q536 948 421 907 Q423 860 389 828' : upper;
    return `<svg viewBox="0 0 ${width} 1720" width="${width}" height="1720" fill="#fff" stroke="#0c151b" stroke-width="15"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <g transform="${uniform ? 'translate(990 0) scale(-1 1)' : ''}">
      <g transform="${torso}">
        ${outfits[friend]}
      </g>
      <g transform="translate(${uniform ? 90 : 0} 0)">
      <g class="peek-shoulder">
        <path fill="${color}" d="${shoulder}"/>
        ${striped ? `<clipPath id="news-shoulder"><path d="${upper}"/></clipPath>
          <path clip-path="url(#news-shoulder)" fill="none" stroke-width="23"
            d="M462 688 Q424 819 419 949 M565 701 Q530 814 528 960"/>` : ''}
        <g class="peek-arm">
          <g transform="translate(680 848) rotate(7)">
            <path fill="${color}" d="${sleeve}"/>
            ${striped ? `<clipPath id="news-sleeve"><path d="${sleeve}"/></clipPath>
              <path clip-path="url(#news-sleeve)" fill="none" stroke-width="23"
                d="M-111 -226 Q-8 -198 111 -226 M-115 -130 Q-5 -102 114 -130 M-112 -34 Q-9 2 113 -34"/>` :
              '<path fill="none" stroke-width="13" d="M-98 -94 Q-57 -75 -44 -44"/>'}
            <g transform="translate(0 -386) rotate(-4)">
              <g class="peek-hand">${palm}</g>
            </g>
            ${uniform ? uniformCuff : `<path class="peek-cuff" fill="${color}" d="M-65 -373 Q0 -358 65 -373 Q77 -375 79 -362 L83 -307
              Q84 -298 74 -295 Q0 -275 -74 -295 Q-84 -298 -83 -307 L-79 -362 Q-78 -375 -65 -373Z"/>
            ${jacket ? '<circle cx="47" cy="-332" r="11" stroke-width="8"/>' : ''}`}
          </g>
        </g>
      </g>
      </g>
      <g transform="${torso}">
        ${collars[friend]}
        <g class="peek-head"><g transform="translate(0 -227) rotate(${uniform ? 9 : -16})">${face(friend)}</g></g>
      </g>
      <g transform="translate(${uniform ? 90 : 0} 0)">
      <g class="peek-rays" stroke-width="15" fill="none">
        <path d="M655 146L645 112 M719 135L733 83 M780 155L816 124"/>
      </g>
      </g>
      <g fill="#ffda32" stroke-width="14" transform="translate(${uniform ? 90 : 0} 0)">
        <path class="peek-spark" d="M82 76Q91 131 146 139Q90 148 82 204Q74 149 17 139Q76 131 82 76Z"/>
        <path class="peek-spark" d="M502 80Q509 120 544 128Q509 133 502 176Q493 133 457 128Q493 120 502 80Z"/>
      </g>
      </g>
    </svg>`;
  }

  // 導覽列的上緣是 y=595，袖子與身體在後側，只有指尖越過邊緣。
  function fromBelow(friend) {
    const color = {glasses:'#fff',yellow:'#ffda32',blue:'#48bfea'}[friend];
    const shoulders = friend === 'glasses'
      ? '<path fill="none" stroke-width="21" d="M298 578L806 578"/>'
      : friend === 'yellow'
        ? '<path fill="#ffda32" d="M424 497Q369 507 371 546L471 618H629L729 546Q731 507 676 497Z"/>'
        : '<path fill="#48bfea" d="M454 499L371 568L438 562L455 617H645L662 562L729 568L646 499Z"/>';
    const grip = `<path d="M-76 -11 C-77 -58 -51 -93 -12 -96 Q34 -105 67 -69 Q89 -45 88 -13
      C88 18 58 20 49 1 C48 29 13 33 9 7 C4 37 -30 32 -32 9 C-38 31 -76 27 -76 -11Z"/>
      <path fill="none" stroke-width="12" d="M-32 9Q-36 -18 -26 -38 M9 7Q6 -23 12 -42 M49 1Q49 -21 51 -27"/>`;
    return `<svg viewBox="0 0 1100 622" width="1100" height="622" fill="white" stroke="#0c151b" stroke-width="15"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <clipPath id="peek-ledge"><path d="M0 0H1100V595H0Z"/></clipPath>
      <g clip-path="url(#peek-ledge)">
        <g class="peek-rise">
          <path fill="${color}" d="M298 644 Q337 530 487 516 H613 Q763 530 802 644Z"/>
          ${shoulders}
          <path d="M472 432 L465 526 Q545 620 635 526 L628 432Z"/>
          <g transform="translate(550 319)"><g class="peek-head">${face(friend)}</g></g>
          <g fill="#ffda32" stroke-width="13">
            <path class="peek-spark" d="M258 170 Q265 217 307 224 Q262 230 258 278 Q248 232 209 224 Q251 215 258 170Z"/>
            <path class="peek-spark" d="M831 109Q836 143 868 147Q836 154 831 188Q823 154 793 147Q823 141 831 109Z"/>
          </g>
        </g>
      </g>
      <g transform="translate(239 589)"><g class="peek-grip">${grip}</g></g>
      <g transform="translate(861 589) scale(-1 1)"><g class="peek-grip">${grip}</g></g>
    </svg>`;
  }

  function peekUp(el) {
    const svg = el.querySelector('svg');
    const rise = (part, distance, start, end) => part.animate([
      {offset:0,transform:'translateY('+distance+'px)',easing:'cubic-bezier(.23,.77,.26,1)'},
      {offset:start,transform:'translateY(0px)'},
      {offset:end,transform:'translateY(0px)',easing:'cubic-bezier(.53,0,.68,.8)'},
      {offset:1,transform:'translateY('+distance+'px)'}
    ],{duration:3400, fill:'both'});
    const hands = svg.querySelectorAll('.peek-grip');
    const last = rise(hands[0],145,.14,.885);
    rise(hands[1],165,.175,.85);
    svg.querySelector('.peek-rise').animate([
      {offset:0, transform:'translateY(635px)',easing:'cubic-bezier(.22,.71,.26,1)'},
      {offset:.29, transform:'translateY(0px)'},
      {offset:.72, transform:'translateY(0px)', easing:'cubic-bezier(.58,0,.7,.85)'},
      {offset:1, transform:'translateY(635px)'}
    ],{delay:235,duration:2810,fill:'both'});
    const head = svg.querySelector('.peek-head');
    head.style.transformOrigin='0 161px';
    head.animate({transform:['rotate(-5deg)','rotate(0deg)','rotate(6deg)','rotate(0deg)']},
      {delay:505,duration:2160,easing:'ease-in-out'});
    blink(svg);
    sparkle(svg);
    return last;
  }

  function chooseEdge() {
    if (duty) return 'right';
    // 同一分頁交替兩種問候。儲存被停用時不影響使用。
    try {
      const key='south:news-peek-edge';
      const edge=sessionStorage.getItem(key)==='bottom' ? 'left' : 'bottom';
      sessionStorage.setItem(key,edge);
      return edge;
    } catch { return 'bottom'; }
  }

  // 桌面只用視窗兩側的空白區。執勤表比較寬，必要時改用表格下方的留白。
  function desktopSpace(ceiling) {
    const content = document.querySelector('#page-main > section:not([hidden]) > .container, #page-main > section.container:not([hidden])');
    const footer = document.querySelector('footer.site-end');
    if (!content || !footer) return;
    const box = content.getBoundingClientRect();
    const floor = Math.min(innerHeight, footer.getBoundingClientRect().top) - 14;
    const margin = duty ? document.documentElement.clientWidth - box.right : box.left;
    const ratio = (duty ? 990 : 900) / 1720;
    const maxWidth = Math.min(380, innerHeight * .36);
    let width = Math.min(margin - 12, (floor - ceiling) * ratio, maxWidth);
    let start = ceiling;
    // 只在側邊太窄時考慮下方，變換位置前一併檢查整張插圖的高度。
    if (width < 150) {
      const below = Math.max(ceiling, box.bottom + 16);
      const available = Math.min((floor - below) * ratio, maxWidth);
      if (available > width) {
        start = below;
        width = available;
      }
    }
    // 窄視窗使用小型側身人物，點按仍會穿透並收起。
    if (width < 76) {
      start = ceiling;
      width = Math.min(116, (floor - ceiling) * ratio);
      if (width <= 0) return;
    }
    const top = start + (floor - start - width / ratio) * .42;
    return {width, top, edge: duty ? 'right' : 'left'};
  }

  // 手機的側邊動畫以 390 × 844 為基準。下方探頭貼齊浮動導覽列。
  function findSpace() {
    if (document.querySelector('dialog[open], .modal-overlay.active, #hamburger[aria-expanded="true"], .contact[open]')) return;
    const ceiling = document.querySelector('#main-header').getBoundingClientRect().bottom + 8;
    if (!mobile.matches) return desktopSpace(ceiling);
    const dock = document.querySelector('.mobile-bottom-nav');
    if (!dock?.offsetHeight) return;
    const floor = dock.getBoundingClientRect().top - 14;
    if (floor <= ceiling) return;
    const edge = chooseEdge();
    if (edge === 'bottom') {
      const rect = dock.getBoundingClientRect();
      const width = Math.min(388, rect.width * .93, (rect.top - ceiling) * 1100/595);
      const top = rect.top - width * 595/1100;
      return {width, top, edge};
    }
    const artWidth = duty ? 990 : 900;
    const width = Math.min(305, innerWidth * .68, (floor - ceiling) * 840/1720) * artWidth/840;
    const top = Math.max(ceiling, Math.min(innerHeight * .14, floor - width * 1720/artWidth));
    return {width, top, edge};
  }

  // 同一分頁隨機輪流走訪，三位都出場過才重新抽。
  function chooseFriend() {
    const names = ['glasses','yellow','blue'];
    const key = 'south:friends-seen';
    let seen = [];
    try {
      const prior = JSON.parse(sessionStorage.getItem(key));
      if (Array.isArray(prior)) seen = names.filter(k => prior.includes(k));
    } catch {}
    if (seen.length === names.length) seen = [];
    const options = names.filter(k => !seen.includes(k));
    const person = options[Math.floor(Math.random()*options.length)];
    try { sessionStorage.setItem(key, JSON.stringify([...seen,person])); } catch {}
    return person;
  }

  function blink(svg) {
    for (const eye of svg.querySelectorAll('.peek-eye')) {
      eye.animate([{transform:'scaleY(1)'},{transform:'scaleY(.09)'},{transform:'scaleY(1)'}],{duration:175,delay:1340});
    }
  }

  function sparkle(svg) {
    svg.querySelectorAll('.peek-spark').forEach((spark,i) => {
      spark.style.transformBox='fill-box';
      spark.style.transformOrigin='center';
      spark.animate([
        {transform:'scale(0) rotate(-30deg)'},{transform:'scale(1.08) rotate(6deg)',offset:.24},
        {transform:'scale(.74) rotate(-6deg)',offset:.52},{transform:'scale(1) rotate(9deg)',offset:.75},
        {transform:'scale(0) rotate(0deg)'}
      ],{duration:1750,delay:i?875:545,fill:'both',easing:'ease-in-out'});
    });
  }

  function visit(el, friend) {
    const svg = el.querySelector('svg');
    const blue = friend === 'blue', shy = friend === 'glasses';
    function pose(selector, origin, delay, duration, frames) {
      const part = svg.querySelector(selector);
      part.style.transformOrigin = origin;
      part.animate(frames.map(([offset, transform]) => ({
        offset, transform, easing:'cubic-bezier(.42,0,.34,1)'
      })), {delay,duration});
    }
    const offscreen = duty ? 'translateX(105%) rotate(9deg)' : 'translateX(-105%) rotate(-9deg)';
    const arrive = svg.animate([
      {offset:0,transform:offscreen,easing:'cubic-bezier(.25,.68,.27,1)'},
      {offset:.20,transform:'translateX(0) rotate(0deg)'},
      {offset:.81,transform:'translateX(0) rotate(0deg)',easing:'cubic-bezier(.58,0,.7,.85)'},
      {offset:1,transform:offscreen}
    ], {duration:3400, fill:'both'});
    pose('.peek-head','0px -35px',360,2350,[
      [0,'rotate(0)'],[.23,'rotate(-5deg)'],[.5,'rotate(3deg)'],
      [.74,'rotate(-2deg)'],[1,'rotate(0)']
    ]);
    blink(svg);
    // 先抬肘，前臂帶動手掌左右招呼，手腕比前臂稍慢換向。
    const reach = shy ? 9 : blue ? 10 : 8;
    pose('.peek-shoulder','318px 796px',0,3400,[
      [0,'rotate(6deg)'],[.20,'rotate(0)'],[.46,'rotate(-1deg)'],
      [.76,'rotate(0)'],[.81,'rotate(0)'],[1,'rotate(5deg)']
    ]);
    pose('.peek-arm','680px 848px',490,2100,[
      [0,'rotate(0)'],[.13,'rotate(-2deg)'],[.32,'rotate(2deg)'],
      [.51,'rotate(-2deg)'],[.71,'rotate(2deg)'],[1,'rotate(0)']
    ]);
    pose('.peek-hand','0px 0px',570,1890,[
      [0,'rotate(0)'],[.16,'rotate(-'+reach+'deg)'],[.36,'rotate('+reach+'deg)'],
      [.57,'rotate(-'+reach+'deg)'],[.78,'rotate('+reach+'deg)'],[1,'rotate(0)']
    ]);
    pose('.peek-rays','721px 210px',520,1860,[
      [0,'rotate(0)'],[.2,'rotate(-10deg)'],[.4,'rotate(12deg)'],[.62,'rotate(-9deg)'],[.83,'rotate(11deg)'],[1,'rotate(0)']
    ]);
    sparkle(svg);
    return arrive;
  }

  let timer, visitor, lifetime;
  const listen = (target, event, fn) => target.addEventListener(event, fn, {passive:true,signal:lifetime.signal});
  function close() {
    clearTimeout(timer);
    lifetime?.abort();
    visitor?.remove();
    visitor = null;
  }
  function show() {
    if (document.hidden || !motion.matches || document.activeElement?.matches('input,select,textarea')) return close();
    const space = findSpace();
    if (!space) return close();
    // 制服只在執勤表顯示，不消耗一般人物的隨機名額。
    const friend = duty ? 'duty' : chooseFriend();
    visitor = document.createElement('div');
    visitor.className = duty ? 'duty-peek' : 'news-peek';
    visitor.setAttribute('aria-hidden','true');
    visitor.dataset.friend = friend;
    visitor.dataset.edge = space.edge;
    const bottom = space.edge === 'bottom';
    visitor.style.top = space.top + 'px';
    visitor.style.width = space.width + 'px';
    visitor.innerHTML = bottom ? fromBelow(friend) : portrait(friend);
    document.body.append(visitor);
    // 若本頁樣式未載入，略過插畫，保留原本版面與操作。
    if (getComputedStyle(visitor).pointerEvents !== 'none') return close();
    const arrival = bottom ? peekUp(visitor) : visit(visitor,friend);
    const owner = lifetime;
    arrival.onfinish = arrival.oncancel = () => { if (lifetime === owner) close(); };
  }
  // 每次進頁一次，包含由上一頁、下一頁快取還原。切換分頁不重播。
  function enter() {
    close();
    if (!motion.matches) return;
    duty = document.body.dataset.page === 'duty';
    lifetime = new AbortController();
    function start() {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', start);
      listen(document, 'visibilitychange', close);
      for (const type of ['pointerdown','keydown','wheel','touchmove']) listen(window,type,close);
      timer = setTimeout(() => {
        show();
        if (visitor) {
          listen(window,'resize',close);
          listen(window,'scroll',close);
        }
      }, 120);
    }
    if (document.hidden) listen(document,'visibilitychange',start);
    else start();
  }
  document.addEventListener('south:enter',enter);
  window.addEventListener('pagehide',close);
  window.addEventListener('pageshow',event => { if (event.persisted) enter(); });
  motion.addEventListener('change',close);
  enter();
})();
