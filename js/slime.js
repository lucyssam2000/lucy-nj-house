/* =========================================================
   🫧 슬라임방 — 실시간 스프링 변형 물리 슬라임 + 파츠 + ASMR
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const N = 48;                 // 제어점 48개 (링)
  const SKINS = {
    clear:      { base:[150,205,255], light:[228,245,255], dark:[92,168,240], alpha:.74, outline:'rgba(86,148,220,.6)' },
    butter:     { base:[255,224,138], light:[255,248,214], dark:[238,182,66],  alpha:.9,  outline:'rgba(208,150,40,.55)' },
    strawberry: { base:[255,179,200], light:[255,234,242], dark:[238,126,164], alpha:.9,  outline:'rgba(215,105,145,.55)' },
    mint:       { base:[159,232,207], light:[228,251,242], dark:[92,198,163],  alpha:.88, outline:'rgba(72,170,138,.55)' },
    lavender:   { base:[203,182,255], light:[241,234,255], dark:[153,126,234], alpha:.88, outline:'rgba(135,108,215,.55)' }
  };
  const TOPPING_NAMES = { heart:'하트', pearl:'진주 비즈', star:'별 글리터', berry:'딸기', flower:'꽃' };

  let canvas, ctx, stage, dpr = 1, W = 0, H = 0;
  let cx = 0, cy = 0, R = 120;
  let skin = 'clear';
  let pts = [];            // {x,y,vx,vy,rx,ry}
  let parts = [];          // {kind,lx,ly,x,y,vx,vy,rot,rotV,size,born,phase}
  let bubbles = [];        // {lx,ly,r,phase,alive,respawn}
  let ripples = [];        // {x,y,r,life}
  let sparkles = [];       // {x,y,vx,vy,life,emoji,size}
  const pointers = new Map();   // pointerId → { x, y, vx, vy, moved, lastSfx }  (양손 멀티터치)
  let rafId = 0, running = false, t0 = 0;
  let inited = false;
  let popCount = 0;

  function $id(id){ return document.getElementById(id); }

  function resize(){
    if(!canvas || !stage) return;
    const rect = stage.getBoundingClientRect();
    if(rect.width < 10 || rect.height < 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(rect.width);
    H = Math.round(rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const newR = Math.min(W, H) * 0.29;
    const newCx = W / 2;
    const newCy = H / 2 - Math.min(H * 0.02, 12);
    const changed = !inited || Math.abs(newR - R) > 2 || Math.abs(newCx - cx) > 2 || Math.abs(newCy - cy) > 2;
    cx = newCx; cy = newCy; R = newR;
    if(changed) initGeometry();
  }

  function initGeometry(){
    inited = true;
    pts = [];
    for(let i = 0; i < N; i++){
      const a = (i / N) * Math.PI * 2;
      const rx = cx + Math.cos(a) * R;
      const ry = cy + Math.sin(a) * R;
      pts.push({ x: rx, y: ry, vx: 0, vy: 0, rx, ry });
    }
    bubbles = [];
    for(let i = 0; i < 12; i++){
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.62;
      bubbles.push({
        lx: Math.cos(a) * d, ly: Math.sin(a) * d,
        r: PH.rand(0.045, 0.1) * R + 4,
        phase: Math.random() * Math.PI * 2,
        alive: true, respawn: 0
      });
    }
    // 파츠 위치는 유지하되 화면 좌표만 다시 맞춤
    parts.forEach(p => { p.x = cx + p.lx * R; p.y = cy + p.ly * R; p.vx = 0; p.vy = 0; });
  }

  function addPart(kind){
    if(!inited) return;
    const size = R * PH.rand(0.105, 0.145) + 6;
    // 슬라임 안에 고루 퍼지게: 후보 자리 중 기존 파츠와 가장 멀리 떨어진 곳을 골라요
    let best = null, bestScore = -1;
    const tries = parts.length ? 30 : 1;
    const fixedA = Math.random() * Math.PI * 2, fixedD = 0.15 + Math.sqrt(Math.random()) * 0.55;
    for(let t = 0; t < tries; t++){
      const a = t === 0 && !parts.length ? fixedA : Math.random() * Math.PI * 2;
      const d = t === 0 && !parts.length ? fixedD : 0.14 + Math.sqrt(Math.random()) * 0.6;   // 0.14 ~ 0.74
      const lx = Math.cos(a) * d, ly = Math.sin(a) * d;
      const m = mapLocal(lx, ly);
      let minD = 1e9;
      for(let j = 0; j < parts.length; j++){
        const dd = Math.hypot(parts[j].x - m.x, parts[j].y - m.y);
        if(dd < minD) minD = dd;
      }
      const score = (parts.length ? minD : 1e9) + Math.random() * size * 0.5;
      if(score > bestScore){ bestScore = score; best = { lx, ly, x: m.x, y: m.y }; }
    }
    parts.push({
      kind, lx: best.lx, ly: best.ly,
      x: best.x, y: best.y,
      vx: PH.rand(-0.5, 0.5), vy: PH.rand(-0.5, 0.5),
      rot: PH.rand(-0.4, 0.4), rotV: PH.rand(-0.018, 0.018),
      size, phase: Math.random() * Math.PI * 2,
      born: performance.now()
    });
    updateCount();
    PH.sfx.clack(1);
  }

  function updateCount(){
    const el = $id('slime-part-count');
    if(el) el.textContent = `파츠 ${parts.length}개`;
  }

  function clearParts(){
    parts = [];
    updateCount();
  }

  function setSkin(name){
    if(!SKINS[name]) return;
    skin = name;
    document.querySelectorAll('#slime-colors [data-slime-color]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-slime-color') === name);
    });
    PH.sfx.bubble();
  }

  /* ---------- 그리기 도우미 ---------- */
  function mixColor(c, a){
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }
  function darken(c, f){
    return [Math.round(c[0]*f), Math.round(c[1]*f), Math.round(c[2]*f)];
  }

  function blobPath(){
    const n = pts.length;
    ctx.beginPath();
    let mx = (pts[n-1].x + pts[0].x) / 2;
    let my = (pts[n-1].y + pts[0].y) / 2;
    ctx.moveTo(mx, my);
    for(let i = 0; i < n; i++){
      const p = pts[i], q = pts[(i + 1) % n];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    ctx.closePath();
  }

  function blobCenter(){
    let sx = 0, sy = 0;
    for(let i = 0; i < pts.length; i++){ sx += pts[i].x; sy += pts[i].y; }
    return { x: sx / pts.length, y: sy / pts.length };
  }

  // 로컬 좌표(lx,ly: 단위원 기준)를 현재 변형된 슬라임 안 위치로 매핑
  function mapLocal(lx, ly){
    const bc = blobCenter();
    const ang = Math.atan2(ly, lx);
    let idxF = (ang / (Math.PI * 2)) * N;
    idxF = ((idxF % N) + N) % N;
    const i0 = Math.floor(idxF) % N;
    const i1 = (i0 + 1) % N;
    const fr = idxF - Math.floor(idxF);
    const bx = pts[i0].x * (1 - fr) + pts[i1].x * fr - bc.x;
    const by = pts[i0].y * (1 - fr) + pts[i1].y * fr - bc.y;
    const curR = Math.hypot(bx, by) || R;
    const ux = bx / curR, uy = by / curR;
    const d = Math.hypot(lx, ly) * curR;
    return { x: bc.x + ux * d, y: bc.y + uy * d, ux, uy, curR, bc };
  }
  // 무게중심 bc에서 각도 ang 방향의 슬라임 내부 반지름(현재 변형된 링 기준)
  function boundaryAt(bc, ang){
    let idxF = (ang / (Math.PI * 2)) * N;
    idxF = ((idxF % N) + N) % N;
    const i0 = Math.floor(idxF) % N, i1 = (i0 + 1) % N, fr = idxF - Math.floor(idxF);
    const bx = pts[i0].x * (1 - fr) + pts[i1].x * fr - bc.x;
    const by = pts[i0].y * (1 - fr) + pts[i1].y * fr - bc.y;
    const r = Math.hypot(bx, by) || R;
    return { r, ux: bx / r, uy: by / r };
  }

  function drawHeart(g, s){
    g.beginPath();
    g.moveTo(0, s * 0.34);
    g.bezierCurveTo(-s * 0.72, -s * 0.16, -s * 0.44, -s * 0.66, 0, -s * 0.26);
    g.bezierCurveTo(s * 0.44, -s * 0.66, s * 0.72, -s * 0.16, 0, s * 0.34);
    g.closePath();
    const gr = g.createLinearGradient(0, -s * 0.5, 0, s * 0.4);
    gr.addColorStop(0, '#ff9bbd');
    gr.addColorStop(1, '#f0628f');
    g.fillStyle = gr; g.fill();
    g.lineWidth = Math.max(1.5, s * 0.06); g.strokeStyle = 'rgba(190,60,110,.55)'; g.stroke();
    g.beginPath();
    g.ellipse(-s * 0.2, -s * 0.2, s * 0.13, s * 0.09, -0.6, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  }
  function drawPearl(g, s){
    g.beginPath(); g.arc(0, 0, s * 0.36, 0, Math.PI * 2);
    const gr = g.createRadialGradient(-s * 0.12, -s * 0.14, s * 0.03, 0, 0, s * 0.4);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.55, '#f6efe2');
    gr.addColorStop(1, '#d8c9b5');
    g.fillStyle = gr; g.fill();
    g.lineWidth = Math.max(1.2, s * 0.05); g.strokeStyle = 'rgba(150,130,105,.5)'; g.stroke();
    g.beginPath(); g.arc(-s * 0.11, -s * 0.13, s * 0.08, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
  }
  function drawStar(g, s){
    g.beginPath();
    for(let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? s * 0.5 : s * 0.17;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if(i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    const gr = g.createRadialGradient(0, 0, 1, 0, 0, s * 0.5);
    gr.addColorStop(0, '#fffbe0');
    gr.addColorStop(0.55, '#ffe27a');
    gr.addColorStop(1, '#f5c33b');
    g.fillStyle = gr; g.fill();
    g.lineWidth = Math.max(1, s * 0.04); g.strokeStyle = 'rgba(210,160,40,.6)'; g.stroke();
    g.beginPath(); g.arc(0, 0, s * 0.1, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
  }
  function drawBerry(g, s){
    g.beginPath();
    g.moveTo(0, s * 0.45);
    g.bezierCurveTo(-s * 0.5, s * 0.18, -s * 0.42, -s * 0.3, 0, -s * 0.3);
    g.bezierCurveTo(s * 0.42, -s * 0.3, s * 0.5, s * 0.18, 0, s * 0.45);
    g.closePath();
    const gr = g.createLinearGradient(0, -s * 0.3, 0, s * 0.45);
    gr.addColorStop(0, '#ff7d8a');
    gr.addColorStop(1, '#e33b52');
    g.fillStyle = gr; g.fill();
    g.lineWidth = Math.max(1.2, s * 0.05); g.strokeStyle = 'rgba(170,30,50,.5)'; g.stroke();
    // 씨
    g.fillStyle = 'rgba(255,240,200,.95)';
    [[-0.14, 0.02], [0.14, 0.02], [0, 0.16], [-0.16, 0.2], [0.16, 0.2], [0, -0.08]].forEach(([dx, dy]) => {
      g.beginPath(); g.ellipse(dx * s, dy * s, s * 0.035, s * 0.05, 0, 0, Math.PI * 2); g.fill();
    });
    // 잎
    g.beginPath();
    g.moveTo(0, -s * 0.28);
    g.lineTo(-s * 0.26, -s * 0.44); g.lineTo(-s * 0.08, -s * 0.36);
    g.lineTo(0, -s * 0.52); g.lineTo(s * 0.08, -s * 0.36); g.lineTo(s * 0.26, -s * 0.44);
    g.closePath();
    g.fillStyle = '#74c66a'; g.fill();
    g.strokeStyle = 'rgba(50,120,50,.6)'; g.lineWidth = Math.max(1, s * 0.035); g.stroke();
  }
  function drawFlower(g, s){
    for(let i = 0; i < 5; i++){
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.ellipse(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24, s * 0.22, s * 0.16, a, 0, Math.PI * 2);
      g.fillStyle = i % 2 ? '#ffc0d8' : '#ffd6e6';
      g.fill();
      g.lineWidth = Math.max(1, s * 0.04); g.strokeStyle = 'rgba(220,120,160,.5)'; g.stroke();
    }
    g.beginPath(); g.arc(0, 0, s * 0.15, 0, Math.PI * 2);
    g.fillStyle = '#ffe07a'; g.fill();
    g.strokeStyle = 'rgba(210,150,40,.6)'; g.stroke();
  }
  function drawPart(g, p){
    switch(p.kind){
      case 'heart': drawHeart(g, p.size); break;
      case 'pearl': drawPearl(g, p.size); break;
      case 'star': drawStar(g, p.size); break;
      case 'berry': drawBerry(g, p.size); break;
      default: drawFlower(g, p.size);
    }
  }

  /* ---------- 물리 ---------- */
  function step(now){
    const dt = Math.min(2.2, (now - t0) / 16.67 || 1);
    t0 = now;

    // 링 스프링 + 이웃 평활(휴식 모양 기준 편차에만 적용 → 휴식 상태는 정확히 제자리)
    const spring = 0.075, damp = Math.pow(0.885, dt), neigh = 0.17;
    for(let i = 0; i < N; i++){
      const p = pts[i];
      const l = pts[(i + N - 1) % N], r = pts[(i + 1) % N];
      p.vx += (p.rx - p.x) * spring * dt;
      p.vy += (p.ry - p.y) * spring * dt;
      const ex = (l.x - l.rx + r.x - r.rx) / 2 - (p.x - p.rx);
      const ey = (l.y - l.ry + r.y - r.ry) / 2 - (p.y - p.ry);
      p.vx += ex * neigh * dt;
      p.vy += ey * neigh * dt;
    }

    // 손가락 상호작용(양손 멀티터치): 모든 손가락 쪽으로 각각 끌려가 파이고, 손가락을 따라 끌려온다
    if(pointers.size){
      const rad = R * 1.35;
      for(const pointer of pointers.values()){
        for(let i = 0; i < N; i++){
          const p = pts[i];
          const dx = pointer.x - p.x, dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if(dist < rad){
            const w = 1 - dist / rad;
            if(dist > 0.5){
              p.vx += (dx / dist) * 4.6 * w * dt;
              p.vy += (dy / dist) * 4.6 * w * dt;
            }
            p.vx += pointer.vx * 0.9 * w * dt;
            p.vy += pointer.vy * 0.9 * w * dt;
          }
        }
        pointer.vx *= Math.pow(0.55, dt);
        pointer.vy *= Math.pow(0.55, dt);
      }
    }

    for(let i = 0; i < N; i++){
      const p = pts[i];
      p.vx *= damp; p.vy *= damp;
      const sp = Math.hypot(p.vx, p.vy);
      if(sp > 42){ p.vx *= 42 / sp; p.vy *= 42 / sp; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const pad = 10;
      if(p.x < pad){ p.x = pad; p.vx = Math.abs(p.vx) * 0.5; }
      if(p.x > W - pad){ p.x = W - pad; p.vx = -Math.abs(p.vx) * 0.5; }
      if(p.y < pad){ p.y = pad; p.vy = Math.abs(p.vy) * 0.5; }
      if(p.y > H - 34){ p.y = H - 34; p.vy = -Math.abs(p.vy) * 0.5; }
    }

    // 파츠 — 젤리 속 비즈처럼 슬라임 변형을 따라 흐르고 서로 밀쳐요
    if(parts.length){
      const bc = blobCenter();
      const sec = now / 1000;
      for(let j = 0; j < parts.length; j++){
        const p = parts[j];
        // 1) 슬라임 재질 변형 따라가기 (앵커로 부드럽게)
        const m = mapLocal(p.lx, p.ly);
        p.vx += (m.x - p.x) * 0.16 * dt;
        p.vy += (m.y - p.y) * 0.16 * dt;
        // 2) 반죽(링)이 움직이는 방향으로 함께 쓸려감 — 늘이거나 주무르면 파츠도 따라 움직여요
        const ang = Math.atan2(p.y - bc.y, p.x - bc.x);
        let idxF = (ang / (Math.PI * 2)) * N; idxF = ((idxF % N) + N) % N;
        const i0 = Math.floor(idxF) % N, i1 = (i0 + 1) % N;
        const ringVx = pts[i0].vx * 0.5 + pts[i1].vx * 0.5;
        const ringVy = pts[i0].vy * 0.5 + pts[i1].vy * 0.5;
        p.vx += ringVx * 0.6 * dt;
        p.vy += ringVy * 0.6 * dt;
        // 3) 살랑살랑 유영 (작은 표류)
        p.vx += Math.cos(p.phase + sec * 0.9) * 0.045 * dt;
        p.vy += Math.sin(p.phase * 1.3 + sec * 0.8) * 0.045 * dt;
        // 4) 손가락으로 문지르기/주무르기: 끌려가고 손가락 주위를 둘러 감겨요
        for(const pointer of pointers.values()){
          const dx = pointer.x - p.x, dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const rad = R * 1.15;
          if(dist < rad){
            const w = 1 - dist / rad;
            p.vx += pointer.vx * 0.9 * w * dt;
            p.vy += pointer.vy * 0.9 * w * dt;
            const sp = Math.hypot(pointer.vx, pointer.vy);
            const swirl = Math.min(1, sp / 7) * 0.55 * w * dt;
            p.vx += (-dy / dist) * swirl;
            p.vy += (dx / dist) * swirl;
            p.vx += (dx / dist) * 0.03 * w * dt;
            p.vy += (dy / dist) * 0.03 * w * dt;
          }
        }
      }
      // 5) 서로 살짝 밀어내는 반발력
      for(let j = 0; j < parts.length; j++){
        const a = parts[j];
        for(let k = j + 1; k < parts.length; k++){
          const b = parts[k];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const minD = (a.size + b.size) * 0.44;
          if(dist < minD){
            const push = (1 - dist / minD) * 1.1 * dt;
            const ux = dx / dist, uy = dy / dist;
            a.vx -= ux * push; a.vy -= uy * push;
            b.vx += ux * push; b.vy += uy * push;
          }
        }
      }
      // 6) 점성 저항 + 이동 + 슬라임 내부 경계 안쪽 클램프
      for(let j = 0; j < parts.length; j++){
        const p = parts[j];
        p.vx *= Math.pow(0.90, dt); p.vy *= Math.pow(0.90, dt);
        const sp = Math.hypot(p.vx, p.vy);
        if(sp > 12){ p.vx *= 12 / sp; p.vy *= 12 / sp; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const dx = p.x - bc.x, dy = p.y - bc.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const bnd = boundaryAt(bc, Math.atan2(dy, dx));
        const maxR = Math.max(6, bnd.r - p.size * 0.52);
        if(dist > maxR){
          const ux = dx / dist, uy = dy / dist;
          p.x = bc.x + ux * maxR; p.y = bc.y + uy * maxR;
          const vn = p.vx * ux + p.vy * uy;
          if(vn > 0){ p.vx -= ux * vn * 1.3; p.vy -= uy * vn * 1.3; }
        }
        p.rot += p.rotV * dt;
        p.rotV *= Math.pow(0.985, dt);
      }
    }

    // 기포 리스폰
    for(let j = 0; j < bubbles.length; j++){
      const b = bubbles[j];
      if(!b.alive && now >= b.respawn){
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.6;
        b.lx = Math.cos(a) * d; b.ly = Math.sin(a) * d;
        b.r = PH.rand(0.045, 0.1) * R + 4;
        b.alive = true;
      }
    }

    // 물결 · 반짝이
    for(let j = ripples.length - 1; j >= 0; j--){
      ripples[j].r += 2.4 * dt; ripples[j].life -= 0.028 * dt;
      if(ripples[j].life <= 0) ripples.splice(j, 1);
    }
    for(let j = sparkles.length - 1; j >= 0; j--){
      const s = sparkles[j];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.06 * dt; s.life -= 0.022 * dt;
      if(s.life <= 0) sparkles.splice(j, 1);
    }
  }

  function draw(now){
    const sk = SKINS[skin] || SKINS.clear;
    ctx.clearRect(0, 0, W, H);

    // 부드러운 배경 장식 점
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for(let i = 0; i < 7; i++){
      const a = i * 1.7;
      ctx.beginPath();
      ctx.arc(W * (0.12 + 0.76 * ((i * 0.37) % 1)), H * (0.14 + 0.2 * ((i * 0.53) % 1)), 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const bc = blobCenter();

    // 그림자
    ctx.save();
    ctx.translate(bc.x, Math.min(H - 18, cy + R * 1.18));
    ctx.scale(1, 0.28);
    const sh = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.15);
    sh.addColorStop(0, 'rgba(120,90,60,.28)');
    sh.addColorStop(1, 'rgba(120,90,60,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 슬라임 몸통
    ctx.save();
    blobPath();
    const gr = ctx.createRadialGradient(bc.x - R * 0.32, bc.y - R * 0.42, R * 0.1, bc.x, bc.y, R * 1.5);
    gr.addColorStop(0, mixColor(sk.light, sk.alpha));
    gr.addColorStop(0.55, mixColor(sk.base, sk.alpha));
    gr.addColorStop(1, mixColor(sk.dark, Math.min(1, sk.alpha + 0.06)));
    ctx.shadowColor = 'rgba(80,60,40,.22)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = gr;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.clip();

    // 내부 밝은 유리층
    const gl = ctx.createLinearGradient(0, bc.y - R, 0, bc.y + R);
    gl.addColorStop(0, 'rgba(255,255,255,.42)');
    gl.addColorStop(0.45, 'rgba(255,255,255,.06)');
    gl.addColorStop(1, 'rgba(30,60,120,.1)');
    ctx.fillStyle = gl;
    blobPath(); ctx.fill();

    // 기포
    for(let j = 0; j < bubbles.length; j++){
      const b = bubbles[j];
      if(!b.alive) continue;
      const m = mapLocal(b.lx, b.ly);
      const bob = Math.sin(now / 700 + b.phase) * 2.2;
      const bx = m.x + Math.cos(b.phase) * 2, by = m.y + bob;
      const r = b.r;
      const bg = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      bg.addColorStop(0, 'rgba(255,255,255,.75)');
      bg.addColorStop(0.6, 'rgba(255,255,255,.16)');
      bg.addColorStop(1, 'rgba(255,255,255,.5)');
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = bg; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(bx - r * 0.32, by - r * 0.34, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    }

    // 파츠
    for(let j = 0; j < parts.length; j++){
      const p = parts[j];
      const age = (now - p.born) / 260;
      const pop = age < 1 ? 0.3 + 0.7 * Math.min(1, age) * (1 + 0.25 * Math.sin(age * Math.PI)) : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(pop, pop);
      ctx.shadowColor = 'rgba(60,40,20,.22)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
      drawPart(ctx, p);
      ctx.restore();
    }

    // 윗면 하이라이트 (파츠 위로 살짝 덮는 젤리 광택)
    ctx.beginPath();
    ctx.ellipse(bc.x - R * 0.34, bc.y - R * 0.5, R * 0.36, R * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.34)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(bc.x - R * 0.52, bc.y - R * 0.2, R * 0.09, R * 0.05, -1.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.fill();
    ctx.restore();

    // 외곽선
    ctx.save();
    blobPath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = sk.outline;
    ctx.stroke();
    ctx.restore();

    // 누른 물결
    for(let j = 0; j < ripples.length; j++){
      const rp = ripples[j];
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${(rp.life * 0.7).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 반짝이
    for(let j = 0; j < sparkles.length; j++){
      const s = sparkles[j];
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.font = `${s.size}px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.emoji, s.x, s.y);
      ctx.restore();
    }
  }

  function loop(now){
    if(PH.current !== 'slime'){ running = false; return; }
    if(!t0) t0 = now;
    step(now);
    draw(now);
    rafId = requestAnimationFrame(loop);
  }
  function startLoop(){
    if(running) return;
    running = true; t0 = 0;
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- 포인터 ---------- */
  function localPos(e){
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function tryPopBubble(x, y){
    for(let j = 0; j < bubbles.length; j++){
      const b = bubbles[j];
      if(!b.alive) continue;
      const m = mapLocal(b.lx, b.ly);
      const d = Math.hypot(m.x - x, m.y - y);
      if(d < b.r + 12){
        b.alive = false;
        b.respawn = performance.now() + PH.rand(1800, 3600);
        popCount++;
        PH.sfx.bubble();
        ripples.push({ x: m.x, y: m.y, r: b.r * 0.6, life: 1 });
        for(let k = 0; k < 3; k++){
          sparkles.push({ x: m.x, y: m.y, vx: PH.rand(-1.5, 1.5), vy: PH.rand(-2.2, -0.6), life: 1, emoji: '✨', size: PH.rand(12, 18) });
        }
        return true;
      }
    }
    return false;
  }

  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    const p = localPos(e);
    pointers.set(e.pointerId, { x: p.x, y: p.y, vx: 0, vy: 0, moved: 0, lastSfx: performance.now() });
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    const popped = tryPopBubble(p.x, p.y);
    if(!popped) PH.sfx.squish(1);
    if(parts.length >= 3) PH.sfx.crunch(Math.min(1, 0.35 + parts.length / 30));
    ripples.push({ x: p.x, y: p.y, r: 6, life: 1 });
  }
  function onMove(e){
    const pointer = pointers.get(e.pointerId);
    if(!pointer) return;
    e.preventDefault();
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    for(const ev of evs){
      const p = localPos(ev);
      const dx = p.x - pointer.x, dy = p.y - pointer.y;
      pointer.vx = pointer.vx * 0.35 + dx * 0.65;
      pointer.vy = pointer.vy * 0.35 + dy * 0.65;
      pointer.x = p.x; pointer.y = p.y;
      pointer.moved += Math.hypot(dx, dy);
    }
    const now = performance.now();
    if(pointer.moved > 30 && now - pointer.lastSfx > 190){
      const mv = pointer.moved;
      pointer.moved = 0; pointer.lastSfx = now;
      if(mv > 46) PH.sfx.squish(0.42);
      // 파츠가 많은 슬라임을 주무르면 또도독/자르르 크런치
      if(parts.length >= 3) PH.sfx.crunch(Math.min(1, 0.4 + parts.length / 24));
    }
  }
  function onUp(e){
    if(!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
  }

  function bind(){
    if(!canvas) return;
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  function bindUI(){
    document.querySelectorAll('#slime-colors [data-slime-color]').forEach(b => {
      PH.tap(b, () => setSkin(b.getAttribute('data-slime-color')));
    });
    document.querySelectorAll('#slime-toppings [data-topping]').forEach(b => {
      PH.tap(b, () => addPart(b.getAttribute('data-topping')));
    });
    const clearBtn = $id('slime-clear-parts');
    PH.tap(clearBtn, () => { clearParts(); PH.sfx.popSoft(); PH.toast('파츠를 모두 꺼냈어요 🧹'); });
  }

  PH.rooms.slime = {
    onEnter(){
      if(!canvas){ return; }
      requestAnimationFrame(() => {
        resize();
        startLoop();
      });
    }
  };

  document.addEventListener('DOMContentLoaded', function(){
    canvas = $id('slime-canvas');
    stage = canvas ? canvas.parentElement : null;
    if(!canvas || !stage) return;
    ctx = canvas.getContext('2d');
    // dpr는 resize에서 설정하므로 여기선 초기화만
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    bind();
    bindUI();
    if(window.ResizeObserver){
      const ro = new ResizeObserver(() => { if(PH.current === 'slime') resize(); });
      ro.observe(stage);
    }
    updateCount();
  });

  PH.slime = {
    addPart, clearParts, setSkin,
    get activePointers(){ return pointers.size; },
    get count(){ return parts.length; },
    get pointCount(){ return pts.length; },
    get skin(){ return skin; },
    get sample(){ return pts.length ? { x: pts[0].x, y: pts[0].y, rx: pts[0].rx, ry: pts[0].ry, cx, cy, R } : null; },
    get maxDev(){ let m = 0; for(let i = 0; i < pts.length; i++){ const d = Math.hypot(pts[i].x - pts[i].rx, pts[i].y - pts[i].ry); if(d > m) m = d; } return m; },
    get leftDev(){ let m = 0; for(let i = 0; i < pts.length; i++){ if(pts[i].rx < cx){ const d = Math.hypot(pts[i].x - pts[i].rx, pts[i].y - pts[i].ry); if(d > m) m = d; } } return m; },
    get rightDev(){ let m = 0; for(let i = 0; i < pts.length; i++){ if(pts[i].rx > cx){ const d = Math.hypot(pts[i].x - pts[i].rx, pts[i].y - pts[i].ry); if(d > m) m = d; } } return m; },
    get bubblesAlive(){ return bubbles.filter(b => b.alive).length; },
    get popCount(){ return popCount; },
    get parts(){ return parts.map(p => ({ kind:p.kind, x:p.x, y:p.y, vx:p.vx, vy:p.vy, lx:p.lx, ly:p.ly, size:p.size, rot:p.rot })); },
    get blobCenter(){ const bc = blobCenter(); return { x: bc.x, y: bc.y }; },
    get blobBoundary(){ const bc = blobCenter(); return pts.map(p => ({ x:p.x, y:p.y })); },
    get bubblePositions(){ return bubbles.map(b => { if(!b.alive) return null; const m = mapLocal(b.lx, b.ly); return { x: m.x, y: m.y, r: b.r }; }).filter(Boolean); }
  };
})();
