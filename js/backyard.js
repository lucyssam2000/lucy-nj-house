/* =========================================================
   🌳 뒷뜰 놀이터 — backyard.js
   🤸 트램펄린 · 🌭 바베큐 · 🌷 정원 가꾸기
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
    if(sp) sp.style.setProperty('--rot', TR.rot.toFixed(1) + 'deg');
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
        trMatBounce();
      }
      trSetH();
      trUpdateHud();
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
     🌭 바베큐 — 올리고 · 뒤집고 · 접시에 담아 냠냠!
     ===================================================== */
  const FOODS = {
    sausage:     { emoji: '🌭', name: '소시지' },
    marshmallow: { emoji: '🍡', name: '마시멜로' },
    corn:        { emoji: '🌽', name: '옥수수' },
    meat:        { emoji: '🥩', name: '고기' }
  };
  const BBQ = { pick: 'sausage', items: [], plate: [], eaten: 0, timer: 0, sizzleTimer: 0, seq: 0, last: 0 };
  const BBQ_DEFAULT = '음식을 고르고 그릴을 톡! 지글지글 굽고, 톡 눌러 뒤집어요';

  function bbqInfo(text){
    const el = $id('bbq-info');
    if(el) el.textContent = text || BBQ_DEFAULT;
  }
  function bbqStatus(){
    if(BBQ.plate.length){
      bbqInfo(`접시에 ${BBQ.plate.length}개! 😋 냠냠을 눌러 먹어요 (지금까지 ${BBQ.eaten}개 냠냠)`);
    } else if(BBQ.items.length){
      const done = BBQ.items.filter(it => it.d >= 1).length;
      bbqInfo(done ? `노릇노릇 ${done}개 완성! 톡 눌러 접시에 담아요 ✨` : `그릴에서 ${BBQ.items.length}개 굽는 중 · 톡 눌러 뒤집어요!`);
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
        b.innerHTML = `<span class="bi-emoji">${f.emoji}</span><span class="bi-prog"><i style="width:${Math.min(100, Math.round(it.d * 100))}%"></i></span>`;
        b.addEventListener('pointerdown', e => {
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          if(e.cancelable) e.preventDefault();
          e.stopPropagation();
          bbqTapItem(it.id);
        });
        wrap.appendChild(b);
      });
    }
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
    const grill = $id('bbq-grill');
    if(grill) grill.classList.toggle('grilling', BBQ.items.some(it => it.d < 1));
  }

  function bbqPlace(kind){
    kind = kind || BBQ.pick;
    if(!FOODS[kind]) kind = 'sausage';
    if(BBQ.items.length >= 6){
      PH.toast('그릴이 꽉 찼어요! 접시에 담아 주세요 🍽️');
      return;
    }
    const it = { id: ++BBQ.seq, kind, d: 0, flips: 0 };
    BBQ.items.push(it);
    bbqRender();
    PH.sfx.sizzle(0.8);
    PH.toast(`${FOODS[kind].emoji} ${FOODS[kind].name} 올렸어요! 지글지글~`);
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
        const gr = $id('bbq-grate');
        const r = el.getBoundingClientRect();
        if(gr) PH.spawnSparks(gr, r.left + r.width / 2, r.top + r.height / 2, 8, ['✨', '⭐', '💛'], 60);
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
    } else {
      if(BBQ.timer){ clearInterval(BBQ.timer); BBQ.timer = 0; }
      if(BBQ.sizzleTimer){ clearInterval(BBQ.sizzleTimer); BBQ.sizzleTimer = 0; }
    }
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
    const plate = $id('bbq-plate');
    const panel = $id('yard-bbq');
    if(plate && panel){
      const r = plate.getBoundingClientRect();
      PH.spawnSparks(panel, r.left + r.width / 2, r.top, 10, ['💕', '😋', '✨', '💖'], 90);
    }
    PH.toast(`냠냠냠! 맛있어! 😋 (지금까지 ${BBQ.eaten}개 냠냠)`);
  }

  /* =====================================================
     🌷 정원 가꾸기 — 씨앗 → 물 → 햇살 → 꽃 활짝!
     ===================================================== */
  const FLOWERS = [
    { petals: '#ff9fc4', center: '#ffe08a' },
    { petals: '#ffd75e', center: '#ff9d3c' },
    { petals: '#c3a8ff', center: '#fff3b0' },
    { petals: '#ff8f6b', center: '#ffe08a' }
  ];
  const GD = { tool: 'seed', stages: [0, 0, 0, 0], blooms: 0, complete: false, pourTimer: 0 };
  const GD_DEFAULT = '화단을 톡! 씨앗 → 물 → 햇살 순서로 꽃을 피워요 🌷';

  function gdInfo(text){
    const el = $id('garden-info');
    if(el) el.textContent = text || GD_DEFAULT;
  }

  function plantSVG(stage, color, center){
    const soil = `<ellipse cx="50" cy="120" rx="36" ry="10" fill="#8a5f3a"/><ellipse cx="50" cy="117" rx="29" ry="7" fill="#a5714a"/>`;
    if(stage <= 0){
      return `<svg viewBox="0 0 100 130" aria-hidden="true">${soil}</svg>`;
    }
    if(stage === 1){
      return `<svg viewBox="0 0 100 130" aria-hidden="true">${soil}
        <ellipse cx="50" cy="109" rx="6.5" ry="5" fill="#e8c17a" stroke="#a87c3a" stroke-width="2"/>
        <path d="M50 105 q-2 -5 0 -8" stroke="#7cbf6a" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
    }
    const stemLeaf = `
      <path d="M50 114 C50 96 49 82 50 68" stroke="#4e9c55" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M50 100 C38 98 30 90 29 82 C40 82 48 88 50 96 Z" fill="#79c76a"/>
      <path d="M50 90 C62 88 70 80 71 72 C60 72 52 78 50 86 Z" fill="#8fd47b"/>`;
    if(stage === 2){
      return `<svg viewBox="0 0 100 130" aria-hidden="true">${soil}${stemLeaf}
        <circle cx="50" cy="66" r="4.5" fill="#9be08a"/></svg>`;
    }
    if(stage === 3){
      return `<svg viewBox="0 0 100 130" aria-hidden="true">${soil}${stemLeaf}
        <path d="M50 66 C39 60 38 44 50 30 C62 44 61 60 50 66 Z" fill="${color}" stroke="rgba(120,60,80,.25)" stroke-width="2"/>
        <path d="M42 60 C46 67 54 67 58 60 C55 71 45 71 42 60 Z" fill="#5da55c"/></svg>`;
    }
    const petals = [0, 60, 120, 180, 240, 300]
      .map(a => `<ellipse cx="50" cy="24" rx="10" ry="15" fill="${color}" transform="rotate(${a} 50 43)" opacity=".96"/>`)
      .join('');
    return `<svg viewBox="0 0 100 130" aria-hidden="true">${soil}${stemLeaf}
      ${petals}
      <circle cx="50" cy="43" r="8" fill="${center}"/>
      <circle cx="47" cy="41" r="1.5" fill="rgba(140,90,30,.55)"/>
      <circle cx="53" cy="44" r="1.5" fill="rgba(140,90,30,.55)"/></svg>`;
  }

  function gdPaint(i, animate){
    const slot = document.querySelector(`#garden-slots .garden-slot[data-slot="${i}"]`);
    if(!slot) return;
    const fl = FLOWERS[i] || FLOWERS[0];
    const plant = slot.querySelector('.gs-plant');
    if(plant){
      plant.innerHTML = plantSVG(GD.stages[i], fl.petals, fl.center);
      if(animate){ plant.classList.remove('grow'); void plant.offsetWidth; plant.classList.add('grow'); }
    }
    slot.classList.toggle('bloomed', GD.stages[i] >= 4);
    GD.blooms = GD.stages.filter(s => s >= 4).length;
  }

  function gdSetTool(name){
    if(!['seed', 'water', 'sun'].includes(name)) return;
    GD.tool = name;
    document.querySelectorAll('#garden-tools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === name));
    const slots = $id('garden-slots');
    if(slots) slots.dataset.tool = name;
    if(name === 'seed') gdInfo('🌱 씨앗을 골랐어요! 빈 화단을 톡 누르면 씨앗을 심어요');
    else if(name === 'water') gdInfo('💧 물뿌리개를 골랐어요! 씨앗을 심은 칸을 톡 누르면 주르륵~');
    else gdInfo('☀️ 햇살을 골랐어요! 싹이 난 칸을 톡 누르면 쑥쑥 자라요');
    PH.sfx.tick();
  }

  function gdPour(slot){
    const scene = document.querySelector('.garden-scene');
    const water = $id('garden-water');
    if(!scene || !water) return;
    const sr = scene.getBoundingClientRect(), r = slot.getBoundingClientRect();
    water.style.left = (r.left - sr.left + r.width / 2) + 'px';
    water.style.top = (r.top - sr.top - 4) + 'px';
    water.classList.remove('pour'); void water.offsetWidth; water.classList.add('pour');
    clearTimeout(GD.pourTimer);
    GD.pourTimer = setTimeout(() => water.classList.remove('pour'), 950);
  }

  function gdCheckComplete(){
    if(GD.complete) {
      gdInfo(`꽃 ${GD.blooms}/4 활짝! 정원이 예뻐요 🌸`);
      return;
    }
    if(GD.stages.every(s => s >= 4)){
      GD.complete = true;
      const bf = $id('garden-butterfly');
      if(bf) bf.classList.add('show');
      PH.sfx.sparkle(); PH.sfx.clap(0.8);
      PH.toast('정원 완성! 꽃밭이 활짝 피었어요 🌷🌸🌼🌻');
      gdInfo('정원 완성! 꽃밭이 활짝 피었어요 🌷🌸🌼🌻');
    }
  }

  function gdTap(slot){
    const i = Number(slot.dataset.slot);
    if(!(i >= 0 && i < GD.stages.length)) return;
    const st = GD.stages[i];
    const tool = GD.tool;
    if(tool === 'seed'){
      if(st === 0){
        GD.stages[i] = 1; gdPaint(i, true);
        PH.sfx.plink(); PH.sfx.popSoft();
        const r = slot.getBoundingClientRect(), panel = $id('yard-garden');
        if(panel) PH.spawnSparks(panel, r.left + r.width / 2, r.top + r.height * 0.78, 5, ['🌰', '✨'], 40);
        gdInfo('씨앗을 심었어요! 이제 💧 물뿌리개로 물을 줘요');
      } else {
        PH.toast(st >= 4 ? '이미 꽃이 활짝 폈어요! 🌸' : '이미 씨앗을 심었어요 🌱');
      }
      return;
    }
    if(tool === 'water'){
      if(st === 0){ PH.toast('먼저 🌱 씨앗을 심어 주세요!'); return; }
      if(st === 1){
        gdPour(slot);
        PH.sfx.pour();
        gdInfo('주르륵~ 물을 줬어요!');
        slot.classList.add('watering');
        setTimeout(() => {
          slot.classList.remove('watering');
          if(GD.stages[i] === 1){
            GD.stages[i] = 2; gdPaint(i, true);
            PH.sfx.sparkle();
            gdInfo('새싹이 쏙! 이제 ☀️ 햇살을 줘요');
          }
        }, 650);
      } else if(st === 2){ PH.toast('싹이 났어요! 이제 ☀️ 햇살을 줘요'); }
      else { PH.toast('물은 충분해요 💧'); }
      return;
    }
    if(tool === 'sun'){
      if(st < 2){
        PH.toast(st === 0 ? '먼저 🌱 씨앗을 심어 주세요!' : '먼저 💧 물을 줘서 싹을 틔워요');
        return;
      }
      const r = slot.getBoundingClientRect(), panel = $id('yard-garden');
      if(st === 2){
        GD.stages[i] = 3; gdPaint(i, true);
        PH.sfx.chime();
        if(panel) PH.spawnSparks(panel, r.left + r.width / 2, r.top + r.height * 0.36, 6, ['✨', '🌼', '💛'], 50);
        gdInfo('꽃봉오리가 생겼어요! ☀️ 한 번 더 햇살을 줘요');
      } else if(st === 3){
        GD.stages[i] = 4; gdPaint(i, true);
        PH.sfx.sparkle(); PH.sfx.bell(1318.51, 0.2, 0.9);
        if(panel) PH.spawnSparks(panel, r.left + r.width / 2, r.top + r.height * 0.30, 12, ['🌸', '🌷', '✨', '💗'], 90);
        gdInfo(`꽃이 활짝 폈어요! 🌸 (꽃 ${GD.stages.filter(s => s >= 4).length}/4)`);
        gdCheckComplete();
      } else {
        if(panel) PH.spawnSparks(panel, r.left + r.width / 2, r.top + r.height * 0.30, 5, ['✨', '💛'], 40);
        PH.sfx.plink();
        gdInfo(`꽃 ${GD.stages.filter(s => s >= 4).length}/4 활짝! 정원이 예뻐요 🌸`);
      }
    }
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

    // 🌭 바베큐
    document.querySelectorAll('#bbq-foods [data-food]').forEach(b => {
      PH.tap(b, () => {
        BBQ.pick = b.dataset.food;
        document.querySelectorAll('#bbq-foods [data-food]').forEach(x => x.classList.toggle('on', x === b));
        PH.sfx.popSoft();
        if(BBQ.items.length < 6) bbqInfo(`${FOODS[BBQ.pick].emoji} ${FOODS[BBQ.pick].name} 골랐어요! 이제 그릴을 톡 눌러 올려요`);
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

    // 🌷 정원 가꾸기
    document.querySelectorAll('#garden-tools [data-tool]').forEach(b => {
      PH.tap(b, () => gdSetTool(b.dataset.tool));
    });
    document.querySelectorAll('#garden-slots .garden-slot').forEach(slot => {
      slot.addEventListener('pointerdown', e => {
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        if(e.cancelable) e.preventDefault();
        gdTap(slot);
      });
    });
    const sun = $id('garden-sun');
    if(sun) PH.tap(sun, () => { gdSetTool('sun'); PH.sfx.sparkle(); });
    for(let i = 0; i < GD.stages.length; i++) gdPaint(i, false);
    const slots = $id('garden-slots');
    if(slots) slots.dataset.tool = GD.tool;
  });

  PH.rooms.backyard = {
    onEnter(){
      trSetH();
      trUpdateHud();
      setTab(YARD.tab, true);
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
      get items(){ return BBQ.items.map(it => ({ kind: it.kind, d: it.d, flips: it.flips })); },
      get plate(){ return BBQ.plate.slice(); },
      get eaten(){ return BBQ.eaten; },
      get pick(){ return BBQ.pick; },
      place(kind){ if(kind && FOODS[kind]) BBQ.pick = kind; bbqPlace(BBQ.pick); },
      tapItem: bbqTapItem,
      eat: bbqEat
    },
    garden: {
      get stages(){ return GD.stages.slice(); },
      get tool(){ return GD.tool; },
      get blooms(){ return GD.blooms; },
      get complete(){ return GD.complete; },
      setTool: gdSetTool,
      tapSlot(i){ const s = document.querySelector(`#garden-slots .garden-slot[data-slot="${i}"]`); if(s) gdTap(s); },
      paintAll(){ for(let i = 0; i < GD.stages.length; i++) gdPaint(i, false); }
    }
  };
})();
