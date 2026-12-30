/* =========================================================
   🎨 미술방 — 혼자 퀵드로우 · 그림첩 · PNG · 벽 액자
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const AW = 800, AH = 800, SCALE = 1.5;

  const PALETTE = [
    '#ff8fb8','#ff4f7d','#ffa66b','#ffcc4d','#ffe66b','#b7e36a','#57c785','#7fe0c9',
    '#6ec6ff','#5b8def','#8b6cf0','#c59bff','#ffffff','#f6e3c3','#9a6b43','#3a3030'
  ];
  const BRUSHES = {
    thin:   { type:'pen',    size:4 },
    med:    { type:'pen',    size:10 },
    thick:  { type:'pen',    size:22 },
    eraser: { type:'eraser', size:24 }
  };

  const PROMPTS = [
    { word:'고양이', emoji:'🐱', score(f){
        let s = 0;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 2 && f.n <= 16) s += 1.0;
        if(f.roundStrokes >= 1) s += 0.7;
        if(f.symLR > 0.5) s += 0.7;
        if(f.thinLines >= 2) s += 1.3;
        if(f.aspect > 0.65 && f.aspect < 1.7) s += 0.6;
        if(f.cat.brown + f.cat.dark + f.cat.orange > 0.2) s += 0.7;
        return s; } },
    { word:'하트', emoji:'💖', score(f){
        let s = 0;
        if(f.closedLoops >= 1) s += 1.4;
        if(f.symLR > 0.68) s += 1.8;
        if(f.aspect > 0.72 && f.aspect < 1.4) s += 0.8;
        if(f.cat.pink + f.cat.red > 0.4) s += 2.0;
        if(f.n <= 6) s += 0.7;
        return s; } },
    { word:'집', emoji:'🏠', score(f){
        let s = 0;
        if(f.hLines >= 2) s += 1.0;
        if(f.vLines >= 2) s += 1.0;
        if(f.closedLoops >= 1) s += 0.9;
        if(f.aspect > 0.8 && f.aspect < 1.9) s += 0.8;
        if(f.cat.brown + f.cat.red + f.cat.orange > 0.3) s += 1.0;
        if(f.n >= 4 && f.n <= 16) s += 0.8;
        if(f.symLR > 0.45) s += 0.4;
        return s; } },
    { word:'해', emoji:'☀️', score(f){
        let s = 0;
        if(f.roundStrokes >= 1) s += 1.9;
        if(f.cat.yellow + f.cat.orange > 0.45) s += 2.1;
        if(f.n >= 5) s += 0.5;
        if(f.hLines + f.vLines >= 3) s += 0.4;
        if(f.symLR > 0.5) s += 0.5;
        return s; } },
    { word:'꽃', emoji:'🌸', score(f){
        let s = 0;
        if(f.roundStrokes >= 2 || f.closedLoops >= 2) s += 1.5;
        if(f.cat.pink + f.cat.purple + f.cat.red > 0.35) s += 1.4;
        if(f.cat.yellow > 0.05) s += 0.5;
        if(f.cat.green > 0.08) s += 0.9;
        if(f.vLines >= 1) s += 0.5;
        if(f.n >= 4) s += 0.4;
        return s; } },
    { word:'자동차', emoji:'🚗', score(f){
        let s = 0;
        if(f.aspect > 1.35) s += 1.7;
        if(f.closedLoops >= 2) s += 1.1;
        if(f.roundStrokes >= 1) s += 0.7;
        if(f.hLines >= 1) s += 0.6;
        if(f.n >= 4 && f.n <= 20) s += 0.4;
        if(f.hasMultiColor) s += 0.6;
        return s; } },
    { word:'아이스크림', emoji:'🍦', score(f){
        let s = 0;
        if(f.aspect < 0.85) s += 1.7;
        if(f.closedLoops >= 2) s += 1.0;
        if(f.cat.pink + f.cat.orange + f.cat.brown > 0.4) s += 1.0;
        if(f.cat.yellow + f.cat.green > 0.15) s += 0.5;
        if(f.n >= 3 && f.n <= 14) s += 0.6;
        if(f.vLines >= 1 || f.hLines >= 1) s += 0.4;
        return s; } },
    { word:'나무', emoji:'🌳', score(f){
        let s = 0;
        if(f.cat.green > 0.3) s += 2.3;
        if(f.cat.brown > 0.12) s += 1.2;
        if(f.aspect < 1.1) s += 0.8;
        if(f.closedLoops >= 1) s += 0.6;
        if(f.vLines >= 1) s += 0.5;
        return s; } },
    { word:'별', emoji:'⭐', score(f){
        let s = 0;
        if(f.cat.yellow > 0.4) s += 1.9;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 4 && f.n <= 16) s += 0.6;
        if(f.aspect > 0.7 && f.aspect < 1.5) s += 0.6;
        if(f.hLines >= 2) s += 0.4;
        return s; } },
    { word:'케이크', emoji:'🎂', score(f){
        let s = 0;
        if(f.hLines >= 2) s += 1.3;
        if(f.closedLoops >= 1) s += 0.8;
        if(f.aspect > 0.78 && f.aspect < 1.5) s += 0.8;
        if(f.cat.pink + f.cat.orange + f.cat.brown > 0.35) s += 1.0;
        if(f.cat.red > 0.05) s += 0.5;
        if(f.n >= 3 && f.n <= 14) s += 0.5;
        return s; } },
    { word:'구름', emoji:'☁️', score(f){
        let s = 0;
        if(f.aspect > 1.3) s += 1.2;
        if(f.cat.blue + f.cat.light > 0.4) s += 1.3;
        if(f.roundStrokes >= 1 || f.closedLoops >= 1) s += 0.9;
        if(f.n <= 6) s += 1.0;
        if(f.fill < 0.35) s += 0.3;
        return s; } },
    { word:'물고기', emoji:'🐟', score(f){
        let s = 0;
        if(f.aspect > 1.25) s += 1.4;
        if(f.cat.blue + f.cat.orange > 0.35) s += 1.2;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 2 && f.n <= 10) s += 0.7;
        if(f.symLR > 0.3) s += 0.4;
        return s; } },
    { word:'우산', emoji:'☂️', score(f){
        let s = 0;
        if(f.aspect < 1.15) s += 0.8;
        if(f.vLines >= 1) s += 1.2;
        if(f.roundStrokes >= 1) s += 1.0;
        if(f.hasMultiColor) s += 0.8;
        if(f.n >= 3 && f.n <= 14) s += 0.5;
        if(f.fill < 0.4) s += 0.4;
        return s; } },
    { word:'사과', emoji:'🍎', score(f){
        let s = 0;
        if(f.cat.red > 0.5) s += 2.3;
        if(f.roundStrokes >= 1) s += 1.4;
        if(f.aspect > 0.8 && f.aspect < 1.25) s += 0.9;
        if(f.cat.green > 0.05) s += 0.8;
        if(f.vLines >= 1) s += 0.4;
        return s; } },
    { word:'나비', emoji:'🦋', score(f){
        let s = 0;
        if(f.symLR > 0.65) s += 1.6;
        if(f.closedLoops >= 2) s += 1.4;
        if(f.hasMultiColor) s += 1.2;
        if(f.aspect > 0.7 && f.aspect < 1.5) s += 0.6;
        if(f.n >= 3) s += 0.5;
        return s; } },
    { word:'눈사람', emoji:'⛄', score(f){
        let s = 0;
        if(f.roundStrokes >= 2) s += 1.7;
        if(f.aspect < 0.95) s += 0.9;
        if(f.cat.light + f.cat.blue > 0.4) s += 1.4;
        if(f.cat.orange > 0.04) s += 0.5;
        if(f.n >= 3) s += 0.4;
        return s; } },
    { word:'로켓', emoji:'🚀', score(f){
        let s = 0;
        if(f.aspect < 0.9) s += 1.4;
        if(f.closedLoops >= 1) s += 0.9;
        if(f.cat.red + f.cat.blue + f.cat.orange > 0.4) s += 0.9;
        if(f.n >= 3 && f.n <= 12) s += 0.6;
        return s; } }
  ];

  let wrap, bgCanvas, drawCanvas, work, topline, reactRow, reactEl, promptEl, sparksLayer, nextRow;
  let board = null;
  let color = '#5b8def';
  let brushKey = 'med';
  let drawing = false, drawPointer = null;
  let currentPrompt = null;
  let guessTimer = null;
  let viewingId = null;

  function $(id){ return document.getElementById(id); }

  /* ---------- 색 분류 ---------- */
  function colorCat(hex){
    const [r, g, b] = PH.hexToRgb(hex);
    const rn = r/255, gn = g/255, bn = b/255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if(d > 0.001){
      s = d / (1 - Math.abs(2 * l - 1) || 1);
      if(max === rn) h = 60 * (((gn - bn) / d) % 6);
      else if(max === gn) h = 60 * ((bn - rn) / d + 2);
      else h = 60 * ((rn - gn) / d + 4);
      if(h < 0) h += 360;
    }
    if(l > 0.94) return 'light';
    if(l < 0.24 || s < 0.12) return 'dark';
    if(h >= 20 && h < 48 && l < 0.56) return 'brown';
    if(h < 15 || h >= 345) return l > 0.6 ? 'pink' : (l > 0.52 ? 'pink' : 'red');
    if(h >= 300 && h < 345) return l > 0.6 ? 'pink' : 'purple';
    if(h >= 15 && h < 45) return 'orange';
    if(h >= 45 && h < 70) return 'yellow';
    if(h >= 70 && h < 170) return 'green';
    if(h >= 170 && h < 260) return 'blue';
    if(h >= 260 && h < 300) return 'purple';
    return 'light';
  }

  /* ---------- 그림 분석 ---------- */
  function computeFeatures(strokes){
    const S = strokes.filter(s => s.type === 'stroke' && s.b !== 'eraser' && s.points.length);
    if(!S.length) return null;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, totalLen = 0;
    const catW = { pink:0, red:0, orange:0, yellow:0, green:0, blue:0, purple:0, dark:0, light:0, brown:0 };
    let closedLoops = 0, roundStrokes = 0, hLines = 0, vLines = 0, thinLines = 0;
    let ptCount = 0;

    S.forEach(st => {
      const pts = st.points;
      let len = 0;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for(let i = 0; i < pts.length; i++){
        const px = pts[i][0], py = pts[i][1];
        if(px < minX) minX = px; if(px > maxX) maxX = px;
        if(py < minY) minY = py; if(py > maxY) maxY = py;
        if(i > 0) len += Math.hypot(px - pts[i-1][0], py - pts[i-1][1]);
      }
      ptCount += pts.length;
      totalLen += len;
      if(minX < x0) x0 = minX; if(maxX > x1) x1 = maxX;
      if(minY < y0) y0 = minY; if(maxY > y1) y1 = maxY;
      const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
      const a = w / h;
      const closeDist = pts.length > 1 ? Math.hypot(pts[0][0] - pts[pts.length-1][0], pts[0][1] - pts[pts.length-1][1]) : 9999;
      const closed = pts.length >= 8 && len > 50 && closeDist < Math.max(30, len * 0.15);
      if(closed){
        closedLoops++;
        // 원형도: 무게중심에서 반지름 변화가 작은지
        let cx = 0, cy = 0;
        for(const p of pts){ cx += p[0]; cy += p[1]; }
        cx /= pts.length; cy /= pts.length;
        let mr = 0;
        const radii = [];
        for(let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 40))){
          const rr = Math.hypot(pts[i][0] - cx, pts[i][1] - cy);
          radii.push(rr); mr += rr;
        }
        mr /= radii.length;
        let vr = 0;
        radii.forEach(rr => { vr += (rr - mr) * (rr - mr); });
        const cv = mr > 0 ? Math.sqrt(vr / radii.length) / mr : 1;
        if(cv < 0.15 && a > 0.68 && a < 1.48 && len / Math.max(w, h) > 1.9) roundStrokes++;
      }
      if(a > 2.4 && w > 40) hLines++;
      if(1 / a > 2.4 && h > 40) vLines++;
      if(st.size <= 5 && len > 22) thinLines++;
      catW[colorCat(st.color)] += len;
    });

    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    const aspect = bw / bh;
    const cat = {};
    Object.keys(catW).forEach(k => { cat[k] = totalLen > 0 ? catW[k] / totalLen : 0; });
    const catCount = Object.values(cat).filter(v => v > 0.06).length;

    // 대칭도 (64x64 격자)
    const G = 64;
    const grid = new Uint8Array(G * G);
    S.forEach(st => {
      st.points.forEach(p => {
        const gx = Math.min(G - 1, Math.max(0, Math.floor((p[0] - x0) / (bw + 0.001) * G)));
        const gy = Math.min(G - 1, Math.max(0, Math.floor((p[1] - y0) / (bh + 0.001) * G)));
        grid[gy * G + gx] = 1;
      });
    });
    // 1칸 팽창
    const grid2 = new Uint8Array(G * G);
    for(let y = 0; y < G; y++) for(let x = 0; x < G; x++){
      if(!grid[y * G + x]) continue;
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
        const xx = x + dx, yy = y + dy;
        if(xx >= 0 && xx < G && yy >= 0 && yy < G) grid2[yy * G + xx] = 1;
      }
    }
    let interLR = 0, unionLR = 0, interUD = 0, unionUD = 0, cellCount = 0;
    for(let y = 0; y < G; y++) for(let x = 0; x < G; x++){
      const a = grid2[y * G + x], b = grid2[y * G + (G - 1 - x)];
      if(a && b) interLR++;
      if(a || b) unionLR++;
      const c = grid2[(G - 1 - y) * G + x];
      if(a && c) interUD++;
      if(a || c) unionUD++;
      if(grid[y * G + x]) cellCount++;
    }
    const bboxCells = Math.max(1, Math.ceil(bw / 800 * G + 0.5) * Math.ceil(bh / 800 * G + 0.5));
    // bbox 실제 셀 범위로 다시 계산
    const gx0 = Math.floor(x0 / 800 * G), gx1 = Math.min(G - 1, Math.floor(x1 / 800 * G));
    const gy0 = Math.floor(y0 / 800 * G), gy1 = Math.min(G - 1, Math.floor(y1 / 800 * G));
    const bboxCells2 = Math.max(1, (gx1 - gx0 + 1) * (gy1 - gy0 + 1));

    return {
      n: S.length,
      len: totalLen,
      w: bw, h: bh, aspect,
      closedLoops, roundStrokes, hLines, vLines, thinLines,
      symLR: unionLR ? interLR / unionLR : 0,
      symUD: unionUD ? interUD / unionUD : 0,
      fill: cellCount / bboxCells2,
      cat,
      hasMultiColor: catCount >= 3,
      ptCount
    };
  }

  function guessPrompt(features){
    const scored = PROMPTS.map(p => ({ p, s: p.score(features) }))
      .sort((a, b) => b.s - a.s);
    return scored;
  }

  function speakGuess(){
    if(!board || !board.hasContent()){
      reactEl.textContent = '먼저 그림을 그려 보세요! ✏️';
      reactEl.classList.add('pop');
      return null;
    }
    const f = computeFeatures(board.strokes);
    if(!f || f.len < 25){
      reactEl.textContent = '음… 아직은 신비로운 낙서 같아요 ㅎㅎ 조금 더 그려 볼까요? 🖍️';
      return null;
    }
    const ranked = guessPrompt(f);
    const top = ranked[0];
    const promptMatch = currentPrompt ? ranked.find(r => r.p.word === currentPrompt.word) : null;

    let text;
    if(promptMatch && promptMatch.s >= top.s - 1.4 && promptMatch.s >= 2.4){
      const p = promptMatch.p;
      if(top.p.word === p.word){
        text = `우와! ${p.emoji} ${p.word} 같아요! 정말 잘 그렸어요! 🎉`;
      } else {
        text = `${p.emoji} ${p.word}을(를) 그렸구나! 제시어랑 딱이에요! ✨`;
      }
    } else if(top.s >= 5.2){
      text = `와! 이건 ${top.p.emoji} ${top.p.word} 같아요! 너무 멋져요! 🌟`;
    } else {
      text = `음… 혹시 ${top.p.emoji} ${top.p.word}? 어때요? 😊`;
    }
    reactEl.classList.remove('thinking');
    reactEl.textContent = text;
    reactEl.classList.remove('pop');
    void reactEl.offsetWidth;
    reactEl.classList.add('pop');
    PH.sfx.chime();
    if(nextRow){
      nextRow.hidden = false;   // ✨ 다음 그림 그리기 · 📚 그림첩에 저장 버튼 노출
      requestAnimationFrame(layout);   // 버튼이 보일 자리만큼 그림판을 살짝 줄여요
    }
    return top.p.word;
  }
  function hideNextRow(){
    if(nextRow && !nextRow.hidden){ nextRow.hidden = true; requestAnimationFrame(layout); }
  }

  /* 맞힌 뒤: 저장할 시간은 충분히 주고, 「✨ 다음 그림 그리기」를 누르면 그림판을 깔끔하게 비우고 새 제시어로 */
  function nextDrawing(){
    if(board && board.hasContent()) board.clear();
    hideNextRow();
    rollPrompt();
    PH.sfx.swoosh();
    PH.sfx.sparkle();
    PH.toast('새 도화지! 다음 그림을 그려 보아요 🎨');
  }

  function scheduleGuess(){
    clearTimeout(guessTimer);
    guessTimer = setTimeout(() => {
      if(PH.current === 'art' && board && board.hasContent()) speakGuess();
    }, 700);
  }

  function rollPrompt(){
    let next = PH.pick(PROMPTS);
    let tries = 0;
    while(currentPrompt && next.word === currentPrompt.word && tries++ < 8) next = PH.pick(PROMPTS);
    currentPrompt = next;
    promptEl.textContent = `${next.emoji} ${next.word}`;
    hideNextRow();
    PH.sfx.sparkle();
    reactEl.textContent = `제시어는 ${next.emoji} ${next.word}! 천천히 편하게 그려 보세요 🖍️`;
    reactEl.classList.remove('thinking');
    reactEl.classList.add('pop');
  }
  function setFreeDraw(){
    currentPrompt = null;
    promptEl.textContent = '자유롭게 그려요 ✏️';
    PH.sfx.tick();
  }

  /* ---------- 배경 ---------- */
  function artBg(g, w, h){
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fffdf6');
    grad.addColorStop(1, '#fff4e2');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(210,170,120,.4)';
    g.setLineDash([10, 10]);
    g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.setLineDash([]);
    g.fillStyle = 'rgba(255,190,120,.5)';
    PH.star4(g, 40, 40, 10, 1);
    PH.star4(g, w - 40, 40, 8, 1);
    PH.star4(g, 40, h - 40, 8, 1);
    PH.star4(g, w - 40, h - 40, 10, 1);
    g.font = '400 22px Jua, Pretendard, sans-serif';
    g.textAlign = 'right';
    g.fillStyle = 'rgba(150,120,90,.55)';
    g.fillText('🏡 루시의 플레이하우스', w - 30, h - 26);
  }
  function drawBg(){
    if(!bgCanvas) return;
    const g = bgCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    artBg(g, AW, AH);
    // 흐린 색연필 자국 느낌 점
    g.fillStyle = 'rgba(255,200,220,.25)';
    for(let y = 60; y < AH - 60; y += 54){
      for(let x = 60 + ((y / 54) % 2) * 27; x < AW - 60; x += 54){
        g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill();
      }
    }
  }

  /* ---------- 레이아웃 ---------- */
  function layout(){
    if(!wrap || !work) return;
    // 모바일: 화면 가로를 거의 꽉 채우는 큼직한 정사각형 캔버스 (최소 320~360px+)
    if(window.innerWidth <= 700){
      const side = Math.max(300, Math.min(window.innerWidth - 16, 400));
      wrap.style.width = Math.floor(side) + 'px';
      wrap.style.height = Math.floor(side) + 'px';
      return;
    }
    const rect = work.getBoundingClientRect();
    if(rect.width < 20 || rect.height < 20) return;
    const topH = topline ? topline.offsetHeight : 0;
    const reactH = reactRow ? reactRow.offsetHeight : 0;
    const availW = rect.width - 4;
    const availH = rect.height - topH - reactH - 20;
    let side = Math.min(availW, availH);
    side = Math.max(170, Math.min(side, 760));
    wrap.style.width = Math.floor(side) + 'px';
    wrap.style.height = Math.floor(side) + 'px';
  }

  /* ---------- 갤러리 ---------- */
  function getGallery(){
    const g = PH.store.get('gallery', []);
    return Array.isArray(g) ? g : [];
  }
  function setGallery(list){
    let ok = PH.store.set('gallery', list);
    while(!ok && list.length > 1){
      list.pop();
      ok = PH.store.set('gallery', list);
    }
    updateGalleryCount();
    return ok;
  }
  function updateGalleryCount(){
    const el = $('art-gallery-count');
    if(el) el.textContent = String(getGallery().length);
  }
  function renderGallery(){
    const listEl = $('gallery-list');
    if(!listEl) return;
    const items = getGallery();
    if(!items.length){
      listEl.innerHTML = '<div class="drawer-empty">아직 그림첩이 비어 있어요 🎨<br>그림을 그린 뒤 「📚 내 그림첩에 저장」을 눌러 보세요!</div>';
      return;
    }
    listEl.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'art-card';
      card.innerHTML = `
        <img src="${item.dataUrl}" alt="${item.title}" draggable="false">
        <div class="dcard-row">
          <span class="dcard-title">${item.title}</span>
          <button class="dcard-del" type="button" aria-label="삭제">🗑️</button>
        </div>
        <div class="dcard-date">${item.created || ''}</div>`;
      PH.tap(card.querySelector('img'), () => openViewer(item.id));
      PH.tap(card.querySelector('.dcard-del'), (ev) => {
        ev.stopPropagation();
        deleteGalleryItem(item.id);
      });
      listEl.appendChild(card);
    });
  }
  function deleteGalleryItem(id){
    const items = getGallery().filter(it => it.id !== id);
    setGallery(items);
    renderGallery();
    PH.sfx.popSoft();
    PH.toast('그림첩에서 그림을 지웠어요');
  }
  function openViewer(id){
    const item = getGallery().find(it => it.id === id);
    if(!item) return;
    viewingId = id;
    $('art-view-img').src = item.dataUrl;
    $('art-view-title').textContent = item.title;
    $('art-view-date').textContent = item.created || '';
    $('art-view-modal').hidden = false;
    PH.sfx.popSoft();
  }
  function closeViewer(){ $('art-view-modal').hidden = true; viewingId = null; }

  function makeComposite(){
    return board.composite(artBg);
  }
  function currentTitle(){
    if(currentPrompt) return `${currentPrompt.emoji} ${currentPrompt.word}`;
    return '🖍️ 자유 그림';
  }
  function saveToGallery(){
    if(!board.hasContent()){ PH.toast('먼저 그림을 그려 주세요 ✏️'); return; }
    const dataUrl = makeComposite().toDataURL('image/png');
    const items = getGallery();
    items.unshift({
      id: PH.uid(),
      dataUrl,
      title: currentTitle(),
      prompt: currentPrompt ? currentPrompt.word : null,
      created: PH.todayStr()
    });
    while(items.length > 18) items.pop();
    const ok = setGallery(items);
    renderGallery();
    if(ok){
      PH.sfx.plink();
      PH.toast('내 그림첩에 저장했어요! 📚');
    } else {
      PH.toast('그림첩 저장 공간이 부족해요 😢');
    }
  }
  function savePng(){
    if(!board.hasContent()){ PH.toast('먼저 그림을 그려 주세요 ✏️'); return; }
    const c = makeComposite();
    const dataUrl = c.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `루시의플레이하우스_그림_${PH.fileStamp()}.png`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 500);
    PH.sfx.plink();
    PH.toast('PNG 그림 파일로 저장했어요! 💾');
  }
  function hangDataUrl(dataUrl, title){
    if(!PH.frames || !PH.frames.addFrame){ PH.toast('액자를 걸 수 없어요'); return; }
    const res = PH.frames.addFrame(dataUrl, title);
    if(res.ok){
      PH.sfx.sparkle();
      PH.toast('집 벽에 액자를 걸었어요! 🖼️ (1층 미술관 벽)');
    } else {
      PH.sfx.popSoft();
      PH.toast(res.reason || '액자 자리가 가득 찼어요! 집 벽에서 하나를 떼어 주세요 🖼️', 2400);
    }
  }
  function hangCurrent(){
    if(!board.hasContent()){ PH.toast('먼저 그림을 그려 주세요 ✏️'); return; }
    const dataUrl = makeComposite().toDataURL('image/png');
    hangDataUrl(dataUrl, currentTitle());
  }

  /* ---------- 캔버스 이벤트 ---------- */
  function logicalPos(e){
    const r = drawCanvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * AW,
      y: (e.clientY - r.top) / r.height * AH
    };
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    clearTimeout(guessTimer);
    const p = logicalPos(e);
    drawing = true; drawPointer = e.pointerId;
    try{ drawCanvas.setPointerCapture(e.pointerId); }catch(err){}
    const b = BRUSHES[brushKey];
    board.begin(p.x, p.y, { type: b.type, size: b.size, color });
    PH.sfx.tick();
  }
  function onMove(e){
    if(!drawing || e.pointerId !== drawPointer) return;
    e.preventDefault();
    const p = logicalPos(e);
    board.move(p.x, p.y);
  }
  function onUp(e){
    if(!drawing || e.pointerId !== drawPointer) return;
    drawing = false; drawPointer = null;
    board.end();
    scheduleGuess();
  }

  /* ---------- UI ---------- */
  function buildPalette(){
    const pal = $('art-palette');
    if(!pal) return;
    pal.innerHTML = '';
    PALETTE.forEach(hex => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pcolor' + (hex === color ? ' on' : '');
      b.style.background = hex;
      b.setAttribute('data-color', hex);
      b.setAttribute('aria-label', '색 ' + hex);
      PH.tap(b, () => {
        color = hex;
        pal.querySelectorAll('.pcolor').forEach(x => x.classList.toggle('on', x.getAttribute('data-color') === hex));
        if(BRUSHES[brushKey].type === 'eraser'){ brushKey = 'med'; updateBrushUI(); }
        PH.sfx.tick();
      });
      pal.appendChild(b);
    });
  }
  function updateBrushUI(){
    document.querySelectorAll('#art-brushes [data-brush]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-brush') === brushKey);
    });
  }
  function bindUI(){
    document.querySelectorAll('#art-brushes [data-brush]').forEach(b => {
      PH.tap(b, () => { brushKey = b.getAttribute('data-brush'); updateBrushUI(); PH.sfx.tick(); });
    });
    PH.tap($('art-undo'), () => {
      if(board.undo()) PH.sfx.popSoft();
      else PH.toast('되돌릴 것이 없어요');
    });
    PH.tap($('art-clear'), () => {
      if(board.clear()){
        PH.sfx.swoosh();
        hideNextRow();
        reactEl.textContent = '새 도화지! 오늘은 무엇을 그려 볼까요? 🎨';
        reactEl.classList.remove('pop');
        PH.toast('그림판을 모두 지웠어요 🧹');
      }
    });
    PH.tap($('art-next'), nextDrawing);
    PH.tap($('art-next-save'), () => { saveToGallery(); });
    PH.tap($('art-roll'), rollPrompt);
    const freeBtn = $('art-free');
    if(freeBtn) PH.tap(freeBtn, setFreeDraw);
    PH.tap($('art-guess'), speakGuess);
    PH.tap($('art-save-gallery'), saveToGallery);
    PH.tap($('art-save-png'), savePng);
    PH.tap($('art-hang'), hangCurrent);
    PH.tap($('art-gallery-btn'), () => {
      renderGallery();
      $('gallery-drawer').hidden = false;
      PH.sfx.popSoft();
    });
    PH.tap($('gallery-close'), () => { $('gallery-drawer').hidden = true; });
    const drawer = $('gallery-drawer');
    if(drawer) drawer.addEventListener('pointerdown', e => { if(e.target === drawer) drawer.hidden = true; });
    const modal = $('art-view-modal');
    PH.tap($('art-view-close'), closeViewer);
    if(modal) modal.addEventListener('pointerdown', e => { if(e.target === modal) closeViewer(); });
    PH.tap($('art-view-hang'), () => {
      const item = getGallery().find(it => it.id === viewingId);
      if(item){ hangDataUrl(item.dataUrl, item.title); closeViewer(); }
    });
    PH.tap($('art-view-delete'), () => {
      if(viewingId){ deleteGalleryItem(viewingId); closeViewer(); }
    });
  }
  function bindCanvas(){
    drawCanvas.addEventListener('pointerdown', onDown);
    drawCanvas.addEventListener('pointermove', onMove);
    drawCanvas.addEventListener('pointerup', onUp);
    drawCanvas.addEventListener('pointercancel', onUp);
    drawCanvas.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    drawCanvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  document.addEventListener('DOMContentLoaded', function(){
    wrap = $('art-wrap');
    bgCanvas = $('art-bg');
    drawCanvas = $('art-draw');
    work = wrap ? wrap.parentElement : null;
    topline = document.querySelector('.art-topline');
    reactRow = document.querySelector('.art-react-row');
    reactEl = $('art-react');
    promptEl = $('art-prompt-text');
    nextRow = $('art-next-row');
    if(!wrap || !drawCanvas) return;

    bgCanvas.width = Math.round(AW * SCALE);
    bgCanvas.height = Math.round(AH * SCALE);
    drawBg();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(drawBg).catch(()=>{});

    board = new PH.DrawBoard(drawCanvas, AW, AH, SCALE);
    buildPalette();
    updateBrushUI();
    bindCanvas();
    bindUI();
    updateGalleryCount();
    renderGallery();

    if(window.ResizeObserver){
      const ro = new ResizeObserver(() => { if(PH.current === 'art') layout(); });
      ro.observe(work);
    }
    window.addEventListener('resize', () => { if(PH.current === 'art') layout(); });
  });

  PH.rooms.art = {
    onEnter(){
      requestAnimationFrame(() => { layout(); drawBg(); });
    }
  };

  PH.art = {
    get board(){ return board; },
    get prompt(){ return currentPrompt; },
    speakGuess, rollPrompt, nextDrawing, saveToGallery, savePng, hangCurrent,
    computeFeatures: () => board ? computeFeatures(board.strokes) : null
  };
})();
