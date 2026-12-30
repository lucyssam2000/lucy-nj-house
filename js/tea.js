/* =========================================================
   🎹 티파티 · 오르골방 — 차 따르기 + 테이블 꾸미기 + 8음 건반
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const NOTES = [
    { name:'도', freq:523.25 },
    { name:'레', freq:587.33 },
    { name:'미', freq:659.25 },
    { name:'파', freq:698.46 },
    { name:'솔', freq:783.99 },
    { name:'라', freq:880.00 },
    { name:'시', freq:987.77 },
    { name:'도', freq:1046.50 }
  ];
  const MELODY = [
    [0,0.00],[2,0.32],[4,0.64],[5,0.96],[7,1.28],[5,1.60],[4,1.92],[2,2.24],
    [3,2.56],[5,2.88],[4,3.20],[2,3.52],[1,3.84],[2,4.16],[0,4.48]
  ];
  const MAC_SLOTS = [
    { left:59, top:46, color:'#ffb3c8' },
    { left:67, top:46, color:'#bfe3a8' },
    { left:75, top:45, color:'#c9b6ff' },
    { left:83, top:43, color:'#ffe08a' },
    { left:90, top:40, color:'#a8d8ff' }
  ];

  let cups = [0, 0, 0];          // 0..3
  let items = [];                // {kind:'macaron',slot} | {kind:'cake'} | {kind:'vase'}
  let pouring = false;
  let melodyPlaying = false;
  let melodyTimers = [];
  let audioPops = [];
  let xyloEl, trayEl, itemsLayer;
  const activeKeys = new Map();  // pointerId → note index

  function $(id){ return document.getElementById(id); }

  /* ---------- 찻잔 ---------- */
  function cupEl(i){ return document.querySelector(`.teacup[data-cup="${i}"]`); }
  function applyCup(i){
    const el = cupEl(i);
    if(!el) return;
    const tea = el.querySelector('.cup-tea');
    const pct = cups[i] / 3 * 78;
    tea.style.height = pct + '%';
    tea.style.opacity = cups[i] > 0 ? '1' : '0';
    tea.classList.toggle('hot', cups[i] > 0);
    el.classList.toggle('hot', cups[i] > 0);
  }
  function pourInto(i){
    if(pouring) return;
    if(cups[i] >= 3){ PH.toast('이미 차가 가득 찼어요 ☕'); PH.sfx.tick(); return; }
    const cup = cupEl(i), teapot = $('teapot');
    if(!cup || !teapot) return;
    pouring = true;
    cup.classList.remove('pouring');
    teapot.classList.remove('pouring');
    void cup.offsetWidth;
    cup.classList.add('pouring');
    teapot.classList.add('pouring');
    PH.sfx.pour();
    setTimeout(() => {
      cups[i] = Math.min(3, cups[i] + 1);
      applyCup(i);
      if(cups[i] >= 1) PH.sfx.steam();
    }, 380);
    setTimeout(() => {
      cup.classList.remove('pouring');
      teapot.classList.remove('pouring');
      pouring = false;
    }, 780);
  }
  function teapotPour(){
    PH.sound.ensure();
    // 아직 덜 찬 찻잔 중 다음 차례
    let target = -1;
    for(let k = 1; k <= 3; k++){
      const i = (lastPourTarget + k) % 3;
      if(cups[i] < 3){ target = i; break; }
    }
    if(target < 0){ PH.toast('세 잔 모두 가득 찼어요! ☕✨'); return; }
    lastPourTarget = target;
    pourInto(target);
    if(cups[target] >= 3) setTimeout(() => PH.sfx.plink(), 800);
  }
  let lastPourTarget = 2;

  /* ---------- 테이블 아이템 ---------- */
  function macaronHtml(color){
    return `<span class="macaron-top"></span><span class="macaron-cream"></span><span class="macaron-bottom"></span>`;
  }
  function renderItems(){
    if(!itemsLayer) return;
    itemsLayer.innerHTML = '';
    items.forEach((it, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      if(it.kind === 'macaron'){
        const slot = MAC_SLOTS[it.slot];
        b.className = 'tea-item macaron';
        b.style.left = slot.left + '%';
        b.style.top = slot.top + '%';
        b.style.setProperty('--mc', slot.color);
        b.innerHTML = macaronHtml(slot.color);
        b.setAttribute('aria-label', '마카롱');
      } else if(it.kind === 'cake'){
        b.className = 'tea-item cake';
        b.style.left = '62%';
        b.style.top = '2%';
        b.innerHTML = `<span class="tier t3"></span><span class="tier t2"></span><span class="tier t1"></span><span class="cherry">🍒</span>`;
        b.setAttribute('aria-label', '3단 케이크');
      } else if(it.kind === 'vase'){
        b.className = 'tea-item vase';
        b.style.left = '79%';
        b.style.top = '0%';
        b.innerHTML = `<span class="v-flowers">🌷🌸🌼</span><span class="v-body"></span>`;
        b.setAttribute('aria-label', '꽃병');
      }
      PH.tap(b, () => {
        items.splice(idx, 1);
        renderItems();
        PH.sfx.popSoft();
      });
      itemsLayer.appendChild(b);
    });
  }
  function addItem(kind){
    if(kind === 'macaron'){
      const used = new Set(items.filter(it => it.kind === 'macaron').map(it => it.slot));
      let slot = -1;
      for(let i = 0; i < MAC_SLOTS.length; i++){ if(!used.has(i)){ slot = i; break; } }
      if(slot < 0){ PH.toast('마카롱 접시가 가득 찼어요 🧁'); return; }
      items.push({ kind:'macaron', slot });
      PH.sfx.plink();
    } else if(kind === 'cake'){
      const had = items.some(it => it.kind === 'cake');
      if(had){ items = items.filter(it => it.kind !== 'cake'); PH.sfx.popSoft(); }
      else { items.push({ kind:'cake' }); PH.sfx.plink(); PH.sfx.bell(880, .16, .5); }
    } else if(kind === 'vase'){
      const had = items.some(it => it.kind === 'vase');
      if(had){ items = items.filter(it => it.kind !== 'vase'); PH.sfx.popSoft(); }
      else { items.push({ kind:'vase' }); PH.sfx.plink(); PH.sfx.bell(1174.66, .14, .5); }
    }
    renderItems();
  }

  /* ---------- 오르골 건반 ---------- */
  function noteVisual(i){
    if(!xyloEl) return;
    const key = xyloEl.querySelector(`.xkey[data-note="${i}"]`);
    if(!key) return;
    key.classList.add('down');
    setTimeout(() => key.classList.remove('down'), 150);
  }
  function popNote(i, x, y){
    const span = document.createElement('span');
    span.className = 'note-pop';
    span.textContent = PH.pick(['🎵','🎶','✨','🎼']);
    span.style.left = x + 'px';
    span.style.top = y + 'px';
    span.style.setProperty('--dx', PH.rand(-30, 30).toFixed(0) + 'px');
    document.body.appendChild(span);
    setTimeout(() => span.remove(), 850);
  }
  function playNote(i, e){
    const n = NOTES[i];
    if(!n) return;
    PH.sfx.bell(n.freq, .3, 1.05);
    noteVisual(i);
    if(e && e.clientX){
      popNote(i, e.clientX, e.clientY - 10);
      noteVisual(i);
    }
  }
  function playMelody(){
    if(melodyPlaying) return;
    melodyPlaying = true;
    const btn = $('tea-melody');
    if(btn) btn.textContent = '🎶 연주 중…';
    melodyTimers.forEach(t => clearTimeout(t));
    melodyTimers = [];
    MELODY.forEach(([idx, at]) => {
      const t = setTimeout(() => {
        if(PH.current !== 'tea'){ melodyPlaying = false; if(btn) btn.textContent = '🎼 반짝 멜로디 듣기'; return; }
        PH.sfx.bell(NOTES[idx].freq, .24, .9);
        noteVisual(idx);
      }, at * 1000 + 60);
      melodyTimers.push(t);
    });
    const endT = setTimeout(() => {
      melodyPlaying = false;
      if(btn) btn.textContent = '🎼 반짝 멜로디 듣기';
    }, 5200);
    melodyTimers.push(endT);
  }

  function bindXylo(){
    if(!xyloEl) return;
    xyloEl.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      PH.sound.ensure();
      const key = e.target.closest('.xkey');
      if(!key) return;
      const i = Number(key.dataset.note);
      activeKeys.set(e.pointerId, i);
      try{ xyloEl.setPointerCapture(e.pointerId); }catch(err){}
      key.classList.add('down');
      playNote(i, e);
    });
    xyloEl.addEventListener('pointermove', e => {
      if(!activeKeys.has(e.pointerId)) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const key = el && el.closest ? el.closest('.xkey') : null;
      const cur = activeKeys.get(e.pointerId);
      if(key){
        const i = Number(key.dataset.note);
        if(i !== cur){
          const old = xyloEl.querySelector(`.xkey[data-note="${cur}"]`);
          if(old) old.classList.remove('down');
          activeKeys.set(e.pointerId, i);
          key.classList.add('down');
          playNote(i, e);
        }
      }
    });
    const up = e => {
      if(!activeKeys.has(e.pointerId)) return;
      const cur = activeKeys.get(e.pointerId);
      activeKeys.delete(e.pointerId);
      const old = xyloEl.querySelector(`.xkey[data-note="${cur}"]`);
      if(old) old.classList.remove('down');
    };
    xyloEl.addEventListener('pointerup', up);
    xyloEl.addEventListener('pointercancel', up);
    xyloEl.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    xyloEl.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------- 캐릭터 연결 (내 찻잔 표시) ---------- */
  function syncChar(id){
    document.querySelectorAll('.teacup').forEach(el => {
      const i = Number(el.dataset.cup);
      const isFor = (i === 0 && id === 'lumi') || (i === 1 && id === 'lucy') || (i === 2 && id === 'rui');
      el.classList.toggle('me', isFor);
      if(isFor){
        const o = PH.outfitOf(id);
        el.style.setProperty('--cupc', PH.outfitColors[o.color].cup);
        el.querySelector('.cup-name').textContent = `⭐ ${PH.chars[id].name}`;
        el.style.filter = 'drop-shadow(0 0 10px rgba(255,220,140,.75))';
      } else {
        el.style.filter = '';
        const n = (i === 0 ? 'lumi' : i === 1 ? 'lucy' : 'rui');
        el.querySelector('.cup-name').textContent = PH.chars[n].name;
      }
    });
  }

  function bindUI(){
    const teapot = $('teapot');
    PH.tap(teapot, teapotPour);
    document.querySelectorAll('.teacup').forEach(el => {
      PH.tap(el, () => pourInto(Number(el.dataset.cup)));
    });
    document.querySelectorAll('#tea-tray [data-item]').forEach(b => {
      PH.tap(b, () => addItem(b.getAttribute('data-item')));
    });
    PH.tap($('tea-melody'), playMelody);
  }

  function ensureTeaMe(){
    const scene = document.getElementById('tea-scene');
    if(!scene || scene.querySelector('.tea-me')) return;
    const me = document.createElement('div');
    me.className = 'tea-me';
    me.innerHTML = `<div class="char-look" data-current-look></div><span data-current-label></span>`;
    scene.appendChild(me);
  }

  document.addEventListener('DOMContentLoaded', function(){
    xyloEl = $('xylo');
    trayEl = $('tea-tray');
    itemsLayer = $('tea-items');
    if(!document.getElementById('screen-tea')) return;
    ensureTeaMe();
    bindXylo();
    bindUI();
    cups.forEach((_, i) => applyCup(i));
    renderItems();
    syncChar(PH.state.char);
    PH.onChar(syncChar);
    document.addEventListener('ph:outfit', () => syncChar(PH.state.char));
  });

  PH.rooms.tea = {
    onEnter(){
      // 캐릭터 표시 갱신
      const me = document.querySelector('.tea-me');
      if(me){
        const look = me.querySelector('[data-current-look]');
        if(look) look.setAttribute('data-look', PH.state.char);
        PH.refreshLooks(me);
      }
      syncChar(PH.state.char);
    }
  };

  PH.tea = {
    get cups(){ return cups.slice(); },
    get items(){ return items.slice(); },
    pour: teapotPour,
    pourInto,
    addItem,
    playNote(i){ playNote(i, null); },
    playMelody
  };
})();
