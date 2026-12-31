/* =========================================================
   🪨 뒷뜰 암석·식물 도감 — 수채화 뒷마당에서 보물 찾기
   걷기 → 앉아서 확대경으로 관찰 → 반짝! → 암석함·식물 도감에 모으기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const $id = id => document.getElementById(id);

  const ITEMS = [
    { id:'spark',     kind:'rock',  icon:'💎', name:'반짝 돌',   desc:'빛을 받으면 반짝반짝 빛나요', x:27, y:75 },
    { id:'heart',     kind:'rock',  icon:'🤍', name:'하트 돌',   desc:'하트 모양으로 동글동글해요', x:38, y:82 },
    { id:'rainbow',   kind:'rock',  icon:'🌈', name:'무지개 돌', desc:'여러 색이 층층이 보여요',     x:53, y:74 },
    { id:'star',      kind:'rock',  icon:'⭐', name:'별 돌',     desc:'별처럼 뾰족한 무늬가 있어요', x:68, y:83 },
    { id:'purple',    kind:'rock',  icon:'🔮', name:'보라 돌',   desc:'보랏빛이 은은하게 돌아요',     x:45, y:89 },
    { id:'shell',     kind:'rock',  icon:'🐚', name:'조개 돌',   desc:'조개처럼 줄무늬가 있어요',     x:23, y:89 },
    { id:'dandelion', kind:'plant', icon:'🌼', name:'민들레',    desc:'노란 꽃이 활짝 피었어요',       x:80, y:63 },
    { id:'clover',    kind:'plant', icon:'🍀', name:'네잎클로버', desc:'잎이 네 장! 행운이 와요',      x:63, y:59 },
    { id:'tulip',     kind:'plant', icon:'🌷', name:'튤립',      desc:'분홍 꽃잎이 예쁘게 모였어요',   x:87, y:74 },
    { id:'sunflower', kind:'plant', icon:'🌻', name:'해바라기',  desc:'해를 닮은 큰 꽃이에요',        x:14, y:62 },
    { id:'mushroom',  kind:'plant', icon:'🍄', name:'버섯',      desc:'빨간 모자를 쓴 버섯이에요',    x:71, y:88 },
    { id:'sprout',    kind:'plant', icon:'🌿', name:'새싹',      desc:'초록 잎이 쑥쑥 자라요',        x:56, y:50 }
  ];
  const KEY = 'lucy-nature-collection';
  let busy = false, timers = [], collectKind = 'rock', observing = null;
  const els = {};

  function load(){
    try{
      const a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a : [];
    }catch(e){ return []; }
  }
  function save(a){ try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} }
  function msg(t){ if(els.msg) els.msg.textContent = t; }
  function after(ms, fn){
    const id = setTimeout(() => { timers = timers.filter(t => t !== id); fn(); }, ms);
    timers.push(id);
  }
  function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

  function refresh(){
    const got = load();
    const r = ITEMS.filter(i => i.kind === 'rock' && got.indexOf(i.id) >= 0).length;
    const p = ITEMS.filter(i => i.kind === 'plant' && got.indexOf(i.id) >= 0).length;
    if(els.count) els.count.textContent = `모은 보물 ${got.length} / ${ITEMS.length}`;
    if(els.rockN) els.rockN.textContent = `${r}/6`;
    if(els.plantN) els.plantN.textContent = `${p}/6`;
    els.scene.querySelectorAll('.nt-item').forEach(b => b.classList.toggle('got', got.indexOf(b.dataset.id) >= 0));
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
        if(!has){ msg('뒷마당에서 반짝이는 곳을 찾아 톡 눌러봐요! 🔎'); PH.sfx.popSoft(); return; }
        showPopup(item, true);
      });
      els.grid.appendChild(card);
    });
  }

  function sparks(x, y){
    for(let i = 0; i < 9; i++){
      const s = document.createElement('span');
      s.className = 'nt-spark';
      s.textContent = i % 2 ? '✨' : '⭐';
      s.style.left = x + '%'; s.style.top = y + '%';
      s.style.setProperty('--dx', (Math.random() * 150 - 75).toFixed(0) + 'px');
      s.style.setProperty('--dy', (Math.random() * -120 - 20).toFixed(0) + 'px');
      els.scene.appendChild(s);
      setTimeout(() => { try{ s.remove(); }catch(e){} }, 1050);
    }
  }

  function showPopup(item, again){
    if(!els.pop) return;
    els.popBig.textContent = item.icon;
    els.popName.textContent = item.name;
    els.popDesc.textContent = item.desc;
    els.popTag.textContent = again ? '도감에서 다시 봤어요 ✨' : '새로 찾은 보물! 🎉';
    els.pop.classList.remove('show'); void els.pop.offsetWidth; els.pop.classList.add('show');
    if(again){
      if(!busy) after(2000, () => els.pop.classList.remove('show'));
    }
  }

  function observe(item){
    if(!item || busy) return;
    const got = load();
    if(got.indexOf(item.id) >= 0){ showPopup(item, true); PH.sfx.plink(); return; }
    busy = true; observing = item;
    const ch = els.char;
    msg(item.name + '을(를) 찾았어요! 루시가 걸어가요 👣');
    const tx = Math.max(6, Math.min(74, item.x - 12));
    const ty = Math.max(44, Math.min(74, item.y - 16));
    const curX = parseFloat(ch.style.left) || 8;
    ch.style.transform = tx < curX ? 'scaleX(-1)' : 'scaleX(1)';
    ch.style.left = tx + '%'; ch.style.top = ty + '%';
    ch.classList.remove('sit', 'stand'); ch.classList.add('walk');
    after(720, () => {
      ch.classList.remove('walk'); ch.classList.add('sit');
      els.mag.style.left = Math.max(4, item.x - 5) + '%';
      els.mag.style.top = Math.max(10, item.y - 16) + '%';
      els.mag.classList.add('show');
      msg('앉아서 확대경으로 봐요 🔍');
      after(480, () => {
        els.flash.style.left = item.x + '%'; els.flash.style.top = item.y + '%';
        els.flash.classList.remove('go'); void els.flash.offsetWidth; els.flash.classList.add('go');
        sparks(item.x, item.y);
        PH.sfx.bubble(); PH.sfx.chime();
        showPopup(item, false);
        msg('빛이 팍! ' + item.icon + ' ' + item.name + '이에요 ✨');
        after(1700, () => finishObserve());
      });
    });
  }

  function finishObserve(){
    if(!observing){ busy = false; return; }
    const item = observing; observing = null;
    clearTimers();
    els.pop.classList.remove('show');
    els.mag.classList.remove('show');
    const got = load();
    if(got.indexOf(item.id) < 0){ got.push(item.id); save(got); }
    collectKind = item.kind;
    syncTabs();
    refresh();
    els.char.classList.remove('sit'); els.char.classList.add('stand');
    msg((item.kind === 'rock' ? '🪨 암석함' : '🌱 식물 도감') + '에 넣었어요! 🎒');
    PH.sfx.plink();
    if(PH.host && PH.host.say) PH.host.say(`${item.icon} ${item.name} 발견! ${PH.displayName()}아, 멋지다~`, 2200);
    after(480, () => { els.char.classList.remove('stand'); busy = false; });
  }

  function syncTabs(){
    els.tabs.forEach(b => b.classList.toggle('on', b.dataset.collect === collectKind));
  }

  function build(){
    const panel = $id('yard-nature');
    if(!panel || panel.dataset.built) return;
    panel.dataset.built = '1';
    panel.innerHTML =
      '<div class="nt-top">' +
        '<span class="nt-count" id="nt-count">모은 보물 0 / 12</span>' +
        '<button class="chip nt-tab on" data-collect="rock" type="button">🪨 암석함 <b id="nt-rock-n">0/6</b></button>' +
        '<button class="chip nt-tab" data-collect="plant" type="button">🌱 식물 도감 <b id="nt-plant-n">0/6</b></button>' +
      '</div>' +
      '<div class="nt-msg" id="nt-msg">돌멩이나 식물을 톡 눌러봐요! 🔎</div>' +
      '<div class="nt-scene" id="nt-scene">' +
        ITEMS.map(i => `<button type="button" class="nt-item" data-id="${i.id}" aria-label="${i.name}" style="left:${i.x}%;top:${i.y}%"><span class="nt-ico">${i.icon}</span></button>`).join('') +
        '<div class="nt-flash" id="nt-flash"></div>' +
        '<div class="nt-mag" id="nt-mag" aria-hidden="true">🔍</div>' +
        '<div class="nt-char" id="nt-char" style="left:6%;top:62%" aria-hidden="true"><img src="assets/char-lucy.webp" alt="" draggable="false"></div>' +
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
      '<div class="nt-hint">찾은 보물은 암석함 · 식물 도감에 차곡차곡 모여요 🎒 톡 누르면 다시 관찰!</div>';

    els.panel = panel;
    els.scene = $id('nt-scene');
    els.char = $id('nt-char');
    els.mag = $id('nt-mag');
    els.flash = $id('nt-flash');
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

    panel.querySelectorAll('.nt-item').forEach(b => {
      b.addEventListener('click', () => {
        const item = ITEMS.find(i => i.id === b.dataset.id);
        observe(item);
      });
    });
    els.tabs.forEach(b => {
      b.addEventListener('click', () => {
        collectKind = b.dataset.collect;
        syncTabs();
        renderGrid();
        PH.sfx.tick();
      });
    });
    els.pop.addEventListener('click', () => {
      if(busy) finishObserve(); else els.pop.classList.remove('show');
    });
    syncTabs();
    refresh();
  }

  window.NATURE = {
    items: ITEMS,
    collected: load,
    observe(id){ const it = ITEMS.find(i => i.id === id); observe(it); },
    observeItem: observe,
    get busy(){ return busy; },
    get kind(){ return collectKind; },
    build
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
