/* =========================================================
   🍽️ 다이닝룸 (티파티 준비) — 휘핑크림 바르기 · 과일 꾸미기 · 잘라서 접시 · 커피 따르기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  /* ---------- 캔버스 논리 좌표 ---------- */
  const W = 600, H = 420;
  const TOP = { cx:300, cy:170, rx:170, ry:48 };
  const BOT = { cx:300, cy:300, rx:170, ry:48 };
  const SIDE = { x0:130, x1:470, y0:170, y1:300 };
  const BOARD = { cx:300, cy:362, rx:186, ry:26 };
  const GAP = [246, 354];          // 잘라낼 조각 케이크 범위 (x)
  const SW = 300, SH = 240;        // 조각 접시 캔버스 논리 크기
  const NEED = 2400;               // 크림 100% 기준(획 길이)
  const FRUITS = {
    strawberry: { e:'🍓', name:'딸기' },
    blueberry:  { e:'🫐', name:'블루베리' },
    kiwi:       { e:'🥝', name:'키위' },
    peach:      { e:'🍑', name:'복숭아' },
    choco:      { e:'🍫', name:'초코' }
  };

  let kcanvas, kctx, swrap, plateWrap, scallopWrap;
  let sliceCanvas, sctx;
  let tipEl, creamPctEl, creamBarEl, toppingCountEl, coffeeCountEl, cutBtn;
  let mug, pot, mugFill, teaSet, sceneEl;
  let popRaf = 0;

  let strokes = [];                // [[{x,y},...], ...] 크림 획
  let toppings = [];               // [{kind,x,y,rot}]
  let creamScore = 0;
  let creamPct = 0;
  let creamNotified = false;
  let cut = null;                  // [x0, x1] 잘려 나간 자리
  let cutMode = false;             // 🔪 케이크 자르기 모드 (손가락으로 쓱—)
  let cutTrace = null;             // [{x,y}...] 자르는 손가락 궤적
  let sliceAnim = null;            // { start } 갈라지는 애니메이션
  let splitRaf = 0;
  let fruitKind = 'strawberry';
  let coffeeLevel = 0;             // 0..3
  let drag = null;
  let rafPending = 0;
  let inited = false;

  /* ---------- 다이닝룸 ASMR (효과음 토글 연동 · 개별 ON/OFF) ---------- */
  const asmr = { soup: true, oven: true, pour: true };
  const asmrTimers = { soup: 0, oven: 0 };
  let soupEl, ovenEl;

  function tickSoup(){
    if(PH.current !== 'tea' || !PH.sound.sfxOn || !asmr.soup) return;
    // 보글보글: 저역~중역 랜덤 버블
    if(Math.random() < 0.5){
      const f = PH.rand(110, 250);
      PH.sfx.tone({ f, f2: f * PH.rand(1.5, 2.4), type:'sine', dur: PH.rand(0.1, 0.2), vol: PH.rand(0.06, 0.13), attack: 0.012 });
      if(Math.random() < 0.35) PH.sfx.noise({ dur: 0.08, vol: 0.03, type:'lowpass', f: 520, q: 0.7, attack: 0.01 });
    }
    if(Math.random() < 0.1) PH.sfx.tone({ f: PH.rand(70, 105), f2: PH.rand(58, 88), type:'sine', dur: 0.3, vol: 0.05, attack: 0.03 });
  }
  function tickOven(){
    if(PH.current !== 'tea' || !PH.sound.sfxOn || !asmr.oven) return;
    // 🔥 포근한 오븐: 빵 굽는 은은한 지글 — 부드러운 중저역 지지직 + 따뜻한 숨결 (날카로운 고음 없이)
    if(Math.random() < 0.34){
      PH.sfx.noise({ dur: PH.rand(0.04, 0.08), vol: PH.rand(0.014, 0.032), type:'bandpass', f: PH.rand(520, 980), q: 0.7, attack: 0.014 });
    }
    if(Math.random() < 0.08) PH.sfx.noise({ dur: 0.34, vol: 0.016, type:'lowpass', f: PH.rand(520, 760), q: 0.6, attack: 0.09 });
  }
  function restartAsmr(){
    clearInterval(asmrTimers.soup); clearInterval(asmrTimers.oven);
    asmrTimers.soup = asmr.soup ? setInterval(tickSoup, 120) : 0;
    asmrTimers.oven = asmr.oven ? setInterval(tickOven, 110) : 0;
  }
  function stopAsmr(){
    clearInterval(asmrTimers.soup); clearInterval(asmrTimers.oven);
    asmrTimers.soup = asmrTimers.oven = 0;
  }
  function syncAsmrUI(){
    document.querySelectorAll('#kitchen-asmr [data-asmr]').forEach(b => {
      b.classList.toggle('on', !!asmr[b.getAttribute('data-asmr')]);
    });
    if(soupEl) soupEl.classList.toggle('off', !asmr.soup);
    if(ovenEl) ovenEl.classList.toggle('off', !asmr.oven);
  }
  function setAsmr(kind, on){
    if(!(kind in asmr)) return;
    asmr[kind] = on == null ? !asmr[kind] : !!on;
    syncAsmrUI();
    restartAsmr();
    PH.sfx.tick();
    if(PH.current === 'tea'){
      const msg = kind === 'soup' ? (asmr.soup ? '🥦 수프 보글보글 소리 켜짐!' : '🥦 수프 소리를 껐어요')
        : kind === 'oven' ? (asmr.oven ? '🔥 오븐 지지직 소리 켜짐!' : '🔥 오븐 소리를 껐어요')
        : (asmr.pour ? '☕ 따르기 쪼르륵 소리 켜짐!' : '☕ 따르기 소리를 껐어요');
      PH.toast(msg, 1300);
    }
  }

  function $(id){ return document.getElementById(id); }

  /* ---------- 경로 도우미 ---------- */
  function cakeClip(g){
    g.beginPath();
    g.ellipse(TOP.cx, TOP.cy, TOP.rx, TOP.ry, 0, 0, Math.PI * 2);
    g.moveTo(SIDE.x0, SIDE.y0); g.lineTo(SIDE.x1, SIDE.y0); g.lineTo(SIDE.x1, SIDE.y1); g.lineTo(SIDE.x0, SIDE.y1); g.closePath();
    g.moveTo(BOT.cx + BOT.rx, BOT.cy);
    g.ellipse(BOT.cx, BOT.cy, BOT.rx, BOT.ry, 0, 0, Math.PI);
    g.closePath();
  }
  function insideCake(x, y){
    const tx = (x - TOP.cx) / TOP.rx, ty = (y - TOP.cy) / TOP.ry;
    if(tx*tx + ty*ty <= 1) return true;
    if(x >= SIDE.x0 && x <= SIDE.x1){
      if(y >= SIDE.y0 && y <= SIDE.y1) return true;
      if(y > SIDE.y1){
        const ex = (x - BOT.cx) / BOT.rx, ey = (y - BOT.cy) / BOT.ry;
        if(ex*ex + ey*ey <= 1) return true;
      }
    }
    return false;
  }
  function gapClip(g){
    const gp = currentGap();
    g.beginPath();
    g.rect(0, 0, W, H);
    g.rect(gp[0], 96, gp[1] - gp[0], 300);
    g.clip('evenodd');
  }
  // 지금 보이는 칼틈 (자르는 순간 촥- 하고 벌어져요)
  function currentGap(){
    if(!cut) return [300, 300];
    const cx = (cut[0] + cut[1]) / 2;
    let e = 1;
    if(sliceAnim){
      const q = Math.max(0, Math.min(1, (performance.now() - sliceAnim.start) / 280));
      e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
    }
    const half = 54 * e;
    return [cx - half, cx + half];
  }

  /* ---------- 그리기 ---------- */
  function drawBoard(g){
    g.save();
    // 그림자
    g.fillStyle = 'rgba(110,70,30,.22)';
    g.beginPath(); g.ellipse(BOARD.cx, BOARD.cy + 14, BOARD.rx * 0.96, BOARD.ry * 0.8, 0, 0, Math.PI * 2); g.fill();
    // 받침대
    const sg = g.createLinearGradient(0, BOARD.cy - BOARD.ry, 0, BOARD.cy + BOARD.ry);
    sg.addColorStop(0, '#fffef9'); sg.addColorStop(0.6, '#f7ecd4'); sg.addColorStop(1, '#e2cfa8');
    g.fillStyle = sg;
    g.beginPath(); g.ellipse(BOARD.cx, BOARD.cy, BOARD.rx, BOARD.ry, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4; g.strokeStyle = '#c9975f'; g.stroke();
    g.beginPath(); g.ellipse(BOARD.cx, BOARD.cy - 3, BOARD.rx * 0.84, BOARD.ry * 0.74, 0, 0, Math.PI * 2);
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(231,184,102,.85)'; g.stroke();
    g.restore();
  }
  function drawSponge(g){
    // 옆면 (시트 케이크 2단 + 가운데 크림)
    const sg = g.createLinearGradient(SIDE.x0, 0, SIDE.x1, 0);
    sg.addColorStop(0, '#dc9f58'); sg.addColorStop(0.12, '#f1c986'); sg.addColorStop(0.5, '#f9dca6');
    sg.addColorStop(0.88, '#f1c986'); sg.addColorStop(1, '#d99a52');
    g.fillStyle = sg;
    g.fillRect(SIDE.x0, SIDE.y0, SIDE.x1 - SIDE.x0, SIDE.y1 - SIDE.y0);
    // 옆면 아래 둥근 앞면
    g.beginPath(); g.ellipse(BOT.cx, BOT.cy, BOT.rx, BOT.ry, 0, 0, Math.PI);
    g.fillStyle = '#dfa35d'; g.fill();
    // 가운데 크림층
    g.fillStyle = 'rgba(255,248,232,.9)';
    g.fillRect(SIDE.x0, 236, SIDE.x1 - SIDE.x0, 9);
    // 윗면
    const tg = g.createRadialGradient(240, 150, 10, 300, 170, 190);
    tg.addColorStop(0, '#fdeac0'); tg.addColorStop(0.6, '#f6d28f'); tg.addColorStop(1, '#e9b56c');
    g.beginPath(); g.ellipse(TOP.cx, TOP.cy, TOP.rx, TOP.ry, 0, 0, Math.PI * 2);
    g.fillStyle = tg; g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(200,130,60,.45)'; g.stroke();
    // 스펀지 결 살짝
    g.fillStyle = 'rgba(190,120,50,.2)';
    g.fillRect(SIDE.x0, SIDE.y0, SIDE.x1 - SIDE.x0, 4);
    g.fillRect(SIDE.x0, 300 - 3, SIDE.x1 - SIDE.x0, 3);
  }
  function drawCream(g){
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    for(const st of strokes){
      if(!st.length) continue;
      if(st.length === 1){
        g.fillStyle = '#fdf3dd';
        g.beginPath(); g.arc(st[0].x, st[0].y, 15, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)';
        g.beginPath(); g.arc(st[0].x - 3, st[0].y - 3, 8, 0, Math.PI * 2); g.fill();
        continue;
      }
      g.beginPath(); g.moveTo(st[0].x, st[0].y);
      for(let i = 1; i < st.length; i++) g.lineTo(st[i].x, st[i].y);
      g.strokeStyle = '#fdf2da'; g.lineWidth = 33; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.93)'; g.lineWidth = 21; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.stroke();
    }
    g.restore();
  }
  /* 과일을 또렷하고 선명한 벡터 그림으로 그려요 (투명도 1 · 이모지 대신 직접 그려서 어디서나 또렷!) */
  function drawFruitShape(g, kind, r){
    g.save();
    g.globalAlpha = 1;
    g.lineJoin = 'round'; g.lineCap = 'round';
    if(kind === 'blueberry'){
      const gr = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.12, 0, 0, r * 0.95);
      gr.addColorStop(0, '#8f9cf0'); gr.addColorStop(0.45, '#4a54b8'); gr.addColorStop(1, '#232a6e');
      g.beginPath(); g.arc(0, 0, r * 0.9, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
      g.lineWidth = r * 0.09; g.strokeStyle = '#181d52'; g.stroke();
      // 별 모양 꼭지
      g.fillStyle = '#1a2052';
      g.beginPath();
      for(let i = 0; i < 10; i++){
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 === 0 ? r * 0.3 : r * 0.13;
        const px = Math.cos(a) * rr, py = -r * 0.62 + Math.sin(a) * rr * 0.6;
        if(i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
      g.beginPath(); g.ellipse(-r * 0.32, -r * 0.36, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
    } else if(kind === 'kiwi'){
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = '#a9743e'; g.fill();
      g.lineWidth = r * 0.08; g.strokeStyle = '#7a5126'; g.stroke();
      g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.fillStyle = '#9ad64c'; g.fill();
      g.beginPath(); g.arc(0, 0, r * 0.66, 0, Math.PI * 2); g.fillStyle = '#b9e86a'; g.fill();
      g.beginPath(); g.arc(0, 0, r * 0.34, 0, Math.PI * 2); g.fillStyle = '#f7f6dc'; g.fill();
      g.fillStyle = '#2c2a22';
      for(let i = 0; i < 9; i++){
        const a = (i / 9) * Math.PI * 2;
        g.beginPath(); g.ellipse(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.045, r * 0.075, a, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(-r * 0.38, -r * 0.42, r * 0.16, r * 0.09, -0.6, 0, Math.PI * 2); g.fill();
    } else if(kind === 'peach'){
      const gr = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.12, 0, 0, r * 1.05);
      gr.addColorStop(0, '#ffe3a6'); gr.addColorStop(0.5, '#ffb08a'); gr.addColorStop(1, '#f2776b');
      g.beginPath(); g.arc(0, r * 0.05, r * 0.95, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
      g.lineWidth = r * 0.085; g.strokeStyle = '#d95f56'; g.stroke();
      // 복숭아 골
      g.beginPath(); g.moveTo(0, -r * 0.86); g.quadraticCurveTo(-r * 0.3, 0, r * 0.06, r * 0.96);
      g.lineWidth = r * 0.075; g.strokeStyle = 'rgba(205,84,74,.75)'; g.stroke();
      // 잎
      g.beginPath(); g.ellipse(r * 0.55, -r * 0.78, r * 0.34, r * 0.15, -0.55, 0, Math.PI * 2);
      g.fillStyle = '#57a84a'; g.fill(); g.lineWidth = r * 0.05; g.strokeStyle = '#2f7a2e'; g.stroke();
      g.beginPath(); g.ellipse(-r * 0.34, -r * 0.36, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.62)'; g.fill();
    } else if(kind === 'choco'){
      g.save(); g.rotate(-0.12);
      const bw = r * 0.92, bh = r * 0.72;
      const gr = g.createLinearGradient(-bw, -bh, bw, bh);
      gr.addColorStop(0, '#7a4526'); gr.addColorStop(0.5, '#532a14'); gr.addColorStop(1, '#341708');
      g.fillStyle = gr;
      g.beginPath();
      if(g.roundRect) g.roundRect(-bw, -bh, bw * 2, bh * 2, r * 0.2); else g.rect(-bw, -bh, bw * 2, bh * 2);
      g.fill(); g.lineWidth = r * 0.09; g.strokeStyle = '#2a1206'; g.stroke();
      // 초콜릿 칸 나누기
      g.lineWidth = r * 0.08; g.strokeStyle = 'rgba(30,12,4,.7)';
      g.beginPath(); g.moveTo(0, -bh); g.lineTo(0, bh); g.moveTo(-bw, 0); g.lineTo(bw, 0); g.stroke();
      g.beginPath(); g.moveTo(-bw * 0.78, -bh * 0.8); g.lineTo(-bw * 0.12, -bh * 0.8);
      g.lineWidth = r * 0.1; g.strokeStyle = 'rgba(255,206,150,.55)'; g.stroke();
      g.restore();
    } else {
      // 🍓 딸기 (기본)
      const gr = g.createRadialGradient(-r * 0.3, -r * 0.2, r * 0.12, 0, r * 0.1, r * 1.25);
      gr.addColorStop(0, '#ff7a86'); gr.addColorStop(0.45, '#f52a44'); gr.addColorStop(1, '#c40f2b');
      g.beginPath();
      g.moveTo(0, r * 1.08);
      g.bezierCurveTo(-r * 1.34, r * 0.22, -r * 1.12, -r * 0.86, 0, -r * 0.5);
      g.bezierCurveTo(r * 1.12, -r * 0.86, r * 1.34, r * 0.22, 0, r * 1.08);
      g.closePath(); g.fillStyle = gr; g.fill();
      g.lineWidth = r * 0.085; g.strokeStyle = '#a10c24'; g.stroke();
      // 씨앗
      g.fillStyle = '#ffe27a';
      [[-0.42, -0.05], [0.42, -0.05], [0, 0.22], [-0.5, 0.42], [0.5, 0.42], [0, 0.68], [-0.26, 0.3], [0.26, 0.3]].forEach(([sx, sy]) => {
        g.beginPath(); g.ellipse(sx * r, sy * r, r * 0.055, r * 0.09, 0, 0, Math.PI * 2); g.fill();
      });
      // 꼭지 잎
      g.fillStyle = '#3f9b3a';
      for(let i = 0; i < 5; i++){
        const a = -Math.PI / 2 + (i - 2) * 0.62;
        g.beginPath(); g.ellipse(Math.cos(a) * r * 0.34, -r * 0.5 + Math.sin(a) * r * 0.2 + r * 0.08, r * 0.3, r * 0.13, a + Math.PI / 2, 0, Math.PI * 2); g.fill();
      }
      g.beginPath(); g.moveTo(0, -r * 0.52); g.lineTo(r * 0.06, -r * 0.92); g.lineWidth = r * 0.1; g.strokeStyle = '#2f7a2e'; g.stroke();
      g.beginPath(); g.ellipse(-r * 0.4, -r * 0.28, r * 0.16, r * 0.28, 0.5, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,.62)'; g.fill();
    }
    g.restore();
  }
  function drawToppings(g){
    const now = performance.now();
    for(const t of toppings){
      const age = now - (t.born || 0);
      let sc = 1;
      if(age < 380){
        const q = Math.max(0, age / 380);
        sc = 0.3 + 0.7 * q + 0.3 * Math.sin(q * Math.PI);   // 통통 튀어오르는 팝!
      }
      g.save();
      g.globalAlpha = 1;
      g.translate(t.x, t.y);
      g.rotate(t.rot);
      g.scale(sc, sc);
      g.shadowColor = 'rgba(90,50,20,.42)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
      drawFruitShape(g, t.kind || 'strawberry', 21);
      g.restore();
    }
  }
  function popLoop(){
    if(popRaf) return;
    const step = () => {
      popRaf = 0;
      redraw();
      const now = performance.now();
      if(toppings.some(t => now - (t.born || 0) < 420)) popRaf = requestAnimationFrame(step);
    };
    popRaf = requestAnimationFrame(step);
  }
  function spawnFruitPop(x, y){
    if(!sceneEl || !kcanvas) return;
    const r = kcanvas.getBoundingClientRect(), sr = sceneEl.getBoundingClientRect();
    if(r.width < 10) return;
    const el = document.createElement('span');
    el.className = 'fruit-pop';
    el.textContent = '✨';
    el.style.left = ((r.left - sr.left + x / W * r.width) / sr.width * 100).toFixed(2) + '%';
    el.style.top = ((r.top - sr.top + y / H * r.height) / sr.height * 100).toFixed(2) + '%';
    sceneEl.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }
  function strokeOutline(g){
    g.save();
    g.lineWidth = 3; g.strokeStyle = 'rgba(170,105,45,.75)';
    g.beginPath(); g.ellipse(TOP.cx, TOP.cy, TOP.rx, TOP.ry, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(SIDE.x0, SIDE.y0); g.lineTo(SIDE.x0, SIDE.y1); g.stroke();
    g.beginPath(); g.moveTo(SIDE.x1, SIDE.y0); g.lineTo(SIDE.x1, SIDE.y1); g.stroke();
    g.beginPath(); g.ellipse(BOT.cx, BOT.cy, BOT.rx, BOT.ry, 0, 0, Math.PI); g.stroke();
    g.restore();
  }

  function redraw(){
    if(!kctx) return;
    kctx.clearRect(0, 0, W, H);
    drawBoard(kctx);
    kctx.save();
    if(cut) gapClip(kctx);
    cakeClip(kctx); kctx.clip();
    drawSponge(kctx);
    drawCream(kctx);
    drawToppings(kctx);
    kctx.restore();
    kctx.save();
    if(cut) gapClip(kctx);
    strokeOutline(kctx);
    kctx.restore();
    // 자른 자리 양쪽 가장자리 선 (촥— 하고 갈라진 결)
    if(cut){
      const gp = currentGap();
      kctx.save();
      kctx.strokeStyle = 'rgba(120,72,32,.7)'; kctx.lineWidth = 3; kctx.lineCap = 'round';
      kctx.beginPath(); kctx.moveTo(gp[0], 118); kctx.lineTo(gp[0], 330); kctx.stroke();
      kctx.beginPath(); kctx.moveTo(gp[1], 118); kctx.lineTo(gp[1], 330); kctx.stroke();
      kctx.strokeStyle = 'rgba(255,246,224,.85)'; kctx.lineWidth = 2;
      kctx.beginPath(); kctx.moveTo(gp[0] + 3, 120); kctx.lineTo(gp[0] + 3, 328); kctx.stroke();
      kctx.beginPath(); kctx.moveTo(gp[1] - 3, 120); kctx.lineTo(gp[1] - 3, 328); kctx.stroke();
      kctx.restore();
    }
    // 손가락으로 그은 칼자국 미리보기
    if(cutTrace && cutTrace.length){
      kctx.save();
      kctx.lineCap = 'round'; kctx.lineJoin = 'round';
      kctx.strokeStyle = 'rgba(255,255,255,.95)'; kctx.lineWidth = 6;
      kctx.beginPath(); kctx.moveTo(cutTrace[0].x, cutTrace[0].y);
      for(let i = 1; i < cutTrace.length; i++) kctx.lineTo(cutTrace[i].x, cutTrace[i].y);
      kctx.stroke();
      kctx.strokeStyle = 'rgba(140,82,34,.9)'; kctx.lineWidth = 2.2;
      kctx.stroke();
      const last = cutTrace[cutTrace.length - 1];
      kctx.fillStyle = '#ffe27a';
      PH.star4(kctx, last.x, last.y, 13, 1);
      kctx.restore();
    }
  }
  function scheduleRedraw(){
    if(rafPending) return;
    rafPending = requestAnimationFrame(() => { rafPending = 0; redraw(); });
  }

  /* 조각 접시용: 케이크 전체를 오프스크린에 렌더 */
  function renderCakeFull(g){
    g.save();
    cakeClip(g); g.clip();
    drawSponge(g);
    drawCream(g);
    drawToppings(g);
    g.restore();
    strokeOutline(g);
  }
  function drawSlicePlate(){
    if(!sctx) return;
    sctx.clearRect(0, 0, SW, SH);
    // 접시 그림자
    sctx.save();
    sctx.fillStyle = 'rgba(90,60,26,.2)';
    sctx.beginPath(); sctx.ellipse(150, 216, 130, 24, 0, 0, Math.PI * 2); sctx.fill();
    // 파스텔 접시
    const pg = sctx.createLinearGradient(0, 160, 0, 224);
    pg.addColorStop(0, '#f7fcf6'); pg.addColorStop(0.55, '#e3f2e7'); pg.addColorStop(1, '#cfe6d7');
    sctx.fillStyle = pg;
    sctx.beginPath(); sctx.ellipse(150, 196, 132, 30, 0, 0, Math.PI * 2); sctx.fill();
    sctx.lineWidth = 3; sctx.strokeStyle = '#a9cdb9'; sctx.stroke();
    sctx.beginPath(); sctx.ellipse(150, 193, 100, 22, 0, 0, Math.PI * 2);
    sctx.lineWidth = 2.5; sctx.strokeStyle = 'rgba(240,196,120,.95)'; sctx.stroke();
    sctx.restore();

    // 케이크 전체 오프스크린 → 조각 구간 잘라 담기
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const og = off.getContext('2d');
    renderCakeFull(og);
    const pcx = cut ? (cut[0] + cut[1]) / 2 : 300;
    const sx0 = pcx - 54, sx1 = pcx + 54, sy0 = 118, sy1 = 352;
    const sw = sx1 - sx0, sh = sy1 - sy0;
    const dh = 192, dw = sw * dh / sh;
    const dx = 150 - dw / 2, dy = 196 - dh;
    sctx.save();
    sctx.drawImage(off, sx0, sy0, sw, sh, dx, dy, dw, dh);
    // 조각 위에 크림 한 점 + 반짝이
    sctx.fillStyle = '#fffaf0';
    sctx.beginPath(); sctx.ellipse(dx + dw / 2, dy + 6, 18, 9, 0, 0, Math.PI * 2); sctx.fill();
    sctx.restore();
  }

  /* ---------- 상태 표시 ---------- */
  function setCreamPct(){
    creamPct = Math.min(100, Math.round(creamScore / NEED * 100));
    if(creamPctEl) creamPctEl.textContent = `크림 ${creamPct}%`;
    if(creamBarEl) creamBarEl.style.width = creamPct + '%';
  }
  function updateToppingCount(){
    if(toppingCountEl) toppingCountEl.textContent = `토핑 ${toppings.length}개`;
  }
  function updateSteps(){
    const done1 = creamPct >= 60;
    const done2 = toppings.length > 0;
    const done3 = !!cut;
    const done4 = coffeeLevel >= 3;
    const active = cutMode ? 3 : (!done1 ? 1 : !done2 ? 2 : !done3 ? 3 : (!done4 ? 4 : 0));
    document.querySelectorAll('#kitchen-steps .kstep').forEach(el => {
      const s = Number(el.dataset.step);
      const done = s === 1 ? done1 : s === 2 ? done2 : s === 3 ? done3 : done4;
      el.classList.toggle('done', done);
      el.classList.toggle('on', s === active || (s === 4 && !done4 && coffeeLevel > 0) || (s === 3 && cutMode));
    });
    let tip;
    if(cutMode) tip = '🔪 케이크 위를 손가락으로 쓱— 그어 보세요! 촥! 하고 조각이 접시로 통통! 🍰';
    else if(active === 1) tip = '케이크 위를 손가락으로 문지르면 하얀 크림이 보들보들 발려요 🥣 (다른 단계에서도 언제든 크림을 발라요)';
    else if(active === 2) tip = '이제 과일을 골라 케이크 위를 톡톡 눌러 꾸며 보아요 🍓';
    else if(active === 3) tip = '🔪 케이크 자르기를 누른 뒤 케이크 위를 쓱— 그어 조각을 접시에 올려 보세요 🍰';
    else if(active === 4) tip = '☕ 커피 포트를 톡 눌러 따뜻한 커피를 따라 보아요!';
    else tip = '티파티 준비 완성! 🎉 케이크도 커피도 멋져요';
    if(tipEl) tipEl.textContent = tip;
    if(cutBtn){
      cutBtn.disabled = !!cut;
      cutBtn.textContent = cut ? '✅ 접시에 담았어요' : (cutMode ? '✂️ 케이크를 쓱 그어 보세요!' : '🔪 케이크 자르기');
      cutBtn.classList.toggle('cutting', cutMode && !cut);
    }
  }
  function applyCoffee(){
    const pct = Math.round(coffeeLevel / 3 * 100);
    if(teaSet) teaSet.style.setProperty('--fill', String(coffeeLevel / 3));
    if(mug) mug.classList.toggle('hot', coffeeLevel > 0);
    if(coffeeCountEl) coffeeCountEl.textContent = `커피 ${pct}%`;
  }

  /* ---------- 동작 ---------- */
  function addTopping(kind, x, y){
    if(kind && FRUITS[kind]) fruitKind = kind;
    if(!insideCake(x, y)) return false;
    if(cut && x >= cut[0] && x <= cut[1]){ PH.toast('잘려 나간 자리예요! 다른 곳에 올려 주세요 🍓'); return false; }
    toppings.push({ kind: fruitKind, x, y, rot: PH.rand(-0.28, 0.28), born: performance.now() });
    updateToppingCount();
    updateSteps();
    redraw();
    popLoop();
    spawnFruitPop(x, y);
    PH.sfx.plink();
    PH.sfx.bubble();
    return true;
  }
  function undoTopping(){
    if(!toppings.length){ PH.toast('되돌릴 토핑이 없어요 🍓'); return; }
    toppings.pop();
    updateToppingCount();
    updateSteps();
    redraw();
    PH.sfx.popSoft();
  }
  function autoCream(){
    // 윗면: 타원 안을 촘촘히 지그재그로
    for(let row = 0; row < 8; row++){
      const y = 130 + row * 11.5;
      const k = Math.max(0.02, 1 - Math.pow((y - TOP.cy) / (TOP.ry + 6), 2));
      const half = TOP.rx * Math.sqrt(k) * 0.86;
      const pts = []; const n = 10;
      for(let i = 0; i <= n; i++){
        const t = row % 2 ? 1 - i / n : i / n;
        pts.push({ x: 300 + (t * 2 - 1) * half, y: y + PH.rand(-3, 3) });
      }
      strokes.push(pts);
    }
    // 옆면: 위아래로 촘촘히
    for(let row = 0; row < 11; row++){
      const y = 196 + row * 13.5;
      const pts = []; const n = 10;
      for(let i = 0; i <= n; i++){
        const t = row % 2 ? 1 - i / n : i / n;
        pts.push({ x: 136 + t * 328, y: y + PH.rand(-3, 3) });
      }
      strokes.push(pts);
    }
    creamScore = NEED;
    setCreamPct();
    redraw();
    updateSteps();
    PH.sfx.squish(0.9);
    PH.sfx.sparkle();
    PH.toast('하얗고 폭신한 휘핑크림이 가득! 🥣');
  }
  function resetCake(){
    strokes = []; toppings = []; creamScore = 0; creamNotified = false; cut = null;
    cutMode = false; cutTrace = null; sliceAnim = null;
    setCreamPct(); updateToppingCount();
    if(plateWrap){ plateWrap.hidden = true; plateWrap.classList.remove('hop'); }
    updateSteps();
    redraw();
    PH.sfx.swoosh();
    PH.toast('새 스펀지 케이크를 준비했어요 🎂');
  }
  /* ---------- 🔪 케이크 자르기: 버튼 → 손가락으로 쓱— → 촥! ---------- */
  function startCutMode(){
    if(cut){ PH.toast('이미 접시에 담았어요! 새 케이크로 또 만들어 보아요 🍰'); return false; }
    if(creamPct < 12){ PH.toast('먼저 케이크에 하얀 크림을 발라 주세요 🥣'); return false; }
    if(cutMode) return true;
    cutMode = true;
    PH.sound.ensure();
    PH.sfx.plink();
    updateSteps();
    PH.toast('🔪 케이크 위를 손가락으로 쓱— 그어 보세요!');
    return true;
  }
  function splitLoop(){
    if(splitRaf) return;
    const step = () => {
      splitRaf = 0;
      redraw();
      if(sliceAnim && (performance.now() - sliceAnim.start) < 300) splitRaf = requestAnimationFrame(step);
      else sliceAnim = null;
    };
    splitRaf = requestAnimationFrame(step);
  }
  function animateSliceHop(cx){
    if(!plateWrap || !kcanvas || !sceneEl) return;
    const cr = kcanvas.getBoundingClientRect(), pr = plateWrap.getBoundingClientRect(), sr = sceneEl.getBoundingClientRect();
    if(cr.width < 10 || pr.width < 10) return;
    const startX = cr.left - sr.left + cx / W * cr.width;
    const startY = cr.top - sr.top + 250 / H * cr.height;
    const endX = pr.left - sr.left + pr.width / 2;
    const endY = pr.top - sr.top + pr.height * 0.55;
    plateWrap.style.setProperty('--hop-x', (startX - endX).toFixed(1) + 'px');
    plateWrap.style.setProperty('--hop-y', (startY - endY).toFixed(1) + 'px');
    plateWrap.classList.remove('hop');
    void plateWrap.offsetWidth;
    plateWrap.classList.add('hop');
  }
  function sliceAt(cx){
    if(cut){ PH.toast('이미 접시에 담았어요! 새 케이크로 또 만들어 보아요 🍰'); return false; }
    if(!cutMode && creamPct < 12){ PH.toast('먼저 케이크에 하얀 크림을 발라 주세요 🥣'); return false; }
    cx = Math.max(196, Math.min(404, cx == null ? 300 : cx));
    cut = [cx - 54, cx + 54];
    cutMode = false; cutTrace = null;
    sliceAnim = { start: performance.now() };
    PH.sound.ensure();
    PH.sfx.slice(3);               // 촥! 촥! 촥!
    drawSlicePlate();
    if(plateWrap){
      plateWrap.hidden = false;
      plateWrap.classList.remove('hop');
      requestAnimationFrame(() => animateSliceHop(cx));
    }
    redraw();
    splitLoop();
    updateSteps();
    PH.toast('촥! 조각 케이크가 접시로 통통! 🍰');
    return true;
  }
  function cutCake(){ return startCutMode(); }

  function pourCoffee(){
    PH.sound.ensure();
    if(coffeeLevel >= 3){ PH.toast('커피가 가득 찼어요 ☕'); PH.sfx.tick(); return; }
    coffeeLevel++;
    if(teaSet){
      teaSet.classList.remove('pouring'); void teaSet.offsetWidth; teaSet.classList.add('pouring');
    }
    if(mug && pot){
      mug.classList.remove('pouring'); pot.classList.remove('pouring');
      void mug.offsetWidth;
      mug.classList.add('pouring'); pot.classList.add('pouring');
    }
    if(asmr.pour) PH.sfx.pour();
    else PH.sfx.tick();
    setTimeout(() => {
      applyCoffee();
      updateSteps();
      if(coffeeLevel >= 3){ PH.sfx.plink(); PH.toast('따뜻한 커피 완성! 김이 모락모락 ☕'); }
      else PH.sfx.steam();
    }, 420);
    setTimeout(() => {
      if(teaSet) teaSet.classList.remove('pouring');
      if(mug) mug.classList.remove('pouring');
      if(pot) pot.classList.remove('pouring');
    }, 1150);
  }
  function emptyCoffee(){
    coffeeLevel = 0;
    applyCoffee();
    updateSteps();
    PH.sfx.popSoft();
    PH.toast('컵을 비웠어요! 다시 커피를 따라 보아요 ☕');
  }

  /* ---------- 캔버스 크기 맞춤 ---------- */
  function fitCake(){
    if(!kcanvas || !swrap) return;
    const r = swrap.getBoundingClientRect();
    if(r.width < 20 || r.height < 20) return;
    let w = r.width, h = w * H / W;
    if(h > r.height){ h = r.height; w = h * W / H; }
    kcanvas.style.width = Math.floor(w) + 'px';
    kcanvas.style.height = Math.floor(h) + 'px';
  }

  /* ---------- 포인터 (문지르면 크림 / 톡 누르면 과일) ---------- */
  function logical(e){
    const r = kcanvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    const p = logical(e);
    if(cutMode){
      // 🔪 자르기 모드: 손가락이 지나간 자리에 칼자국이 그려져요
      cutTrace = [{ x: p.x, y: p.y }];
      drag = { id: e.pointerId, mode:'cut', sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: 0, tick: 0 };
      try{ kcanvas.setPointerCapture(e.pointerId); }catch(err){}
      PH.sfx.sliceTick();
      redraw();
      return;
    }
    drag = { id: e.pointerId, sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: 0, stroke: null };
    try{ kcanvas.setPointerCapture(e.pointerId); }catch(err){}
  }
  function onMove(e){
    if(!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const p = logical(e);
    if(drag.mode === 'cut'){
      if(!cutTrace) cutTrace = [{ x: drag.sx, y: drag.sy }];
      const last = cutTrace[cutTrace.length - 1];
      const d = Math.hypot(p.x - last.x, p.y - last.y);
      if(d < 2) return;
      cutTrace.push({ x: p.x, y: p.y });
      drag.moved += d;
      if(drag.moved - drag.tick > 55){ drag.tick = drag.moved; PH.sfx.sliceTick(); }
      scheduleRedraw();
      return;
    }
    const d = Math.hypot(p.x - drag.lx, p.y - drag.ly);
    if(d < 0.5) return;
    drag.moved += d;
    if(drag.moved > 5){
      if(!drag.stroke){
        drag.stroke = [{ x: drag.sx, y: drag.sy }];
        strokes.push(drag.stroke);
      }
      drag.stroke.push({ x: p.x, y: p.y });
      if(insideCake(p.x, p.y) || insideCake(drag.lx, drag.ly)){
        creamScore = Math.min(NEED, creamScore + d * 30);
        setCreamPct();
        if(creamPct >= 60 && !creamNotified){
          creamNotified = true;
          PH.sfx.plink();
          updateSteps();
        }
        if(Math.random() < 0.22) PH.sfx.squish(0.28);
      }
      scheduleRedraw();
    }
    drag.lx = p.x; drag.ly = p.y;
  }
  function onUp(e){
    if(!drag || e.pointerId !== drag.id) return;
    const dg = drag; drag = null;
    if(dg.mode === 'cut'){
      const tr = cutTrace || [];
      cutTrace = null;
      // 케이크 근처를 톡 쳐도, 쓱— 그어도 잘려요
      const lastP = tr.length ? tr[tr.length - 1] : { x: dg.sx, y: dg.sy };
      const inCakeArea = (p) => p.x >= 110 && p.x <= 490 && p.y >= 60 && p.y <= 380;
      if(!inCakeArea({ x: dg.sx, y: dg.sy }) && !inCakeArea(lastP)){
        PH.toast('케이크 위를 쓱— 그어 주세요 🔪');
        PH.sfx.popSoft();
        updateSteps();
        scheduleRedraw();
        return;
      }
      // 자른 위치: 궤적의 가운데(톡 친 경우 그 x)
      let cx = dg.sx;
      if(tr.length >= 2){
        cx = tr.reduce((s, q) => s + q.x, 0) / tr.length;
      }
      sliceAt(cx);
      return;
    }
    if(dg.stroke){
      if(dg.stroke.length < 2) strokes.pop();
      PH.sfx.popSoft();
      updateSteps();
      scheduleRedraw();
      return;
    }
    if(dg.moved <= 6){
      if(!insideCake(dg.sx, dg.sy)){ PH.toast('케이크 위를 톡 눌러 주세요 🍰'); return; }
      addTopping(fruitKind, dg.sx, dg.sy);
    }
  }

  function bindUI(){
    PH.tap($('cream-auto'), autoCream);
    PH.tap($('cake-reset'), resetCake);
    PH.tap($('cake-undo'), undoTopping);
    PH.tap($('cake-cut'), startCutMode);
    PH.tap($('coffee-pour'), pourCoffee);
    PH.tap($('coffee-pot'), pourCoffee);
    PH.tap($('coffee-empty'), emptyCoffee);
    document.querySelectorAll('#cake-toppings [data-fruit]').forEach(b => {
      PH.tap(b, () => {
        fruitKind = b.getAttribute('data-fruit');
        document.querySelectorAll('#cake-toppings [data-fruit]').forEach(x => x.classList.toggle('on', x === b));
        PH.sfx.tick();
      });
    });
    document.querySelectorAll('#kitchen-asmr [data-asmr]').forEach(b => {
      PH.tap(b, () => setAsmr(b.getAttribute('data-asmr')));
    });
  }

  document.addEventListener('DOMContentLoaded', function(){
    kcanvas = $('cake-canvas');
    swrap = $('cake-wrap');
    plateWrap = $('plate-wrap');
    sliceCanvas = $('slice-canvas');
    tipEl = $('cake-tip');
    creamPctEl = $('cream-pct');
    creamBarEl = $('cream-bar-fill');
    toppingCountEl = $('topping-count');
    coffeeCountEl = $('coffee-count');
    cutBtn = $('cake-cut');
    mug = $('coffee-mug');
    pot = $('coffee-pot');
    mugFill = null;
    teaSet = $('tea-set');
    sceneEl = $('kitchen-scene');
    soupEl = $('soup-pot');
    ovenEl = $('kitchen-oven');
    if(!kcanvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    kcanvas.width = Math.round(W * dpr); kcanvas.height = Math.round(H * dpr);
    kctx = kcanvas.getContext('2d');
    kctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if(sliceCanvas){
      sliceCanvas.width = Math.round(SW * dpr); sliceCanvas.height = Math.round(SH * dpr);
      sctx = sliceCanvas.getContext('2d');
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    kcanvas.addEventListener('pointerdown', onDown);
    kcanvas.addEventListener('pointermove', onMove);
    kcanvas.addEventListener('pointerup', onUp);
    kcanvas.addEventListener('pointercancel', onUp);
    kcanvas.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    kcanvas.addEventListener('contextmenu', e => e.preventDefault());

    bindUI();
    applyCoffee();
    updateToppingCount();
    setCreamPct();
    updateSteps();
    syncAsmrUI();
    redraw();
    inited = true;

    if(window.ResizeObserver){
      const ro = new ResizeObserver(() => { if(PH.current === 'tea') fitCake(); });
      ro.observe(swrap);
      if(swrap.parentElement) ro.observe(swrap.parentElement);
    }
    window.addEventListener('resize', () => { if(PH.current === 'tea') fitCake(); });
  });

  PH.rooms.tea = {
    onEnter(){
      PH.sound.ensure();
      restartAsmr();          // 🥦 보글보글 · 🔥 지지직 ASMR (효과음 토글 연동)
      requestAnimationFrame(() => {
        if(!inited) return;
        fitCake(); redraw(); if(cut) drawSlicePlate();
      });
    },
    onLeave(){
      stopAsmr();
    }
  };

  PH.tea = {
    get creamPct(){ return creamPct; },
    get coffeeLevel(){ return coffeeLevel; },
    get cut(){ return cut ? cut.slice() : null; },
    get cutMode(){ return cutMode; },
    get toppings(){ return toppings.slice(); },
    get strokesCount(){ return strokes.length; },
    get fruitKind(){ return fruitKind; },
    get asmr(){ return Object.assign({}, asmr); },
    setAsmr,
    fitCake,
    autoCream, resetCake, cutCake, pourCoffee, emptyCoffee, undoTopping,
    startCutMode,
    cutAt(x){ cutMode = true; return sliceAt(x); },
    addTopping(kind, x, y){ return addTopping(kind, x, y); },
    setFruit(kind){
      if(!FRUITS[kind]) return;
      fruitKind = kind;
      document.querySelectorAll('#cake-toppings [data-fruit]').forEach(x => x.classList.toggle('on', x.getAttribute('data-fruit') === kind));
    }
  };
})();
