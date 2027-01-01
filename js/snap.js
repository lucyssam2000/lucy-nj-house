/* =========================================================
   📸 거실 스냅사진관 — snap.js
   포근한 뉴저지 수채화 거실 배경 4종(소파·책장·화분 창가·벽난로)
   + 브라우저 안에서만 도는 AI 인물 자동 누끼(@mediapipe/tasks-vision
     ImageSegmenter · selfie_segmenter · 서버 전송 0건!)
   + 🤍 흰 스티커 테두리 + 루시·루이·루미·카메라·사진 올리기
   + 필름 필터 3종 · NEW JERSEY {해마다 자동} 스탬프 · PNG 저장 · 인쇄
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const W = 900, H = 1125;
  // 📅 스탐프 연도는 해마다 자동 — 2027년이면 NEW JERSEY 2027
  const YEAR = new Date().getFullYear();
  const STAMP_TEXT = `NEW JERSEY ${YEAR}`;
  const STORE_KEY = 'playhouse.snapShot.v1';
  const AVATARS = {
    lucy: 'assets/char-lucy.webp',
    rui:  'assets/char-rui.webp?v=7.3',
    lumi: 'assets/char-lumi.webp?v=7.3'
  };
  const BGS = {
    sofa:      { src: 'assets/bg-living-sofa.webp',      name: '포근한 소파',   pos: 0.50 },
    bookshelf: { src: 'assets/bg-living-bookshelf.webp', name: '가득한 책장',   pos: 0.48 },
    window:    { src: 'assets/bg-living-window.webp',    name: '화분 창가',     pos: 0.46 },
    fireplace: { src: 'assets/bg-living-fireplace.webp', name: '따뜻한 벽난로', pos: 0.52 }
  };
  const FILTERS = {
    morning: { name: '햇살', css: 'saturate(1.06) brightness(1.05) contrast(.97) sepia(.10) hue-rotate(-4deg)' },
    sunset:  { name: '노을', css: 'saturate(1.22) contrast(1.04) brightness(1.02) sepia(.22) hue-rotate(-12deg)' },
    bw:      { name: '빈티지 흑백', css: 'grayscale(1) contrast(1.08) brightness(1.03) sepia(.15)' }
  };

  const S = {
    src: 'lucy', bg: 'sofa', filter: 'morning', bokeh: 40, stamp: true,
    shotTaken: false, shooting: false, frozen: false,
    cutout: true, sticker: true
  };
  let canvas, ctx, bdCanvas, bdCtx, video, flashEl, countEl, markEl, saveBtn, printBtn, shootBtn, stageEl, cardEl;
  let active = false, rafId = 0, dirty = true, bdDirty = true;
  let camStream = null, uploadImg = null, uploadUrl = null;
  let avatarImgs = {};
  let bdImg = null, bdImgKey = '';
  let subjectCanvas = null, sctx = null;
  let photoCanvas = null, pctx = null;
  let countdownIv = null;

  function $(id){ return document.getElementById(id); }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function toast(t, ms){ PH.toast(t, ms); }
  function loadImg(src){
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('image load failed: ' + src));
      im.src = src;
    });
  }
  function downloadCanvas(cv, name){
    try{
      const a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 500);
    }catch(e){ console.warn(e); }
  }
  function drawWatermark(c){
    c.save();
    c.font = '700 20px Pretendard, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = 'right'; c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(90,70,50,.45)';
    c.fillText('© 2026 루시쌤 (@lucy_ssam_2000)', W - 16, H - 12);
    c.restore();
  }

  function seeded(seed){ let s = seed; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const rnd = seeded(1234);
  const BOKEH = Array.from({ length: 20 }, () => ({
    x: rnd() * W, y: rnd() * H * 0.85, r: 26 + rnd() * 58,
    a: 0.10 + rnd() * 0.16, warm: rnd() > 0.35
  }));

  function drawCover(c, img, dx, dy, dw, dh, focusY){
    const iw = img.videoWidth || img.naturalWidth || img.width;
    const ih = img.videoHeight || img.naturalHeight || img.height;
    if(!iw || !ih) return;
    const s = Math.max(dw / iw, dh / ih);
    const sw = Math.min(iw, dw / s), sh = Math.min(ih, dh / s);
    const sx = (iw - sw) / 2;
    const fy = focusY == null ? 0.5 : focusY;
    const sy = (ih - sh) * fy;
    c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  function archPath(c, cx, w, topY, bottomY){
    const r = w / 2;
    c.beginPath();
    c.moveTo(cx - r, bottomY);
    c.lineTo(cx - r, topY + r);
    c.arc(cx, topY + r, r, Math.PI, 0);
    c.lineTo(cx + r, bottomY);
    c.closePath();
  }
  function rr(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* =========================================================
     AI 인물 자동 누끼 (@mediapipe/tasks-vision · 브라우저 안에서만!)
     ========================================================= */
  const AI_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const AI_MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';
  const AI = { state: 'idle', segmenter: null, promise: null, error: '' };

  function loadAI(){
    if(AI.promise) return AI.promise;
    AI.state = 'loading'; syncAiUI();
    AI.promise = (async () => {
      try{
        const mod = await import(AI_CDN + '/vision_bundle.mjs');
        const vision = await mod.FilesetResolver.forVisionTasks(AI_CDN + '/wasm');
        let seg = null, lastErr = null;
        for(const delegate of ['GPU', 'CPU']){
          try{
            seg = await mod.ImageSegmenter.createFromOptions(vision, {
              baseOptions: { modelAssetPath: AI_MODEL, delegate: delegate },
              runningMode: 'IMAGE',
              outputCategoryMask: false,
              outputConfidenceMasks: true
            });
            break;
          }catch(e){ lastErr = e; }
        }
        if(!seg) throw (lastErr || new Error('segmenter create failed'));
        AI.segmenter = seg;
        AI.state = 'ready';
        syncAiUI();
        try{ onAiStateChanged(); }catch(e){}
        return seg;
      }catch(e){
        console.warn('AI cutout unavailable', e);
        AI.state = 'failed';
        AI.error = String((e && e.message) || e);
        syncAiUI();
        try{ onAiStateChanged(); }catch(err){}
        throw e;
      }
    })();
    return AI.promise;
  }
  function resetAI(){
    AI.promise = null; AI.state = 'idle'; AI.error = '';
  }
  function ensureAI(){
    if(!S.cutout) return;
    if(AI.state === 'idle') loadAI().catch(() => {});
  }
  async function segmentCanvas(workCanvas){
    const seg = AI.segmenter;
    if(!seg) return null;
    try{
      const res = await seg.segment(workCanvas);
      const mask = res && res.confidenceMasks && res.confidenceMasks[0];
      if(!mask){ try{ res && res.close && res.close(); }catch(e){} return null; }
      const mw = mask.width, mh = mask.height;
      const raw = mask.getAsFloat32Array();
      const data = new Float32Array(raw.length);
      data.set(raw);
      try{ res.close && res.close(); }catch(e){}
      return { data: data, w: mw, h: mh };
    }catch(e){
      console.warn('segment failed', e);
      return null;
    }
  }
  let workCanvas = null, workCtx = null;
  function ensureWork(w, h){
    if(!workCanvas) workCanvas = document.createElement('canvas');
    if(workCanvas.width !== w || workCanvas.height !== h){ workCanvas.width = w; workCanvas.height = h; }
    workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    return workCtx;
  }
  let cutData = null, cutSrc = null;
  let stickerCanvas = null, stCtx = null, silCanvas = null, silCtx = null;
  let stickerValid = false;
  let segBusy = false, lastSegAt = 0, cutNoticeShown = false;

  function ensureSnapLayers(){
    if(!stickerCanvas){
      stickerCanvas = document.createElement('canvas'); stickerCanvas.width = W; stickerCanvas.height = H;
      stCtx = stickerCanvas.getContext('2d');
    }
    if(!silCanvas){
      silCanvas = document.createElement('canvas'); silCanvas.width = W; silCanvas.height = H;
      silCtx = silCanvas.getContext('2d');
    }
  }
  function cutRect(cut){
    const maxH = H * 0.82, maxW = W * 0.80;
    const s = Math.min(maxH / cut.height, maxW / cut.width);
    const dw = cut.width * s, dh = cut.height * s;
    return { dx: (W - dw) / 2, dy: H * 0.985 - dh, dw: dw, dh: dh };
  }
  function rebuildSticker(){
    if(!cutData){ stickerValid = false; return; }
    ensureSnapLayers();
    stCtx.setTransform(1, 0, 0, 1, 0, 0);
    stCtx.clearRect(0, 0, W, H);
    const r = cutRect(cutData);
    stCtx.drawImage(cutData.canvas, r.dx, r.dy, r.dw, r.dh);
    if(S.sticker){
      silCtx.setTransform(1, 0, 0, 1, 0, 0);
      silCtx.clearRect(0, 0, W, H);
      silCtx.drawImage(stickerCanvas, 0, 0);
      silCtx.globalCompositeOperation = 'source-in';
      silCtx.fillStyle = '#fffdf8';
      silCtx.fillRect(0, 0, W, H);
      silCtx.globalCompositeOperation = 'source-over';
      const R = 15, N = 14;
      for(let i = 0; i < N; i++){
        const a = i / N * Math.PI * 2;
        stCtx.drawImage(silCanvas, Math.cos(a) * R, Math.sin(a) * R);
      }
      stCtx.drawImage(silCanvas, 0, 0);
      stCtx.drawImage(cutData.canvas, r.dx, r.dy, r.dw, r.dh);
    }
    stickerValid = true;
  }
  function maskToAlpha(m, w, h){
    const out = new Uint8ClampedArray(w * h);
    const d = m.data, mw = m.w, mh = m.h;
    const sx = mw / w, sy = mh / h;
    for(let y = 0; y < h; y++){
      const my = Math.min(mh - 1, Math.floor(y * sy));
      for(let x = 0; x < w; x++){
        const mx = Math.min(mw - 1, Math.floor(x * sx));
        let v = d[my * mw + mx];
        let a = (v - 0.30) / 0.32;
        a = a < 0 ? 0 : (a > 1 ? 1 : a);
        out[y * w + x] = Math.round((a * a * (3 - 2 * a)) * 255);
      }
    }
    return out;
  }
  async function makeCut(source, srcW, srcH, mirrored, maxDim){
    if(AI.state !== 'ready' || !AI.segmenter) return false;
    if(!srcW || !srcH) return false;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const w = Math.max(32, Math.round(srcW * scale)), h = Math.max(32, Math.round(srcH * scale));
    const wc = ensureWork(w, h);
    wc.setTransform(1, 0, 0, 1, 0, 0);
    wc.clearRect(0, 0, w, h);
    if(mirrored){
      wc.save(); wc.translate(w, 0); wc.scale(-1, 1);
      wc.drawImage(source, 0, 0, w, h);
      wc.restore();
    } else {
      wc.drawImage(source, 0, 0, w, h);
    }
    const m = await segmentCanvas(workCanvas);
    if(!m) return false;
    const alpha = maskToAlpha(m, w, h);
    let minX = w, minY = h, maxX = -1, maxY = -1, cnt = 0;
    for(let y = 0; y < h; y += 2){
      for(let x = 0; x < w; x += 2){
        if(alpha[y * w + x] > 128){
          cnt++;
          if(x < minX) minX = x; if(x > maxX) maxX = x;
          if(y < minY) minY = y; if(y > maxY) maxY = y;
        }
      }
    }
    const frac = (cnt * 4) / (w * h);
    const cornerAll = alpha[2 * w + 2] > 200 && alpha[2 * w + (w - 3)] > 200 && alpha[(h - 3) * w + 2] > 200 && alpha[(h - 3) * w + (w - 3)] > 200;
    if(frac < 0.008 || frac > 0.96 || cornerAll) return false;
    const img = wc.getImageData(0, 0, w, h);
    const d = img.data;
    for(let i = 0, p = 3; i < alpha.length; i++, p += 4){ d[p] = Math.min(d[p], alpha[i]); }
    const pad = Math.max(2, Math.round(Math.max(w, h) * 0.02));
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const crop = document.createElement('canvas'); crop.width = cw; crop.height = ch;
    const cctx = crop.getContext('2d');
    const sub = new ImageData(cw, ch);
    for(let y = 0; y < ch; y++){
      const sx = (minY + y) * w + minX;
      sub.data.set(d.subarray(sx * 4, (sx + cw) * 4), y * cw * 4);
    }
    cctx.putImageData(sub, 0, 0);
    cutData = { canvas: crop, width: cw, height: ch };
    rebuildSticker();
    dirty = true;
    return true;
  }
  async function updateCutFromVideo(maxDim){
    if(S.src !== 'cam' || !video || video.readyState < 2 || !video.videoWidth) return false;
    const ok = await makeCut(video, video.videoWidth, video.videoHeight, true, maxDim || 340);
    if(ok) cutSrc = 'cam';
    return ok;
  }
  async function updateCutFromUpload(maxDim){
    if(S.src !== 'upload' || !uploadImg) return false;
    const ok = await makeCut(uploadImg, uploadImg.width, uploadImg.height, false, maxDim || 520);
    if(ok) cutSrc = 'upload';
    return ok;
  }
  function clearCut(){
    cutData = null; stickerValid = false; cutNoticeShown = false;
    if(stCtx){ stCtx.setTransform(1, 0, 0, 1, 0, 0); stCtx.clearRect(0, 0, W, H); }
    dirty = true;
  }
  function kickCut(){
    if(!S.cutout || AI.state !== 'ready' || segBusy) return;
    if(S.src === 'cam'){
      segBusy = true;
      updateCutFromVideo(340).catch(() => false).then(ok => {
        segBusy = false;
        if(!ok && !cutNoticeShown && S.src === 'cam' && !S.frozen){
          cutNoticeShown = true;
          toast('🙈 사람을 못 찾았어요! 정면을 바라봐 주세요 😊');
        }
      });
    } else if(S.src === 'upload' && uploadImg){
      segBusy = true;
      updateCutFromUpload(520).catch(() => false).then(ok => {
        segBusy = false;
        if(!ok && !cutNoticeShown && S.src === 'upload'){
          cutNoticeShown = true;
          toast('🙈 사진에서 사람을 못 찾았어요! 창가 아치로 찍어서 찍어요 🖼️');
        }
      });
    }
  }
  function ensureCutForCurrent(){
    if(!S.cutout || AI.state === 'failed') return;
    ensureAI();
    if(AI.state === 'ready'){ kickCut(); return; }
    if(AI.promise) AI.promise.then(() => kickCut()).catch(() => {});
  }
  function liveSegmentTick(now){
    if(!active || S.frozen || segBusy) return;
    if(!S.cutout || AI.state !== 'ready') return;
    if(S.src !== 'cam') return;
    if(!(video && video.readyState >= 2 && video.videoWidth)) return;
    if(now - lastSegAt < 230) return;
    lastSegAt = now;
    segBusy = true;
    updateCutFromVideo(340).catch(() => {}).then(() => { segBusy = false; });
  }
  function syncAiUI(){
    const cutBtn = $('snap-cutout');
    const note = $('snap-ai-note');
    if(cutBtn){
      cutBtn.classList.toggle('on', S.cutout && AI.state !== 'failed');
      cutBtn.classList.toggle('pending', AI.state === 'loading');
      cutBtn.setAttribute('aria-pressed', String(S.cutout));
      cutBtn.textContent = AI.state === 'failed' ? '✂️ 누끼 불가 · 창가' : (AI.state === 'loading' ? '✂️ 누끼 준비 중…' : '✂️ 자동 누끼');
    }
    const stkBtn = $('snap-sticker');
    if(stkBtn){
      stkBtn.classList.toggle('on', S.sticker);
      stkBtn.setAttribute('aria-pressed', String(S.sticker));
      stkBtn.disabled = !S.cutout || AI.state === 'failed';
    }
    if(note){
      if(AI.state === 'failed') note.textContent = '😢 AI 누끼를 못 불러와 창가 아치로 찍어요';
      else if(AI.state === 'loading') note.textContent = '✂️ AI 자동 누끼 준비 중…';
      else if(AI.state === 'ready') note.textContent = '🔒 사진은 휴대폰 안에서만 처리돼요 · 서버 전송 0건';
      else note.textContent = '🔒 사진은 휴대폰 안에서만 처리돼요';
    }
  }

  /* ---------- 배경(보케 블러) 캔버스 ---------- */
  function renderBackdrop(){
    bdCtx.setTransform(1, 0, 0, 1, 0, 0);
    bdCtx.clearRect(0, 0, W, H);
    bdCtx.fillStyle = '#f4e9d8'; bdCtx.fillRect(0, 0, W, H);
    const img = bdImg;
    if(!img){ bdDirty = false; return; }
    const blurPx = S.bokeh / 100 * 30;
    bdCtx.save();
    bdCtx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
    const m = Math.ceil(blurPx * 1.6) + 14;
    drawCover(bdCtx, img, -m, -m + (BGS[S.bg].pos - 0.5) * 80, W + m * 2, H + m * 2, BGS[S.bg].pos);
    bdCtx.restore();
    if(S.bokeh > 8){
      const k = S.bokeh / 100;
      bdCtx.save();
      for(const b of BOKEH){
        const g = bdCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        const col = b.warm ? '255,236,200' : '255,205,220';
        g.addColorStop(0, 'rgba(' + col + ',' + (b.a * k).toFixed(3) + ')');
        g.addColorStop(0.7, 'rgba(' + col + ',' + (b.a * k * 0.5).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + col + ',0)');
        bdCtx.fillStyle = g;
        bdCtx.beginPath(); bdCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2); bdCtx.fill();
      }
      bdCtx.restore();
    }
    const vg = bdCtx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.78);
    vg.addColorStop(0, 'rgba(255,248,235,0)');
    vg.addColorStop(1, 'rgba(60,40,25,.34)');
    bdCtx.fillStyle = vg; bdCtx.fillRect(0, 0, W, H);
    bdDirty = false;
  }

  /* ---------- 인물 ---------- */
  function drawAvatar(c){
    const img = avatarImgs[S.src];
    if(!img) return;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if(!iw || !ih) return;
    const targetH = H * 0.90;
    const targetW = targetH * iw / ih;
    const bx = W / 2 - targetW / 2 + 6;
    const by = H - targetH + 14;
    c.save();
    const sg = c.createRadialGradient(W / 2, H - 26, 10, W / 2, H - 26, targetW * 0.52);
    sg.addColorStop(0, 'rgba(50,30,15,.34)'); sg.addColorStop(1, 'rgba(50,30,15,0)');
    c.fillStyle = sg;
    c.beginPath(); c.ellipse(W / 2, H - 22, targetW * 0.5, 34, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    c.drawImage(img, bx, by, targetW, targetH);
  }
  function drawArchSubject(c){
    const cx = W / 2, w = W * 0.66, topY = H * 0.10, bottomY = H + 6;
    const r = w / 2;
    c.save();
    c.save();
    archPath(c, cx, w + 16, topY - 8, bottomY); c.fillStyle = 'rgba(40,25,12,.28)'; c.fill();
    c.restore();
    c.save();
    archPath(c, cx, w, topY, bottomY);
    c.clip();
    c.fillStyle = '#efe4d2'; c.fillRect(cx - r, topY, w, bottomY - topY);
    if(S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth){
      c.save();
      c.translate(2 * cx, 0); c.scale(-1, 1);
      drawCover(c, video, cx - r, topY, w, bottomY - topY, 0.42);
      c.restore();
    } else if(S.src === 'upload' && uploadImg){
      drawCover(c, uploadImg, cx - r, topY, w, bottomY - topY, 0.42);
    }
    c.restore();
    c.save();
    archPath(c, cx, w, topY, bottomY);
    c.lineWidth = 18; c.strokeStyle = 'rgba(255,250,240,.96)'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = 'rgba(190,150,105,.55)'; c.stroke();
    c.restore();
  }
  function cutReady(){
    return S.cutout && AI.state === 'ready' && cutData && stickerValid;
  }
  function drawLiveSubject(c){
    if(S.src === 'cam' || S.src === 'upload'){
      if(cutReady()) c.drawImage(stickerCanvas, 0, 0);
      else drawArchSubject(c);
    } else {
      drawAvatar(c);
    }
  }
  function drawStamp(c){
    if(!S.stamp) return;
    c.save();
    c.font = 'italic 700 42px Georgia, "Times New Roman", serif';
    c.textAlign = 'right'; c.textBaseline = 'alphabetic';
    try{ c.letterSpacing = '2px'; }catch(e){}
    const x = W - 44, y = H - 48;
    c.lineWidth = 6; c.strokeStyle = 'rgba(70,30,5,.55)';
    c.strokeText(STAMP_TEXT, x, y);
    c.fillStyle = '#e8963a';
    c.fillText(STAMP_TEXT, x, y);
    c.restore();
  }
  function ensureSubject(){
    if(!subjectCanvas){
      subjectCanvas = document.createElement('canvas');
      subjectCanvas.width = W; subjectCanvas.height = H;
      sctx = subjectCanvas.getContext('2d');
    }
    return subjectCanvas;
  }

  /* ---------- 찍힌 사진(폴라로이드) 렌더링 ---------- */
  function renderPolaroid(c){
    if(!photoCanvas){
      photoCanvas = document.createElement('canvas');
      photoCanvas.width = W; photoCanvas.height = H;
      pctx = photoCanvas.getContext('2d');
    }
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, W, H);
    const canFilter = (typeof pctx.filter === 'string');
    pctx.save();
    if(canFilter) pctx.filter = FILTERS[S.filter].css;
    pctx.drawImage(bdCanvas, 0, 0);
    pctx.drawImage(subjectCanvas, 0, 0);
    pctx.restore();
    if(S.stamp) drawStamp(pctx);

    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fdf6ea'); bg.addColorStop(1, '#f2e5d0');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const fx = 40, fy = 34, fw = W - fx * 2, fh = H - fy - 116;
    c.save();
    c.shadowColor = 'rgba(70,45,20,.32)'; c.shadowBlur = 26; c.shadowOffsetY = 12;
    c.fillStyle = '#fffdf8';
    rr(c, fx - 22, fy - 22, fw + 44, H - 2 * (fy - 22), 26); c.fill();
    c.restore();
    c.save();
    rr(c, fx, fy, fw, fh, 12); c.clip();
    const s = Math.max(fw / W, fh / H);
    const dw = W * s, dh = H * s;
    c.drawImage(photoCanvas, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    c.restore();
    c.strokeStyle = 'rgba(120,90,60,.16)'; c.lineWidth = 3;
    rr(c, fx, fy, fw, fh, 12); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    try{ c.letterSpacing = '2px'; }catch(e){}
    c.fillStyle = '#6b4f3a';
    c.font = '40px Jua, "Apple SD Gothic Neo", sans-serif';
    c.fillText('루시의 거실 스냅', W / 2, H - 62);
    c.fillStyle = '#b07a3a';
    c.font = 'italic 700 27px Georgia, "Times New Roman", serif';
    c.fillText(`New Jersey · ${YEAR}`, W / 2, H - 24);
    try{ c.letterSpacing = '0px'; }catch(e){}
    drawWatermark(c);
    c.restore();
  }

  let lastWmFrozen = null;
  function render(){
    if(!ctx) return;
    if(lastWmFrozen !== !!S.frozen){ lastWmFrozen = !!S.frozen; updateWmHole(); }
    if(bdDirty || !bdImg){ renderBackdrop(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if(S.frozen && subjectCanvas){
      renderPolaroid(ctx);
      canvas.style.filter = 'none';
    } else {
      ctx.drawImage(bdCanvas, 0, 0);
      drawLiveSubject(ctx);
      drawStamp(ctx);
      canvas.style.filter = FILTERS[S.filter].css;
    }
    dirty = false;
  }
  function loop(now){
    if(!active) return;
    let live = false;
    if(!S.frozen && S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth){
      live = true;
      liveSegmentTick(now);
    }
    if(dirty || bdDirty || live) render();
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- 소스 전환 ---------- */
  function stopCam(){
    if(camStream){ camStream.getTracks().forEach(t => { try{ t.stop(); }catch(e){} }); camStream = null; }
    if(video){ try{ video.srcObject = null; }catch(e){} }
  }
  function cancelCountdown(){
    if(countdownIv){ clearInterval(countdownIv); countdownIv = null; }
    if(countEl) countEl.hidden = true;
    if(S.shooting){ S.shooting = false; }
    if(shootBtn) shootBtn.disabled = false;
  }
  function syncSourceChips(){
    document.querySelectorAll('#snap-source .chip').forEach(c => c.classList.toggle('on', c.dataset.src === S.src));
  }
  function setSource(src){
    if(src === 'upload'){
      try{ $('snap-file').click(); }catch(e){}
      return;
    }
    cancelCountdown();
    const wasFrozen = S.frozen;
    if(wasFrozen) clearShot(false);
    if(S.src === 'cam' && src !== 'cam') stopCam();
    if(src === S.src){
      syncSourceChips();
      if(src === 'cam') startCam();
      else { dirty = true; if(wasFrozen) PH.sfx.popSoft(); }
      return;
    }
    S.src = src;
    clearCut();
    syncSourceChips();
    if(src === 'cam'){
      startCam();
    } else {
      dirty = true;
      PH.sfx.popSoft();
    }
  }
  function startCam(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      toast('이 브라우저에서는 카메라를 못 써요. 캐릭터로 찍어 봐요! 👧');
      S.src = 'lucy'; syncSourceChips(); dirty = true;
      return Promise.resolve(false);
    }
    toast('📷 카메라를 켜는 중...');
    if(S.cutout) ensureAI();
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false
    }).then(stream => {
      stopCam();
      camStream = stream;
      video.srcObject = stream;
      video.muted = true;
      return video.play().catch(() => {});
    }).then(() => {
      S.src = 'cam'; syncSourceChips(); dirty = true;
      PH.sfx.popSoft();
      toast('📷 카메라 켜짐! 거실 배경 앞에서 포즈를 잡아 보세요 ✨');
      return true;
    }).catch(err => {
      console.warn('camera failed', err);
      stopCam();
      S.src = 'lucy'; syncSourceChips(); dirty = true;
      toast('카메라를 쓸 수 없어요 😢 캐릭터나 사진으로 찍어 봐요!');
      return false;
    });
  }
  function onFile(e){
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      const uc = document.createElement('canvas');
      uc.width = W; uc.height = H;
      drawCover(uc.getContext('2d'), im, 0, 0, W, H, 0.42);
      uploadImg = uc;
      if(uploadUrl){ try{ URL.revokeObjectURL(uploadUrl); }catch(err){} }
      uploadUrl = url;
      cancelCountdown();
      if(S.frozen) clearShot(false);
      if(S.src === 'cam') stopCam();
      S.src = 'upload';
      clearCut();
      syncSourceChips();
      dirty = true;
      PH.sfx.popSoft();
      toast('🖼️ 사진을 거실 배경 앞에 세웠어요!');
      ensureCutForCurrent();
    };
    im.onerror = () => {
      toast('사진을 열 수 없어요 😢');
      try{ URL.revokeObjectURL(url); }catch(err){}
    };
    im.src = url;
    e.target.value = '';
  }
  function setBg(bg){
    if(!BGS[bg]) return;
    S.bg = bg;
    bdDirty = true; dirty = true;
    watchBg();
    document.querySelectorAll('#snap-bg .chip').forEach(c => c.classList.toggle('on', c.dataset.bg === bg));
    const row = $('snap-bg'), chip = row ? row.querySelector('[data-bg="' + bg + '"]') : null;
    if(row && chip && row.scrollWidth > row.clientWidth + 4){
      const r = row.getBoundingClientRect(), cr = chip.getBoundingClientRect();
      const left = row.scrollLeft + (cr.left - r.left) - (r.width - cr.width) / 2;
      try{ row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' }); }catch(e){ row.scrollLeft = Math.max(0, left); }
    }
    PH.sfx.popSoft();
  }
  function setFilter(f){
    if(!FILTERS[f]) return;
    S.filter = f;
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(c => c.classList.toggle('on', c.dataset.filter === f));
    dirty = true;
    PH.sfx.popSoft();
  }
  function setBokeh(v){
    S.bokeh = clamp(Number(v) || 0, 0, 100);
    const out = $('snap-bokeh-out');
    if(out) out.textContent = String(S.bokeh);
    bdDirty = true; dirty = true;
  }
  function setCutout(on){
    if(AI.state === 'failed'){ resetAI(); }
    S.cutout = !!on;
    if(S.cutout){
      ensureCutForCurrent();
      if(AI.state === 'loading' && AI.promise){
        AI.promise.catch(() => { toast('😢 AI 누끼를 못 불러와서 창가 아치로 찍어요 🖼️', 2400); });
      }
    }
    syncAiUI();
    dirty = true;
    PH.sfx.tick();
  }
  function setSticker(on){
    S.sticker = !!on;
    if(cutData) rebuildSticker();
    syncAiUI();
    dirty = true;
    PH.sfx.tick();
  }
  function onAiStateChanged(){
    if(AI.state === 'failed' && (S.src === 'cam' || S.src === 'upload')){
      toast('😢 AI 누끼를 못 불러와 창가 아치로 찍어요 🖼️', 2600);
    }
    if(AI.state === 'ready' && S.cutout) kickCut();
    dirty = true;
  }

  /* ---------- 촬영 ---------- */
  function beep(f, d, v){ PH.sfx.tone({ f: f, type: 'sine', dur: d || .1, vol: v || .16 }); }
  function setShootLabel(){
    if(!shootBtn) return;
    shootBtn.textContent = S.frozen ? '🔄 다시 찍기' : '📸 찰칵!';
    shootBtn.classList.toggle('retake', S.frozen);
  }
  function clearShot(silent){
    S.frozen = false;
    S.shotTaken = false;
    if(sctx){ sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, W, H); }
    if(saveBtn) saveBtn.disabled = true;
    if(printBtn) printBtn.disabled = true;
    setShootLabel();
    try{ sessionStorage.removeItem(STORE_KEY); }catch(e){}
    dirty = true;
    if(!silent) PH.sfx.tick();
  }
  function shoot(){
    if(S.shooting) return;
    if(S.frozen){
      clearShot(true);
      if(S.src === 'cam'){
        startCam().then(ok => { if(ok) countdown(); });
      } else {
        countdown();
      }
      return;
    }
    countdown();
  }
  function countdown(){
    S.shooting = true;
    if(shootBtn) shootBtn.disabled = true;
    let n = 3;
    if(countEl){ countEl.hidden = false; countEl.textContent = String(n); }
    beep(660, .1, .14);
    clearInterval(countdownIv);
    countdownIv = setInterval(() => {
      n--;
      if(n > 0){
        if(countEl) countEl.textContent = String(n);
        beep(660, .1, .14);
      } else {
        clearInterval(countdownIv); countdownIv = null;
        if(countEl) countEl.hidden = true;
        doCapture();
      }
    }, 420);
  }
  async function doCapture(){
    if(S.src === 'cam' && !(video && video.readyState >= 2 && video.videoWidth)){
      S.shooting = false;
      if(shootBtn) shootBtn.disabled = false;
      toast('📷 카메라 화면을 아직 못 읽었어요. 잠시 뒤 다시 찍어 주세요!');
      return;
    }
    if(bdDirty || !bdImg) renderBackdrop();
    if(S.cutout && AI.state === 'ready' && (S.src === 'cam' || S.src === 'upload')){
      try{
        if(S.src === 'cam') await updateCutFromVideo(600);
        else if(S.src === 'upload' && uploadImg) await updateCutFromUpload(600);
      }catch(e){ console.warn(e); }
    }
    const sc = ensureSubject();
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, W, H);
    drawLiveSubject(sctx);
    if(S.src === 'cam') stopCam();
    S.frozen = true;
    S.shotTaken = true;
    S.shooting = false;
    if(shootBtn) shootBtn.disabled = false;
    if(saveBtn) saveBtn.disabled = false;
    if(printBtn) printBtn.disabled = false;
    setShootLabel();
    dirty = true;
    render();
    persist();
    if(flashEl){ flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
    PH.sfx.shutter();
    if(markEl){
      markEl.hidden = false;
      clearTimeout(doCapture._t);
      doCapture._t = setTimeout(() => { markEl.hidden = true; }, 1500);
    }
    if(PH.host && PH.host.say) PH.host.say('찰칵! 너무 예뻐! 📸', 2200);
  }
  function persist(){
    try{
      if(!subjectCanvas) return;
      const data = subjectCanvas.toDataURL('image/png');
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        subject: data, bg: S.bg, bokeh: S.bokeh, filter: S.filter, stamp: S.stamp, src: S.src
      }));
    }catch(e){}
  }
  function restore(){
    let raw = null;
    try{ raw = sessionStorage.getItem(STORE_KEY); }catch(e){}
    if(!raw) return;
    try{
      const d = JSON.parse(raw);
      if(!d || !d.subject) return;
      if(BGS[d.bg]) S.bg = d.bg;
      if(FILTERS[d.filter]) S.filter = d.filter;
      if(typeof d.bokeh === 'number') S.bokeh = clamp(d.bokeh, 0, 100);
      S.stamp = d.stamp !== false;
      S.src = (d.src === 'cam' || d.src === 'upload') ? 'lucy' : (AVATARS[d.src] ? d.src : 'lucy');
      const im = new Image();
      im.onload = () => {
        const sc = ensureSubject();
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, W, H);
        sctx.drawImage(im, 0, 0, W, H);
        S.frozen = true; S.shotTaken = true;
        if(saveBtn) saveBtn.disabled = false;
        if(printBtn) printBtn.disabled = false;
        setShootLabel();
        dirty = true;
        if(active) render();
      };
      im.src = d.subject;
    }catch(e){ console.warn(e); }
  }
  function syncAllUI(){
    syncSourceChips();
    document.querySelectorAll('#snap-bg .chip').forEach(c => c.classList.toggle('on', c.dataset.bg === S.bg));
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(c => c.classList.toggle('on', c.dataset.filter === S.filter));
    const stampBtn = $('snap-stamp-btn');
    if(stampBtn){ stampBtn.classList.toggle('on', S.stamp); stampBtn.setAttribute('aria-pressed', String(S.stamp)); }
    const stampYear = $('snap-stamp-year');
    if(stampYear) stampYear.textContent = String(YEAR);
    const bk = $('snap-bokeh');
    if(bk) bk.value = String(S.bokeh);
    const out = $('snap-bokeh-out');
    if(out) out.textContent = String(S.bokeh);
    syncAiUI();
    setShootLabel();
  }
  function buildExportCanvas(){
    render();
    const ex = document.createElement('canvas');
    ex.width = W; ex.height = H;
    const c = ex.getContext('2d');
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H);
    if(S.frozen){
      c.drawImage(canvas, 0, 0);
    } else {
      c.save();
      if(typeof c.filter === 'string') c.filter = FILTERS[S.filter].css;
      c.drawImage(canvas, 0, 0);
      c.restore();
      drawWatermark(c);
    }
    return ex;
  }
  function saveSnap(){
    const ex = buildExportCanvas();
    downloadCanvas(ex, '거실스냅_' + PH.fileStamp() + '.png');
    PH.sfx.sparkle();
    if(S.frozen) toast('💾 찍은 사진을 저장했어요! 사진은 그대로 남아 있어요 📸', 1800);
    if(PH.host && PH.host.react) PH.host.react();
  }
  function printSnap(){
    const ex = buildExportCanvas();
    const url = ex.toDataURL('image/png');
    const area = $('print-area');
    if(area){
      area.innerHTML = '';
      const im = document.createElement('img');
      im.src = url; im.alt = '거실 스냅사진';
      area.appendChild(im);
    }
    PH.sfx.popSoft();
    setTimeout(() => { try{ window.print(); }catch(e){ console.error(e); } }, 120);
  }

  /* ---------- 뷰파인더 크기 맞춤 (한 화면에 쏙!) ---------- */
  let fitRaf = 0;
  function isWideLayout(){ return !!(window.matchMedia && window.matchMedia('(min-width: 981px)').matches); }
  /* 💧 은은한 워터마크(@lucy_ssam_2000)가 폴라로이드 사진 프레임 안 얼굴 위로 지나가지 않게
     화면의 사진 프레임 영역만 뚫어 둬요 (흰 폴라로이드 아래 여백과 바깥 배경에는 그대로 남아요) */
  function updateWmHole(){
    if(!cardEl) return;
    const root = document.documentElement.style;
    const r = cardEl.getBoundingClientRect();
    if(r.width < 20 || r.height < 20){
      root.setProperty('--wm-hx1','0px'); root.setProperty('--wm-hx2','0px');
      root.setProperty('--wm-hy1','0px'); root.setProperty('--wm-hy2','0px');
      return;
    }
    // 찍기 전(라이브 뷰파인더)에는 카드 전체가 사진, 찍은 뒤 폴라로이드는
    // 캔버스(900×1125) 안의 사진 프레임(fx=40..860, fy=34..(1125-34-116))만 뚫어요
    const frozen = !!(S.frozen && subjectCanvas);
    const x1 = frozen ? r.left + r.width * (40 / 900) : r.left;
    const x2 = frozen ? r.left + r.width * ((900 - 40) / 900) : r.right;
    const y1 = frozen ? r.top + r.height * (34 / 1125) : r.top;
    const y2 = frozen ? r.top + r.height * ((1125 - 34 - 116) / 1125) : r.bottom;
    const vw = window.innerWidth, vh = window.innerHeight;
    const cx1 = Math.max(0, Math.min(vw, x1)), cx2 = Math.max(0, Math.min(vw, x2));
    const cy1 = Math.max(0, Math.min(vh, y1)), cy2 = Math.max(0, Math.min(vh, y2));
    if(cx2 - cx1 < 8 || cy2 - cy1 < 8){
      root.setProperty('--wm-hx1','0px'); root.setProperty('--wm-hx2','0px');
      root.setProperty('--wm-hy1','0px'); root.setProperty('--wm-hy2','0px');
      return;
    }
    root.setProperty('--wm-hx1', cx1.toFixed(1) + 'px');
    root.setProperty('--wm-hx2', cx2.toFixed(1) + 'px');
    root.setProperty('--wm-hy1', cy1.toFixed(1) + 'px');
    root.setProperty('--wm-hy2', cy2.toFixed(1) + 'px');
  }
  function layoutSnap(){
    if(!stageEl || !cardEl) return;
    // 모바일은 CSS(aspect-ratio 4/5 · width min(100%,338px))가 카드 크기를 정해요.
    // 찍기 전이든 찍은 뒤든 늘 같은 히어로 크기라서 절대 썸네일로 줄지 않아요.
    if(!isWideLayout()){
      cardEl.style.width = '';
      cardEl.style.height = '';
      updateWmHole();
      return;
    }
    const r = stageEl.getBoundingClientRect();
    if(r.width < 40 || r.height < 40) return;
    const cs = getComputedStyle(stageEl);
    const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    const padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
    const availW = Math.max(60, r.width - padL - padR);
    const availH = Math.max(80, r.height - padT - padB);
    let h = availH, w = h * 0.8;
    if(w > availW){ w = availW; h = w / 0.8; }
    cardEl.style.width = Math.floor(w) + 'px';
    cardEl.style.height = Math.floor(h) + 'px';
    updateWmHole();
  }
  function scheduleLayout(){
    if(fitRaf) return;
    fitRaf = requestAnimationFrame(() => { fitRaf = 0; layoutSnap(); updateWmHole(); });
  }

  function init(){
    canvas = $('snap-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    bdCanvas = document.createElement('canvas');
    bdCanvas.width = W; bdCanvas.height = H;
    bdCtx = bdCanvas.getContext('2d');
    video = $('snap-video');
    stageEl = $('snap-stage');
    cardEl = $('snap-card');
    flashEl = $('snap-flash');
    countEl = $('snap-count');
    markEl = $('snap-shot-mark');
    saveBtn = $('snap-save');
    printBtn = $('snap-print');
    shootBtn = $('snap-shoot');

    document.querySelectorAll('#snap-source .chip').forEach(b => PH.tap(b, () => setSource(b.dataset.src)));
    document.querySelectorAll('#snap-bg .chip').forEach(b => PH.tap(b, () => setBg(b.dataset.bg)));
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(b => PH.tap(b, () => setFilter(b.dataset.filter)));
    const stampBtn = $('snap-stamp-btn');
    if(stampBtn) PH.tap(stampBtn, () => {
      S.stamp = !S.stamp;
      stampBtn.classList.toggle('on', S.stamp);
      stampBtn.setAttribute('aria-pressed', String(S.stamp));
      dirty = true; PH.sfx.tick();
    });
    const cutBtn = $('snap-cutout'), stkBtn = $('snap-sticker');
    if(cutBtn) PH.tap(cutBtn, () => setCutout(!S.cutout));
    if(stkBtn) PH.tap(stkBtn, () => setSticker(!S.sticker));
    const bk = $('snap-bokeh');
    if(bk) bk.addEventListener('input', (e) => setBokeh(e.target.value));
    const file = $('snap-file');
    if(file) file.addEventListener('change', onFile);
    PH.tap(shootBtn, shoot);
    PH.tap(saveBtn, saveSnap);
    PH.tap(printBtn, printSnap);

    Object.keys(AVATARS).forEach(k => {
      loadImg(AVATARS[k]).then(im => { avatarImgs[k] = im; dirty = true; }).catch(() => {});
    });
    if(window.ResizeObserver && stageEl){
      const ro = new ResizeObserver(() => { if(PH.current === 'snap') scheduleLayout(); });
      ro.observe(stageEl);
    }
    window.addEventListener('resize', () => { if(PH.current === 'snap') scheduleLayout(); });
    window.addEventListener('orientationchange', () => { if(PH.current === 'snap') setTimeout(scheduleLayout, 150); });
    const snapBody = document.querySelector('#screen-snap .snap-body');
    if(snapBody) snapBody.addEventListener('scroll', updateWmHole, { passive: true });
    window.addEventListener('scroll', updateWmHole, { passive: true });

    restore();
    syncAllUI();
  }
  async function loadBg(){
    const key = S.bg;
    try{
      const im = await loadImg(BGS[key].src);
      if(S.bg !== key) return;
      bdImg = im; bdImgKey = key; bdDirty = true; dirty = true;
    }catch(e){ console.warn(e); }
  }
  let lastBgKey = '';
  function watchBg(){
    if(lastBgKey !== S.bg){ lastBgKey = S.bg; loadBg(); }
  }

  PH.rooms.snap = {
    onEnter(){
      active = true;
      watchBg();
      dirty = true; bdDirty = true;
      scheduleLayout();
      setTimeout(scheduleLayout, 80);
      setTimeout(scheduleLayout, 240);
      setTimeout(updateWmHole, 0);
      requestAnimationFrame(loop);
    },
    onLeave(){
      active = false;
      cancelAnimationFrame(rafId);
      cancelCountdown();
      if(S.src === 'cam' && !S.frozen){ stopCam(); S.src = 'lucy'; clearCut(); syncSourceChips(); dirty = true; }
    }
  };

  PH.snap = {
    state: S,
    layout: layoutSnap,
    updateWmHole,
    debug: {
      render, buildExportCanvas, setSource, setBg, setBokeh, setFilter, clearShot, shoot, doCapture,
      loadAI, makeCut, updateCutFromUpload, rebuildSticker, setCutout, setSticker, AI
    }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
