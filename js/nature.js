/* =========================================================
   🪨 뒷뜰 암석 깨기 (v7.2) — 1인칭 숲속 탐험!
   · 넓고 시원한 수채화 숲길 무대를 1인칭 시선으로 둘러보며
     햇살에 반짝이는 숨은 돌멩이를 찾아요
   · 돌을 톡! → 1인칭 나무 망치가 탕! 탕! → 돌이 쩍— 갈라지며
     무지개 돌·황금 돌·보라 수정… 반짝 보석이 돋보기 렌즈에 쏙—!
   · 찾은 보석은 🪨 암석함 (n/10) → 보기 서랍에 차곡차곡
     (서랍 안에 🧹 암석함 비우기 · 🌲 다음 숲으로)
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const $id = id => document.getElementById(id);

  /* 10가지 숨은 보석 — 서로 다른 빛깔과 이야기 */
  const ITEMS = [
    { id:'rainbow',  icon:'🌈', name:'무지개 돌',   desc:'일곱 빛깔이 층층이 번져요',   col:'#ff9ecb' },
    { id:'gold',     icon:'✨', name:'황금 돌',     desc:'금빛 가루가 반짝반짝 뿌려졌어요', col:'#ffcf4d' },
    { id:'violet',   icon:'💜', name:'보라 수정',   desc:'보랏빛이 은은하게 돌아요',     col:'#b58cff' },
    { id:'sea',      icon:'💙', name:'바다 보석',   desc:'푸른 바다가 그대로 담겼어요',   col:'#6fb8ff' },
    { id:'cherry',   icon:'💗', name:'벚꽃 석영',   desc:'봄 벚꽃빛이 살포시 들어 있어요', col:'#ff9fbe' },
    { id:'emerald',  icon:'💚', name:'에메랄드',   desc:'초록 숲의 기운이 반짝여요',     col:'#6fd88f' },
    { id:'amber',    icon:'🧡', name:'노을 호박',   desc:'따뜻한 노을빛이 꿀처럼 빛나요', col:'#ffab5e' },
    { id:'star',     icon:'⭐', name:'별빛 돌',     desc:'별처럼 뾰족한 무늬가 있어요',   col:'#ffe27a' },
    { id:'heart',    icon:'🤍', name:'하트 수정',   desc:'하트 모양으로 동글동글해요',   col:'#fff1f6' },
    { id:'flower',   icon:'🌸', name:'꽃무늬 돌',   desc:'꽃잎 무늬가 살포시 새겨졌어요', col:'#ffb3d1' }
  ];
  const TOTAL = ITEMS.length;

  /* 숲길 무대 위 돌멩이 자리 — 멀수록 작고(near=0.62) 가까울수록 큼(near=1) */
  const SPOTS = [
    { x:20, y:45, s:11.5, z:2 },
    { x:74, y:43, s:11.0, z:2 },
    { x:47, y:52, s:13.5, z:3 },
    { x:14, y:61, s:15.5, z:4 },
    { x:82, y:59, s:15.0, z:4 },
    { x:36, y:69, s:17.5, z:5 },
    { x:68, y:71, s:17.5, z:5 },
    { x:18, y:84, s:21.0, z:7 },
    { x:51, y:88, s:22.5, z:8 },
    { x:85, y:78, s:20.0, z:7 }
  ];

  let state = 'idle';        // idle | hammer | reveal
  let activeId = null;
  let collected = [];        // 이번 숲에서 찾은 보석 id
  let layout = [];           // [{item, spot}] — 이번 숲의 배치
  let forestIdx = 0;
  let timers = [];
  const els = {};
  const rocks = {};

  function after(ms, fn){
    const id = setTimeout(() => { const i = timers.indexOf(id); if(i >= 0) timers.splice(i, 1); fn(); }, ms);
    timers.push(id); return id;
  }
  function clearTimers(){ while(timers.length) clearTimeout(timers.pop()); }
  function itemById(id){ return ITEMS.find(i => i.id === id); }
  function isGot(id){ return collected.indexOf(id) >= 0; }
  function refreshName(){ /* 이름 표시 없음 — 1인칭 탐험 */ }

  function shuffle(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- 숲 만들기 : 자리 섞기 + 보석 섞기 ---------- */
  function makeForest(shuffleSpots){
    const spots = shuffleSpots ? shuffle(SPOTS) : SPOTS.slice();
    const items = shuffleSpots ? shuffle(ITEMS) : ITEMS.slice();
    layout = spots.map((sp, i) => ({ item: items[i], spot: sp }));
  }

  /* ---------- 무대 그리기 ---------- */
  const SVG_DEFS =
    '<svg id="rk-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<radialGradient id="rkGradA" cx="34%" cy="26%" r="86%">' +
          '<stop offset="0%" stop-color="#fbfaf5"/>' +
          '<stop offset="42%" stop-color="#d6d7dc"/>' +
          '<stop offset="100%" stop-color="#878d9b"/>' +
        '</radialGradient>' +
        '<linearGradient id="rkGradShade" x1="0" y1="0" x2="0.7" y2="1">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity=".35"/>' +
          '<stop offset="55%" stop-color="#6c7280" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#4c5160" stop-opacity=".55"/>' +
        '</linearGradient>' +
        '<linearGradient id="rkWood" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#f2d2a2"/>' +
          '<stop offset="48%" stop-color="#d39a5c"/>' +
          '<stop offset="100%" stop-color="#9c6730"/>' +
        '</linearGradient>' +
        '<linearGradient id="rkWoodDark" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#c98e50"/>' +
          '<stop offset="100%" stop-color="#7c4e20"/>' +
        '</linearGradient>' +
        '<filter id="rkWater" x="-12%" y="-12%" width="124%" height="124%">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="11" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter>' +
        '<clipPath id="rkClipL"><path d="M0 0 H60 L53 24 L62 42 L51 60 L60 78 L56 100 H0 Z"/></clipPath>' +
        '<clipPath id="rkClipR"><path d="M120 0 H60 L53 24 L62 42 L51 60 L60 78 L56 100 H120 Z"/></clipPath>' +
        '<g id="rkStone">' +
          '<path d="M14 74 C4 60 8 38 26 26 C42 12 74 8 94 20 C112 30 114 56 104 72 C94 88 66 94 44 90 C30 88 20 82 14 74 Z" fill="url(#rkGradA)" stroke="#5d6270" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<path d="M14 74 C4 60 8 38 26 26 C42 12 74 8 94 20 C112 30 114 56 104 72 C94 88 66 94 44 90 C30 88 20 82 14 74 Z" fill="url(#rkGradShade)"/>' +
          '<ellipse cx="45" cy="34" rx="20" ry="10" transform="rotate(-16 45 34)" fill="#ffffff" opacity=".46"/>' +
          '<ellipse cx="84" cy="42" rx="12" ry="7" transform="rotate(22 84 42)" fill="#ffffff" opacity=".22"/>' +
          '<g fill="#6e7482" opacity=".32">' +
            '<circle cx="36" cy="58" r="3.2"/><circle cx="58" cy="70" r="2.4"/><circle cx="74" cy="60" r="3"/><circle cx="48" cy="78" r="2.2"/><circle cx="90" cy="52" r="2"/><circle cx="26" cy="44" r="2"/><circle cx="64" cy="46" r="1.8"/>' +
          '</g>' +
          '<path d="M12 72 C22 82 40 90 58 92 C44 88 30 80 22 68 Z" fill="#7ba364" opacity=".5"/>' +
          '<g fill="#9ab777" opacity=".55"><ellipse cx="24" cy="72" rx="7" ry="3" transform="rotate(28 24 72)"/><ellipse cx="32" cy="80" rx="6" ry="2.6" transform="rotate(18 32 80)"/></g>' +
        '</g>' +
      '</defs>' +
    '</svg>';

  function rockSvg(){
    return '<svg class="rk-rock-svg" viewBox="0 0 120 102" aria-hidden="true" focusable="false">' +
      '<g class="rk-full" filter="url(#rkWater)"><use href="#rkStone"/></g>' +
      '<g class="rk-half rk-half-l" clip-path="url(#rkClipL)" filter="url(#rkWater)"><use href="#rkStone"/></g>' +
      '<g class="rk-half rk-half-r" clip-path="url(#rkClipR)" filter="url(#rkWater)"><use href="#rkStone"/></g>' +
      '<path class="rk-crack-line" d="M58 4 L52 22 L62 40 L50 58 L60 76 L55 98" fill="none" stroke="#3d424f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  }
  function hammerSvg(){
    return '<svg viewBox="0 0 170 170" aria-hidden="true" focusable="false">' +
      '<g transform="rotate(24 108 150)">' +
        '<rect x="98" y="46" width="21" height="120" rx="10.5" fill="url(#rkWood)" stroke="#7c4e20" stroke-width="2.4"/>' +
        '<rect x="102" y="58" width="5" height="96" rx="2.5" fill="#fff2d8" opacity=".45"/>' +
      '</g>' +
      '<g transform="rotate(24 108 150)">' +
        '<rect x="22" y="14" width="122" height="54" rx="19" fill="url(#rkWood)" stroke="#7c4e20" stroke-width="2.8"/>' +
        '<rect x="22" y="14" width="27" height="54" rx="13.5" fill="url(#rkWoodDark)" stroke="#7c4e20" stroke-width="2.4"/>' +
        '<rect x="117" y="14" width="27" height="54" rx="13.5" fill="url(#rkWoodDark)" stroke="#7c4e20" stroke-width="2.4"/>' +
        '<rect x="56" y="20" width="54" height="11" rx="5.5" fill="#fff4dd" opacity=".5"/>' +
        '<text x="83" y="56" text-anchor="middle" font-family="Jua, Pretendard, sans-serif" font-size="21" fill="#8a5620" opacity=".8">탕!</text>' +
      '</g>' +
    '</svg>';
  }

  function build(){
    const panel = $id('yard-nature');
    if(!panel || panel.dataset.built) return;
    panel.dataset.built = '1';
    if(!$id('rk-defs')) document.body.insertAdjacentHTML('beforeend', SVG_DEFS);

    panel.innerHTML =
      '<div class="rk-stage" id="rk-stage" data-forest="0">' +
        '<div class="rk-forest" aria-hidden="true"></div>' +
        '<div class="rk-sunbeams" aria-hidden="true"></div>' +
        '<div class="rk-rocks" id="rk-rocks"></div>' +
        '<span class="rk-tip">🔨 돌을 톡! 하면 망치로 탕! 탕!</span>' +
        '<button class="rk-boxpill" id="rk-box-btn" type="button" aria-label="암석함 열어 보기">🪨 암석함 <b id="rk-count">0/' + TOTAL + '</b> <span class="rk-arrow">→ 보기</span></button>' +
        '<div class="rk-hammer" id="rk-hammer" aria-hidden="true">' + hammerSvg() + '</div>' +
        '<div class="rk-bip" id="rk-bip" aria-hidden="true">탕!</div>' +
        '<div class="rk-burst" id="rk-burst" aria-hidden="true"></div>' +
        '<div class="rk-reveal" id="rk-reveal" role="status" aria-live="polite">' +
          '<div class="rk-reveal-card">' +
            '<div class="rk-lens"><i class="rk-lens-rim" aria-hidden="true"></i><span class="rk-lens-gem" id="rk-reveal-gem">🌈</span><i class="rk-lens-handle" aria-hidden="true"></i></div>' +
            '<div class="rk-reveal-info">' +
              '<b class="rk-reveal-name" id="rk-reveal-name"></b>' +
              '<span class="rk-reveal-desc" id="rk-reveal-desc"></span>' +
              '<small class="rk-reveal-tag" id="rk-reveal-tag">🪨 암석함에 쏙!</small>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rk-done" id="rk-done" hidden>' +
          '<div class="rk-done-card"><span class="rk-done-emoji">🎉</span><b>모든 보석을 찾았어요!</b>' +
          '<button class="primary-btn rk-done-btn" id="rk-done-next" type="button">🌲 다음 숲으로</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="rk-drawer" id="rk-drawer" hidden>' +
        '<div class="rk-drawer-card" role="dialog" aria-modal="true" aria-labelledby="rk-drawer-title">' +
          '<div class="rk-drawer-head"><b id="rk-drawer-title">🪨 내 암석함</b><button class="drawer-close" id="rk-drawer-close" type="button">✕ 닫기</button></div>' +
          '<div class="rk-drawer-sub" id="rk-drawer-sub">찾은 보석이 차곡차곡!</div>' +
          '<div class="rk-gems" id="rk-gems"></div>' +
          '<div class="rk-drawer-actions">' +
            '<button class="mini-btn clear-strong" id="rk-empty" type="button">🧹 암석함 비우기</button>' +
            '<button class="primary-btn" id="rk-newforest" type="button">🌲 다음 숲으로</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    els.panel = panel;
    els.stage = $id('rk-stage');
    els.rocksBox = $id('rk-rocks');
    els.hammer = $id('rk-hammer');
    els.bip = $id('rk-bip');
    els.burst = $id('rk-burst');
    els.reveal = $id('rk-reveal');
    els.revealGem = $id('rk-reveal-gem');
    els.revealName = $id('rk-reveal-name');
    els.revealDesc = $id('rk-reveal-desc');
    els.revealTag = $id('rk-reveal-tag');
    els.done = $id('rk-done');
    els.doneNext = $id('rk-done-next');
    els.drawer = $id('rk-drawer');
    els.gems = $id('rk-gems');
    els.drawerSub = $id('rk-drawer-sub');
    els.count = $id('rk-count');
    els.boxBtn = $id('rk-box-btn');
    els.drawerClose = $id('rk-drawer-close');
    els.emptyBtn = $id('rk-empty');
    els.newForestBtn = $id('rk-newforest');

    makeForest(false);
    renderRocks();
    bind();
    refresh();
    hookRoom();
  }

  /* ---------- 이번 숲의 돌멩이 배치 ---------- */
  function renderRocks(){
    if(!els.rocksBox) return;
    Object.keys(rocks).forEach(k => { delete rocks[k]; });
    els.rocksBox.innerHTML = '';
    layout.forEach(({ item, spot }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rk-rock';
      b.dataset.id = item.id;
      b.style.setProperty('--x', spot.x + '%');
      b.style.setProperty('--y', spot.y + '%');
      b.style.setProperty('--s', spot.s);
      b.style.setProperty('--gemcol', item.col);
      b.style.zIndex = String(spot.z || 4);
      b.setAttribute('aria-label', '햇살에 반짝이는 돌멩이');
      b.innerHTML = '<span class="rk-aura" aria-hidden="true"></span>' +
        '<span class="rk-twinkle" aria-hidden="true">✨</span>' +
        '<span class="rk-gempeek" aria-hidden="true">' + item.icon + '</span>' +
        rockSvg() +
        '<span class="rk-check" aria-hidden="true">✓</span>';
      b.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        tapRock(item.id);
      });
      els.rocksBox.appendChild(b);
      rocks[item.id] = { el: b, item, spot };
    });
  }

  /* ---------- 상태 표시 ---------- */
  function count(){ return collected.length; }
  function refresh(){
    if(els.count) els.count.textContent = count() + '/' + TOTAL;
    Object.keys(rocks).forEach(id => {
      const rk = rocks[id];
      if(!rk) return;
      rk.el.classList.toggle('got', isGot(id));
    });
    if(els.drawerSub) els.drawerSub.textContent = count() + '/' + TOTAL + ' 찾았어요! ' + (count() === TOTAL ? '모두 찾았어요 🎉' : '보석이 차곡차곡!');
    renderGems();
  }
  function renderGems(){
    if(!els.gems) return;
    els.gems.innerHTML = '';
    ITEMS.forEach(it => {
      if(isGot(it.id)){
        const d = document.createElement('div');
        d.className = 'rk-gem-card got';
        d.style.setProperty('--gemcol', it.col);
        d.innerHTML = '<span class="rk-gem-ico">' + it.icon + '</span><b>' + it.name + '</b><small>' + it.desc + '</small>';
        els.gems.appendChild(d);
      } else {
        const d = document.createElement('div');
        d.className = 'rk-gem-card locked';
        d.innerHTML = '<span class="rk-gem-ico">❔</span><b>아직 못 찾은 보석</b><small>숲길을 둘러보며 돌멩이를 톡!</small>';
        els.gems.appendChild(d);
      }
    });
  }
  function refreshForest(){
    if(!els.stage) return;
    els.stage.dataset.forest = String(forestIdx % 3);
  }

  /* ---------- 탕! · 반짝이 · 버스트 ---------- */
  function bipAt(x, y, text){
    if(!els.bip) return;
    els.bip.textContent = text || '탕!';
    els.bip.style.left = x + '%';
    els.bip.style.top = y + '%';
    els.bip.classList.remove('go'); void els.bip.offsetWidth; els.bip.classList.add('go');
  }
  function burstAt(x, y, col){
    if(!els.burst) return;
    els.burst.style.left = x + '%';
    els.burst.style.top = y + '%';
    els.burst.style.setProperty('--gemcol', col || '#ffe07a');
    els.burst.classList.remove('go'); void els.burst.offsetWidth; els.burst.classList.add('go');
  }
  function sparksAt(x, y, col, emojis){
    if(!els.stage) return;
    emojis = emojis || ['✨', '⭐', '💫', '🌟'];
    for(let i = 0; i < 10; i++){
      const s = document.createElement('span');
      s.className = 'rk-spark';
      s.textContent = emojis[i % emojis.length];
      s.style.left = x + '%'; s.style.top = y + '%';
      s.style.setProperty('--gemcol', col || '#ffe07a');
      const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 16 + Math.random() * 14;
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'cqw');
      s.style.setProperty('--dy', (Math.sin(ang) * dist * 0.9 - 4).toFixed(1) + 'cqw');
      s.style.fontSize = (3.6 + Math.random() * 2.2).toFixed(1) + 'cqw';
      els.stage.appendChild(s);
      setTimeout(() => { try{ s.remove(); }catch(e){} }, 1150);
    }
  }
  function hammerSwing(swings){
    if(!els.hammer) return;
    els.hammer.classList.remove('swing');
    void els.hammer.offsetWidth;
    els.hammer.classList.add('swing');
    if(swings === 1) els.hammer.style.animationIterationCount = '1';
    else els.hammer.style.animationIterationCount = '';
    after(720, () => els.hammer.classList.remove('swing'));
  }

  /* ---------- ① 돌을 톡! → 망치 탕! 탕! → 쩍— 갈라지며 보석 공개 ---------- */
  function tapRock(id){
    const item = itemById(id);
    const rk = rocks[id];
    if(!item || !rk) return false;
    if(isGot(id)){ PH.sfx.popSoft(); return false; }
    if(state !== 'idle') return false;
    const sp = rk.spot;

    state = 'hammer'; activeId = id;
    rk.el.classList.add('cracking');
    hammerSwing(2);
    PH.sfx.hammer(2);
    bipAt(sp.x, sp.y - 8, '탕!');
    after(290, () => bipAt(sp.x, sp.y - 8, '탕!'));
    if(PH.host && PH.host.say) PH.host.say('🔨 탕! 탕! 돌이 갈라져요!', 1800);

    after(560, () => {
      rk.el.classList.remove('cracking');
      rk.el.classList.add('cracked');
      burstAt(sp.x, sp.y, item.col);
      sparksAt(sp.x, sp.y - 2, item.col, ['✨', '⭐', '💫', item.icon]);
      PH.sfx.rockBreak();
      showReveal(item, sp);
      after(1900, () => { if(state === 'reveal' && activeId === id) collect(id); });
    });
    return true;
  }

  /* ---------- ② 돋보기 렌즈에 쏙— 보석 공개 카드 ---------- */
  function showReveal(item, sp){
    state = 'reveal';
    if(!els.reveal) return;
    els.revealGem.textContent = item.icon;
    els.revealName.textContent = item.name;
    els.revealDesc.textContent = item.desc;
    els.revealTag.textContent = '🔍 돋보기로 쏙— 발견!';
    els.reveal.style.setProperty('--gemcol', item.col);
    els.reveal.classList.remove('show'); void els.reveal.offsetWidth; els.reveal.classList.add('show');
    if(PH.host && PH.host.say) PH.host.say('✨ ' + item.name + ' 찾았네!', 2100);
  }
  function hideReveal(){ if(els.reveal) els.reveal.classList.remove('show'); }

  /* ---------- ③ 🪨 암석함에 쏙! ---------- */
  function collect(id){
    if(state !== 'reveal' || activeId !== id) return false;
    const item = itemById(id), rk = rocks[id];
    if(!item || !rk) return false;
    if(!isGot(id)) collected.push(id);
    rk.el.classList.remove('cracked');
    rk.el.classList.add('got');
    hideReveal();
    PH.sfx.water(1); PH.sfx.swoosh();
    // 보석이 암석함 버튼으로 통통!
    const sr = els.stage.getBoundingClientRect();
    const startX = rk.spot.x / 100 * sr.width, startY = rk.spot.y / 100 * sr.height;
    let dx = sr.width * 0.15, dy = -sr.height * 0.4;
    if(els.boxBtn){
      const br = els.boxBtn.getBoundingClientRect();
      dx = (br.left + br.width / 2) - (sr.left + startX);
      dy = (br.top + br.height / 2) - (sr.top + startY);
    }
    const fly = document.createElement('span');
    fly.className = 'rk-fly';
    fly.textContent = item.icon;
    fly.style.left = startX + 'px'; fly.style.top = startY + 'px';
    fly.style.setProperty('--gemcol', item.col);
    els.stage.appendChild(fly);
    requestAnimationFrame(() => {
      fly.style.transform = 'translate(' + dx + 'px,' + dy + 'px) translate(-50%,-50%) scale(.6) rotate(18deg)';
      fly.style.opacity = '.2';
    });
    after(520, () => { try{ fly.remove(); }catch(e){} });
    after(60, () => {
      refresh();
      state = 'idle'; activeId = null;
      if(count() === TOTAL){
        if(els.done) els.done.hidden = false;
        if(PH.host && PH.host.say) PH.host.say('🎉 모든 보석을 찾았어! 최고야!', 2400);
      }
    });
    return true;
  }

  /* ---------- 🧹 비우기 · 🌲 다음 숲으로 ---------- */
  function emptyBox(silent){
    clearTimers();
    state = 'idle'; activeId = null;
    collected = [];
    hideReveal();
    if(els.done) els.done.hidden = true;
    Object.keys(rocks).forEach(id => {
      const rk = rocks[id];
      if(!rk) return;
      rk.el.classList.remove('cracked', 'cracking', 'got');
    });
    refresh();
    if(!silent){
      PH.sfx.swoosh();
      PH.toast('돌멩이가 다시 숨었어요! 숲에서 또 찾아볼까요? 🪨');
    }
    return true;
  }
  function newForest(silent){
    clearTimers();
    state = 'idle'; activeId = null;
    collected = [];
    hideReveal();
    if(els.done) els.done.hidden = true;
    forestIdx += 1;
    refreshForest();
    makeForest(true);
    renderRocks();
    refresh();
    if(!silent){
      PH.sfx.sparkle();
      PH.toast('🌲 새로운 숲으로 왔어요! 보석이 또 숨어 있어요');
    }
    return true;
  }
  function resetAll(silent){
    emptyBox(true);
    if(!silent) refresh();
  }

  /* ---------- 암석함 서랍 ---------- */
  function openBox(){
    if(!els.drawer) return;
    renderGems();
    els.drawer.hidden = false;
    PH.sfx.popSoft();
  }
  function closeBox(){
    if(els.drawer) els.drawer.hidden = true;
  }

  function bind(){
    if(els.boxBtn) els.boxBtn.addEventListener('click', openBox);
    if(els.drawerClose) els.drawerClose.addEventListener('click', closeBox);
    if(els.drawer) els.drawer.addEventListener('pointerdown', e => { if(e.target === els.drawer) closeBox(); });
    if(els.emptyBtn) els.emptyBtn.addEventListener('click', () => { emptyBox(false); closeBox(); });
    if(els.newForestBtn) els.newForestBtn.addEventListener('click', () => { newForest(false); closeBox(); });
    if(els.doneNext) els.doneNext.addEventListener('click', () => newForest(false));
    if(els.reveal) els.reveal.addEventListener('pointerdown', e => {
      e.preventDefault();
      if(state === 'reveal' && activeId) collect(activeId);
    });
    document.addEventListener('ph:name', refreshName);
    PH.onChar(() => resetAll(true));
  }

  /* ---------- 방 진입/이탈 : 들어올 때마다 새 숲 ---------- */
  function hookRoom(){
    const room = PH.rooms && PH.rooms.backyard;
    if(!room || room.__natureHooked) return;
    const onEnter = room.onEnter, onLeave = room.onLeave;
    room.onEnter = function(){
      if(onEnter) try{ onEnter.apply(this, arguments); }catch(e){ console.error(e); }
      resetAll(true);
    };
    room.onLeave = function(){
      if(onLeave) try{ onLeave.apply(this, arguments); }catch(e){ console.error(e); }
      resetAll(true);
    };
    room.__natureHooked = true;
  }

  window.NATURE = {
    items: ITEMS,
    collected: () => collected.slice(),
    tap(id){ return tapRock(id); },
    tapRock,
    emptyBox,
    newForest,
    resetAll,
    openBox,
    closeBox,
    collect,
    build,
    get busy(){ return state !== 'idle'; },
    get mode(){ return state; },
    get activeRock(){ return activeId; },
    get total(){ return TOTAL; },
    rockState(id){ return isGot(id) ? 'got' : (rocks[id] && rocks[id].el.classList.contains('cracked') ? 'cracked' : (rocks[id] ? 'idle' : 'none')); }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
