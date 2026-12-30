/* =========================================================
   ⌨️ 키캡 클리커방 — 수제 키캡 4개 꾸미기 + 투닥투닥 ASMR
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
  const SOUNDS = {
    blue:   { name:'청축 딸깍', fn(){ PH.sfx.keyBlue(); } },
    thock:  { name:'도각도각',  fn(){ PH.sfx.keyThock(); } },
    silent: { name:'저소음 톡톡', fn(){ PH.sfx.keySilent(); } },
    bubble: { name:'뽀용 버블', fn(){ PH.sfx.keyBubble(); } }
  };
  const DEFAULTS = [
    { color:'pink',     topper:'cat',       sound:'blue' },
    { color:'mint',     topper:'ribbon',    sound:'thock' },
    { color:'sky',      topper:'heart',     sound:'bubble' },
    { color:'lemon',    topper:'star',      sound:'silent' }
  ];

  let state = PH.store.get('keycaps', null);
  if(!Array.isArray(state) || state.length !== 4) state = JSON.parse(JSON.stringify(DEFAULTS));
  state.forEach(k => {
    if(!COLORS[k.color]) k.color = 'pink';
    if(!TOPPERS[k.topper]) k.topper = 'cat';
    if(!SOUNDS[k.sound]) k.sound = 'blue';
  });
  let selected = 0;
  let board, stage, els = [];
  const activePointers = new Map();

  function save(){ PH.store.set('keycaps', state); }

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
    els.forEach((el, i) => el.classList.toggle('selected', i === selected));
    const lbl = document.getElementById('kc-selected-label');
    if(lbl) lbl.textContent = `${selected + 1}번 키캡 (${TOPPERS[state[selected].topper]} ${COLORS[state[selected].color].name})`;
  }

  function buildKeys(){
    if(!board) return;
    board.innerHTML = '';
    els = [];
    for(let i = 0; i < 4; i++){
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
    updatePanel();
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
    // 키보드 접근성
    els.forEach((el, i) => {
      el.addEventListener('keydown', e => {
        if(e.key === 'Enter' || e.key === ' '){
          e.preventDefault();
          press(i, 'kb' + Math.random());
          setTimeout(() => release(Array.from(activePointers.keys()).pop()), 120);
        }
      });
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
    select(i){ selected = i; updatePanel(); },
    press(i){ press(i, 'api' + Math.random()); setTimeout(() => release(Array.from(activePointers.keys()).pop()), 140); }
  };
})();
