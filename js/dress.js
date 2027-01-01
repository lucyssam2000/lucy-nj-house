/* =========================================================
   👗 드레스방 — 공주님 드레스 오토드로우 & 옷장
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const DW = 600, DH = 800, SCALE = 1.5;

  const PALETTE = [
    '#ff8fb8','#ff4f7d','#ffa66b','#ffcc4d','#ffe66b','#b7e36a','#57c785','#7fe0c9',
    '#6ec6ff','#5b8def','#8b6cf0','#c59bff','#ffffff','#f6e3c3','#9a6b43','#3a3030'
  ];
  const BRUSHES = {
    thin:    { type:'pen',     size:4 },
    med:     { type:'pen',     size:10 },
    thick:   { type:'pen',     size:20 },
    glitter: { type:'glitter', size:13 },
    eraser:  { type:'eraser',  size:22 },
    fill:    { type:'fill',    size:0 }
  };
  const STAMPS = {
    heart:  { size:30 },
    star:   { size:32 },
    flower: { size:30 },
    ribbon: { size:32 },
    crown:  { size:34 }
  };

  let wrap, bgCanvas, drawCanvas, stage, charBox, wornCanvas, wornCtx, sparksEl, bubbleEl;
  let board = null;
  let color = '#ff8fb8';
  let brushKey = 'med';
  let stampKind = null;
  let drawing = false, drawPointer = null;
  let lastMagicDataUrl = null;
  let magicBusy = false;

  function $(id){ return document.getElementById(id); }

  /* ---------- 드레스 점선 윤곽 ---------- */
  function dressPath(g){
    g.beginPath();
    g.moveTo(218, 300);
    g.quadraticCurveTo(258, 324, 300, 330);
    g.quadraticCurveTo(342, 324, 382, 300);
    g.quadraticCurveTo(400, 330, 394, 390);
    g.quadraticCurveTo(390, 436, 380, 468);
    g.quadraticCurveTo(448, 606, 520, 756);
    g.quadraticCurveTo(400, 790, 300, 790);
    g.quadraticCurveTo(200, 790, 80, 756);
    g.quadraticCurveTo(152, 606, 220, 468);
    g.quadraticCurveTo(210, 436, 206, 390);
    g.quadraticCurveTo(200, 330, 218, 300);
    g.closePath();
  }

  function drawBg(){
    if(!bgCanvas) return;
    const g = bgCanvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const w = DW, h = DH;
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fffdf8');
    grad.addColorStop(0.55, '#fff6f4');
    grad.addColorStop(1, '#ffeef5');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // 은은한 도트 배경
    g.fillStyle = 'rgba(255,190,215,.28)';
    for(let y = 30; y < h; y += 46){
      for(let x = 26 + ((y / 46) % 2) * 23; x < w; x += 46){
        g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill();
      }
    }

    // 드레스 몸판
    g.save();
    dressPath(g);
    g.fillStyle = 'rgba(255,255,255,.72)';
    g.fill();
    g.setLineDash([12, 10]);
    g.lineWidth = 4;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(219,124,162,.85)';
    g.stroke();
    g.restore();

    // 허리선 · 주름 점선
    g.save();
    g.setLineDash([7, 8]);
    g.lineWidth = 2.2;
    g.strokeStyle = 'rgba(219,124,162,.42)';
    g.beginPath(); g.moveTo(220, 468); g.quadraticCurveTo(300, 486, 380, 468); g.stroke();
    g.beginPath(); g.moveTo(266, 480); g.quadraticCurveTo(226, 630, 168, 768); g.stroke();
    g.beginPath(); g.moveTo(300, 486); g.quadraticCurveTo(300, 640, 300, 782); g.stroke();
    g.beginPath(); g.moveTo(334, 480); g.quadraticCurveTo(374, 630, 432, 768); g.stroke();
    // 목선
    g.beginPath(); g.moveTo(246, 314); g.quadraticCurveTo(300, 344, 354, 314); g.stroke();
    g.restore();

    // 작은 스파클 장식
    const sp = [[70, 160, 9], [530, 170, 11], [88, 500, 7], [520, 460, 8], [60, 660, 10], [544, 650, 9], [300, 120, 8], [130, 250, 7], [470, 250, 8]];
    sp.forEach(([x, y, r]) => {
      g.fillStyle = 'rgba(255,196,120,.65)';
      PH.star4(g, x, y, r, 1);
    });

    // 안내 문구
    g.font = '400 26px Jua, Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(200,120,150,.8)';
    g.fillText('점선 드레스에 쓱쓱 색칠해 보아요!', w / 2, 48);
    g.font = '400 18px Jua, Pretendard, sans-serif';
    g.fillStyle = 'rgba(200,140,165,.6)';
    g.fillText('✧  그리고 ✦ 마법으로 바꿔줘! ✦  ✧', w / 2, 78);
    g.font = '400 17px Jua, Pretendard, sans-serif';
    g.fillStyle = 'rgba(200,140,165,.55)';
    g.fillText('👑 왕관·리본은 위쪽 빈 곳에 찍어요', w / 2, 118);
  }

  /* ---------- 레이아웃 ---------- */
  function layout(){
    if(!wrap) return;
    const work = wrap.parentElement;
    const rect = work.getBoundingClientRect();
    if(rect.width < 20 || rect.height < 20) return;
    const ratio = DW / DH;
    let h = rect.height;
    let w = h * ratio;
    if(w > rect.width){ w = rect.width; h = w / ratio; }
    w = Math.max(120, Math.floor(w));
    h = Math.max(120, Math.floor(h));
    wrap.style.width = w + 'px';
    wrap.style.height = h + 'px';
  }
  function relayout(){
    // 방이 막 보여진 직후 폭이 잡히기 전에 계산했을 수 있어서 두어 번 다시 맞춘다
    layout();
    requestAnimationFrame(layout);
    setTimeout(layout, 80);
    setTimeout(layout, 220);
  }

  /* ---------- 마법 처리 ---------- */
  function blurChannel(arr, W, H, radius, passes){
    const tmp = new Float32Array(arr.length);
    const win = radius * 2 + 1;
    for(let p = 0; p < passes; p++){
      // 가로
      for(let y = 0; y < H; y++){
        const row = y * W;
        let sum = 0;
        for(let x = -radius; x <= radius; x++) sum += arr[row + Math.min(W-1, Math.max(0, x))];
        for(let x = 0; x < W; x++){
          tmp[row + x] = sum / win;
          const outX = Math.min(W-1, Math.max(0, x - radius));
          const inX = Math.min(W-1, Math.max(0, x + radius + 1));
          sum += arr[row + inX] - arr[row + outX];
        }
      }
      // 세로
      for(let x = 0; x < W; x++){
        let sum = 0;
        for(let y = -radius; y <= radius; y++) sum += tmp[Math.min(H-1, Math.max(0, y)) * W + x];
        for(let y = 0; y < H; y++){
          arr[y * W + x] = sum / win;
          const outY = Math.min(H-1, Math.max(0, y - radius));
          const inY = Math.min(H-1, Math.max(0, y + radius + 1));
          sum += tmp[inY * W + x] - tmp[outY * W + x];
        }
      }
    }
  }

  function magicProcess(srcCanvas){
    const W = DW, H = DH, n = W * H;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.drawImage(srcCanvas, 0, 0, srcCanvas.width, srcCanvas.height, 0, 0, W, H);
    const img = g.getImageData(0, 0, W, H);
    const d = img.data;

    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), A = new Float32Array(n);
    let sumR = 0, sumG = 0, sumB = 0, sumA = 0;
    for(let i = 0; i < n; i++){
      const a = d[i*4+3] / 255;
      const r = d[i*4], gg = d[i*4+1], b = d[i*4+2];
      R[i] = r * a; G[i] = gg * a; B[i] = b * a; A[i] = a;
      sumR += r * a; sumG += gg * a; sumB += b * a; sumA += a;
    }
    if(sumA < 1) return null;
    const avgR = sumR / sumA, avgG = sumG / sumA, avgB = sumB / sumA;

    blurChannel(R, W, H, 2, 2);
    blurChannel(G, W, H, 2, 2);
    blurChannel(B, W, H, 2, 2);
    blurChannel(A, W, H, 2, 2);

    // 마스크 (부드러운 경계 + 살짝 부풀림)
    const mask = new Float32Array(n);
    for(let i = 0; i < n; i++){
      const t = (A[i] - 0.16) / 0.42;
      mask[i] = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    }
    blurChannel(mask, W, H, 2, 1);
    for(let i = 0; i < n; i++){
      const t = (mask[i] - 0.18) / 0.5;
      mask[i] = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    }

    // 바깥 테두리(림) : dilate(mask) - mask
    const dil = new Float32Array(n);
    const rDil = 3;
    for(let y = 0; y < H; y++){
      for(let x = 0; x < W; x++){
        let m = 0;
        for(let dy = -rDil; dy <= rDil; dy++){
          const yy = y + dy; if(yy < 0 || yy >= H) continue;
          for(let dx = -rDil; dx <= rDil; dx++){
            const xx = x + dx; if(xx < 0 || xx >= W) continue;
            if(dx*dx + dy*dy > rDil*rDil + 1) continue;
            const v = mask[yy * W + xx];
            if(v > m) m = v;
          }
        }
        dil[y * W + x] = m;
      }
    }
    const rim = new Float32Array(n);
    for(let i = 0; i < n; i++) rim[i] = Math.max(0, dil[i] - mask[i]);
    blurChannel(rim, W, H, 1, 1);

    const rimR = avgR * 0.62, rimG = avgG * 0.62, rimB = avgB * 0.62;

    for(let i = 0; i < n; i++){
      const m = mask[i];
      const rm = Math.min(1, rim[i] * 1.9);
      const x = i % W, y = (i / W) | 0;
      if(m > 0.015){
        const aa = Math.max(A[i], 0.001);
        let r = R[i] / aa, gg = G[i] / aa, b = B[i] / aa;
        // 채도 살짝 올리기
        const gray = (r + gg + b) / 3;
        r = gray + (r - gray) * 1.22;
        gg = gray + (gg - gray) * 1.22;
        b = gray + (b - gray) * 1.22;
        // 쨍하게 밝은 부분 살짝 보정
        r = Math.min(255, r * 1.04 + 6);
        gg = Math.min(255, gg * 1.04 + 6);
        b = Math.min(255, b * 1.04 + 6);
        // 광택 줄무늬 + 위쪽 밝은 하이라이트
        const sheen = 0.5 + 0.5 * Math.sin((x * 0.9 + y * 1.35) * 0.06);
        const topLight = Math.max(0, 1 - (y / H) * 1.25) * 0.16;
        const hl = 0.06 + 0.14 * Math.pow(sheen, 3) + topLight;
        r = r + (255 - r) * hl;
        gg = gg + (255 - gg) * hl;
        b = b + (255 - b) * hl;
        // 아랫부분 살짝 그늘
        const sh = Math.max(0, (y / H) - 0.72) * 0.5;
        r *= (1 - sh); gg *= (1 - sh); b *= (1 - sh);
        d[i*4] = Math.max(0, Math.min(255, r));
        d[i*4+1] = Math.max(0, Math.min(255, gg));
        d[i*4+2] = Math.max(0, Math.min(255, b));
        d[i*4+3] = Math.round(m * 255);
      } else if(rm > 0.015){
        d[i*4] = rimR; d[i*4+1] = rimG; d[i*4+2] = rimB;
        d[i*4+3] = Math.round(Math.min(1, rm) * 235);
      } else {
        d[i*4+3] = 0;
      }
    }
    g.putImageData(img, 0, 0);

    // 실크 광택 오버레이 (그려진 부분에만)
    g.save();
    g.globalCompositeOperation = 'source-atop';
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, 'rgba(255,255,255,.28)');
    lg.addColorStop(0.35, 'rgba(255,255,255,0)');
    lg.addColorStop(0.75, 'rgba(255,255,255,.08)');
    lg.addColorStop(1, 'rgba(90,50,120,.10)');
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
    // 반짝이 별
    const cols = ['#ffffff', '#fff3a8', '#ffe1f0'];
    const spots = [[130,330],[190,430],[300,300],[430,390],[470,540],[160,590],[300,560],[440,690],[230,720],[360,740],[100,480],[500,440],[300,420],[390,330]];
    spots.forEach(([sx, sy], i) => {
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = 0.85;
      PH.star4(g, sx + (i % 3) * 7, sy - (i % 2) * 9, 7 + (i % 4) * 2.5, 1);
    });
    g.restore();
    return c;
  }

  /* ---------- 무대에 입히기 ---------- */
  function showOnStage(processedCanvas){
    if(!wornCanvas || !wornCtx) return;
    wornCtx.clearRect(0, 0, 600, 800);
    wornCtx.drawImage(processedCanvas, 0, 0, processedCanvas.width, processedCanvas.height, 0, 0, 600, 800);
    wornCanvas.classList.add('show');
  }
  function hideWorn(){
    if(wornCanvas) wornCanvas.classList.remove('show');
    lastMagicDataUrl = null;
  }
  function setBubble(text, pop){
    if(!bubbleEl) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.remove('pop');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('pop');
  }

  function doMagic(){
    if(magicBusy) return;
    if(!board || !board.hasContent()){
      setBubble('먼저 드레스에 예쁘게 색칠해 주세요! 🖍️');
      PH.sfx.popSoft();
      return;
    }
    magicBusy = true;
    const charName = PH.chars[PH.state.char].name;
    setBubble('마법을 걸고 있어요… ✨');
    PH.sfx.sparkle();
    const srect = stage.getBoundingClientRect();
    PH.spawnSparks(sparksEl, srect.left + srect.width / 2, srect.top + srect.height * 0.45, 14, ['✨','💫','⭐','🌟','🪄'], Math.min(srect.width, srect.height) * 0.45);
    PH.sfx.swoosh();

    setTimeout(() => {
      let processed = null;
      try{ processed = magicProcess(drawCanvas); }catch(err){ console.error(err); }
      if(!processed){
        setBubble('음… 조금 더 그려 볼까요? 🖍️');
        magicBusy = false;
        return;
      }
      showOnStage(processed);
      lastMagicDataUrl = processed.toDataURL('image/png');
      PH.sfx.sparkle();
      PH.sfx.bell(1046.5, .22, .9);
      PH.spawnSparks(sparksEl, srect.left + srect.width / 2, srect.top + srect.height * 0.45, 12, ['✨','💖','⭐','🪄'], Math.min(srect.width, srect.height) * 0.5);
      charBox.classList.remove('dancing');
      void charBox.offsetWidth;
      charBox.classList.add('dancing');
      setTimeout(() => charBox.classList.remove('dancing'), 1500);
      setBubble(`우와! ${charName}에게 세상에 하나뿐인 드레스가 완성됐어요! ✨`);
      magicBusy = false;
    }, 520);
  }

  /* ---------- 옷장 ---------- */
  function getWardrobe(){
    const w = PH.store.get('wardrobe', []);
    return Array.isArray(w) ? w : [];
  }
  function setWardrobe(list){
    const ok = PH.store.set('wardrobe', list);
    updateWardrobeCount();
    return ok;
  }
  function updateWardrobeCount(){
    const el = $('wardrobe-count');
    if(el) el.textContent = String(getWardrobe().length);
  }
  function renderWardrobe(){
    const listEl = $('wardrobe-list');
    if(!listEl) return;
    const items = getWardrobe();
    if(!items.length){
      listEl.innerHTML = '<div class="drawer-empty">아직 옷장이 비어 있어요 👗<br>마법으로 바꾼 드레스를 「옷장에 저장」해 보세요!</div>';
      return;
    }
    listEl.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'dress-card';
      card.innerHTML = `
        <img src="${item.dataUrl}" alt="옷장에 저장한 드레스" draggable="false">
        <div class="dcard-row">
          <span class="dcard-title">👗 내 드레스</span>
          <button class="dcard-del" type="button" aria-label="삭제">🗑️</button>
        </div>
        <div class="dcard-date">${item.created || ''}</div>`;
      const img = card.querySelector('img');
      PH.tap(img, () => wearFromWardrobe(item));
      PH.tap(card.querySelector('.dcard-del'), (ev) => {
        ev.stopPropagation();
        deleteWardrobeItem(item.id);
      });
      listEl.appendChild(card);
    });
  }
  function wearFromWardrobe(item){
    const img = new Image();
    img.onload = function(){
      const g = wornCanvas.getContext('2d');
      g.clearRect(0, 0, 600, 800);
      g.drawImage(img, 0, 0, 600, 800);
      wornCanvas.classList.add('show');
      lastMagicDataUrl = item.dataUrl;
      PH.sfx.sparkle();
      setBubble('옷장에서 꺼낸 드레스를 입었어요! 👗✨');
      const drawer = $('wardrobe-drawer');
      if(drawer) drawer.hidden = true;
      PH.toast('옷장의 드레스를 꺼내 입었어요 👗');
    };
    img.onerror = function(){ PH.toast('드레스를 불러오지 못했어요'); };
    img.src = item.dataUrl;
  }
  function deleteWardrobeItem(id){
    const items = getWardrobe().filter(it => it.id !== id);
    setWardrobe(items);
    renderWardrobe();
    PH.sfx.popSoft();
    PH.toast('옷장에서 드레스를 뺐어요');
  }
  function saveToWardrobe(){
    let dataUrl = lastMagicDataUrl;
    if(!dataUrl){
      if(!board || !board.hasContent()){ PH.toast('먼저 드레스를 그려 주세요 ✏️'); setBubble('먼저 드레스를 그려 주세요 🖍️'); return; }
      const raw = board.composite(null);
      dataUrl = raw.toDataURL('image/png');
    }
    const items = getWardrobe();
    items.unshift({ id: PH.uid(), dataUrl, created: PH.todayStr() });
    while(items.length > 12) items.pop();
    const ok = setWardrobe(items);
    renderWardrobe();
    if(ok){
      PH.sfx.plink();
      PH.toast('옷장에 저장했어요! 👗');
      setBubble('옷장에 차곡차곡! 언제든 꺼내 입어 볼 수 있어요 👗');
    } else {
      PH.toast('옷장 저장 공간이 부족해요 😢');
    }
  }

  /* ---------- 🪣 페인트 붓기 (진짜 물붓 플러드필) ----------
     아이가 직접 그린 닫힌 선(소매·주머니·하트·깃 등) 안쪽을 경계로 삼아
     그 안의 빈 픽셀을 모두 채워요. 선이 없어 캔버스 밖으로 새면,
     점선 드레스 윤곽 안쪽만 채우는 예전 방식으로 부드럽게 이어져요. */
  let fillMask = null;
  function getFillMask(Wc, Hc){
    if(fillMask && fillMask.width === Wc && fillMask.height === Hc) return fillMask;
    const mc = document.createElement('canvas'); mc.width = Wc; mc.height = Hc;
    const mg = mc.getContext('2d');
    mg.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    dressPath(mg);
    mg.fillStyle = '#000';
    mg.fill();
    fillMask = mc;
    return mc;
  }
  function floodFillAt(lx, ly){
    if(!drawCanvas) return false;
    const ctx = drawCanvas.getContext('2d');
    const Wc = drawCanvas.width, Hc = drawCanvas.height;
    const px = Math.round(lx * SCALE), py = Math.round(ly * SCALE);
    if(px < 0 || py < 0 || px >= Wc || py >= Hc) return false;
    const dd = ctx.getImageData(0, 0, Wc, Hc).data;   // 지금까지 그린 캔버스
    const EMPTY = 24;                                 // 이보다 투명하면 '빈 곳'
    const isEmpty = (x, y) => x >= 0 && y >= 0 && x < Wc && y < Hc && dd[(y * Wc + x) * 4 + 3] < EMPTY;
    const stack = new Int32Array(Wc * Hc);

    // 누른 자리에서 가장 가까운 빈 픽셀 찾기 (그린 선 위를 눌렀을 때도 잘 채워지게)
    function nearestEmpty(px0, py0, insideMaskOnly){
      const md = insideMaskOnly ? getFillMask(Wc, Hc).getContext('2d').getImageData(0, 0, Wc, Hc).data : null;
      const ok = (x, y) => isEmpty(x, y) && (!md || md[(y * Wc + x) * 4 + 3] > 128);
      if(ok(px0, py0)) return [px0, py0];
      const maxR = Math.round((insideMaskOnly ? 90 : 60) * SCALE), step = 3;
      for(let r = step; r <= maxR; r += step){
        const n = Math.max(10, Math.round(r * 0.85));
        for(let a = 0; a < n; a++){
          const ang = (a / n) * Math.PI * 2;
          const x = Math.round(px0 + Math.cos(ang) * r), y = Math.round(py0 + Math.sin(ang) * r);
          if(x >= 0 && y >= 0 && x < Wc && y < Hc && ok(x, y)) return [x, y];
        }
      }
      return null;
    }

    // 시작점에서 연결된 빈 픽셀을 채워요. (maskData 가 있으면 그 안쪽만)
    // → { visited, count, leaked }  leaked = 캔버스 가장자리까지 샜다
    function flood(sx, sy, maskData){
      const visited = new Uint8Array(Wc * Hc);
      let sp = 0, count = 0, leaked = false;
      const start = sy * Wc + sx;
      visited[start] = 1; stack[sp++] = start;
      const ok = (n) => !visited[n] && dd[n * 4 + 3] < EMPTY && (!maskData || maskData[n * 4 + 3] > 128);
      while(sp > 0){
        const idx = stack[--sp];
        const x = idx % Wc, y = (idx / Wc) | 0;
        count++;
        if(!maskData && (x === 0 || y === 0 || x === Wc - 1 || y === Hc - 1)){ leaked = true; break; }
        if(x > 0){ const n = idx - 1; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
        if(x < Wc - 1){ const n = idx + 1; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
        if(y > 0){ const n = idx - Wc; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
        if(y < Hc - 1){ const n = idx + Wc; if(ok(n)){ visited[n] = 1; stack[sp++] = n; } }
      }
      return { visited: leaked ? null : visited, count, leaked };
    }

    let filled = null;
    // ① 먼저 진짜 물붓: 아이가 그린 선을 벽으로 삼아 닫힌 영역을 채워요
    const s1 = nearestEmpty(px, py, false);
    if(s1){
      const r1 = flood(s1[0], s1[1], null);
      if(!r1.leaked && r1.count >= 20) filled = r1.visited;
    }
    // ② 선이 아직 없거나 열려 있어 캔버스 밖으로 샌 경우 → 점선 드레스 윤곽 안쪽을 채워요
    if(!filled){
      const s2 = nearestEmpty(px, py, true);
      if(s2){
        const md = getFillMask(Wc, Hc).getContext('2d').getImageData(0, 0, Wc, Hc).data;
        const r2 = flood(s2[0], s2[1], md);
        if(r2.count >= 30) filled = r2.visited;
      }
    }
    if(!filled) return false;

    const rgb = PH.hexToRgb(color);
    const out = new ImageData(Wc, Hc);
    const od = out.data;
    for(let i = 0; i < Wc * Hc; i++){
      if(!filled[i]) continue;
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
    board.addLayer(layer, DW, DH);
    return true;
  }

  /* ---------- 캔버스 그리기 이벤트 ---------- */
  function getCanvasPoint(e){
    const r = drawCanvas.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) return { x: DW / 2, y: DH / 2 };
    const x = (e.clientX - r.left) * (DW / r.width);
    const y = (e.clientY - r.top) * (DH / r.height);
    return { x: Math.max(0.5, Math.min(DW - 0.5, x)), y: Math.max(0.5, Math.min(DH - 0.5, y)) };
  }
  const logicalPos = getCanvasPoint;
  function currentBrush(){
    const b = BRUSHES[brushKey];
    return { type: b.type, size: b.size, color };
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    const p = logicalPos(e);
    if(stampKind){
      board.stamp(stampKind, p.x, p.y, color, STAMPS[stampKind].size);
      PH.sfx.plink();
      hideWorn();
      setBubble('스탬프를 톡 찍었어요! 또 찍어도 좋아요 🎀');
      return;
    }
    if(brushKey === 'fill'){
      if(wornCanvas && wornCanvas.classList.contains('show')) hideWorn();
      const ok = floodFillAt(p.x, p.y);
      if(ok){
        PH.sfx.bubble(); PH.sfx.plink();
        setBubble('페인트가 보들보들! 그린 선 안쪽도 톡 눌러 칠해 보아요 🪣');
      } else {
        PH.sfx.popSoft();
        PH.toast('빈 곳이나 그린 선 안쪽을 톡 눌러 주세요 🪣');
      }
      return;
    }
    if(!board.hasContent()) hideWorn();
    else if(wornCanvas.classList.contains('show')) hideWorn();
    drawing = true; drawPointer = e.pointerId;
    try{ drawCanvas.setPointerCapture(e.pointerId); }catch(err){}
    board.begin(p.x, p.y, currentBrush());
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
  }

  /* ---------- UI ---------- */
  function updateBrushUI(){
    document.querySelectorAll('#dress-brushes [data-brush]').forEach(b => {
      b.classList.toggle('on', !stampKind && b.getAttribute('data-brush') === brushKey);
    });
    document.querySelectorAll('#dress-stamps [data-stamp]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-stamp') === stampKind);
    });
  }
  function buildPalette(){
    const pal = $('dress-palette');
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
        if(BRUSHES[brushKey].type === 'eraser' && !stampKind){ brushKey = 'med'; updateBrushUI(); }
        PH.sfx.tick();
      });
      pal.appendChild(b);
    });
  }
  function bindUI(){
    document.querySelectorAll('#dress-brushes [data-brush]').forEach(b => {
      PH.tap(b, () => {
        brushKey = b.getAttribute('data-brush');
        stampKind = null;
        updateBrushUI();
        PH.sfx.tick();
      });
    });
    document.querySelectorAll('#dress-stamps [data-stamp]').forEach(b => {
      PH.tap(b, () => {
        const k = b.getAttribute('data-stamp');
        stampKind = (stampKind === k) ? null : k;
        updateBrushUI();
        PH.sfx.plink();
      });
    });
    PH.tap($('dress-undo'), () => {
      if(board.undo()){ PH.sfx.popSoft(); hideWorn(); }
      else PH.toast('되돌릴 것이 없어요');
    });
    PH.tap($('dress-clear'), () => {
      if(board.clear()){ PH.sfx.swoosh(); hideWorn(); setBubble('새 도화지! 다시 예쁘게 그려 보아요 🖍️'); }
    });
    PH.tap($('dress-magic'), doMagic);
    PH.tap($('dress-save'), saveToWardrobe);
    PH.tap($('dress-wardrobe-btn'), () => {
      renderWardrobe();
      const d = $('wardrobe-drawer');
      if(d) d.hidden = false;
      PH.sfx.popSoft();
    });
    PH.tap($('wardrobe-close'), () => { $('wardrobe-drawer').hidden = true; });
    const drawer = $('wardrobe-drawer');
    if(drawer){
      drawer.addEventListener('pointerdown', e => { if(e.target === drawer) drawer.hidden = true; });
    }
  }

  function bindCanvas(){
    if(!drawCanvas) return;
    drawCanvas.addEventListener('pointerdown', onDown);
    drawCanvas.addEventListener('pointermove', onMove);
    drawCanvas.addEventListener('pointerup', onUp);
    drawCanvas.addEventListener('pointercancel', onUp);
    drawCanvas.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    drawCanvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  document.addEventListener('DOMContentLoaded', function(){
    wrap = $('dress-wrap');
    bgCanvas = $('dress-bg');
    drawCanvas = $('dress-draw');
    stage = $('dress-stage');
    charBox = $('stage-char');
    wornCanvas = $('dress-worn');
    sparksEl = $('dress-sparks');
    bubbleEl = $('dress-bubble');
    if(!wrap || !drawCanvas) return;

    bgCanvas.width = Math.round(DW * SCALE);
    bgCanvas.height = Math.round(DH * SCALE);
    drawBg();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(drawBg).catch(()=>{});

    board = new PH.DrawBoard(drawCanvas, DW, DH, SCALE);
    wornCtx = wornCanvas.getContext('2d');
    wornCanvas.width = 600; wornCanvas.height = 800;

    buildPalette();
    updateBrushUI();
    bindCanvas();
    bindUI();
    updateWardrobeCount();
    renderWardrobe();

    if(window.ResizeObserver){
      const ro = new ResizeObserver(() => { if(PH.current === 'dress') layout(); });
      ro.observe(wrap.parentElement);
      ro.observe(stage);
      if(wrap.parentElement.parentElement) ro.observe(wrap.parentElement.parentElement);
    }
    window.addEventListener('resize', () => { if(PH.current === 'dress') layout(); });
    window.addEventListener('orientationchange', () => { if(PH.current === 'dress') setTimeout(layout, 120); });

    PH.onChar(id => {
      if(PH.current === 'dress' && !magicBusy){
        // 캐릭터를 바꿔도 입고 있던 드레스는 그대로
      }
      setBubble(`지금은 ${PH.chars[id].name} 차례! 드레스를 그려 마법을 걸어 보세요 ✨`);
    });
  });

  PH.rooms.dress = {
    onEnter(){
      relayout();
      drawBg();
      charBox && charBox.classList.add('idle');
    }
  };

  PH.dress = {
    get board(){ return board; },
    get magicDataUrl(){ return lastMagicDataUrl; },
    doMagic,
    layout
  };
})();
