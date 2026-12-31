/* =========================================================
   🪨 뒷뜰 암석 탐험 — 친구가 걸어가서 망치로 탁! 돌을 깨고
   빛나는 보석을 톡 눌러 암석함에 모아요 (식물은 가볍게 관찰)
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const $id = id => document.getElementById(id);

  const ITEMS = [
    // 🪨 바위 (주인공!)
    { id:'spark',     kind:'rock',  icon:'💎', name:'반짝 돌',   desc:'빛을 받으면 반짝반짝 빛나요', x:21, y:59 },
    { id:'heart',     kind:'rock',  icon:'🤍', name:'하트 돌',   desc:'하트 모양으로 동글동글해요', x:78, y:57 },
    { id:'rainbow',   kind:'rock',  icon:'🌈', name:'무지개 돌', desc:'여러 색이 층층이 보여요',     x:19, y:81 },
    { id:'star',      kind:'rock',  icon:'⭐', name:'별 돌',     desc:'별처럼 뾰족한 무늬가 있어요', x:82, y:81 },
    { id:'purple',    kind:'rock',  icon:'🔮', name:'보라 돌',   desc:'보랏빛이 은은하게 돌아요',     x:34, y:89 },
    { id:'shell',     kind:'rock',  icon:'🐚', name:'조개 돌',   desc:'조개처럼 줄무늬가 있어요',     x:67, y:89 },
    // 🌱 식물 (가볍게 관찰)
    { id:'dandelion', kind:'plant', icon:'🌼', name:'민들레',    desc:'노란 꽃이 활짝 피었어요',       x:10, y:43 },
    { id:'clover',    kind:'plant', icon:'🍀', name:'네잎클로버', desc:'잎이 네 장! 행운이 와요',      x:31, y:35 },
    { id:'tulip',     kind:'plant', icon:'🌷', name:'튤립',      desc:'분홍 꽃잎이 예쁘게 모였어요',   x:69, y:32 },
    { id:'sunflower', kind:'plant', icon:'🌻', name:'해바라기',  desc:'해를 닮은 큰 꽃이에요',        x:90, y:41 },
    { id:'mushroom',  kind:'plant', icon:'🍄', name:'버섯',      desc:'빨간 모자를 쓴 버섯이에요',    x:91, y:66 },
    { id:'sprout',    kind:'plant', icon:'🌿', name:'새싹',      desc:'초록 잎이 쑥쑥 자라요',        x:8, y:69 }
  ];
  const KEY = 'lucy-nature-collection';

  let mode = 'idle';          // idle | walk-rock | ready | cracking | gem | collecting | plant
  let activeRock = null;
  let collectKind = 'rock';
  let friend = { x: 50, y: 94 };
  let walkTimer = 0, walkEnd = null;
  let dragId = null;
  const timers = [];
  const els = {};
  const rocks = {};

  function load(){
    try{
      const a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    }catch(e){ return []; }
  }
  function save(a){ try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} }
  function msg(t){ if(els.msg) els.msg.textContent = t; }
  function after(ms, fn){
    const id = setTimeout(() => { const i = timers.indexOf(id); if(i >= 0) timers.splice(i, 1); fn(); }, ms);
    timers.push(id);
    return id;
  }
  function itemById(id){ return ITEMS.find(i => i.id === id); }
  function rockState(id){
    const got = load();
    if(got.indexOf(id) >= 0) return 'got';
    const rk = rocks[id];
    if(rk && rk.el.classList.contains('cracked')) return 'cracked';
    return 'idle';
  }

  /* ---------- UI 갱신 ---------- */
  function refresh(){
    const got = load();
    const r = ITEMS.filter(i => i.kind === 'rock' && got.indexOf(i.id) >= 0).length;
    const p = ITEMS.filter(i => i.kind === 'plant' && got.indexOf(i.id) >= 0).length;
    if(els.count) els.count.textContent = `모은 보물 ${got.length} / ${ITEMS.length}`;
    if(els.rockN) els.rockN.textContent = `${r}/6`;
    if(els.plantN) els.plantN.textContent = `${p}/6`;
    if(els.scene){
      els.scene.querySelectorAll('.nt-rock').forEach(b => b.classList.toggle('got', got.indexOf(b.dataset.id) >= 0));
      els.scene.querySelectorAll('.nt-plant').forEach(b => b.classList.toggle('got', got.indexOf(b.dataset.id) >= 0));
    }
    renderGrid(got);
  }
  function renderGrid(got){
    if(!els.grid) return;
    got = got || load();
    els.grid.innerHTML = '';
    ITEMS.filter(i => i.kind === collectKind).forEach(item => {
      const has = got.indexOf(item.id) >= 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'nt-card' + (has ? '' : ' locked');
      card.setAttribute('aria-label', has ? item.name : '아직 못 찾은 보물');
      card.innerHTML = `<span class="nt-card-ico">${has ? item.icon : '❓'}</span><b>${has ? item.name : '아직 못 찾음'}</b>`;
      card.addEventListener('click', () => {
        if(!has){ msg('뒷마당에서 돌을 망치로 깨서 보물을 찾아봐요! 🔨'); PH.sfx.popSoft(); return; }
        showPopup(item, true);
      });
      els.grid.appendChild(card);
    });
  }
  function syncTabs(){
    els.tabs.forEach(b => b.classList.toggle('on', b.dataset.collect === collectKind));
  }
  function updateNames(){
    if(els.friendTag) els.friendTag.textContent = PH.displayName();
  }

  /* ---------- 팝업 · 반짝이 · 탁! ---------- */
  function showPopup(item, again){
    if(!els.pop) return;
    els.popBig.textContent = item.icon;
    els.popName.textContent = item.name;
    els.popDesc.textContent = item.desc;
    els.popTag.textContent = again ? '도감에서 다시 봤어요 ✨' : '새로 찾은 보물! 🎉';
    els.pop.classList.remove('show'); void els.pop.offsetWidth; els.pop.classList.add('show');
    if(again) after(1900, () => els.pop.classList.remove('show'));
  }
  function sparks(x, y, count){
    if(!els.scene) return;
    count = count || 9;
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'nt-spark';
      s.textContent = i % 3 === 0 ? '⭐' : (i % 3 === 1 ? '✨' : '💫');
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
    els.bip.textContent = text || '탁!';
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

  /* ---------- 망치 ---------- */
  function hideHammer(){
    if(els.hammer) els.hammer.hidden = true;
    if(els.hammer) els.hammer.classList.remove('strike');
    Object.keys(rocks).forEach(id => rocks[id].el.classList.remove('ready'));
  }
  function showHammer(item){
    if(!els.hammer) return;
    els.hammer.style.left = item.x + '%';
    els.hammer.style.top = (item.y - 10) + '%';
    els.hammer.hidden = false;
    els.hammer.classList.remove('strike');
    void els.hammer.offsetWidth;
    els.hammer.classList.add('strike');
    setTimeout(() => { if(els.hammer) els.hammer.classList.remove('strike'); }, 360);
    if(rocks[item.id]) rocks[item.id].el.classList.add('ready');
  }
  function arriveAtRock(id){
    if(activeRock !== id) return;
    const item = itemById(id);
    if(!item) return;
    mode = 'ready';
    els.friend.classList.add('kneel');
    els.friend.classList.remove('walking');
    showHammer(item);
    msg('도착! 🔨 망치를 톡 눌러 탁! 깨 보세요');
    PH.sfx.tick();
  }
  function sendFriendToRock(id){
    const item = itemById(id);
    if(!item) return false;
    const st = rockState(id);
    if(st === 'got'){ showPopup(item, true); PH.sfx.plink(); return false; }
    if(mode === 'cracking' || mode === 'collecting') return false;
    if(st === 'cracked'){
      // 이미 깨진 돌 → 보석을 담을 차례
      activeRock = id; mode = 'gem';
      collectGem();
      return true;
    }
    hideHammer();
    els.friend.classList.remove('kneel');
    activeRock = id;
    const side = item.x <= 50 ? 1 : -1;
    let ax = item.x + side * 13;
    if(ax < 10 || ax > 90) ax = item.x - side * 13;
    const ay = Math.min(90, item.y + 8);
    const dist = Math.hypot(ax - friend.x, ay - friend.y);
    if(dist < 15 && !els.friend.classList.contains('walking')){
      arriveAtRock(id);
      return true;
    }
    mode = 'walk-rock';
    msg(`👣 ${item.name}한테 걸어가요…`);
    walkTo(ax, ay, { onArrive: () => arriveAtRock(id) });
    return true;
  }
  function hammerStrike(){
    if(mode !== 'ready' || !activeRock) return false;
    const id = activeRock;
    const item = itemById(id);
    const rk = rocks[id];
    if(!item || !rk) return false;
    mode = 'cracking';
    els.hammer.classList.remove('strike'); void els.hammer.offsetWidth; els.hammer.classList.add('strike');
    rk.el.classList.add('cracking');
    PH.sfx.hammer();
    bipAt(item.x, item.y - 12, '탁!');
    msg('🔨 탁!');
    after(300, () => {
      rk.el.classList.remove('cracking');
      rk.el.classList.add('cracked');
      hideHammer();
      mode = 'gem';
      els.flash.style.left = item.x + '%'; els.flash.style.top = item.y + '%';
      els.flash.classList.remove('go'); void els.flash.offsetWidth; els.flash.classList.add('go');
      sparks(item.x, item.y, 14);
      PH.sfx.rockBreak();
      msg(`✨ 빛이 팍! ${item.icon} ${item.name}이(가) 드러났어요! 보석을 톡 눌러 담아요`);
      if(PH.host && PH.host.say) PH.host.say(`${item.icon} ${item.name}이다! ${PH.displayName()}아, 대단해!`, 2200);
    });
    return true;
  }
  function collectGem(){
    if(mode !== 'gem' || !activeRock) return false;
    const id = activeRock;
    const item = itemById(id);
    const rk = rocks[id];
    if(!item || !rk) return false;
    mode = 'collecting';
    const got = load();
    if(got.indexOf(id) < 0){ got.push(id); save(got); }
    // 보석이 암석함 탭으로 통통 날아가요
    const sr = els.scene.getBoundingClientRect();
    const startX = item.x / 100 * sr.width, startY = (item.y - 2) / 100 * sr.height;
    const tab = els.panel.querySelector('.nt-tab[data-collect="rock"]') || els.panel.querySelector('.nt-tab');
    let dx = 0, dy = -sr.height * 0.3;
    if(tab){
      const tr = tab.getBoundingClientRect();
      dx = (tr.left + tr.width / 2) - (sr.left + startX);
      dy = (tr.top + tr.height / 2) - (sr.top + startY);
    }
    const fly = document.createElement('span');
    fly.className = 'nt-fly';
    fly.textContent = item.icon;
    fly.style.left = startX + 'px';
    fly.style.top = startY + 'px';
    fly.style.transform = 'translate(-50%,-50%) scale(1.45)';
    els.scene.appendChild(fly);
    rk.el.classList.add('got');
    PH.sfx.plink(); PH.sfx.sparkle(); PH.sfx.swoosh();
    requestAnimationFrame(() => {
      fly.style.left = Math.min(sr.width - 8, Math.max(8, startX + dx)) + 'px';
      fly.style.top = Math.min(sr.height - 8, Math.max(8, startY + dy)) + 'px';
      fly.style.transform = 'translate(-50%,-50%) scale(.45) rotate(20deg)';
      fly.style.opacity = '.15';
    });
    after(580, () => {
      try{ fly.remove(); }catch(e){}
      collectKind = 'rock'; syncTabs(); refresh();
      showPopup(item, false);
      PH.sfx.chime();
      msg(`🎒 ${item.icon} ${item.name}을(를) 암석함에 넣었어요!`);
      after(1900, () => {
        els.pop.classList.remove('show');
        els.friend.classList.remove('kneel');
        mode = 'idle'; activeRock = null;
      });
    });
    return true;
  }

  /* ---------- 식물 (가볍게) ---------- */
  function onPlantTap(id){
    const item = itemById(id);
    if(!item) return;
    if(mode === 'cracking' || mode === 'collecting' || mode === 'gem'){ msg('먼저 빛나는 보석을 암석함에 담아요! 💎'); return; }
    const got = load();
    if(got.indexOf(id) >= 0){ showPopup(item, true); PH.sfx.plink(); return; }
    if(mode === 'walk-rock') walkEnd = null;
    activeRock = null; hideHammer(); els.friend.classList.remove('kneel');
    got.push(id); save(got);
    collectKind = 'plant'; syncTabs(); refresh();
    mode = 'plant';
    walkTo(Math.max(12, Math.min(88, item.x + 6)), Math.min(89, item.y + 9), { onArrive: () => {
      sparks(item.x, item.y, 6); PH.sfx.plink(); PH.sfx.chime();
      showPopup(item, false);
      msg(`🌱 ${item.name}을(를) 식물 도감에 담았어요!`);
      after(1800, () => { els.pop.classList.remove('show'); if(mode === 'plant') mode = 'idle'; });
    }});
    sparks(item.x, item.y, 4);
    PH.sfx.plink();
  }
  // 예전 이름 호환 (가볍게 관찰)
  function observe(item){
    if(!item) return;
    if(item.kind === 'rock') sendFriendToRock(item.id);
    else onPlantTap(item.id);
  }

  /* ---------- 만들기 ---------- */
  function build(){
    const panel = $id('yard-nature');
    if(!panel || panel.dataset.built) return;
    panel.dataset.built = '1';
    const rocksHtml = ITEMS.filter(i => i.kind === 'rock').map(i =>
      `<button type="button" class="nt-rock" data-id="${i.id}" data-kind="rock" aria-label="${i.name}" style="left:${i.x}%;top:${i.y}%">` +
        '<span class="nt-rock-body">' +
          '<span class="nt-rock-full"></span>' +
          '<span class="nt-half nt-half-l"></span><span class="nt-half nt-half-r"></span>' +
          `<span class="nt-rock-gem">${i.icon}</span>` +
        '</span>' +
        '<span class="nt-rock-spark" aria-hidden="true">✨</span>' +
      '</button>').join('');
    const plantsHtml = ITEMS.filter(i => i.kind === 'plant').map(i =>
      `<button type="button" class="nt-plant" data-id="${i.id}" data-kind="plant" aria-label="${i.name}" style="left:${i.x}%;top:${i.y}%">${i.icon}</button>`).join('');

    panel.innerHTML =
      '<div class="nt-top">' +
        '<span class="nt-count" id="nt-count">모은 보물 0 / 12</span>' +
        '<button class="chip nt-tab on" data-collect="rock" type="button">🪨 암석함 <b id="nt-rock-n">0/6</b></button>' +
        '<button class="chip nt-tab" data-collect="plant" type="button">🌱 식물 도감 <b id="nt-plant-n">0/6</b></button>' +
      '</div>' +
      '<div class="nt-msg" id="nt-msg">친구를 톡 누르거나 끌어서 돌멩이로 걸어가요! 🔨 망치로 탁! 깨서 보석을 찾아요</div>' +
      '<div class="nt-scene" id="nt-scene">' +
        plantsHtml + rocksHtml +
        '<button class="nt-hammer" id="nt-hammer" type="button" hidden><span class="nh-ico" aria-hidden="true">🔨</span><b>탁!</b></button>' +
        '<div class="nt-lucy" id="nt-lucy"><img src="assets/char-lucy.webp" alt="호스트 루시" draggable="false"><span class="nt-who">루시</span></div>' +
        '<div class="nt-friend" id="nt-friend" style="left:50%;top:94%">' +
          '<div class="char-look" data-current-look></div>' +
          '<span class="nt-who nt-friend-tag" id="nt-friend-tag"></span>' +
        '</div>' +
        '<div class="nt-flash" id="nt-flash"></div>' +
        '<div class="nt-bip" id="nt-bip" aria-hidden="true">탁!</div>' +
        '<div class="nt-pop" id="nt-pop" role="status" aria-live="polite">' +
          '<div class="nt-pop-card">' +
            '<div class="nt-pop-big" id="nt-pop-big">💎</div>' +
            '<b class="nt-pop-name" id="nt-pop-name"></b>' +
            '<span class="nt-pop-desc" id="nt-pop-desc"></span>' +
            '<small class="nt-pop-tag" id="nt-pop-tag"></small>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="nt-grid" id="nt-grid"></div>' +
      '<div class="nt-hint">돌을 깨서 나온 보석은 톡 누르면 🪨 암석함으로 통통! · 식물은 톡 누르면 가볍게 관찰해요 🌱</div>';

    els.panel = panel;
    els.scene = $id('nt-scene');
    els.friend = $id('nt-friend');
    els.friendTag = $id('nt-friend-tag');
    els.lucy = $id('nt-lucy');
    els.hammer = $id('nt-hammer');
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
    els.plantN = $id('nt-plant-n');
    els.tabs = Array.from(panel.querySelectorAll('.nt-tab'));

    // 친구 옷(캐릭터) 반영
    const lookEl = els.friend.querySelector('[data-current-look]');
    if(lookEl){ lookEl.setAttribute('data-look', PH.state.char); PH.refreshLooks(els.friend); }
    updateNames();

    // 바위 탭
    els.scene.querySelectorAll('.nt-rock').forEach(b => {
      const id = b.dataset.id;
      rocks[id] = { el: b };
      b.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        const st = rockState(id);
        if(st === 'got'){ sendFriendToRock(id); return; }
        if(mode === 'gem' && activeRock === id){ collectGem(); return; }
        if(mode === 'ready' && activeRock === id){ hammerStrike(); return; }
        if(mode === 'cracking' || mode === 'collecting') return;
        sendFriendToRock(id);
      });
    });
    // 식물 탭
    els.scene.querySelectorAll('.nt-plant').forEach(b => {
      b.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        onPlantTap(b.dataset.id);
      });
    });
    // 망치 버튼
    els.hammer.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      hammerStrike();
    });

    // 빈 뒷마당을 톡/드래그하면 친구가 그리로 걸어가요
    els.scene.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.target.closest('.nt-rock,.nt-plant,.nt-hammer,.nt-pop')) return;
      e.preventDefault();
      dragId = e.pointerId;
      try{ els.scene.setPointerCapture(e.pointerId); }catch(err){}
      // 가던 길/망치 대기 취소
      if(mode === 'walk-rock' || mode === 'plant'){ walkEnd = null; mode = 'idle'; activeRock = null; hideHammer(); els.friend.classList.remove('kneel'); }
      else if(mode === 'ready'){ mode = 'idle'; activeRock = null; hideHammer(); els.friend.classList.remove('kneel'); }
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
    };
    els.scene.addEventListener('pointerup', endDrag);
    els.scene.addEventListener('pointercancel', endDrag);
    els.scene.addEventListener('contextmenu', e => e.preventDefault());

    els.tabs.forEach(b => {
      b.addEventListener('click', () => {
        collectKind = b.dataset.collect;
        syncTabs();
        renderGrid();
        PH.sfx.tick();
      });
    });
    els.pop.addEventListener('click', () => els.pop.classList.remove('show'));

    document.addEventListener('ph:name', updateNames);
    PH.onChar(() => updateNames());

    syncTabs();
    refresh();
  }

  window.NATURE = {
    items: ITEMS,
    collected: load,
    observe(id){ observe(itemById(id)); },
    observeItem: observe,
    sendFriendToRock,
    hammer: hammerStrike,
    collect: collectGem,
    walkTo(x, y){ stopWalking(); walkTo(x, y, {}); },
    get busy(){ return mode === 'cracking' || mode === 'collecting'; },
    get mode(){ return mode; },
    get activeRock(){ return activeRock; },
    get friendPos(){ return { x: friend.x, y: friend.y }; },
    get kind(){ return collectKind; },
    rockState,
    build
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
