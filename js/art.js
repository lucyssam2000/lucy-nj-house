/* =========================================================
   🎨 미술방 — 자유 그리기 · 그림첩 · PNG 저장
   (v7.1: 제시어 뽑기·오답 맞히기 삭제 — 그림판과 도구만 깔끔하게)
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
    eraser: { type:'eraser', size:24 },
    fill:   { type:'fill',   size:0 }
  };

  let wrap, bgCanvas, drawCanvas, work, topline;
  let board = null;
  let color = '#5b8def';
  let brushKey = 'med';
  let drawing = false, drawPointer = null;
  let viewingId = null;

  function $(id){ return document.getElementById(id); }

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
    g.fillText('🏡 루시의 뉴저지 하얀 집', w - 30, h - 26);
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
    const topH = topline ? topline.offsetHeight : 0;
    // 모바일: 한 화면에 캔버스+도구가 다 들어오게 — 남은 높이를 먼저 재서 정사각형을 꽉 채워요
    if(window.innerWidth <= 980){
      const panel = document.querySelector('.art-panel');
      const bodyEl = work.parentElement;                     // .art-body
      const panelH = panel ? panel.getBoundingClientRect().height : 0;
      const bodyH = bodyEl ? bodyEl.clientHeight : window.innerHeight;
      const availH = Math.max(180, bodyH - panelH - topH - 22);
      const availW = Math.max(200, (bodyEl ? bodyEl.clientWidth : window.innerWidth) - 12);
      const side = Math.floor(Math.max(180, Math.min(availW, availH, 460)));
      wrap.style.width = side + 'px';
      wrap.style.height = side + 'px';
      return;
    }
    const rect = work.getBoundingClientRect();
    if(rect.width < 20 || rect.height < 20) return;
    const availW = rect.width - 4;
    const availH = rect.height - topH - 16;
    let side = Math.min(availW, availH);
    side = Math.max(170, Math.min(side, 780));
    wrap.style.width = Math.floor(side) + 'px';
    wrap.style.height = Math.floor(side) + 'px';
  }

  /* ---------- 그림첩 ---------- */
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
      listEl.innerHTML = '<div class="drawer-empty">아직 그림첩이 비어 있어요 🎨<br>그림을 그린 뒤 「📚 그림첩에 저장」을 눌러 보세요!</div>';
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

  function makeComposite(){ return board.composite(artBg); }
  function saveToGallery(){
    if(!board.hasContent()){ PH.toast('먼저 그림을 그려 주세요 ✏️'); return; }
    const dataUrl = makeComposite().toDataURL('image/png');
    const items = getGallery();
    items.unshift({
      id: PH.uid(),
      dataUrl,
      title: '🖍️ 자유 그림',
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
    a.download = `루시의_뉴저지_하얀_집_그림_${PH.fileStamp()}.png`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 500);
    PH.sfx.plink();
    PH.toast('PNG 그림 파일로 저장했어요! 💾');
  }
  function hangCurrent(){ PH.toast('그림은 📚 그림첩에 저장할 수 있어요!'); }

  /* ---------- 캔버스 이벤트 ---------- */
  // 손가락 위치 → 그림 좌표. 캔버스가 화면에서 어떤 크기·배율로 보여도
  // 실제로 그려진 사각형(rect)을 매번 새로 재서 1:1로 맞춰요 (선이 손가락 밑에서 벗어나거나 잘리지 않게)
  function getCanvasPoint(e){
    const r = drawCanvas.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) return { x: AW / 2, y: AH / 2 };
    const scaleX = AW / r.width, scaleY = AH / r.height;
    const x = (e.clientX - r.left) * scaleX;
    const y = (e.clientY - r.top) * scaleY;
    return {
      x: Math.max(0.5, Math.min(AW - 0.5, x)),
      y: Math.max(0.5, Math.min(AH - 0.5, y))
    };
  }
  function eventPoints(e){
    if(e.getCoalescedEvents){
      try{
        const list = e.getCoalescedEvents();
        if(list && list.length) return list.map(getCanvasPoint);
      }catch(err){}
    }
    return [getCanvasPoint(e)];
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    PH.sound.ensure();
    const p = getCanvasPoint(e);
    // 🪣 페인트 붓기 — 드레스방과 똑같은 플러드필로 그린 선 안쪽을 한 번에 칠해요 (되돌리기 스냅샷 포함)
    if(brushKey === 'fill'){
      const layer = PH.floodFillLayer(drawCanvas, p.x, p.y, color, { scale: SCALE, minCount: 20 });
      if(layer){
        board.addLayer(layer, AW, AH);
        PH.sfx.bubble(); PH.sfx.plink();
      } else {
        PH.sfx.popSoft();
        PH.toast('빈 곳이나 그린 선 안쪽을 톡 눌러 주세요 🪣');
      }
      return;
    }
    drawing = true; drawPointer = e.pointerId;
    try{ drawCanvas.setPointerCapture(e.pointerId); }catch(err){}
    const b = BRUSHES[brushKey];
    board.begin(p.x, p.y, { type: b.type, size: b.size, color });
    PH.sfx.tick();
  }
  function onMove(e){
    if(!drawing || e.pointerId !== drawPointer) return;
    e.preventDefault();
    const pts = eventPoints(e);
    pts.forEach(p => board.move(p.x, p.y));
  }
  function onUp(e){
    if(!drawing || e.pointerId !== drawPointer) return;
    drawing = false; drawPointer = null;
    board.end();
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
  function syncTabs(){
    const free = $('art-free');
    const openDa = !!(window.DRAWALONG && window.DRAWALONG.open);
    if(free) free.classList.toggle('on', !openDa);
  }
  function setFreeDraw(fromUser){
    if(window.DRAWALONG && window.DRAWALONG.open) window.DRAWALONG.close();
    syncTabs();
    if(fromUser){ PH.sfx.tick(); PH.toast('자유롭게 그리고 싶은 걸 그려 보아요 🖌️'); }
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
        PH.toast('그림판을 모두 지웠어요 🧹');
      } else {
        PH.toast('지울 그림이 없어요');
      }
    });
    const freeBtn = $('art-free');
    if(freeBtn) PH.tap(freeBtn, () => setFreeDraw(true));
    PH.tap($('art-save-gallery'), saveToGallery);
    PH.tap($('art-save-png'), savePng);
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
      syncTabs();
      requestAnimationFrame(() => { layout(); drawBg(); });
    }
  };

  PH.art = {
    get board(){ return board; },
    saveToGallery, savePng, hangCurrent, setFreeDraw, layout, syncTabs
  };
})();
