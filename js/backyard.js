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
     🤸 트램펄린 — 톡톡 연타하면 점점 더 높이 통통! (회전 없이 수직 점프만)
     ===================================================== */
  const G = 2400; // px/s²
  const TR = {
    h: 0, vy: 0, air: false, streak: 0, best: 0, spins: 0, lastTap: 0,
    phase: 'idle',                 // idle → crouch(무릎 굽히기) → rise(쭉 펴며 점프) → fall → land(착지 눌림)
    rot: 0, tuck: 1, sx: 1, sy: 1, tilt: 0, org: 100,
    crouchStart: 0, crouchDur: 110, launchVy: 0,
    landAt: 0, apexFired: false,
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

  function trSetH(now){
    now = now == null ? performance.now() : now;
    const ch = $id('tramp-char');
    if(ch) ch.style.setProperty('--h', TR.h.toFixed(1) + 'px');
    const sp = $id('tramp-spin');
    if(!sp) return;
    let sx = 1, sy = 1;
    if(TR.phase === 'crouch'){
      // 1) 무릎 굽혀 웅크리기 — 발은 매트에 붙고 몸이 납작-
      const p = Math.min(1, (now - TR.crouchStart) / TR.crouchDur);
      const e = Math.sin(p * Math.PI * 0.5);
      sy = 1 - 0.24 * e; sx = 1 + 0.17 * e;
    } else if(TR.phase === 'rise'){
      // 2) 쭉- 펴며 수직으로 솟구치기 (가볍게 늘어난 몸 · 회전 없음!)
      const v = Math.max(-1, Math.min(1, -TR.vy / 1150));
      sy = 1.03 + 0.14 * v; sx = 1 - 0.10 * v;
    } else if(TR.phase === 'fall'){
      // 3) 수직으로 내려오기
      const v = Math.max(0, Math.min(1, TR.vy / 1150));
      sy = 1.0 + 0.035 * (1 - v); sx = 1 + 0.015 * v;
    } else if(TR.phase === 'land'){
      // 4) 착지! 무릎 굽히며 폴짝 눌렀다 일어나기
      const p = Math.min(1, (now - TR.landAt) / 250);
      const dip = Math.sin(p * Math.PI) * (1 - p * 0.22);
      sy = 1 - 0.23 * dip; sx = 1 + 0.16 * dip;
    }
    TR.rot = 0; TR.tuck = 1; TR.tilt = 0; TR.sx = sx; TR.sy = sy;
    sp.style.setProperty('--rot', '0deg');
    sp.style.setProperty('--tuck', '1');
    sp.style.setProperty('--sx', sx.toFixed(3));
    sp.style.setProperty('--sy', sy.toFixed(3));
    sp.style.setProperty('--tilt', '0deg');
    sp.style.setProperty('--org', '100%');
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
    if(!TR.air){
      // 무릎 굽혀 웅크렸다가(110ms) 쭉 펴며 점프 준비!
      TR.air = true; TR.apexFired = false;
      TR.phase = 'crouch'; TR.crouchStart = now; TR.crouchDur = 110;
      TR.launchVy = -Math.sqrt(2 * G * targetH);
      TR.vy = 0; TR.h = 0;
    } else if(TR.phase !== 'crouch'){
      // 공중에서 한 번 더 톡! → 이번 점프의 목표 높이까지만 밀어 올려요 (화면 밖으로 안 날아가게)
      const target = Math.min(TR.peakCur * 0.98, Math.max(targetH, TR.h + 10));
      const curApex = TR.h + (TR.vy * TR.vy) / (2 * G);
      if(target > curApex + 4 && TR.h < target){
        TR.vy = -Math.sqrt(2 * G * (target - TR.h));
        if(TR.phase === 'fall') TR.phase = 'rise';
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
    const now = performance.now();
    if(TR.air && TR.phase === 'crouch'){
      if(now - TR.crouchStart >= TR.crouchDur){
        TR.phase = 'rise';
        TR.vy = TR.launchVy;
      }
    }
    if(TR.air && TR.phase !== 'crouch'){
      TR.vy += G * dt;
      TR.h -= TR.vy * dt;
      if(TR.h < 0) TR.h = 0;
      // 아무리 연타해도 무대 위(천장) 밖으로는 날아가지 않게 꼭대기를 막아요
      if(TR.h > TR.peakCur){ TR.h = TR.peakCur; if(TR.vy < 0) TR.vy = 0; }
      if(TR.h > TR.best) TR.best = TR.h;
      // 정점: 반짝이 팡팡 (회전 없이!) + 살짝 반짝 소리
      if(!TR.apexFired && TR.vy >= 0 && TR.h > TR.peakCur * 0.3){
        TR.apexFired = true;
        const c = $id('tramp-char'), box = $id('tramp-sparks');
        if(c && box){
          const r = c.getBoundingClientRect();
          PH.spawnSparks(box, r.left + r.width / 2, r.top + r.height * 0.42, 8, ['⭐', '💖', '✨', '💫'], 95);
        }
        // (v7.0) 공중 피아노 차임 없음 — 트램펄린은 뿅! 뿅! 통통 소리만
      }
      if(TR.phase === 'rise' && TR.vy >= 0) TR.phase = 'fall';
      if(TR.h <= 0 && TR.vy > 0){
        TR.h = 0; TR.vy = 0; TR.air = false; TR.phase = 'land'; TR.landAt = now;
        trMatBounce();
      }
      trUpdateHud();
    } else if(TR.phase === 'land' && now - TR.landAt >= 260){
      TR.phase = 'idle';
    }
    trSetH(now);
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
    TR.h = 0; TR.vy = 0; TR.air = false; TR.rot = 0; TR.tuck = 1; TR.apexFired = false; TR.phase = 'idle'; TR.sx = 1; TR.sy = 1; TR.tilt = 0;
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
  const BBQ_MAX = 4;
  const BBQ = { pick: 'sausage', items: [], plate: [], eaten: 0, timer: 0, sizzleTimer: 0, crackleTimer: 0, emberTimer: 0, munchTimer: 0, seq: 0, last: 0 };
  const BBQ_DEFAULT = '음식을 고르고 모닥불을 톡! 타닥타닥 구워지면 캠핑의자 친구들이 냠냠 먹어요';

  /* ---------- 🔥 모닥불 배경 좌표 계산 ----------
     배경 그림(캠핑장)의 의자·모닥불 위치를 실제 화면(cover 잘림 포함)에 맞춰
     --seat-l/--seat-r/--seat-y/--diner-h/--fire-* 를 계산해요. */
  const CAMP_BG = {
    // standY: 친구·루시의 발이 닿는 풀밭 높이 · standL/R: 서 있는 좌우 위치(배경 기준) · charH: 온몸 키(배경 높이 대비)
    narrow: { iw:768,  ih:1279, pinkX:0.213, blueX:0.790, standY:0.900, standL:0.225, standR:0.780, charH:0.315,
              fireX:0.5, fireBase:0.838, fireTop:0.766, fireW:0.395 },
    wide:   { iw:1024, ih:1024, pinkX:0.298, blueX:0.733, standY:0.900, standL:0.235, standR:0.765, charH:0.30,
              fireX:0.5, fireBase:0.778, fireTop:0.688, fireW:0.30 }
  };
  function campLayout(){
    const scene = document.querySelector('.camp-scene');
    const stage = $id('camp-stage');
    const bgEl = scene ? scene.querySelector('.camp-bg') : null;
    if(!scene || !stage || !bgEl) return;
    const sr = stage.getBoundingClientRect();
    if(sr.width < 40 || sr.height < 40) return;
    const bcs = getComputedStyle(bgEl);
    const isWide = (bcs.backgroundImage || '').indexOf('wide') >= 0;
    const info = isWide ? CAMP_BG.wide : CAMP_BG.narrow;
    const W = sr.width, H = sr.height;
    const scale = Math.max(W / info.iw, H / info.ih);
    const dw = info.iw * scale, dh = info.ih * scale;
    const posRaw = (bcs.backgroundPosition || '50% 100%').trim().split(/\s+/);
    const px = posRaw[0] || '50%', py = posRaw[1] || '50%';
    const off = (val, cont, drawn) => {
      if(/%$/.test(val)) return (cont - drawn) * (parseFloat(val) / 100);
      if(val === 'left' || val === 'top') return 0;
      if(val === 'right' || val === 'bottom') return cont - drawn;
      return parseFloat(val) || 0;
    };
    const offX = off(px, W, dw), offY = off(py, H, dh);
    const mapY = v => ((offY + v * dh) / H) * 100;
    const mapX = v => ((offX + v * dw) / W) * 100;
    const fireBase = mapY(info.fireBase), fireTop = mapY(info.fireTop);
    const fireWpx = (info.fireW * dw);
    // 🧍 모닥불 옆 풀밭에 온몸으로 나란히 선 친구(왼쪽)와 루시(오른쪽)
    scene.style.setProperty('--char-l', mapX(info.standL).toFixed(2) + '%');
    scene.style.setProperty('--char-r', mapX(info.standR).toFixed(2) + '%');
    scene.style.setProperty('--char-y', mapY(info.standY).toFixed(2) + '%');
    scene.style.setProperty('--char-h', (info.charH * dh / H * 100).toFixed(2) + '%');
    scene.style.setProperty('--fire-w', Math.round(Math.max(90, Math.min(fireWpx, W * 0.62))) + 'px');
    scene.style.setProperty('--fire-b', Math.max(4, (100 - fireBase)).toFixed(2) + '%');
    scene.style.setProperty('--fire-h', Math.round(Math.max(90, (fireBase - fireTop) / 100 * H * 1.65)) + 'px');
    scene.style.setProperty('--cook-b', Math.max(20, (100 - fireTop) + 1.5).toFixed(2) + '%');
  }

  function bbqSpawnEmber(){
    if(PH.current !== 'backyard' || YARD.tab !== 'bbq') return;
    const box = $id('camp-sparks');
    if(!box || box.children.length > 14) return;
    const s = document.createElement('span');
    const l = 34 + Math.random() * 32;                       // 불꽃 위 좌우 랜덤
    s.style.left = l + '%';
    s.style.bottom = (34 + Math.random() * 22) + '%';
    s.style.animationDuration = (1.1 + Math.random() * 0.9).toFixed(2) + 's';
    s.style.setProperty('--ex', (Math.random() * 30 - 15).toFixed(0) + 'px');
    s.style.width = s.style.height = (3 + Math.random() * 3).toFixed(1) + 'px';
    box.appendChild(s);
    setTimeout(() => { try{ s.remove(); }catch(e){} }, 2200);
  }

  function bbqInfo(text){
    const el = $id('bbq-info');
    if(el) el.textContent = text || BBQ_DEFAULT;
  }
  function bbqStatus(){
    if(BBQ.items.length){
      const done = BBQ.items.filter(it => it.d >= 1).length;
      const cooking = BBQ.items.length - done;
      bbqInfo(done ? `노릇노릇 ${done}개 완성! 🪑 의자에 앉은 친구들이 냠냠 먹어요~ ${cooking ? `(굽는 중 ${cooking}개)` : ''}`.trim()
                    : `모닥불 위에서 ${BBQ.items.length}개 굽는 중 · 톡 눌러 뒤집어 더 빨리 구워요!`);
    } else {
      bbqInfo(BBQ.eaten ? `지금까지 ${BBQ.eaten}개 냠냠! 다음 음식을 골라 모닥불을 톡 눌러요 😋` : BBQ_DEFAULT);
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
        b.setAttribute('aria-label', it.d >= 1 ? `${f.name} 냠냠 먹기` : `${f.name} 뒤집기`);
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
      PH.toast('모닥불 자리가 꽉 찼어요! 친구들이 먹고 나면 또 올려요 🍽️');
      return;
    }
    const it = { id: ++BBQ.seq, kind, d: 0, flips: 0, served: false, serving: false };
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
      bbqServe(it.id);       // 다 구운 건 톡 누르면 바로 냠냠!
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
    if(it.d >= 1 && !it.served){
      it.served = true;
      PH.sfx.chime();
      PH.toast(`${FOODS[it.kind].emoji} 노릇노릇 완성! 친구들이 냠냠 먹으러 가요 ✨`);
      setTimeout(() => { if(BBQ.items.some(x => x.id === it.id)) bbqServe(it.id); }, 520);
    }
    bbqPaint();
    bbqStatus();
  }

  // 🪑 앉아 있는 친구 입으로 음식이 통통 날아가 → 냠냠! (반짝반짝)
  function bbqServe(id){
    const it = BBQ.items.find(x => x.id === id);
    if(!it || it.serving) return;
    it.serving = true;
    const el = document.querySelector(`#bbq-items .bbq-item[data-id="${id}"]`);
    const stage = $id('camp-stage');
    const friend = $id('diner-friend'), lucy = $id('diner-lucy');
    const target = (BBQ.eaten % 2 === 0) ? (friend || lucy) : (lucy || friend);
    if(el && stage && target){
      const er = el.getBoundingClientRect(), tr = target.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const dx = (tr.left + tr.width / 2) - (er.left + er.width / 2);
      const dy = (tr.top + tr.height * 0.36) - (er.top + er.height / 2);
      el.style.setProperty('--fx', dx.toFixed(0) + 'px');
      el.style.setProperty('--fy', dy.toFixed(0) + 'px');
      el.classList.add('serving');
      PH.sfx.swoosh();
      setTimeout(() => bbqFinishServe(it, target), 700);
    } else {
      bbqFinishServe(it, target);
    }
  }
  function bbqFinishServe(it, target){
    const kind = it.kind;
    BBQ.items = BBQ.items.filter(x => x.id !== it.id);
    BBQ.eaten += 1;
    if(target){
      target.classList.remove('eating'); void target.offsetWidth; target.classList.add('eating');
      setTimeout(() => target.classList.remove('eating'), 1150);
    }
    const stage = $id('camp-stage');
    if(stage && target){
      const tr = target.getBoundingClientRect();
      PH.spawnSparks(stage, tr.left + tr.width / 2, tr.top + tr.height * 0.4, 10, ['😋', '💕', '✨', '💖'], 80);
    }
    PH.sfx.yum();
    PH.host.say(`냠냠~ ${PH.displayName()}아, 같이 먹으니 더 맛있다!`, 2300);
    PH.host.react();
    PH.toast(`냠냠냠! ${FOODS[kind].emoji} 맛있어! 😋 (지금까지 ${BBQ.eaten}개 냠냠)`);
    bbqRender();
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
        if(it.d >= 1 && !it.served){
          it.served = true;
          PH.sfx.chime();
          PH.toast(`${FOODS[it.kind].emoji} 노릇노릇! 친구들이 냠냠 먹으러 가요 ✨`);
          setTimeout(() => { if(BBQ.items.some(x => x.id === it.id)) bbqServe(it.id); }, 650);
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
      if(!BBQ.emberTimer) BBQ.emberTimer = setInterval(bbqSpawnEmber, 260);
    } else {
      if(BBQ.timer){ clearInterval(BBQ.timer); BBQ.timer = 0; }
      if(BBQ.sizzleTimer){ clearInterval(BBQ.sizzleTimer); BBQ.sizzleTimer = 0; }
      if(BBQ.crackleTimer){ clearInterval(BBQ.crackleTimer); BBQ.crackleTimer = 0; }
      if(BBQ.emberTimer){ clearInterval(BBQ.emberTimer); BBQ.emberTimer = 0; }
    }
  }

  function bbqEat(){
    // (예전 접시 냠냠 버튼 대신) 다 구운 음식을 모두 냠냠!
    const cooked = BBQ.items.filter(it => it.d >= 1);
    if(!cooked.length){ PH.toast('다 구운 음식을 기다려 주세요~ 🔥'); return; }
    cooked.forEach((it, i) => setTimeout(() => bbqServe(it.id), i * 300));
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
  const GD_SIGN_DEFAULT = { x: 0.32, y: 0.95 };
  const GD_SIGN_MARGIN = 16;          // 꽃밭 왼쪽 가장자리에서 최소 16px 여유
  const GD_SIGN_RIGHT_EXTRA = 44;     // 오른쪽 새싹(🌱)이 기울어진 판 밖으로 뻗는 만큼을 더해 줄 여유
  const GD_DEFAULT = '꽃을 고르고 잔디를 콕! 찍으면 그 자리에 꽃이 통통 피어요 🌷';
  const GD = { pick: 'tulip', items: [], sign: null, seq: 0 };
  /* v7.3: 정원 탭을 떠났다가 다시 들어오면(다른 탭·다른 방으로 갔다가) 빈 잔디로 자동 새로고침 */
  let gdLeaveDirty = false;
  (function gdLoad(){
    const saved = PH.store.get('garden', null);
    if(saved && typeof saved === 'object'){
      if(Array.isArray(saved.items)){
        GD.items = saved.items.filter(it => it && (FLOWERS[it.k] || it.k === 'climber') && isFinite(it.x) && isFinite(it.y)).map(it => ({
          id: it.id || ++GD.seq, k: it.k, glyph: it.glyph || null, x: Math.min(0.97, Math.max(0.03, it.x)), y: Math.min(0.96, Math.max(0.06, it.y)),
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
      items: GD.items.map(it => ({ id: it.id, k: it.k, glyph: it.glyph || undefined, x: +it.x.toFixed(4), y: +it.y.toFixed(4), s: it.s, r: it.r })),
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
    el.className = 'lawn-item ' + (f ? f.kind : 'flower') + (it.k === 'climber' ? ' climber' : '');
    el.dataset.id = it.id;
    el.dataset.kind = it.k;
    el.setAttribute('aria-hidden', 'true');
    el.textContent = it.k === 'climber' ? (it.glyph || '🌺') : f.glyph;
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
    el.style.marginLeft = '0px';
    el.style.left = (GD.sign.x * 100).toFixed(2) + '%';
    el.style.top = (GD.sign.y * 100).toFixed(2) + '%';
    // 글씨 길이·화면 폭이 달라도 팻말 왼쪽 끝이 꽃밭 밖으로 잘리지 않게 살짝 민다
    gdClampSign();
    requestAnimationFrame(() => { gdClampSign(); setTimeout(gdClampSign, 80); });
  }
  function gdClampSign(){
    const el = $id('garden-sign');
    const lawn = $id('garden-lawn');
    if(!el || !lawn || el.hidden) return;
    const lr = lawn.getBoundingClientRect();
    if(lr.width < 10) return;
    let dx = parseFloat(el.style.marginLeft) || 0;
    for(let i = 0; i < 5; i++){
      const r = el.getBoundingClientRect();
      const overL = (lr.left + GD_SIGN_MARGIN) - r.left;
      const overR = r.right + GD_SIGN_RIGHT_EXTRA - (lr.right - GD_SIGN_MARGIN);
      if(overL > 0.25){ dx += overL + 0.5; }
      else if(overR > 0.25){ dx -= overR + 0.5; }
      else break;
      el.style.marginLeft = dx.toFixed(1) + 'px';
    }
  }

  function gdSetPick(kind){
    if(!FLOWERS[kind]) return;
    GD.pick = kind;
    document.querySelectorAll('#garden-palette [data-flower]').forEach(b => b.classList.toggle('on', b.dataset.flower === kind));
    gdInfo(`${FLOWERS[kind].glyph} ${FLOWERS[kind].name} 골랐어요! 잔디를 콕! 찍어 보세요`);
    PH.sfx.tick();
  }

  // 🪵 울타리 아래 라인(배경 그림 기준)을 화면 비율에 맞춰 계산해요 — 그 위는 '하늘 놀이' 구역!
  const GARDEN_IMG_ASPECT = 1024 / 768;
  function gdFenceY(){
    const lawn = $id('garden-lawn');
    if(!lawn || !lawn.clientHeight) return 0.26;
    const aspect = lawn.clientWidth / lawn.clientHeight;
    let topSrc = 0;
    if(aspect > GARDEN_IMG_ASPECT) topSrc = 1 - GARDEN_IMG_ASPECT / aspect;   // cover: 위쪽이 잘려 나감
    const fenceSrc = 0.265;
    return Math.max(0.04, Math.min(0.5, (fenceSrc - topSrc) / (1 - topSrc)));
  }
  function gdMinY(){ return gdFenceY(); }

  /* ---------- 🦋 울타리 위 하늘 놀이: 나비·새·꽃잎·구름·별가루가 통통 날아와요 ---------- */
  const SKY_KINDS = [
    { g:'🦋', cls:'butterfly', w:26, msg:'🦋 나비가 훨훨 날아왔어요!' },
    { g:'🐦',  cls:'bird',      w:17, msg:'🐦 새가 파닥파닥 날아가요!' },
    { g:'🌸',  cls:'petal',     w:16, msg:'🌸 꽃잎이 살랑살랑 흩날려요!' },
    { g:'🌼',  cls:'petal',     w:10, msg:'🌼 꽃잎이 살랑살랑 흩날려요!' },
    { g:'☁️',  cls:'cloud',     w:11, msg:'☁️ 폭신한 구름이 둥실둥실~' },
    { g:'✨',  cls:'sparkle',   w:12, msg:'✨ 반짝반짝 별가루가 내려와요!' },
    { g:'🪁',  cls:'kite',      w:8,  msg:'🪁 연이 하늘을 둥실둥실 날아요!' }
  ];
  function gdPickSky(){
    const total = SKY_KINDS.reduce((a, k) => a + k.w, 0);
    let r = Math.random() * total;
    for(const k of SKY_KINDS){ r -= k.w; if(r <= 0) return k; }
    return SKY_KINDS[0];
  }
  function gdReleaseSky(x, y, quiet){
    const lawn = $id('garden-lawn');
    let sky = $id('garden-sky');
    if(!sky && lawn){
      sky = document.createElement('div');
      sky.id = 'garden-sky'; sky.className = 'lawn-sky'; sky.setAttribute('aria-hidden', 'true');
      lawn.insertBefore(sky, $id('garden-items') || null);
    }
    if(!sky) return null;
    const k = gdPickSky();
    x = Math.min(0.97, Math.max(0.03, x));
    y = Math.min(0.98, Math.max(0.02, y));
    const el = document.createElement('span');
    el.className = 'sky-item ' + k.cls;
    el.textContent = k.g;
    el.style.left = (x * 100).toFixed(2) + '%';
    el.style.top = (y * 100).toFixed(2) + '%';
    el.style.setProperty('--dx', ((Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 90)).toFixed(0) + 'px');
    el.style.setProperty('--dy', (-(18 + Math.random() * 30)).toFixed(0) + '%');
    el.style.setProperty('--rot', ((Math.random() * 26) - 13).toFixed(0) + 'deg');
    el.style.setProperty('--s', (0.82 + Math.random() * 0.4).toFixed(2));
    sky.appendChild(el);
    setTimeout(() => { try{ el.remove(); }catch(e){} }, 4200);
    if(!quiet){
      if(k.cls === 'bird' || k.cls === 'kite'){ PH.sfx.wood(); PH.sfx.swoosh(); }
      else if(k.cls === 'cloud'){ PH.sfx.popSoft(); PH.sfx.water(.8); }
      else { PH.sfx.water(1); }
      if(lawn){
        const r = lawn.getBoundingClientRect();
        PH.spawnSparks(lawn, r.left + r.width * x, r.top + r.height * y, 5, ['✨', k.g, '💫'], 46);
      }
      gdInfo(k.msg + ' 울타리 위를 톡톡 눌러 보아요!');
    }
    return k;
  }
  // 울타리 위(하늘 구역) 톡! → 반은 하늘 친구, 반은 울타리에 타고 오르는 꽃
  const CLIMBERS = [
    { g:'🌺', name:'부겐빌레아' }, { g:'🌸', name:'등나무꽃' }, { g:'🌼', name:'클레마티스' },
    { g:'🌹', name:'장미넝쿨' }, { g:'🌷', name:'튤립' }, { g:'💐', name:'꽃다발' }
  ];
  function gdFenceTap(x, y){
    const lawn = $id('garden-lawn');
    if(!lawn) return;
    // (v7.0) 울타리 위를 톡! 하면 하늘 친구(나비·새·꽃잎·구름·연)만 살짝 지나가요.
    // 꽃은 아이가 고른 그 꽃만, 톡 찍은 그 자리에 — 저절로 피어나지 않아요.
    gdReleaseSky(x, y);
  }

  function gdAddAt(x, y, kind, quiet){
    kind = kind || GD.pick;
    const f = FLOWERS[kind];
    if(!f) return null;
    y = Math.max(y, 0.06);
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
    const nm = FLOWERS[it.k] ? FLOWERS[it.k].name : '울타리 꽃';
    gdInfo(GD.items.length ? `${nm}${josaEul(nm)} 하나 뺐어요 · 꽃밭에 ${GD.items.length}개` : GD_DEFAULT);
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

  /* v7.3: 정원을 떠났다 돌아오면 소리·토스트 없이 조용히 빈 잔디로 */
  function gdClearAuto(){
    gdLeaveDirty = false;
    if(!GD.items.length && !GD.sign){ gdInfo(GD_DEFAULT); return false; }
    GD.items = [];
    GD.sign = null;
    gdRenderAll();
    gdSave();
    gdInfo(GD_DEFAULT);
    return true;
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
    if(y < 0) return;
    const fenceY = gdMinY();
    if(y < fenceY){
      // 🪵 울타리 위(하늘 구역)는 이제 심심하지 않아요 — 나비·새·꽃잎·구름이 날아오고 꽃이 피어요!
      gdFenceTap(Math.min(0.97, Math.max(0.03, x)), y);
      return;
    }
    gdAddAt(x, y, GD.pick);
  }

  /* =====================================================
     탭 전환 · 방 진입/이탈
     ===================================================== */
  function setTab(name, silent){
    if(!['trampoline', 'bbq', 'garden', 'nature'].includes(name)) return;
    const prevTab = YARD.tab;
    if(prevTab === 'garden' && name !== 'garden') gdLeaveDirty = true;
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
    if(name === 'bbq'){ bbqLoop(true); campLayout(); requestAnimationFrame(campLayout); setTimeout(campLayout, 120); } else { bbqLoop(false); }
    if(name === 'garden'){
      // v7.3: 다른 탭·다른 방에서 막 돌아왔으면 빈 잔디로 자동으로 새로! (수동 버튼은 그대로)
      if(gdLeaveDirty || prevTab !== 'garden') gdClearAuto();
      gdLeaveDirty = false;
      gdRenderSign();
    }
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
    window.addEventListener('resize', () => {
      if(PH.current === 'backyard' && YARD.tab === 'bbq') campLayout();
      if(PH.current === 'backyard' && YARD.tab === 'garden' && GD.sign) gdRenderSign();
    });
    window.addEventListener('orientationchange', () => { if(PH.current === 'backyard' && YARD.tab === 'bbq') setTimeout(campLayout, 150); });
  });

  PH.rooms.backyard = {
    onEnter(){
      trSetH();
      trUpdateHud();
      setTab(YARD.tab, true);
      gdRenderAll();
      if(YARD.tab === 'bbq') { campLayout(); requestAnimationFrame(campLayout); setTimeout(campLayout, 160); }
    },
    onLeave(){
      trReset();
      bbqLoop(false);
      // v7.3: 정원 탭을 켜 둔 채 뒷뜰을 나가면, 다시 들어왔을 때 빈 잔디로 새로고침
      if(YARD.tab === 'garden') gdLeaveDirty = true;
    }
  };

  PH.backyard = {
    setTab,
    get tab(){ return YARD.tab; },
    get campLayoutFn(){ return campLayout; },
    campLayout,
    tramp: {
      bounce: trBounce,
      get phase(){ return TR.phase; },
      get tuck(){ return TR.tuck; },
      get scaleY(){ return TR.sy; },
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
      clampSign(){ gdClampSign(); },
      releaseSky(x, y){ return gdReleaseSky(x, y, true); },
      get fenceY(){ return gdFenceY(); },
      undo: gdUndo,
      clear: gdClear,
      clearAuto: gdClearAuto,
      get dirty(){ return gdLeaveDirty; },
      reload(){ gdRenderAll(); }
    }
  };
})();
