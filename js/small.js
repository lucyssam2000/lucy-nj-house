/* =========================================================
   🌙 별 보기 (다락방) · 🚗 앞마당 비틀 · 입구 비틀 배지
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  /* =====================================================
     🌙 별 보기
     ===================================================== */
  const ST = {
    canvas: null, ctx: null, stage: null,
    W: 0, H: 0, dpr: 1,
    mode: 'night',
    stars: [], bursts: [], rings: [], meteors: [],
    drawn: [], trail: [], lines: [], // 드래그로 그린 별 · 별자리 선 · 반짝이는 꼬리
    ptr: { active:false, id:null, x:0, y:0, downX:0, downY:0, moved:0, lastStarX:0, lastStarY:0, lastChime:0, downT:0 },
    raf: 0, running: false, t0: 0, inited: false, nextMeteor: 0,
    lastTap: 0
  };
  const DRAW_COLS = ['#fff8d6', '#ffe9a0', '#cfe8ff', '#ffffff', '#ffd1e8', '#ffe27a', '#bfe6ff'];
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

  function stResize(){
    if(!ST.canvas || !ST.stage) return;
    const r = ST.stage.getBoundingClientRect();
    if(r.width < 10 || r.height < 10) return;
    ST.dpr = Math.min(window.devicePixelRatio || 1, 2);
    ST.W = Math.round(r.width); ST.H = Math.round(r.height);
    ST.canvas.width = Math.round(ST.W * ST.dpr);
    ST.canvas.height = Math.round(ST.H * ST.dpr);
    ST.ctx.setTransform(ST.dpr, 0, 0, ST.dpr, 0, 0);
    if(!ST.inited || ST.stars.length === 0){
      ST.inited = true;
      ST.stars = [];
      const n = 150;
      for(let i = 0; i < n; i++){
        ST.stars.push({
          x: Math.random(), y: Math.random() * 0.9,
          r: 0.7 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.6,
          big: Math.random() < 0.12,
          pop: 0, hue: Math.random() < 0.2 ? 'warm' : 'white'
        });
      }
    }
  }

  function stBurst(x, y, power){
    power = power || 1;
    const count = Math.round(10 * power);
    for(let i = 0; i < count; i++){
      const a = Math.random() * Math.PI * 2;
      const sp = (0.6 + Math.random() * 2.2) * power;
      ST.bursts.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 0.018 + Math.random() * 0.015,
        size: 2 + Math.random() * 3.2 * power,
        col: PH.pick(['#fff8d6', '#ffe9a0', '#cfe8ff', '#ffffff', '#ffd1e8'])
      });
    }
    ST.rings.push({ x, y, r: 4, life: 1, max: 60 + 40 * power });
  }

  /* ---------- 드래그로 별 그리기 ---------- */
  function addDrawnStar(x, y){
    const big = Math.random() < 0.22;
    ST.drawn.push({
      x, y,
      r: big ? PH.rand(2.6, 4.2) : PH.rand(1.1, 2.8),
      col: PH.pick(DRAW_COLS),
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2,
      big
    });
    if(ST.drawn.length > 1400) ST.drawn.splice(0, ST.drawn.length - 1400);
  }
  function addTrail(x, y){
    for(let i = 0; i < 2; i++){
      ST.trail.push({
        x: x + PH.rand(-5, 5), y: y + PH.rand(-5, 5),
        vx: PH.rand(-.7, .7), vy: PH.rand(-1.3, -.1),
        life: 1, decay: 0.035 + Math.random() * 0.03,
        size: PH.rand(1.2, 3.4), col: PH.pick(DRAW_COLS)
      });
    }
    if(ST.trail.length > 400) ST.trail.splice(0, ST.trail.length - 400);
  }
  function drawStroke(x0, y0, x1, y1){
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if(dist < 0.01) return;
    // 별자리 선 이어 그리기
    ST.lines.push({ x0, y0, x1, y1, col: PH.pick(['#ffe9a0', '#fff8d6', '#cfe8ff', '#ffd1e8']) });
    if(ST.lines.length > 520) ST.lines.splice(0, ST.lines.length - 520);
    const step = 11;
    const n = Math.max(1, Math.ceil(dist / step));
    for(let i = 1; i <= n; i++){
      const t = i / n;
      const px = x0 + (x1 - x0) * t + PH.rand(-3.5, 3.5);
      const py = y0 + (y1 - y0) * t + PH.rand(-3.5, 3.5);
      addDrawnStar(px, py);
      if(i % 2 === 0) addTrail(px, py);
    }
    ST.ptr.moved += dist;
    const now = performance.now();
    if(ST.ptr.moved > 110){
      ST.ptr.moved = 0;
      if(now - ST.ptr.lastChime > 140){
        ST.ptr.lastChime = now;
        const f = PENTA[Math.floor(Math.random() * PENTA.length)];
        PH.sfx.bell(f, .08, .55);
      }
    }
  }

  function stDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    const r = ST.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const now = performance.now();
    ST.ptr = { active:true, id:e.pointerId, x, y, downX:x, downY:y, moved:0, lastStarX:x, lastStarY:y, lastChime:now, downT:now };
    try{ ST.canvas.setPointerCapture(e.pointerId); }catch(err){}
    // 톡 찍어도 별이 그려져요
    addDrawnStar(x, y);
    addTrail(x, y);
  }
  function stMove(e){
    const p = ST.ptr;
    if(!p.active || e.pointerId !== p.id) return;
    e.preventDefault();
    const r = ST.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    drawStroke(p.lastStarX, p.lastStarY, x, y);
    p.lastStarX = x; p.lastStarY = y; p.x = x; p.y = y;
  }
  function stUp(e){
    const p = ST.ptr;
    if(!p.active || e.pointerId !== p.id) return;
    p.active = false; p.id = null;
    const dist = Math.hypot(p.x - p.downX, p.y - p.downY);
    const quick = performance.now() - p.downT < 420;
    if(dist < 9 && quick){
      // 순수 톡: 기존 콕콕 반짝임
      const x = p.downX, y = p.downY;
      const now = performance.now();
      if(now - ST.lastTap < 40) return;
      ST.lastTap = now;
      let best = null, bestD = 46;
      for(const s of ST.stars){
        const sx = s.x * ST.W, sy = s.y * ST.H;
        const d = Math.hypot(sx - x, sy - y);
        if(d < bestD){ bestD = d; best = s; }
      }
      if(best){
        best.pop = 1;
        stBurst(best.x * ST.W, best.y * ST.H, 1.4);
        const f = PENTA[Math.floor(Math.random() * PENTA.length)];
        PH.sfx.bell(f, .26, 1.1);
        PH.sfx.bell(f * 2, .08, .5);
      } else {
        stBurst(x, y, 0.9);
        const f = PENTA[Math.floor(Math.random() * PENTA.length)];
        PH.sfx.bell(f, .16, .8);
      }
    } else {
      PH.sfx.chime();
    }
  }
  function clearDrawn(){
    const n = ST.drawn.length + ST.lines.length;
    ST.drawn = []; ST.trail = []; ST.lines = [];
    return n;
  }

  function stStep(dt, now){
    for(let i = ST.bursts.length - 1; i >= 0; i--){
      const p = ST.bursts[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= Math.pow(0.94, dt); p.vy = p.vy * Math.pow(0.94, dt) + 0.02 * dt;
      p.life -= p.decay * dt;
      if(p.life <= 0) ST.bursts.splice(i, 1);
    }
    for(let i = ST.rings.length - 1; i >= 0; i--){
      const rg = ST.rings[i];
      rg.r += (rg.max - rg.r) * 0.08 * dt + 0.6 * dt;
      rg.life -= 0.03 * dt;
      if(rg.life <= 0) ST.rings.splice(i, 1);
    }
    for(let i = ST.meteors.length - 1; i >= 0; i--){
      const m = ST.meteors[i];
      m.x += m.vx * dt; m.y += m.vy * dt; m.life -= 0.012 * dt;
      if(m.life <= 0) ST.meteors.splice(i, 1);
    }
    for(const s of ST.stars){
      if(s.pop > 0){ s.pop = Math.max(0, s.pop - 0.03 * dt); }
    }
    for(let i = ST.trail.length - 1; i >= 0; i--){
      const t = ST.trail[i];
      t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 0.008 * dt;
      t.life -= t.decay * dt;
      if(t.life <= 0) ST.trail.splice(i, 1);
    }
    if(now > ST.nextMeteor){
      ST.nextMeteor = now + PH.rand(3200, 6500);
      const sx = PH.rand(ST.W * 0.15, ST.W * 0.8), sy = PH.rand(ST.H * 0.05, ST.H * 0.3);
      ST.meteors.push({ x: sx, y: sy, vx: PH.rand(2.6, 4.2), vy: PH.rand(1.4, 2.4), life: 1 });
    }
  }

  function stDraw(now){
    const ctx = ST.ctx, W = ST.W, H = ST.H;
    const night = ST.mode === 'night';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if(night){
      g.addColorStop(0, '#070d30');
      g.addColorStop(0.5, '#141f5e');
      g.addColorStop(1, '#2c3478');
    } else {
      g.addColorStop(0, '#2c2466');
      g.addColorStop(0.45, '#8a4a86');
      g.addColorStop(0.8, '#e38a86');
      g.addColorStop(1, '#ffc58a');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 은하수 느낌 구름
    ctx.save();
    ctx.globalAlpha = night ? 0.5 : 0.35;
    const neb = ctx.createRadialGradient(W * 0.72, H * 0.3, 10, W * 0.72, H * 0.3, W * 0.55);
    neb.addColorStop(0, night ? 'rgba(120,150,255,.35)' : 'rgba(255,200,150,.45)');
    neb.addColorStop(0.5, night ? 'rgba(90,70,200,.18)' : 'rgba(255,150,170,.2)');
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 달 / 해
    const mx = W * 0.78, my = H * 0.2, mr = Math.min(W, H) * 0.075;
    ctx.save();
    const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.4);
    halo.addColorStop(0, night ? 'rgba(255,246,200,.5)' : 'rgba(255,230,170,.7)');
    halo.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, mr * 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = night ? '#fff5c9' : '#ffe2a0';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    if(night){
      // 초승달 느낌 음영
      ctx.fillStyle = 'rgba(20,30,90,.92)';
      ctx.beginPath(); ctx.arc(mx + mr * 0.42, my - mr * 0.2, mr * 0.86, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 별
    for(const s of ST.stars){
      const tx = s.x * W, ty = s.y * H;
      const tw = 0.55 + 0.45 * Math.sin(now / 1000 * s.speed + s.phase);
      let alpha = (night ? 0.45 + tw * 0.55 : 0.2 + tw * 0.4) * (s.hue === 'warm' ? 1 : 0.92);
      let rad = s.r * (1 + s.pop * 0.9) * (night ? 1 : 0.8);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alpha + s.pop * 0.5);
      ctx.fillStyle = s.hue === 'warm' ? '#ffe6a8' : '#f4f8ff';
      if(s.big){
        ctx.shadowColor = s.hue === 'warm' ? 'rgba(255,220,140,.9)' : 'rgba(200,225,255,.9)';
        ctx.shadowBlur = 12;
        PH.star4(ctx, tx, ty, rad * 3.1 * (1 + s.pop * 0.8), 1);
      } else {
        ctx.beginPath(); ctx.arc(tx, ty, rad, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 유성
    for(const m of ST.meteors){
      ctx.save();
      ctx.globalAlpha = Math.max(0, m.life) * (night ? 1 : 0.6);
      const tailX = m.x - m.vx * 18, tailY = m.y - m.vy * 18;
      const lg = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(1, 'rgba(255,250,220,.95)');
      ctx.strokeStyle = lg; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(m.x, m.y); ctx.stroke();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath(); ctx.arc(m.x, m.y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 손으로 이은 별자리 선
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for(const ln of ST.lines){
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = ln.col;
      ctx.shadowColor = ln.col; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(ln.x0, ln.y0); ctx.lineTo(ln.x1, ln.y1); ctx.stroke();
    }
    ctx.restore();
    // 손으로 그린 별 (은은하게 반짝이며 오래 남아요)
    for(const d of ST.drawn){
      const tw = 0.72 + 0.28 * Math.sin(now / 900 * d.speed + d.phase);
      ctx.save();
      ctx.globalAlpha = tw;
      ctx.fillStyle = d.col;
      ctx.shadowColor = d.col; ctx.shadowBlur = d.big ? 12 : 6;
      if(d.big) PH.star4(ctx, d.x, d.y, d.r * 2.6, 1);
      else {
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // 반짝이는 꼬리
    for(const t of ST.trail){
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life) * 0.9;
      ctx.fillStyle = t.col;
      ctx.shadowColor = t.col; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.size * (0.5 + t.life * 0.7), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 반짝이 터짐
    for(const p of ST.bursts){
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.col;
      ctx.shadowColor = p.col; ctx.shadowBlur = 8;
      PH.star4(ctx, p.x, p.y, p.size * (0.6 + p.life * 0.8), 1);
      ctx.restore();
    }
    for(const rg of ST.rings){
      ctx.save();
      ctx.globalAlpha = Math.max(0, rg.life * 0.8);
      ctx.strokeStyle = 'rgba(255,244,200,.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function stLoop(now){
    if(PH.current !== 'stars'){ ST.running = false; return; }
    if(!ST.t0) ST.t0 = now;
    const dt = Math.min(2.5, (now - ST.t0) / 16.67 || 1);
    ST.t0 = now;
    stStep(dt, now);
    stDraw(now);
    ST.raf = requestAnimationFrame(stLoop);
  }
  function stStart(){
    if(ST.running) return;
    ST.running = true; ST.t0 = 0;
    ST.raf = requestAnimationFrame(stLoop);
  }

  function stToggle(){
    ST.mode = ST.mode === 'night' ? 'dusk' : 'night';
    const btn = document.getElementById('stars-toggle');
    const hint = document.getElementById('stars-hint');
    if(btn) btn.textContent = ST.mode === 'night' ? '🌙 별 가득 밤하늘' : '🌅 봄 저녁 하늘';
    if(hint) hint.textContent = ST.mode === 'night' ? '손가락으로 드래그하면 별자리 선이 이어져요 ✨ 톡 누르면 반짝!' : '저녁 노을 아래에서도 별자리를 그려 보아요 🌅';
    PH.sfx.swoosh();
    PH.sfx.chime();
  }

  /* =====================================================
     🚗 앞마당 비틀
     ===================================================== */
  function bindBeetle(){
    const svg = document.getElementById('beetle-svg');
    if(!svg) return;
    const body = svg.querySelector('.bt-body');
    const sparks = document.getElementById('beetle-room-sparks');
    const colors = document.querySelectorAll('#beetle-colors [data-beetle-color]');
    colors.forEach(b => {
      PH.tap(b, () => {
        const col = b.getAttribute('data-beetle-color');
        body.style.fill = col;
        colors.forEach(x => x.classList.toggle('on', x === b));
        svg.classList.remove('bounce'); void svg.getBoundingClientRect(); svg.classList.add('bounce');
        PH.sfx.horn();
        const r = svg.getBoundingClientRect();
        PH.spawnSparks(sparks, r.left + r.width * 0.5, r.top + r.height * 0.45, 9, ['✨','💫','⭐','🎵'], 90);
      });
    });
    const horn = document.getElementById('beetle-horn');
    PH.tap(horn, () => {
      svg.classList.remove('bounce'); void svg.getBoundingClientRect(); svg.classList.add('bounce');
      PH.sfx.horn();
      const r = svg.getBoundingClientRect();
      PH.spawnSparks(sparks, r.left + r.width * 0.18, r.top + r.height * 0.55, 5, ['📯','💨','✨'], 60);
    });
  }

  /* =====================================================
     입구: 주차장 비틀 배지
     ===================================================== */
  const ENTRY_BEETLES = [
    { t:'💛 노란 비틀', c:'#f0c25a', text:'#6a4a16', spark:['✨','💛','⭐'] },
    { t:'💚 민트 비틀', c:'#79cbb2', text:'#1f5c4a', spark:['✨','💚','🍀'] },
    { t:'💗 핑크 비틀', c:'#ef98b6', text:'#7a2c48', spark:['✨','💗','🌸'] },
    { t:'💙 하늘 비틀', c:'#7cb8ef', text:'#1f4a7a', spark:['✨','💙','☁️'] },
    { t:'💜 라벤더 비틀', c:'#a58fe0', text:'#45307a', spark:['✨','💜','💫'] }
  ];
  let entryBeetleIdx = 0;

  function bindEntryBeetle(){
    const btn = document.getElementById('beetle-hit');
    const badge = document.getElementById('beetle-badge');
    const sparks = document.getElementById('entry-sparks');
    if(!btn || !badge) return;
    PH.tap(btn, () => {
      entryBeetleIdx = (entryBeetleIdx + 1) % ENTRY_BEETLES.length;
      const b = ENTRY_BEETLES[entryBeetleIdx];
      badge.textContent = b.t;
      badge.style.borderColor = b.c;
      badge.style.color = b.text;
      badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
      PH.sfx.horn();
      const r = btn.getBoundingClientRect();
      PH.spawnSparks(sparks, r.left + r.width * 0.5, r.top + r.height * 0.45, 9, b.spark, 110);
    });
  }

  /* ---------- 초기화 ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    ST.canvas = document.getElementById('stars-canvas');
    ST.stage = ST.canvas ? ST.canvas.parentElement : null;
    if(ST.canvas && ST.stage){
      ST.ctx = ST.canvas.getContext('2d');
      ST.nextMeteor = performance.now() + 1500;
      ST.canvas.addEventListener('pointerdown', stDown);
      ST.canvas.addEventListener('pointermove', stMove);
      ST.canvas.addEventListener('pointerup', stUp);
      ST.canvas.addEventListener('pointercancel', stUp);
      ST.canvas.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
      ST.canvas.addEventListener('contextmenu', e => e.preventDefault());
      PH.tap(document.getElementById('stars-toggle'), stToggle);
      PH.tap(document.getElementById('stars-clear'), () => {
        const n = clearDrawn();
        PH.sfx.swoosh();
        PH.toast(n ? '그린 별을 모두 지웠어요 🧹✨' : '지울 별이 없어요 ✨');
      });
      if(window.ResizeObserver){
        const ro = new ResizeObserver(() => { if(PH.current === 'stars') stResize(); });
        ro.observe(ST.stage);
      }
      window.addEventListener('resize', () => { if(PH.current === 'stars') stResize(); });
    }
    bindBeetle();
    bindEntryBeetle();
  });

  PH.rooms.stars = {
    onEnter(){
      requestAnimationFrame(() => { stResize(); stStart(); });
    }
  };
  PH.stars = {
    tapAt(x, y){
      // 테스트/외부 호출용
      const r = ST.canvas.getBoundingClientRect();
      const ev = { clientX: r.left + x, clientY: r.top + y, pointerType:'mouse', button:0, pointerId:99, preventDefault(){} };
      stDown(ev); stUp(ev);
    },
    clearDrawn,
    addDrawnStar,
    get mode(){ return ST.mode; },
    get starCount(){ return ST.stars.length; },
    get drawnCount(){ return ST.drawn.length; },
    get lineCount(){ return ST.lines.length; },
    get trailCount(){ return ST.trail.length; }
  };
})();
