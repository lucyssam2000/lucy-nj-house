/* =========================================================
   🌳 뒷뜰 놀이터 — backyard.js
   🤸 트램펄린 · 🔥 모닥불 캠핑장 · 🌸 정원 꾸미기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const $id = id => document.getElementById(id);
  const YARD = window.YARD = { tab: 'trampoline' };

  /* =====================================================
     🤸 트램펄린 — 톡톡 연타하면 점점 더 높이 통통!
     ===================================================== */
  const G = 2400; // px/s²
  const TR = {
    h: 0, vy: 0, air: false, streak: 0, best: 0, spins: 0, lastTap: 0,
    rot: 0, spinStart: 0, spinning: false, spunThisJump: false,
    raf: 0, lastT: 0, peakCur: 260, peakRef: 260, matTimer: 0
  };

  function trPeak(){
    const scene = $id('tramp-scene');
    if(!scene || !scene.clientHeight) return TR.peakRef;
    const char = document.querySelector('#tramp-char .char-look');
    const ch = char ? char.getBoundingClientRect().height : 170;
    TR.peakRef = Math.max(70, Math.min(340, scene.clientHeight - ch - 64));
    return TR.peakRef;
  }

  function trSetH(){
    const ch = $id('tramp-char');
    if(ch) ch.style.setProperty('--h', TR.h.toFixed(1) + 'px');
    const sp = $id('tramp-spin');
    if(!sp) return;
    sp.style.setProperty('--rot', TR.rot.toFixed(1) + 'deg');
    const now = performance.now();
    const sinceLand = now - (TR.landAt || 0);
    let sx = 1, sy = 1, tilt = 0;
    if(sinceLand < 180){
      const p = sinceLand / 180;
      const squash = Math.sin(p * Math.PI) * 0.16;
      sy = 1 - squash; sx = 1 + squash * 0.7;
    } else if(TR.air){
      const v = Math.max(-1, Math.min(1, -TR.vy / 1400));
      sy = 1 + v * 0.07; sx = 1 - v * 0.045; if(TR.spinning){ const curl = 1 - 0.25 * Math.sin(Math.min(1, TR.rot / 360) * Math.PI); sx *= curl; sy *= curl; }
      tilt = Math.sin(now / 260) * 3.5;
    }
    sp.style.setProperty('--sx', sx.toFixed(3));
    sp.style.setProperty('--sy', sy.toFixed(3));
    sp.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
  }

  function trUpdateHud(){
    const s = $id('tramp-streak'), b = $id('tramp-best');
    if(s) s.textContent = `🤸 연속 점프 ${TR.streak}`;
    if(b){
      const peak = TR.peakCur || TR.peakRef || 260;
      const cm = Math.round((TR.best / peak) * 160);
      b.textContent = `⭐ 최고 ${cm}cm`;
    }
  }

  function trMatBounce(){
    const rig = $id('tramp-rig');
    if(!rig) return;
    rig.classList.remove('bounce'); void rig.offsetWidth; rig.classList.add('bounce');
    clearTimeout(TR.matTimer);
    TR.matTimer = setTimeout(() => rig.classList.remove('bounce'), 200);
  }

  function trBounce(){
    if(PH.current !== 'backyard' || YARD.tab !== 'trampoline') return;
    const now = performance.now();
    TR.peakCur = trPeak();
    if(now - TR.lastTap < 1600) TR.streak += 1; else TR.streak = 1;
    TR.lastTap = now;
    // 연타할수록 더 높이! (연속 점프 1 → 42%, 8 이상 → 100%)
    const frac = Math.min(1, 0.34 + TR.streak * 0.08);
    const targetH = TR.peakCur * frac;
    if(!TR.air || TR.h <= 0.5){
      TR.air = true; TR.spunThisJump = false;
      TR.vy = -Math.sqrt(2 * G * targetH);
    } else {
      // 공중에서 한 번 더 톡! → 이번 점프의 목표 높이까지만 밀어 올려요 (화면 밖으로 안 날아가게)
      const target = Math.min(TR.peakCur * 0.98, Math.max(targetH, TR.h + 10));
      const curApex = TR.h + (TR.vy * TR.vy) / (2 * G);
      if(target > curApex + 4 && TR.h < target){
        TR.vy = -Math.sqrt(2 * G * (target - TR.h));
      }
    }
    PH.sfx.boing(Math.min(1.4, 0.7 + TR.streak * 0.06));
    trMatBounce();
    trUpdateHud();
    trStart();
  }

  function trTick(t){
    if(PH.current !== 'backyard' || YARD.tab !== 'trampoline'){ TR.raf = 0; return; }
    if(!TR.lastT) TR.lastT = t;
    const dt = Math.min(0.05, (t - TR.lastT) / 1000);
    TR.lastT = t;
    if(TR.air){
      TR.vy += G * dt;
      TR.h -= TR.vy * dt;
      if(TR.h < 0) TR.h = 0;
      // 아무리 연타해도 무대 위(천장) 밖으로는 날아가지 않게 꼭대기를 막아요
      if(TR.h > TR.peakCur){ TR.h = TR.peakCur; if(TR.vy < 0) TR.vy = 0; }
      if(TR.h > TR.best) TR.best = TR.h;
      // 정점: 올라가다 멈추는 순간 → 공중 한 바퀴 + 별/하트 팡팡
      if(!TR.spunThisJump && TR.vy >= 0 && TR.h > TR.peakCur * 0.32){
        TR.spunThisJump = true;
        TR.spinning = true; TR.spinStart = t; TR.spins += 1;
        const c = $id('tramp-char'), box = $id('tramp-sparks');
        if(c && box){
          const r = c.getBoundingClientRect();
          PH.spawnSparks(box, r.left + r.width / 2, r.top + r.height * 0.42, 10, ['⭐', '💖', '✨', '💫'], 110);
        }
        PH.sfx.chime();
      }
      if(TR.spinning){
        const p = Math.min(1, (t - TR.spinStart) / 520);
        TR.rot = p * 360;
        if(p >= 1){ TR.spinning = false; TR.rot = 0; }
      }
      if(TR.h <= 0 && TR.vy > 0){
        TR.h = 0; TR.vy = 0; TR.air = false; TR.rot = 0; TR.spinning = false;
        TR.landAt = t;
        trMatBounce();
      }
      trSetH();
      trUpdateHud();
    } else if(t - (TR.landAt || 0) < 220){
      trSetH();
    }
    TR.raf = requestAnimationFrame(trTick);
  }

  function trStart(){
    if(TR.raf) return;
    TR.lastT = 0;
    TR.raf = requestAnimationFrame(trTick);
  }
  function trStop(){
    if(TR.raf){ cancelAnimationFrame(TR.raf); TR.raf = 0; }
  }
  function trReset(){
    trStop();
    TR.h = 0; TR.vy = 0; TR.air = false; TR.rot = 0; TR.spinning = false; TR.spunThisJump = false;
    trSetH();
  }

  /* =====================================================
     🔥 모닥불 캠핑장 — 불 위에 올리고 · 뒤집고 · 접시에 담아 냠냠!
     ===================================================== */
  const FOODS = {
    sausage:     { emoji: '🌭', name: '소시지' },
    marshmallow: { emoji: '🍡', name: '마시멜로' },
    corn:        { emoji: '🌽', name: '옥수수' },
    meat:        { emoji: '🥩', name: '고기' },
    sweetpotato: { emoji: '🍠', name: '고구마' }
  };
  const BBQ_MAX = 5;
  const BBQ = { pick: 'sausage', items: [], plate: [], eaten: 0, timer: 0, sizzleTimer: 0, crackleTimer: 0, munchTimer: 0, seq: 0, last: 0 };
  const BBQ_DEFAULT = '음식을 고르고 모닥불을 톡! 타닥타닥 굽고, 톡 눌러 뒤집어요';

  function bbqInfo(text){
    const el = $id('bbq-info');
    if(el) el.textContent = text || BBQ_DEFAULT;
  }
  function bbqStatus(){
    if(BBQ.plate.length){
      bbqInfo(`접시에 ${BBQ.plate.length}개! 😋 냠냠을 눌러 먹어요 (지금까지 ${BBQ.eaten}개 냠냠)`);
    } else if(BBQ.items.length){
      const done = BBQ.items.filter(it => it.d >= 1).length;
      bbqInfo(done ? `노릇노릇 ${done}개 완성! 톡 눌러 접시에 담아요 ✨` : `모닥불 위에서 ${BBQ.items.length}개 굽는 중 · 톡 눌러 뒤집어요!`);
    } else {
      bbqInfo(BBQ_DEFAULT);
    }
  }

  function bbqRender(){
    const wrap = $id('bbq-items');
    if(wrap){
      wrap.innerHTML = '';
      BBQ.items.forEach(it => {
        const f = FOODS[it.kind];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bbq-item' + (it.d >= 1 ? ' cooked' : '');
        b.dataset.id = it.id;
        b.setAttribute('aria-label', `${f.name} 뒤집기`);
        b.innerHTML = `<span class="bi-emoji">${f.emoji}</span><span class="bi-prog"><i style="width:${Math.min(100, Math.round(it.d * 100))}%"></i></span><span class="bi-stick" aria-hidden="true"></span>`;
        b.addEventListener('pointerdown', e => {
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          if(e.cancelable) e.preventDefault();
          e.stopPropagation();
          bbqTapItem(it.id);
        });
        wrap.appendChild(b);
      });
    }
    const empty = $id('cook-empty');
    if(empty) empty.hidden = BBQ.items.length > 0;
    const pl = $id('bbq-plate-items');
    if(pl) pl.innerHTML = BBQ.plate.map(k => `<span>${FOODS[k].emoji}</span>`).join('');
    const eat = $id('bbq-eat');
    if(eat) eat.disabled = BBQ.plate.length === 0;
    bbqPaint();
    bbqStatus();
  }

  function bbqPaint(){
    BBQ.items.forEach(it => {
      const el = document.querySelector(`#bbq-items .bbq-item[data-id="${it.id}"]`);
      if(!el) return;
      const bar = el.querySelector('.bi-prog i');
      if(bar) bar.style.width = Math.min(100, Math.round(it.d * 100)) + '%';
      el.classList.toggle('cooked', it.d >= 1);
    });
    const fire = $id('camp-fire');
    if(fire) fire.classList.toggle('grilling', BBQ.items.some(it => it.d < 1));
  }

  function bbqPlace(kind){
    kind = kind || BBQ.pick;
    if(!FOODS[kind]) kind = 'sausage';
    if(BBQ.items.length >= BBQ_MAX){
      PH.toast('모닥불 자리가 꽉 찼어요! 접시에 담아 주세요 🍽️');
      return;
    }
    const it = { id: ++BBQ.seq, kind, d: 0, flips: 0 };
    BBQ.items.push(it);
    bbqRender();
    PH.sfx.sizzle(0.8);
    PH.sfx.crackle(1);
    PH.toast(`${FOODS[kind].emoji} ${FOODS[kind].name} 불 위에 올렸어요! 타닥타닥~`);
    bbqLoop(true);
  }

  function bbqTapItem(id){
    const it = BBQ.items.find(x => x.id === id);
    if(!it) return;
    if(it.d >= 1){
      // 다 구운 건 접시로 쏙!
      BBQ.items = BBQ.items.filter(x => x.id !== id);
      BBQ.plate.push(it.kind);
      PH.sfx.sparkle(); PH.sfx.popSoft();
      PH.toast('접시에 담았어요! 😋 냠냠 준비 완료');
      bbqRender();
      return;
    }
    // 뒤집기! 한 번 뒤집을 때마다 노릇노릇 더 빨리 익어요
    it.flips += 1;
    it.d = Math.min(1, it.d + 0.14);
    const el = document.querySelector(`#bbq-items .bbq-item[data-id="${id}"]`);
    if(el){
      el.classList.remove('flipping'); void el.offsetWidth; el.classList.add('flipping');
      if(it.d >= 1){
        const box = $id('camp-sparks');
        const r = el.getBoundingClientRect();
        if(box) PH.spawnSparks(box, r.left + r.width / 2 + 20, r.top + r.height / 2 + 18, 8, ['✨', '⭐', '💛'], 60);
      }
    }
    PH.sfx.sizzle(1); PH.sfx.popSoft();
    if(it.d >= 1) PH.toast(`${FOODS[it.kind].emoji} 노릇노릇 다 구웠어요! 톡 눌러 접시에 담아요 ✨`);
    bbqPaint();
    bbqStatus();
  }

  function bbqSizzle(){
    if(PH.current !== 'backyard' || YARD.tab !== 'bbq') return;
    if(!BBQ.items.some(it => it.d < 1)) return;
    if(!PH.sound.sfxOn) return;
    PH.sfx.sizzle(0.45 + Math.random() * 0.4);
  }
  function bbqCrackle(){
    if(PH.current !== 'backyard' || YARD.tab !== 'bbq') return;
    if(!PH.sound.sfxOn) return;
    PH.sfx.crackle(0.45 + Math.random() * 0.45);
  }

  function bbqStep(){
    if(PH.current !== 'backyard' || YARD.tab !== 'bbq'){ bbqLoop(false); return; }
    const now = performance.now();
    const dt = Math.min(0.5, (now - (BBQ.last || now)) / 1000);
    BBQ.last = now;
    let changed = false;
    BBQ.items.forEach(it => {
      if(it.d < 1){
        it.d = Math.min(1, it.d + dt * 0.11 * (1 + it.flips * 0.04));
        changed = true;
        if(it.d >= 1){
          PH.sfx.chime();
          PH.toast(`${FOODS[it.kind].emoji} 노릇노릇! 톡 눌러 접시에 담아요 ✨`);
        }
      }
    });
    if(changed){ bbqPaint(); bbqStatus(); }
  }

  function bbqLoop(on){
    if(on){
      if(!BBQ.timer){
        BBQ.last = performance.now();
        BBQ.timer = setInterval(bbqStep, 100);
      }
      if(!BBQ.sizzleTimer) BBQ.sizzleTimer = setInterval(bbqSizzle, 280);
      if(!BBQ.crackleTimer) BBQ.crackleTimer = setInterval(bbqCrackle, 560);
    } else {
      if(BBQ.timer){ clearInterval(BBQ.timer); BBQ.timer = 0; }
      if(BBQ.sizzleTimer){ clearInterval(BBQ.sizzleTimer); BBQ.sizzleTimer = 0; }
      if(BBQ.crackleTimer){ clearInterval(BBQ.crackleTimer); BBQ.crackleTimer = 0; }
    }
  }

  function bbqShowMunch(){
    const m = $id('camp-munch');
    if(!m) return;
    m.hidden = false;
    m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
    clearTimeout(BBQ.munchTimer);
    BBQ.munchTimer = setTimeout(() => { m.classList.remove('show'); m.hidden = true; }, 1750);
  }

  function bbqEat(){
    if(!BBQ.plate.length) return;
    const n = BBQ.plate.length;
    BBQ.plate = [];
    BBQ.eaten += n;
    bbqRender();
    PH.sfx.yum();
    const chef = document.querySelector('#yard-bbq .bbq-chef');
    if(chef){ chef.classList.remove('munch'); void chef.offsetWidth; chef.classList.add('munch'); }
    bbqShowMunch();
    const plate = $id('bbq-plate');
    const panel = $id('yard-bbq');
    if(plate && panel){
      const r = plate.getBoundingClientRect();
      PH.spawnSparks(panel, r.left + r.width / 2, r.top, 10, ['💕', '😋', '✨', '💖'], 90);
    }
    PH.host.say(`냠냠~ ${PH.displayName()}아, 같이 먹으니 더 맛있다!`, 2300);
    PH.host.react();
    PH.toast(`냠냠냠! 맛있어! 😋 (지금까지 ${BBQ.eaten}개 냠냠)`);
  }

  /* =====================================================
     🌸 정원 꾸미기 — 꽃을 고르고 잔디를 콕! 찍으면 꽃밭이 통통!
     ===================================================== */
  const FLOWERS = {
    tulip:     { glyph: '🌷', name: '튤립',    kind: 'flower' },
    cherry:    { glyph: '🌸', name: '벚꽃',    kind: 'flower' },
    sunflower: { glyph: '🌻', name: '해바라기', kind: 'flower' },
    daisy:     { glyph: '🌼', name: '데이지',  kind: 'flower' },
    lavender:  { glyph: '🪻', name: '라벤더',  kind: 'flower' },
    rose:      { glyph: '🌹', name: '장미',    kind: 'flower' },
    butterfly: { glyph: '🦋', name: '나비',    kind: 'butterfly' },
    mushroom:  { glyph: '🍄', name: '버섯',    kind: 'mushroom' }
  };
  const GD_MAX = 120;
  const GD_SIGN_DEFAULT = { x: 0.14, y: 0.95 };
  const GD_DEFAULT = '꽃을 고르고 잔디를 콕! 찍으면 그 자리에 꽃이 통통 피어요 🌷';
  const GD = { pick: 'tulip', items: [], sign: null, seq: 0 };
  (function gdLoad(){
    const saved = PH.store.get('garden', null);
    if(saved && typeof saved === 'object'){
      if(Array.isArray(saved.items)){
        GD.items = saved.items.filter(it => it && FLOWERS[it.k] && isFinite(it.x) && isFinite(it.y)).map(it => ({
          id: it.id || ++GD.seq, k: it.k, x: Math.min(0.97, Math.max(0.03, it.x)), y: Math.min(0.96, Math.max(0.06, it.y)),
          s: it.s || 1, r: it.r || 0
        }));
        GD.seq = GD.items.reduce((m, it) => Math.max(m, Number(it.id) || 0), GD.seq);
      }
      if(saved.sign && isFinite(saved.sign.x) && isFinite(saved.sign.y)){
        GD.sign = { x: saved.sign.x, y: saved.sign.y };
      }
    }
  })();

  function gdSave(){
    PH.store.set('garden', {
      items: GD.items.map(it => ({ id: it.id, k: it.k, x: +it.x.toFixed(4), y: +it.y.toFixed(4), s: it.s, r: it.r })),
      sign: GD.sign ? { x: +GD.sign.x.toFixed(4), y: +GD.sign.y.toFixed(4) } : null
    });
  }

  function gdInfo(text){
    const el = $id('garden-info');
    if(el) el.textContent = text || GD_DEFAULT;
  }

  // 받침에 맞는 조사 (을/를) 골라요 — "튤립을", "해바라기를"
  function josaEul(word){
    const ch = String(word || '').charCodeAt(String(word || '').length - 1);
    if(ch >= 0xAC00 && ch <= 0xD7A3) return ((ch - 0xAC00) % 28 === 0) ? '를' : '을';
    return '을';
  }

  function gdItemEl(it){
    const f = FLOWERS[it.k];
    const el = document.createElement('span');
    el.className = 'lawn-item ' + f.kind;
    el.dataset.id = it.id;
    el.dataset.kind = it.k;
    el.setAttribute('aria-hidden', 'true');
    el.textContent = f.glyph;
    el.style.left = (it.x * 100).toFixed(2) + '%';
    el.style.top = (it.y * 100).toFixed(2) + '%';
    el.style.setProperty('--s', it.s);
    el.style.setProperty('--r', it.r + 'deg');
    return el;
  }

  function gdRenderAll(){
    const wrap = $id('garden-items');
    if(!wrap) return;
    wrap.innerHTML = '';
    GD.items.forEach(it => wrap.appendChild(gdItemEl(it)));
    gdRenderSign();
  }

  function gdSignText(){
    return `${PH.displayName()}의 꽃밭`;
  }
  function gdRenderSign(){
    const el = $id('garden-sign');
    const txt = $id('garden-sign-text');
    if(!el || !txt) return;
    if(!GD.sign){ el.hidden = true; return; }
    txt.textContent = gdSignText();
    el.hidden = false;
    el.style.left = (GD.sign.x * 100).toFixed(2) + '%';
    el.style.top = (GD.sign.y * 100).toFixed(2) + '%';
  }

  function gdSetPick(kind){
    if(!FLOWERS[kind]) return;
    GD.pick = kind;
    document.querySelectorAll('#garden-palette [data-flower]').forEach(b => b.classList.toggle('on', b.dataset.flower === kind));
    gdInfo(`${FLOWERS[kind].glyph} ${FLOWERS[kind].name} 골랐어요! 잔디를 콕! 찍어 보세요`);
    PH.sfx.tick();
  }

  function gdMinY(){
    // 잔디밭(초록 풀) 위에만 심어요 — 세로 화면에서는 맨 위 울타리 아래부터
    const lawn = $id('garden-lawn');
    if(!lawn || !lawn.clientHeight) return 0.06;
    const aspect = lawn.clientWidth / lawn.clientHeight;
    return aspect < 1.33 ? 0.27 : 0.05;
  }

  function gdAddAt(x, y, kind, quiet){
    kind = kind || GD.pick;
    const f = FLOWERS[kind];
    if(!f) return null;
    if(GD.items.length >= GD_MAX){
      PH.toast('꽃밭이 가득 찼어요! 🧹 새로 꾸며 보세요');
      return null;
    }
    x = Math.min(0.97, Math.max(0.03, x));
    y = Math.min(0.95, Math.max(gdMinY(), y));
    const it = {
      id: ++GD.seq, k: kind, x, y,
      s: +(0.86 + Math.random() * 0.32).toFixed(2),
      r: Math.round((Math.random() * 16) - 8)
    };
    GD.items.push(it);
    const wrap = $id('garden-items');
    if(wrap) wrap.appendChild(gdItemEl(it));
    gdSave();
    if(!quiet){
      if(f.kind === 'flower'){
        PH.sfx.plink(); PH.sfx.popSoft();
      } else if(f.kind === 'butterfly'){
        PH.sfx.chime(); PH.sfx.swoosh();
      } else {
        PH.sfx.bubble(); PH.sfx.popSoft();
      }
      const lawn = $id('garden-lawn');
      if(lawn){
        const r = lawn.getBoundingClientRect();
        PH.spawnSparks(lawn, r.left + r.width * x, r.top + r.height * y, 5, f.kind === 'butterfly' ? ['✨', '🦋', '💫'] : ['✨', '🌼', '💛'], 40);
      }
      if(lawn) lawn.classList.add('pulse'), setTimeout(() => lawn.classList.remove('pulse'), 300);
    }
    if(f.kind === 'butterfly') gdInfo(`${f.glyph} 나비가 날아와 앉았어요! 꽃밭에 ${GD.items.length}개 🌸`);
    else gdInfo(`${f.glyph} ${f.name}${josaEul(f.name)} 심었어요! 꽃밭에 ${GD.items.length}개 🌸`);
    return it;
  }

  function gdUndo(){
    if(!GD.items.length){
      PH.toast('뺄 꽃이 없어요 🌱');
      return;
    }
    const it = GD.items.pop();
    const wrap = $id('garden-items');
    if(wrap){
      const el = wrap.querySelector(`.lawn-item[data-id="${it.id}"]`);
      if(el) el.remove();
    }
    gdSave();
    PH.sfx.popSoft();
    gdInfo(GD.items.length ? `${FLOWERS[it.k].name}${josaEul(FLOWERS[it.k].name)} 하나 뺐어요 · 꽃밭에 ${GD.items.length}개` : GD_DEFAULT);
  }

  function gdClear(){
    if(!GD.items.length && !GD.sign){
      PH.toast('지울 꽃밭이 없어요 🌱');
      return;
    }
    GD.items = [];
    GD.sign = null;
    gdRenderAll();
    gdSave();
    PH.sfx.swoosh();
    PH.toast('꽃밭을 새로 준비했어요 🧹✨');
    gdInfo(GD_DEFAULT);
  }

  function gdSignPop(){
    const el = $id('garden-sign');
    if(!el) return;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }

  function gdPlaceSign(){
    if(!GD.sign){
      GD.sign = { x: GD_SIGN_DEFAULT.x, y: GD_SIGN_DEFAULT.y };
    }
    gdRenderSign();
    gdSignPop();
    gdSave();
    PH.sfx.chime(); PH.sfx.popSoft();
    if(GD.sign){
      const el = $id('garden-sign');
      if(el){
        const lawn = $id('garden-lawn');
        if(lawn){
          const r = lawn.getBoundingClientRect();
          PH.spawnSparks(lawn, r.left + r.width * GD.sign.x, r.top + r.height * GD.sign.y - 40, 8, ['✨', '🪧', '💛'], 60);
        }
      }
    }
    PH.toast(`🪧 '${gdSignText()}' 팻말을 꽂았어요!`);
    gdInfo(`🪧 '${gdSignText()}' 팻말이 꽃밭 한켠에 꽂혔어요`);
  }

  function gdTap(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const lawn = $id('garden-lawn');
    if(!lawn) return;
    if(e.cancelable) e.preventDefault();
    const r = lawn.getBoundingClientRect();
    if(r.width < 10 || r.height < 10) return;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    gdAddAt(x, y, GD.pick);
  }

  /* =====================================================
     탭 전환 · 방 진입/이탈
     ===================================================== */
  function setTab(name, silent){
    if(!['trampoline', 'bbq', 'garden'].includes(name)) return;
    YARD.tab = name;
    document.querySelectorAll('#yard-tabs [data-yard]').forEach(b => {
      b.classList.toggle('on', b.dataset.yard === name);
      b.setAttribute('aria-pressed', String(b.dataset.yard === name));
    });
    document.querySelectorAll('.yard-panel').forEach(p => {
      const on = p.dataset.yardPanel === name;
      p.hidden = !on;
      p.classList.toggle('on', on);
    });
    if(name === 'trampoline'){ trStart(); } else { trStop(); }
    if(name === 'bbq'){ bbqLoop(true); } else { bbqLoop(false); }
    if(name === 'garden'){ gdRenderSign(); }
    if(!silent) PH.sfx.tick();
  }

  /* ---------- 초기화 ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    if(!$id('screen-backyard')) return;

    // 탭
    document.querySelectorAll('#yard-tabs [data-yard]').forEach(b => {
      PH.tap(b, () => setTab(b.dataset.yard));
    });

    // 🤸 트램펄린: 무대 아무 곳이나 톡톡!
    const scene = $id('tramp-scene');
    if(scene){
      scene.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        if(e.cancelable) e.preventDefault();
        trBounce();
      });
    }
    trSetH();
    trUpdateHud();

    // 🔥 모닥불 캠핑장
    document.querySelectorAll('#bbq-foods [data-food]').forEach(b => {
      PH.tap(b, () => {
        BBQ.pick = b.dataset.food;
        document.querySelectorAll('#bbq-foods [data-food]').forEach(x => x.classList.toggle('on', x === b));
        PH.sfx.popSoft();
        if(BBQ.items.length < BBQ_MAX) bbqInfo(`${FOODS[BBQ.pick].emoji} ${FOODS[BBQ.pick].name} 골랐어요! 이제 모닥불을 톡 눌러 올려요`);
      });
    });
    const grate = $id('bbq-grate');
    if(grate){
      grate.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        if(e.target.closest('.bbq-item')) return;
        if(e.cancelable) e.preventDefault();
        bbqPlace(BBQ.pick);
      });
    }
    PH.tap($id('bbq-eat'), bbqEat);
    bbqRender();

    // 🌸 정원 꾸미기
    if($id('garden-palette')){
      document.querySelectorAll('#garden-palette [data-flower]').forEach(b => {
        PH.tap(b, () => gdSetPick(b.dataset.flower));
      });
    }
    const lawn = $id('garden-lawn');
    if(lawn){
      lawn.addEventListener('pointerdown', gdTap);
      lawn.addEventListener('contextmenu', e => e.preventDefault());
    }
    PH.tap($id('garden-sign-btn'), gdPlaceSign);
    PH.tap($id('garden-undo'), gdUndo);
    PH.tap($id('garden-clear'), gdClear);
    gdRenderAll();
    gdInfo(GD_DEFAULT);

    // 이름·친구가 바뀌면 팻말 글씨도 새로 써요
    document.addEventListener('ph:name', () => { if(GD.sign) gdRenderSign(); });
    PH.onChar(() => { if(GD.sign) gdRenderSign(); });
  });

  PH.rooms.backyard = {
    onEnter(){
      trSetH();
      trUpdateHud();
      setTab(YARD.tab, true);
      gdRenderAll();
    },
    onLeave(){
      trReset();
      bbqLoop(false);
    }
  };

  PH.backyard = {
    setTab,
    get tab(){ return YARD.tab; },
    tramp: {
      bounce: trBounce,
      get height(){ return TR.h; },
      get air(){ return TR.air; },
      get streak(){ return TR.streak; },
      get best(){ return TR.best; },
      get spins(){ return TR.spins; },
      get rot(){ return TR.rot; },
      get peak(){ return TR.peakCur || TR.peakRef; }
    },
    bbq: {
      get items(){ return BBQ.items.map(it => ({ id: it.id, kind: it.kind, d: it.d, flips: it.flips })); },
      get plate(){ return BBQ.plate.slice(); },
      get eaten(){ return BBQ.eaten; },
      get pick(){ return BBQ.pick; },
      get max(){ return BBQ_MAX; },
      place(kind){ if(kind && FOODS[kind]) BBQ.pick = kind; bbqPlace(BBQ.pick); },
      tapItem: bbqTapItem,
      eat: bbqEat
    },
    garden: {
      get pick(){ return GD.pick; },
      get items(){ return GD.items.map(it => ({ id: it.id, k: it.k, x: it.x, y: it.y })); },
      get count(){ return GD.items.length; },
      get sign(){ return GD.sign ? Object.assign({}, GD.sign) : null; },
      get signText(){ return gdSignText(); },
      choose: gdSetPick,
      addAt(x, y, kind){ return gdAddAt(x, y, kind || GD.pick); },
      placeSign: gdPlaceSign,
      undo: gdUndo,
      clear: gdClear,
      reload(){ gdRenderAll(); }
    }
  };
})();
