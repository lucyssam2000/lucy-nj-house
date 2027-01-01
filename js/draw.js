/* =========================================================
   🖌️ 공용 드로잉 보드 (드레스방 · 미술방에서 함께 사용)
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  PH.hexToRgb = function(hex){
    let h = (hex || '#000').replace('#','');
    if(h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [ (n >> 16) & 255, (n >> 8) & 255, n & 255 ];
  };
  PH.rgba = function(hex, a){
    const c = PH.hexToRgb(hex);
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  };
  PH.shade = function(hex, f){
    const c = PH.hexToRgb(hex);
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    if(f <= 1) return `rgb(${clamp(c[0]*f)},${clamp(c[1]*f)},${clamp(c[2]*f)})`;
    const t = f - 1;
    return `rgb(${clamp(c[0] + (255-c[0])*t)},${clamp(c[1] + (255-c[1])*t)},${clamp(c[2] + (255-c[2])*t)})`;
  };

  function star4(ctx, x, y, r, alpha){
    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    ctx.beginPath();
    for(let i = 0; i < 8; i++){
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.32;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function DrawBoard(canvas, w, h, S){
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = w; this.h = h; this.S = S || 2;
    canvas.width = Math.round(w * this.S);
    canvas.height = Math.round(h * this.S);
    this.ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
    this.strokes = [];
    this.undoStack = [];
    this.cur = null;
    this.maxUndo = 30;
  }

  DrawBoard.prototype.snapshot = function(){
    const snap = this.strokes.map(s => (s.type === 'stamp' || s.type === 'image') ? Object.assign({}, s) : Object.assign({}, s, { points: s.points.map(p => [p[0], p[1]]) }));
    this.undoStack.push(snap);
    if(this.undoStack.length > this.maxUndo) this.undoStack.shift();
  };
  DrawBoard.prototype.hasContent = function(){
    return this.strokes.some(s => s.type === 'stamp' || s.type === 'image' || s.b !== 'eraser');
  };
  // 🪣 페인트 붓기: 이미 색이 칠해진 레이어(캔버스)를 한 겹 통째로 올려요
  DrawBoard.prototype.addLayer = function(layerCanvas, w, h){
    this.snapshot();
    const st = { type:'image', canvas: layerCanvas, w: w || this.w, h: h || this.h };
    this.strokes.push(st);
    this.ctx.save();
    this.ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.globalAlpha = 1;
    this.ctx.drawImage(layerCanvas, 0, 0, layerCanvas.width, layerCanvas.height, 0, 0, st.w, st.h);
    this.ctx.restore();
  };
  DrawBoard.prototype.begin = function(x, y, brush){
    this.snapshot();
    this.cur = { type:'stroke', b: brush.type, color: brush.color, size: brush.size, points: [[x, y]] };
    this.strokes.push(this.cur);
    this.drawDot(this.cur, x, y);
  };
  DrawBoard.prototype.move = function(x, y){
    const st = this.cur;
    if(!st) return false;
    const pts = st.points;
    const last = pts[pts.length - 1];
    const dist = Math.hypot(x - last[0], y - last[1]);
    if(dist < 0.7) return false;
    pts.push([x, y]);
    const idx = pts.length - 1;
    // 중간점 보간 (빠른 손가락도 매끈하게)
    const steps = Math.max(1, Math.min(8, Math.ceil(dist / 6)));
    let px = last[0], py = last[1];
    for(let i = 1; i <= steps; i++){
      const nx = last[0] + (x - last[0]) * (i / steps);
      const ny = last[1] + (y - last[1]) * (i / steps);
      this.drawSegment(st, px, py, nx, ny, idx * 16 + i);
      px = nx; py = ny;
    }
    return true;
  };
  DrawBoard.prototype.end = function(){
    this.cur = null;
  };
  DrawBoard.prototype.undo = function(){
    if(!this.undoStack.length) return false;
    this.strokes = this.undoStack.pop();
    this.cur = null;
    this.redraw();
    return true;
  };
  DrawBoard.prototype.clear = function(){
    if(!this.strokes.length && !this.undoStack.length) return false;
    this.snapshot();
    this.strokes = [];
    this.cur = null;
    this.redraw();
    return true;
  };
  DrawBoard.prototype.stamp = function(kind, x, y, color, size){
    this.snapshot();
    const st = { type:'stamp', kind, x, y, color, size };
    this.strokes.push(st);
    this.drawStamp(st);
  };

  DrawBoard.prototype.drawDot = function(st, x, y){
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if(st.b === 'eraser'){
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.beginPath(); ctx.arc(x, y, st.size * 0.575, 0, Math.PI * 2); ctx.fill();
    } else if(st.b === 'glitter'){
      ctx.fillStyle = st.color;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, st.size * 0.3), 0, Math.PI * 2); ctx.fill();
      const cols = ['#fff7c2','#ffe27a','#ffffff','#ffc2e2','#c2e8ff','#e0cfff'];
      ctx.fillStyle = cols[Math.floor(Math.random()*cols.length)];
      star4(ctx, x, y, st.size * 0.7, 0.95);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = st.color;
      ctx.beginPath(); ctx.arc(x, y, st.size / 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  DrawBoard.prototype.glitterSegment = function(st, x0, y0, x1, y1, segIdx){
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    ctx.strokeStyle = PH.rgba(st.color, 0.55);
    ctx.lineWidth = Math.max(2, st.size * 0.42);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.floor(len / 6));
    const cols = ['#fff7c2','#ffe27a','#ffffff','#ffc2e2','#c2e8ff','#e0cfff'];
    for(let i = 0; i < steps; i++){
      const t = (i + 0.5) / steps;
      const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t;
      const seed = ((segIdx % 997) + 1) * 97 + i * 13;
      const ang = ((seed * 37) % 360) * Math.PI / 180;
      const off = 2 + ((seed * 17) % 100) / 100 * st.size * 0.55;
      const sx = px + Math.cos(ang) * off, sy = py + Math.sin(ang) * off;
      ctx.fillStyle = cols[(seed + i) % cols.length];
      ctx.globalAlpha = 0.65 + ((seed * 7) % 35) / 100;
      const r = 1.4 + ((seed * 11) % 100) / 100 * st.size * 0.14;
      if((seed + i) % 4 === 0){
        star4(ctx, sx, sy, r * 2.4, 1);
      } else {
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  };

  DrawBoard.prototype.drawSegment = function(st, x0, y0, x1, y1, segIdx){
    const ctx = this.ctx;
    if(st.b === 'glitter'){ this.glitterSegment(st, x0, y0, x1, y1, segIdx); return; }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if(st.b === 'eraser'){
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = st.size * 1.15;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.size;
    }
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.restore();
  };

  DrawBoard.prototype.redraw = function(){
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
    for(let k = 0; k < this.strokes.length; k++){
      const st = this.strokes[k];
      if(st.type === 'stamp'){ this.drawStamp(st); continue; }
      if(st.type === 'image'){
        ctx.save();
        ctx.setTransform(this.S, 0, 0, this.S, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.drawImage(st.canvas, 0, 0, st.canvas.width, st.canvas.height, 0, 0, st.w, st.h);
        ctx.restore();
        continue;
      }
      this.drawDot(st, st.points[0][0], st.points[0][1]);
      for(let i = 1; i < st.points.length; i++){
        const a = st.points[i-1], b = st.points[i];
        const dist = Math.hypot(b[0]-a[0], b[1]-a[1]);
        const steps = Math.max(1, Math.min(8, Math.ceil(dist / 6)));
        let px = a[0], py = a[1];
        for(let s = 1; s <= steps; s++){
          const nx = a[0] + (b[0]-a[0]) * (s/steps);
          const ny = a[1] + (b[1]-a[1]) * (s/steps);
          this.drawSegment(st, px, py, nx, ny, i * 16 + s);
          px = nx; py = ny;
        }
      }
    }
  };

  DrawBoard.prototype.drawStamp = function(st){
    const ctx = this.ctx;
    const s = st.size;
    const col = st.color;
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if(st.kind === 'heart'){
      ctx.beginPath();
      ctx.moveTo(0, s * 0.9);
      ctx.bezierCurveTo(-s * 1.5, s * 0.05, -s * 1.05, -s * 0.95, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 1.05, -s * 0.95, s * 1.5, s * 0.05, 0, s * 0.9);
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.strokeStyle = PH.shade(col, 0.72); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-s * 0.42, -s * 0.32, s * 0.24, s * 0.15, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    } else if(st.kind === 'star'){
      ctx.beginPath();
      for(let i = 0; i < 10; i++){
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 === 0 ? s : s * 0.46;
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr + s * 0.08;
        if(i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.strokeStyle = PH.shade(col, 0.72); ctx.stroke();
      ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.1, s * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
    } else if(st.kind === 'flower'){
      for(let i = 0; i < 6; i++){
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.44, s * 0.3, a, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = Math.max(1.2, s * 0.06); ctx.strokeStyle = PH.shade(col, 0.75); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe07a'; ctx.fill();
      ctx.strokeStyle = 'rgba(200,140,30,.6)'; ctx.lineWidth = Math.max(1.2, s * 0.06); ctx.stroke();
    } else if(st.kind === 'ribbon'){
      const dark = PH.shade(col, 0.72);
      ctx.fillStyle = col; ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.5, s * 0.07);
      // 왼쪽 고리
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, 0);
      ctx.quadraticCurveTo(-s * 1.1, -s * 0.8, -s * 1.05, -s * 0.05);
      ctx.quadraticCurveTo(-s * 1.0, s * 0.55, -s * 0.1, s * 0.12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 오른쪽 고리
      ctx.beginPath();
      ctx.moveTo(s * 0.1, 0);
      ctx.quadraticCurveTo(s * 1.1, -s * 0.8, s * 1.05, -s * 0.05);
      ctx.quadraticCurveTo(s * 1.0, s * 0.55, s * 0.1, s * 0.12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 꼬리
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, s * 0.12); ctx.lineTo(-s * 0.45, s * 0.9); ctx.lineTo(-s * 0.12, s * 0.72); ctx.lineTo(-s * 0.02, s * 0.86); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.12, s * 0.12); ctx.lineTo(s * 0.45, s * 0.9); ctx.lineTo(s * 0.12, s * 0.72); ctx.lineTo(s * 0.02, s * 0.86); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 매듭
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.24, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = PH.shade(col, 1.12); ctx.fill(); ctx.stroke();
    } else if(st.kind === 'crown'){
      const dark = PH.shade(col, 0.7);
      ctx.beginPath();
      ctx.moveTo(-s, s * 0.55);
      ctx.lineTo(-s * 1.05, -s * 0.55);
      ctx.lineTo(-s * 0.5, -s * 0.05);
      ctx.lineTo(0, -s * 0.85);
      ctx.lineTo(s * 0.5, -s * 0.05);
      ctx.lineTo(s * 1.05, -s * 0.55);
      ctx.lineTo(s, s * 0.55);
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = Math.max(1.6, s * 0.08); ctx.strokeStyle = dark; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.ellipse(0, s * 0.38, s * 0.86, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      const jewels = ['#ff7fa8','#7fc8ff','#ffe27a'];
      [[-s * 0.55, s * 0.3], [0, s * 0.3], [s * 0.55, s * 0.3]].forEach(([jx, jy], i) => {
        ctx.beginPath(); ctx.arc(jx, jy, s * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = jewels[i]; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(80,60,30,.4)'; ctx.stroke();
      });
      [[-s * 1.05, -s * 0.55], [0, -s * 0.85], [s * 1.05, -s * 0.55]].forEach(([jx, jy]) => {
        ctx.beginPath(); ctx.arc(jx, jy, s * 0.13, 0, Math.PI * 2);
        ctx.fillStyle = '#fff3b0'; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(160,120,40,.6)'; ctx.stroke();
      });
    }
    ctx.restore();
  };

  // 논리 좌표(1x)로 합성한 캔버스 반환
  DrawBoard.prototype.composite = function(drawBg){
    const c = document.createElement('canvas');
    c.width = this.w; c.height = this.h;
    const g = c.getContext('2d');
    if(drawBg) drawBg(g, this.w, this.h);
    g.drawImage(this.canvas, 0, 0, this.canvas.width, this.canvas.height, 0, 0, this.w, this.h);
    return c;
  };

  /* =========================================================
     🪣 페인트 붓기 공용 헬퍼 (v7.2) — 드레스방과 똑같은 MS-Paint 플러드필
     · 누른 자리에서 가장 가까운 빈(투명) 픽셀을 찾아
     · 그린 선을 벽으로 삼아 4방향으로 연결된 빈 픽셀을 모두 칠한 레이어 캔버스를 돌려줘요.
     · opts.scale = 논리좌표→캔버스 픽셀 배율, opts.minCount = 최소 칠할 픽셀 수
     ========================================================= */
  PH.floodFillLayer = function(canvas, lx, ly, hex, opts){
    opts = opts || {};
    if(!canvas) return null;
    const S = opts.scale || 1;
    const ctx = canvas.getContext('2d');
    const Wc = canvas.width, Hc = canvas.height;
    const px = Math.round(lx * S), py = Math.round(ly * S);
    if(px < 0 || py < 0 || px >= Wc || py >= Hc) return null;
    const dd = ctx.getImageData(0, 0, Wc, Hc).data;   // 지금까지 그린 캔버스
    const EMPTY = 24;                                 // 이보다 투명하면 '빈 곳'
    const isEmpty = (x, y) => x >= 0 && y >= 0 && x < Wc && y < Hc && dd[(y * Wc + x) * 4 + 3] < EMPTY;
    const stack = new Int32Array(Wc * Hc);

    // 누른 자리에서 가장 가까운 빈 픽셀 찾기 (그린 선 위를 눌렀을 때도 잘 채워지게)
    function nearestEmpty(px0, py0){
      if(isEmpty(px0, py0)) return [px0, py0];
      const maxR = Math.round(60 * S), step = 3;
      for(let r = step; r <= maxR; r += step){
        const n = Math.max(10, Math.round(r * 0.85));
        for(let a = 0; a < n; a++){
          const ang = (a / n) * Math.PI * 2;
          const x = Math.round(px0 + Math.cos(ang) * r), y = Math.round(py0 + Math.sin(ang) * r);
          if(isEmpty(x, y)) return [x, y];
        }
      }
      return null;
    }

    const s0 = nearestEmpty(px, py);
    if(!s0) return null;
    const visited = new Uint8Array(Wc * Hc);
    let sp = 0, count = 0;
    const start = s0[1] * Wc + s0[0];
    visited[start] = 1; stack[sp++] = start;
    const ok = (n) => !visited[n] && dd[n * 4 + 3] < EMPTY;
    while(sp > 0){
      const idx = stack[--sp];
      const x = idx % Wc, y = (idx / Wc) | 0;
      count++;
      if(x > 0){ const n = idx - 1; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
      if(x < Wc - 1){ const n = idx + 1; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
      if(y > 0){ const n = idx - Wc; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
      if(y < Hc - 1){ const n = idx + Wc; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
    }
    if(count < (opts.minCount == null ? 20 : opts.minCount)) return null;

    const rgb = PH.hexToRgb(hex);
    const out = new ImageData(Wc, Hc);
    const od = out.data;
    for(let i = 0; i < Wc * Hc; i++){
      if(!visited[i]) continue;
      od[i * 4] = rgb[0]; od[i * 4 + 1] = rgb[1]; od[i * 4 + 2] = rgb[2]; od[i * 4 + 3] = 255;
    }
    const layer = document.createElement('canvas'); layer.width = Wc; layer.height = Hc;
    const lg = layer.getContext('2d');
    lg.putImageData(out, 0, 0);
    // 실크처럼 은은한 광택 한 겹 (칠한 부분에만)
    lg.save();
    lg.globalCompositeOperation = 'source-atop';
    const g = lg.createLinearGradient(0, 0, Wc * 0.35, Hc);
    g.addColorStop(0, 'rgba(255,255,255,.22)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(70,40,90,.10)');
    lg.fillStyle = g;
    lg.fillRect(0, 0, Wc, Hc);
    lg.restore();
    return layer;
  };

  PH.DrawBoard = DrawBoard;
  PH.star4 = star4;
})();
