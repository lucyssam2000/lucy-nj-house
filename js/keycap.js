/* =========================================================
   ⌨️ 키캡 클리커방 — 수제 키캡 꾸미기(4×1 · 2×2 · 3×3) + 투닥투닥 8가지 ASMR
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const COLORS = {
    pink:     { name:'핑크',   hex:'#ffb7d0', dark:'#e58cae', dark2:'#c9718f' },
    mint:     { name:'민트',   hex:'#a8ecd3', dark:'#72c7aa', dark2:'#52a68b' },
    sky:      { name:'스카이', hex:'#a8d8ff', dark:'#78b5e6', dark2:'#5794c4' },
    lemon:    { name:'레몬',   hex:'#ffe88f', dark:'#e6c65a', dark2:'#c2a23c' },
    lavender: { name:'라벤더', hex:'#cdb9ff', dark:'#a48ce0', dark2:'#8066bd' },
    peach:    { name:'피치',   hex:'#ffc79f', dark:'#eba272', dark2:'#c98050' }
  };
  const TOPPERS = {
    cat:'🐱', ribbon:'🎀', heart:'💖', star:'⭐',
    croissant:'🥐', cherry:'🍒', flower:'🌸', cloud:'☁️'
  };
  // 🎵 8가지 서로 다른 귀여운 스위치 소리
  const SOUNDS = {
    pudding: { name:'쫀득 푸딩',   fn(){ PH.sfx.keyPudding(); } },
    drop:    { name:'물방울',     fn(){ PH.sfx.keyDrop(); } },
    marimba: { name:'맑은 마림바', fn(){ PH.sfx.keyMarimba(); } },
    wood:    { name:'나무 탁탁',   fn(){ PH.sfx.keyWood(); } },
    chime:   { name:'유리 차임',   fn(){ PH.sfx.keyChime(); } },
    jelly:   { name:'통통 젤리',   fn(){ PH.sfx.keyJelly(); } },
    click:   { name:'경쾌한 클릭', fn(){ PH.sfx.keyCrisp(); } },
    bell:    { name:'부드러운 벨', fn(){ PH.sfx.keyBell(); } }
  };
  // 예전 4가지 소리 이름 → 새 소리로 이어 주기
  const SOUND_ALIAS = { blue:'click', thock:'wood', silent:'pudding', bubble:'drop' };

  const PICK_COLORS = ['pink','mint','sky','lemon','lavender','peach'];
  const PICK_TOP = ['cat','ribbon','heart','star','croissant','cherry','flower','cloud'];
  const PICK_SND = ['pudding','drop','marimba','wood','chime','jelly','click','bell'];
  function defaultKey(i){
    return { color: PICK_COLORS[i % PICK_COLORS.length], topper: PICK_TOP[i % PICK_TOP.length], sound: PICK_SND[i % PICK_SND.length] };
  }
  function makeState(){
    const arr = [];
    for(let i = 0; i < 9; i++) arr.push(defaultKey(i));
    arr[0] = { color:'pink', topper:'cat', sound:'click' };
    arr[1] = { color:'mint', topper:'ribbon', sound:'wood' };
    arr[2] = { color:'sky', topper:'heart', sound:'drop' };
    arr[3] = { color:'lemon', topper:'star', sound:'pudding' };
    arr[4] = { color:'lavender', topper:'croissant', sound:'marimba' };
    arr[5] = { color:'peach', topper:'cherry', sound:'jelly' };
    arr[6] = { color:'mint', topper:'flower', sound:'chime' };
    arr[7] = { color:'pink', topper:'cloud', sound:'bell' };
    arr[8] = { color:'sky', topper:'star', sound:'pudding' };
    return arr;
  }
  const GRIDS = ['4x1', '2x2', '3x3'];
  let state = PH.store.get('keycaps', null);
  if(!Array.isArray(state) || state.length < 4){
    state = makeState();
  } else {
    // 예전 4칸 저장 → 9칸으로 늘리고, 없어진 소리 이름은 새 소리로 바꿔요
    while(state.length < 9) state.push(defaultKey(state.length));
    state = state.slice(0, 9);
    state.forEach(k => {
      if(!COLORS[k.color]) k.color = 'pink';
      if(!TOPPERS[k.topper]) k.topper = 'cat';
      if(!SOUNDS[k.sound]) k.sound = SOUND_ALIAS[k.sound] || 'pudding';
      if(!SOUNDS[k.sound]) k.sound = 'pudding';
    });
  }
  let grid = PH.store.get('keycapGrid', '4x1');
  if(GRIDS.indexOf(grid) < 0) grid = '4x1';
  let selected = 0;
  let board, stage, els = [];
  const activePointers = new Map();

  function keyCount(){ return grid === '3x3' ? 9 : 4; }
  function gridCols(){ return grid === '4x1' ? 4 : grid === '2x2' ? 2 : 3; }

  function save(){ PH.store.set('keycaps', state); PH.store.set('keycapGrid', grid); }

  function renderKey(i){
    const el = els[i], k = state[i], c = COLORS[k.color];
    if(!el) return;
    el.style.setProperty('--kcc', c.hex);
    el.style.setProperty('--kcd', c.dark);
    el.style.setProperty('--kcd2', c.dark2);
    const top = el.querySelector('.keycap-topper');
    if(top) top.textContent = TOPPERS[k.topper];
  }

  function updatePanel(){
    document.querySelectorAll('#kc-colors [data-kc-color]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-kc-color') === state[selected].color);
    });
    document.querySelectorAll('#kc-toppers [data-kc-topper]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-kc-topper') === state[selected].topper);
    });
    document.querySelectorAll('#kc-sounds [data-kc-sound]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-kc-sound') === state[selected].sound);
    });
    document.querySelectorAll('#kc-grids [data-kc-grid]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-kc-grid') === grid);
    });
    els.forEach((el, i) => el.classList.toggle('selected', i === selected));
    const lbl = document.getElementById('kc-selected-label');
    if(lbl) lbl.textContent = `${selected + 1}번 키캡 (${TOPPERS[state[selected].topper]} ${COLORS[state[selected].color].name})`;
  }

  function buildKeys(){
    if(!board) return;
    board.innerHTML = '';
    els = [];
    const n = keyCount();
    board.dataset.grid = grid;
    board.style.setProperty('--cols', gridCols());
    for(let i = 0; i < n; i++){
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'keycap';
      b.dataset.keycap = String(i);
      b.setAttribute('aria-label', `${i + 1}번 키캡`);
      b.innerHTML = `<span class="keycap-led" aria-hidden="true"></span><span class="keycap-skirt"></span><span class="keycap-top"><span class="keycap-num">${i + 1}</span><span class="keycap-topper"></span></span>`;
      board.appendChild(b);
      els.push(b);
      renderKey(i);
    }
    if(selected >= n) selected = 0;
    updatePanel();
  }

  function setGrid(g){
    if(GRIDS.indexOf(g) < 0 || g === grid) return;
    grid = g;
    if(selected >= keyCount()) selected = 0;
    buildKeys();
    save();
    PH.sfx.popSoft();
  }

  function fxAt(keyEl){
    const top = keyEl.querySelector('.keycap-top');
    const r = top.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const cx = r.left - sr.left + r.width / 2;
    const cy = r.top - sr.top + r.height / 2;
    // 링
    const ring = document.createElement('div');
    ring.className = 'kc-ring';
    const size = Math.max(40, r.width * 0.7);
    ring.style.left = (cx - size / 2) + 'px';
    ring.style.top = (cy - size / 2) + 'px';
    ring.style.width = size + 'px';
    ring.style.height = size + 'px';
    stage.appendChild(ring);
    ring.animate([
      { transform:'scale(.35)', opacity:.95 },
      { transform:'scale(1.35)', opacity:0 }
    ], { duration: 430, easing:'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ring.remove();
    // 반짝이
    const emojis = ['✨','💫','⭐','🌟'];
    const count = 4 + Math.floor(Math.random() * 3);
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'kc-spark';
      s.textContent = PH.pick(emojis);
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.fontSize = PH.rand(13, 24).toFixed(0) + 'px';
      stage.appendChild(s);
      const ang = Math.random() * Math.PI * 2;
      const dist = r.width * PH.rand(0.4, 0.9);
      s.animate([
        { transform:'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity:1 },
        { transform:`translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 10}px)) scale(1.1) rotate(30deg)`, opacity:0 }
      ], { duration: 560, easing:'ease-out' }).onfinish = () => s.remove();
    }
  }

  function press(idx, pointerId){
    const el = els[idx];
    if(!el) return;
    if(selected !== idx){
      selected = idx;
      updatePanel();
    }
    el.classList.remove('boing');
    el.classList.add('down');
    // LED 백라이트 팍! — 누르는 순간 아래쪽 발광이 번쩍이고 잠시 여운이 남아요
    el.classList.remove('lit');
    void el.offsetWidth;
    el.classList.add('lit');
    clearTimeout(el._litTimer);
    el._litTimer = setTimeout(() => el.classList.remove('lit'), 280);
    SOUNDS[state[idx].sound].fn();
    fxAt(el);
    activePointers.set(pointerId, idx);
  }
  function release(pointerId){
    if(!activePointers.has(pointerId)) return;
    const idx = activePointers.get(pointerId);
    activePointers.delete(pointerId);
    const el = els[idx];
    if(!el) return;
    el.classList.remove('down');
    el.classList.add('boing');
    setTimeout(() => el.classList.remove('boing'), 320);
  }

  function bind(){
    if(!board) return;
    board.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      PH.sound.ensure();
      const keyEl = e.target.closest('.keycap');
      if(!keyEl) return;
      try{ keyEl.setPointerCapture(e.pointerId); }catch(err){}
      press(Number(keyEl.dataset.keycap), e.pointerId);
    });
    board.addEventListener('pointermove', e => {
      if(!activePointers.has(e.pointerId)) return;
      const keyEl = document.elementFromPoint(e.clientX, e.clientY);
      const kc = keyEl && keyEl.closest ? keyEl.closest('.keycap') : null;
      const cur = activePointers.get(e.pointerId);
      if(kc && Number(kc.dataset.keycap) !== cur){
        release(e.pointerId);
        press(Number(kc.dataset.keycap), e.pointerId);
      }
    });
    const end = e => release(e.pointerId);
    board.addEventListener('pointerup', end);
    board.addEventListener('pointercancel', end);
    board.addEventListener('lostpointercapture', end);
    board.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    board.addEventListener('contextmenu', e => e.preventDefault());
    board.addEventListener('keydown', e => {
      if(e.key === 'Enter' || e.key === ' '){
        const keyEl = e.target.closest && e.target.closest('.keycap');
        if(!keyEl) return;
        e.preventDefault();
        const id = 'kb' + Math.random();
        press(Number(keyEl.dataset.keycap), id);
        setTimeout(() => release(id), 120);
      }
    });
  }

  function bindUI(){
    document.querySelectorAll('#kc-colors [data-kc-color]').forEach(b => {
      PH.tap(b, () => {
        state[selected].color = b.getAttribute('data-kc-color');
        renderKey(selected); save(); updatePanel(); PH.sfx.popSoft();
      });
    });
    document.querySelectorAll('#kc-toppers [data-kc-topper]').forEach(b => {
      PH.tap(b, () => {
        state[selected].topper = b.getAttribute('data-kc-topper');
        renderKey(selected); save(); updatePanel(); PH.sfx.plink();
      });
    });
    document.querySelectorAll('#kc-sounds [data-kc-sound]').forEach(b => {
      PH.tap(b, () => {
        state[selected].sound = b.getAttribute('data-kc-sound');
        save(); updatePanel();
        SOUNDS[state[selected].sound].fn();   // 소리 미리 듣기
      });
    });
    document.querySelectorAll('#kc-grids [data-kc-grid]').forEach(b => {
      PH.tap(b, () => setGrid(b.getAttribute('data-kc-grid')));
    });
  }

  document.addEventListener('DOMContentLoaded', function(){
    board = document.getElementById('keycap-board');
    stage = board ? board.parentElement : null;
    if(!board) return;
    buildKeys();
    bind();
    bindUI();
  });

  PH.rooms.keycap = {
    onEnter(){ updatePanel(); }
  };
  PH.keycap = {
    get state(){ return state; },
    get selected(){ return selected; },
    get grid(){ return grid; },
    get count(){ return keyCount(); },
    get soundIds(){ return Object.keys(SOUNDS); },
    setGrid,
    select(i){ selected = Math.max(0, Math.min(keyCount() - 1, i)); updatePanel(); },
    press(i){ press(i, 'api' + Math.random()); setTimeout(() => release(Array.from(activePointers.keys()).pop()), 140); }
  };
})();
