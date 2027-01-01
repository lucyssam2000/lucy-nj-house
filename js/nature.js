/* =========================================================
   🪨 뒷뜰 암석 깨기 (v7.0) — 친구가 🔨 망치와 🔍 돋보기를 들고
   돌멩이를 톡!톡! 캐는 탐험
     ① 톡! 🔨 탕! 탕! 망치질 → 돌이 쩍— 갈라지며 반짝
     ② 톡! 🔍 돋보기로 쏙— 관찰 → 보석 이름 팻말이 짠!
     ③ 🪨 암석함 넣기 버튼(또는 한 번 더 톡!) → 보석이 암석함으로 통통!
   · 🗑️ 암석함 비우기 로 언제든 처음부터 다시
   · 방을 나갔다 들어오거나 친구를 바꾸면 암석함이 저절로 새로워져요
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const $id = id => document.getElementById(id);

  // 14개의 돌멩이 — 서로 겹치지 않게 넓게 배치
  const ITEMS = [
    { id:'spark',   icon:'💎', name:'반짝 돌',   desc:'빛을 받으면 반짝반짝 빛나요', x:14, y:42 },
    { id:'heart',   icon:'🤍', name:'하트 돌',   desc:'하트 모양으로 동글동글해요',   x:38, y:41 },
    { id:'rainbow', icon:'🌈', name:'무지개 돌', desc:'여러 색이 층층이 보여요',     x:62, y:42 },
    { id:'star',    icon:'⭐', name:'별 돌',     desc:'별처럼 뾰족한 무늬가 있어요', x:86, y:41 },
    { id:'purple',  icon:'🔮', name:'보라 돌',   desc:'보랏빛이 은은하게 돌아요',     x:25, y:57 },
    { id:'shell',   icon:'🐚', name:'조개 돌',   desc:'조개처럼 줄무늬가 있어요',     x:50, y:57 },
    { id:'mint',    icon:'💚', name:'초록 돌',   desc:'이끼가 살랑살랑 자랐어요',     x:75, y:57 },
    { id:'sky',     icon:'💙', name:'파랑 돌',   desc:'하늘색이 시원하게 번져요',     x:13, y:71 },
    { id:'sunset',  icon:'🧡', name:'노을 돌',   desc:'노을빛이 따뜻하게 물들었어요', x:37, y:71 },
    { id:'lav',     icon:'💜', name:'라벤더 돌', desc:'라벤더 향이 날 것 같아요',     x:62, y:71 },
    { id:'amber',   icon:'🔶', name:'호박 돌',   desc:'꿀처럼 투명하게 빛나요',       x:86, y:71 },
    { id:'dew',     icon:'🔷', name:'이슬 돌',   desc:'이슬방울이 방울방울 맺혀요',   x:26, y:85 },
    { id:'gold',    icon:'🪙', name:'황금 돌',   desc:'금빛 가루가 반짝반짝 뿌려졌어요', x:50, y:86 },
    { id:'flower',  icon:'🌸', name:'꽃무늬 돌', desc:'꽃잎 무늬가 살포시 새겨졌어요', x:76, y:85 }
  ];
  const TOTAL = ITEMS.length;
  const NT_MSG = '돌멩이를 톡! 누르면 친구가 걸어가 🔨 탕! 탕! → 🔍 돋보기로 반짝! → 🪨 암석함에 쏙!';

  let state = 'idle';            // idle | walk | ready | hammer | inspect | collect
  let activeRock = null;
  let friend = { x: 50, y: 94 };
  let walkTimer = 0, walkEnd = null;
  let dragId = null;
  const timers = [];
  const els = {};
  const rocks = {};
  let phases = {};               // id → 'cracked' | 'found'   (이번 판에서 열린 단계)
  let collected = [];            // 이번 판에 암석함에 담은 보석 (방을 나가면 새로워져요)
  let pendingTap = null;         // 망치질·관찰 중에 한 번 더 톡! 하면 끝난 뒤 이어서

  /* ---------- 암석함(이번 판 기억) ---------- */
  function load(){ return collected.slice(); }
  function save(a){ collected = Array.isArray(a) ? a.slice() : []; }
  function msg(t){ if(els.msg) els.msg.textContent = t; }
  function after(ms, fn){
    const id = setTimeout(() => { const i = timers.indexOf(id); if(i >= 0) timers.splice(i, 1); fn(); }, ms);
    timers.push(id);
    return id;
  }
  function clearTimers(){
    while(timers.length){ clearTimeout(timers.pop()); }
  }
  function itemById(id){ return ITEMS.find(i => i.id === id); }
  function rockPhase(id){
    if(collected.indexOf(id) >= 0) return 'got';
    if(phases[id]) return phases[id];
    const rk = rocks[id];
    if(rk && rk.el.classList.contains('found')) return 'found';
    if(rk && rk.el.classList.contains('cracked')) return 'cracked';
    return 'idle';
  }
  function rockState(id){ return rockPhase(id); }
  function busy(){ return state === 'hammer' || state === 'inspect' || state === 'collect'; }

  /* ---------- UI 갱신 ---------- */
  function refresh(){
    const got = load();
    const n = ITEMS.filter(i => got.indexOf(i.id) >= 0).length;
    if(els.count) els.count.textContent = `🪨 깬 암석 ${n} / ${TOTAL}`;
    if(els.rockN) els.rockN.textContent = `${n}/${TOTAL}`;
    if(els.scene){
      els.scene.querySelectorAll('.nt-rock').forEach(b => {
        const id = b.dataset.id;
        b.classList.toggle('got', got.indexOf(id) >= 0);
      });
    }
    if(els.boxN) els.boxN.textContent = `${n}/${TOTAL}`;
    if(els.boxAdd) els.boxAdd.disabled = false;
    renderGrid(got);
  }
  function renderGrid(got){
    if(!els.grid) return;
    got = got || load();
    els.grid.innerHTML = '';
    ITEMS.forEach(item => {
      const has = got.indexOf(item.id) >= 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'nt-card' + (has ? '' : ' locked');
      card.dataset.id = item.id;
      card.setAttribute('aria-label', has ? item.name : '아직 못 찾은 돌멩이');
      card.innerHTML = `<span class="nt-card-ico">${has ? item.icon : '❓'}</span><b>${has ? item.name : '아직?'}</b>`;
      card.addEventListener('click', () => {
        if(!has){ msg('돌멩이를 톡! 누르고 🔨 탕! → 🔍 → 🪨 암석함에 쏙! 순서로 캐 보아요'); PH.sfx.popSoft(); return; }
        showPopup(item, true, '암석함에서 다시 봤어요 ✨');
        PH.sfx.water(.9);
      });
      els.grid.appendChild(card);
    });
  }
  function updateNames(){
    if(els.friendTag) els.friendTag.textContent = PH.displayName();
  }

  /* ---------- 팝업 · 반짝이 · 탕! ---------- */
  function showPopup(item, again, tagText, autoHide){
    if(!els.pop) return;
    els.popBig.textContent = item.icon;
    els.popName.textContent = item.name;
    els.popDesc.textContent = item.desc;
    els.popTag.textContent = tagText || (again ? '암석함에서 다시 봤어요 ✨' : '새로 찾은 보석! 🎉');
    els.pop.classList.remove('show'); void els.pop.offsetWidth; els.pop.classList.add('show');
    clearTimeout(showPopup._t);
    if(autoHide !== false) showPopup._t = after(again ? 1900 : 2300, () => els.pop.classList.remove('show'));
  }
  function hidePopup(){ if(els.pop) els.pop.classList.remove('show'); }
  function sparks(x, y, count, emojis){
    if(!els.scene) return;
    count = count || 9;
    emojis = emojis || ['⭐', '✨', '💫'];
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'nt-spark';
      s.textContent = emojis[i % emojis.length];
      const ang = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 22;
      s.style.left = (x + Math.cos(ang) * 2) + '%';
      s.style.top = (y + Math.sin(ang) * 2) + '%';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'cqw');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 4).toFixed(0) + 'cqw');
      els.scene.appendChild(s);
      setTimeout(() => { try{ s.remove(); }catch(e){} }, 1100);
    }
  }
  function bipAt(x, y, text){
    if(!els.bip) return;
    els.bip.textContent = text || '탕!';
    els.bip.style.left = x + '%';
    els.bip.style.top = y + '%';
    els.bip.classList.remove('go'); void els.bip.offsetWidth; els.bip.classList.add('go');
  }

  /* ---------- 걷기 ---------- */
  function scenePos(e){
    const r = els.scene.getBoundingClientRect();
    return {
      x: Math.max(7, Math.min(93, (e.clientX - r.left) / r.width * 100)),
      y: Math.max(26, Math.min(94, (e.clientY - r.top) / r.height * 100))
    };
  }
  function stopWalking(){
    if(walkTimer){ clearTimeout(walkTimer); walkTimer = 0; }
    walkEnd = null;
    if(els.friend) els.friend.classList.remove('walking', 'dragging');
  }
  function walkTo(x, y, opts){
    opts = opts || {};
    x = Math.max(7, Math.min(93, x));
    y = Math.max(26, Math.min(94, y));
    const dx = x - friend.x, dy = y - friend.y;
    const dist = Math.hypot(dx, dy);
    friend.x = x; friend.y = y;
    if(!els.friend){ if(opts.onArrive) opts.onArrive(); return; }
    if(Math.abs(dx) > 1.2) els.friend.classList.toggle('left', dx < 0);
    els.friend.classList.add('walking');
    const dur = opts.dragging ? 120 : Math.max(260, Math.min(900, 160 + dist * 11));
    els.friend.style.transitionDuration = dur + 'ms';
    els.friend.style.left = x + '%';
    els.friend.style.top = y + '%';
    if(walkTimer) clearTimeout(walkTimer);
    walkEnd = opts.onArrive || null;
    walkTimer = setTimeout(() => {
      walkTimer = 0;
      const fn = walkEnd; walkEnd = null;
      if(!opts.dragging) els.friend.classList.remove('walking');
      if(fn) fn();
    }, dur + 40);
  }
  function standSpot(item){
    const side = item.x <= 50 ? 1 : -1;
    let ax = item.x + side * 13;
    if(ax < 9 || ax > 91) ax = item.x - side * 13;
    const ay = Math.min(92, item.y + 9);
    return { x: ax, y: ay };
  }
  function nearSpot(item){
    const s = standSpot(item);
    return Math.hypot(s.x - friend.x, s.y - friend.y) < 12;
  }

  /* ---------- ① 🔨 탕! 탕! 망치질 ---------- */
  function startHammer(id){
    if(busy()) return false;
    const item = itemById(id), rk = rocks[id];
    if(!item || !rk) return false;
    state = 'hammer'; activeRock = id;
    els.friend.classList.remove('inspecting', 'hammering');
    void els.friend.offsetWidth;
    els.friend.classList.add('hammering');
    rk.el.classList.add('cracking');
    PH.sfx.hammer(2);
    bipAt(item.x, item.y - 13, '탕!');
    msg('🔨 탕! 탕! 돌이 쩍— 갈라져요!');
    after(300, () => bipAt(item.x, item.y - 13, '탕!'));
    after(560, () => {
      rk.el.classList.remove('cracking');
      rk.el.classList.add('cracked');
      phases[id] = 'cracked';
      if(els.flash){ els.flash.style.left = item.x + '%'; els.flash.style.top = item.y + '%';
        els.flash.classList.remove('go'); void els.flash.offsetWidth; els.flash.classList.add('go'); }
      sparks(item.x, item.y, 12, ['✨', '⭐', '💫', '💛']);
      PH.sfx.rockBreak();
      msg(`✨ 반짝! ${item.icon} ${item.name}이(가) 드러났어요! 돌멩이를 한 번 더 톡! (🔍 돋보기)`);
      if(PH.host && PH.host.say) PH.host.say(`🔨 탕! ${PH.displayName()}아, 돌이 갈라졌어!`, 2100);
      after(320, () => {
        els.friend.classList.remove('hammering');
        if(state === 'hammer') state = 'ready';
        flushPending();
      });
    });
    return true;
  }

  /* ---------- ② 🔍 돋보기로 쏙— 관찰 ---------- */
  function startInspect(id){
    if(busy()) return false;
    const item = itemById(id), rk = rocks[id];
    if(!item || !rk) return false;
    state = 'inspect'; activeRock = id;
    els.friend.classList.remove('hammering', 'inspecting');
    void els.friend.offsetWidth;
    els.friend.classList.add('inspecting');
    rk.el.classList.add('found');
    phases[id] = 'found';
    if(els.lens){
      els.lens.style.left = item.x + '%';
      els.lens.style.top = (item.y - 1) + '%';
      els.lensIco.textContent = item.icon;
      els.lens.classList.remove('show'); void els.lens.offsetWidth; els.lens.classList.add('show');
      after(1250, () => els.lens.classList.remove('show'));
    }
    sparks(item.x, item.y, 10, ['✨', '💫', item.icon]);
    PH.sfx.rockBreak();
    showPopup(item, false, '🔍 돋보기로 쏙— 관찰!', 2100);
    msg(`🔍 돋보기로 쏙— ${item.icon} ${item.name}! 이제 🪨 암석함 넣기 를 눌러 보아요`);
    after(780, () => {
      els.friend.classList.remove('inspecting');
      if(state === 'inspect') state = 'ready';
      flushPending();
    });
    return true;
  }

  /* ---------- ③ 💎 보석이 암석함으로 통통! ---------- */
  function startCollect(id){
    if(busy()) return false;
    const item = itemById(id), rk = rocks[id];
    if(!item || !rk) return false;
    state = 'collect'; activeRock = id;
    els.friend.classList.remove('hammering', 'inspecting');
    const got = load();
    if(got.indexOf(id) < 0){ got.push(id); save(got); }
    phases[id] = 'got';
    hidePopup();
    const sr = els.scene.getBoundingClientRect();
    const startX = item.x / 100 * sr.width, startY = (item.y - 2) / 100 * sr.height;
    const box = els.box || els.panel;
    let dx = 0, dy = sr.height * 0.35;
    if(box){
      const br = box.getBoundingClientRect();
      const target = els.grid && els.grid.querySelector(`.nt-card[data-id="${id}"]`) || box;
      const tr = target.getBoundingClientRect();
      dx = (tr.left + tr.width / 2) - (sr.left + startX);
      dy = (tr.top + tr.height / 2) - (sr.top + startY);
    }
    const fly = document.createElement('span');
    fly.className = 'nt-fly';
    fly.textContent = item.icon;
    fly.style.left = startX + 'px';
    fly.style.top = startY + 'px';
    fly.style.transform = 'translate(-50%,-50%) scale(1.6)';
    els.scene.appendChild(fly);
    rk.el.classList.add('got');
    rk.el.classList.remove('found');
    PH.sfx.water(1); PH.sfx.swoosh();
    requestAnimationFrame(() => {
      fly.style.left = Math.min(sr.width - 8, Math.max(8, startX + dx)) + 'px';
      fly.style.top = Math.min(sr.height - 8, Math.max(8, startY + dy)) + 'px';
      fly.style.transform = 'translate(-50%,-50%) scale(.5) rotate(20deg)';
      fly.style.opacity = '.15';
    });
    after(560, () => {
      try{ fly.remove(); }catch(e){}
      refresh();
      const n = ITEMS.filter(i => load().indexOf(i.id) >= 0).length;
      showPopup(item, false, `🪨 암석함에 쏙! (${n}/${TOTAL})`, 1900);
      msg(`🪨 ${item.icon} ${item.name}을(를) 암석함에 담았어요! (${n}/${TOTAL})`);
      if(PH.host && PH.host.say) PH.host.say(`🪨 ${item.icon} ${item.name}! ${PH.displayName()}아, 최고!`, 2200);
      after(700, () => { if(state === 'collect') state = 'idle'; activeRock = null; flushPending(); });
    });
    return true;
  }

  /* ---------- 🪨 암석함 넣기 · 🗑️ 비우기 ---------- */
  function addToBox(){
    if(busy()){
      msg('조금만 기다려 주세요 — 지금 보석을 캐는 중이에요! 🪨');
      return false;
    }
    // 방금 관찰한(found) 돌이 있으면 그것부터, 없으면 가장 최근에 관찰한 돌
    let target = null;
    if(activeRock && rockPhase(activeRock) === 'found') target = activeRock;
    if(!target){
      for(let i = ITEMS.length - 1; i >= 0; i--){ if(rockPhase(ITEMS[i].id) === 'found'){ target = ITEMS[i].id; break; } }
    }
    if(target) return startCollect(target);
    const n = load().length;
    if(n > 0){ PH.toast('넣을 보석이 없어요 — 새 돌멩이를 톡톡! 깨 볼까요? 🪨'); }
    else { PH.toast('먼저 돌멩이를 톡! 톡! 두 번 눌러 보석을 찾아 주세요 🪨'); }
    msg('먼저 돌멩이를 톡! → 🔨 탕! → 🔍 관찰 → 🪨 암석함 넣기 순서예요');
    PH.sfx.popSoft();
    return false;
  }
  function emptyBox(silent){
    collected = [];
    phases = {};
    hidePopup();
    Object.keys(rocks).forEach(id => {
      const rk = rocks[id];
      if(!rk) return;
      rk.el.classList.remove('got', 'found', 'cracked', 'cracking');
    });
    state = 'idle'; activeRock = null;
    refresh();
    msg(NT_MSG);
    if(!silent){ PH.sfx.swoosh(); PH.toast('암석함을 비웠어요! 돌멩이가 다시 가득! 🧹🪨'); }
    return true;
  }
  // 방을 나갔다 들어오거나 친구를 바꾸면 언제나 새 암석 놀이터로
  function resetAll(silent){
    pendingTap = null;
    clearTimers();
    stopWalking();
    friend = { x: 50, y: 94 };
    if(els.friend){ els.friend.style.left = '50%'; els.friend.style.top = '94%'; els.friend.classList.remove('left', 'hammering', 'inspecting', 'dragging'); }
    if(els.lens) els.lens.classList.remove('show');
    emptyBox(true);
    if(!silent){ msg(NT_MSG); }
  }

  /* ---------- 돌멩이 톡! → 단계 진행 ---------- */
  function sendFriendToRock(id){
    const item = itemById(id);
    if(!item) return false;
    if(busy() || state === 'walk') return false;
    holdStop();
    state = 'walk'; activeRock = id;
    const spot = standSpot(item);
    const dist = Math.hypot(spot.x - friend.x, spot.y - friend.y);
    if(dist < 12){
      arriveAt(id);
      return true;
    }
    msg(`👣 ${item.name}한테 걸어가요…`);
    walkTo(spot.x, spot.y, { onArrive: () => arriveAt(id) });
    return true;
  }
  function arriveAt(id){
    if(activeRock !== id || state !== 'walk') return;
    const item = itemById(id);
    state = 'ready';
    PH.sfx.tick();
    if(!item) return;
    msg(`도착! ${item.name}한테 🔨 탕! 탕!`);
    // 돌멩이 곁에 도착하면 바로 망치를 듭니다 (톡! → 걸어가서 탕! 탕!)
    after(200, () => {
      if(activeRock === id && state === 'ready' && rockPhase(id) === 'idle') startHammer(id);
    });
  }
  function holdStop(){
    if(state === 'walk'){ stopWalking(); state = 'idle'; activeRock = null; }
  }
  function flushPending(){
    const id = pendingTap;
    pendingTap = null;
    if(!id) return;
    after(90, () => { if(!busy()) tapRock(id); });
  }
  function tapRock(id){
    const item = itemById(id);
    if(!item) return false;
    const ph = rockPhase(id);
    if(ph === 'got'){ showPopup(item, true, '암석함에서 다시 봤어요 ✨'); PH.sfx.water(.9); return false; }
    if(busy()){
      // 망치질·관찰 중에 또 톡! → 끝나면 바로 다음 단계로 이어 줘요
      if(!activeRock || activeRock === id) pendingTap = id;
      return false;
    }
    if(!nearSpot(item) || (activeRock && activeRock !== id && state === 'walk')){
      return sendFriendToRock(id);
    }
    activeRock = id;
    if(ph === 'idle'){
      if(state === 'walk'){ return true; }
      return startHammer(id);
    }
    if(ph === 'cracked') return startInspect(id);
    if(ph === 'found') return startCollect(id);
    return false;
  }
  function hammerStrike(){
    if(activeRock && nearSpot(itemById(activeRock) || {})) return startHammer(activeRock);
    return false;
  }
  function collectGem(){
    if(activeRock && rockPhase(activeRock) === 'found') return startCollect(activeRock);
    return false;
  }
  function observe(item){
    if(!item) return;
    tapRock(item.id);
  }

  /* ---------- 만들기 ---------- */
  const PROP_GLASS = '🔍';
  function build(){
    const panel = $id('yard-nature');
    if(!panel || panel.dataset.built) return;
    panel.dataset.built = '1';
    const rocksHtml = ITEMS.map(i =>
      `<button type="button" class="nt-rock" data-id="${i.id}" data-kind="rock" aria-label="${i.name}" style="left:${i.x}%;top:${i.y}%">` +
        '<span class="nt-rock-body">' +
          '<span class="nt-rock-full"></span>' +
          '<span class="nt-half nt-half-l"></span><span class="nt-half nt-half-r"></span>' +
          `<span class="nt-rock-gem">${i.icon}</span>` +
        '</span>' +
        '<span class="nt-rock-spark" aria-hidden="true">✨</span>' +
      '</button>').join('');

    panel.innerHTML =
      '<div class="nt-top">' +
        `<span class="nt-count" id="nt-count">🪨 깬 암석 0 / ${TOTAL}</span>` +
        '<button class="nt-tab" id="nt-box-add" type="button">🪨 암석함 넣기</button>' +
        '<button class="nt-tab nt-tab-clear" id="nt-box-empty" type="button">🗑️ 암석함 비우기</button>' +
      '</div>' +
      `<div class="nt-msg" id="nt-msg">${NT_MSG}</div>` +
      '<div class="nt-scene" id="nt-scene">' +
        rocksHtml +
        '<div class="nt-friend" id="nt-friend" style="left:50%;top:94%">' +
          '<div class="char-look" data-current-look></div>' +
          '<span class="nt-prop nt-prop-hammer" id="nt-prop-hammer" aria-hidden="true">🔨</span>' +
          `<span class="nt-prop nt-prop-glass" id="nt-prop-glass" aria-hidden="true">${PROP_GLASS}</span>` +
          '<span class="nt-who nt-friend-tag" id="nt-friend-tag"></span>' +
        '</div>' +
        '<div class="nt-lens" id="nt-lens" aria-hidden="true"><span class="nt-lens-ico" id="nt-lens-ico">💎</span></div>' +
        '<div class="nt-flash" id="nt-flash"></div>' +
        '<div class="nt-bip" id="nt-bip" aria-hidden="true">탕!</div>' +
        '<div class="nt-pop" id="nt-pop" role="status" aria-live="polite">' +
          '<div class="nt-pop-card">' +
            '<div class="nt-pop-big" id="nt-pop-big">💎</div>' +
            '<b class="nt-pop-name" id="nt-pop-name"></b>' +
            '<span class="nt-pop-desc" id="nt-pop-desc"></span>' +
            '<small class="nt-pop-tag" id="nt-pop-tag"></small>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="nt-box" id="nt-box">' +
        `<div class="nt-box-head"><span class="nt-box-title">🪨 암석함</span><span class="nt-box-sub">깨서 찾은 보석이 여기 차곡차곡!</span><b class="nt-box-n" id="nt-rock-n">0/${TOTAL}</b></div>` +
        '<div class="nt-grid" id="nt-grid"></div>' +
      '</div>' +
      '<div class="nt-hint">톡! 🔨 탕! 탕! → 톡! 🔍 돋보기로 관찰 → 🪨 암석함 넣기!</div>';

    els.panel = panel;
    els.scene = $id('nt-scene');
    els.friend = $id('nt-friend');
    els.friendTag = $id('nt-friend-tag');
    els.flash = $id('nt-flash');
    els.bip = $id('nt-bip');
    els.pop = $id('nt-pop');
    els.popBig = $id('nt-pop-big');
    els.popName = $id('nt-pop-name');
    els.popDesc = $id('nt-pop-desc');
    els.popTag = $id('nt-pop-tag');
    els.msg = $id('nt-msg');
    els.grid = $id('nt-grid');
    els.count = $id('nt-count');
    els.rockN = $id('nt-rock-n');
    els.box = $id('nt-box');
    els.boxN = els.rockN;
    els.boxAdd = $id('nt-box-add');
    els.boxEmpty = $id('nt-box-empty');
    els.lens = $id('nt-lens');
    els.lensIco = $id('nt-lens-ico');

    const lookEl = els.friend.querySelector('[data-current-look]');
    if(lookEl){ lookEl.setAttribute('data-look', PH.state.char); PH.refreshLooks(els.friend); }
    updateNames();

    els.scene.querySelectorAll('.nt-rock').forEach(b => {
      const id = b.dataset.id;
      rocks[id] = { el: b };
      b.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        tapRock(id);
      });
    });

    els.scene.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.target.closest('.nt-rock,.nt-pop')) return;
      if(busy()) return;
      e.preventDefault();
      dragId = e.pointerId;
      try{ els.scene.setPointerCapture(e.pointerId); }catch(err){}
      if(state === 'walk'){ walkEnd = null; state = 'idle'; activeRock = null; }
      els.friend.classList.add('dragging');
      const p = scenePos(e);
      walkTo(p.x, p.y, { dragging: true });
    });
    els.scene.addEventListener('pointermove', e => {
      if(dragId !== e.pointerId) return;
      e.preventDefault();
      const p = scenePos(e);
      walkTo(p.x, p.y, { dragging: true });
    });
    const endDrag = e => {
      if(dragId !== e.pointerId) return;
      dragId = null;
      els.friend.classList.remove('dragging');
      els.friend.classList.remove('walking');
    };
    els.scene.addEventListener('pointerup', endDrag);
    els.scene.addEventListener('pointercancel', endDrag);
    els.scene.addEventListener('contextmenu', e => e.preventDefault());

    els.pop.addEventListener('click', hidePopup);
    document.addEventListener('ph:name', updateNames);
    PH.onChar(() => { updateNames(); resetAll(true); });

    if(els.boxAdd) PH.tap(els.boxAdd, addToBox);
    if(els.boxEmpty) PH.tap(els.boxEmpty, () => emptyBox(false));

    refresh();
    hookRoom();
  }

  /* ---------- 방 진입/이탈 · 친구 교체 시 새 판 ---------- */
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
    collected: load,
    observe(id){ observe(itemById(id)); },
    observeItem: observe,
    tap(id){ return tapRock(id); },
    tapRock,
    sendFriendToRock,
    hammer: hammerStrike,
    inspect(id){ return startInspect(id || activeRock); },
    collect(id){ if(id && id !== activeRock) activeRock = id; return startCollect(id || activeRock); },
    addToBox,
    emptyBox,
    resetAll,
    walkTo(x, y){ stopWalking(); if(state === 'walk') state = 'idle'; walkTo(x, y, {}); },
    get busy(){ return busy(); },
    get mode(){ return state; },
    get activeRock(){ return activeRock; },
    get friendPos(){ return { x: friend.x, y: friend.y }; },
    get total(){ return TOTAL; },
    rockState,
    rockPhase,
    build
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
