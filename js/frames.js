/* =========================================================
   🖼️ 집 벽 액자 (최대 4개) — 액자 색 바꾸기 · 떼기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;
  const MAX = 4;
  const FRAME_NAMES = { wood:'우드', gold:'골드', pink:'핑크', white:'화이트' };
  let frames = PH.store.get('frames', []);
  if(!Array.isArray(frames)) frames = [];
  frames = frames.filter(f => f && f.dataUrl).slice(0, MAX);
  let currentId = null;
  let wallEl = null;

  function $(id){ return document.getElementById(id); }
  function save(){ return PH.store.set('frames', frames); }

  function render(){
    if(!wallEl) wallEl = $('wall-frames');
    if(!wallEl) return;
    wallEl.innerHTML = '';
    for(let i = 0; i < MAX; i++){
      const f = frames[i];
      if(f){
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'frame-slot filled ' + (FRAME_NAMES[f.frame] ? f.frame : 'wood');
        b.dataset.frameSlot = String(i);
        b.dataset.frameId = f.id;
        b.style.setProperty('--tilt', (i % 2 === 0 ? -1.6 : 1.4) + 'deg');
        b.innerHTML = `<img src="${f.dataUrl}" alt="${f.title || '액자 그림'}" draggable="false"><span class="fs-tag">${f.title || '그림'}</span>`;
        PH.clickTap(b, () => openModal(f.id));   // 스크롤 중 오터치 방지 */
        b.style.touchAction = 'pan-y';
        wallEl.appendChild(b);
      } else {
        const d = document.createElement('div');
        d.className = 'frame-slot empty';
        d.dataset.frameSlot = String(i);
        d.setAttribute('aria-hidden', 'true');
        wallEl.appendChild(d);
      }
    }
  }

  function addFrame(dataUrl, title){
    if(frames.length >= MAX){
      return { ok:false, reason:`액자 자리가 가득 찼어요! (${MAX}개) 집 벽에서 하나를 떼어 주세요 🖼️` };
    }
    const item = {
      id: PH.uid(), dataUrl,
      title: title || '🖼️ 내 그림',
      created: PH.todayStr(),
      frame: 'wood'
    };
    frames.push(item);
    let ok = save();
    if(!ok){
      // 공간 부족 시 오래된 액자 하나를 줄이고 다시 시도하지 않고 되돌림
      frames.pop();
      return { ok:false, reason:'액자 저장 공간이 부족해요 😢' };
    }
    render();
    return { ok:true, item };
  }

  function openModal(id){
    const f = frames.find(x => x.id === id);
    if(!f) return;
    currentId = id;
    $('frame-big-img').src = f.dataUrl;
    $('frame-big-title').textContent = f.title || '🖼️ 내 그림';
    $('frame-big-date').textContent = (f.created || '') + ' · 액자를 톡 누르면 크게 보여요';
    updateModalFrame(f.frame);
    $('frame-modal').hidden = false;
    PH.sfx.popSoft();
  }
  function updateModalFrame(frame){
    const big = $('frame-big');
    big.className = 'frame-big ' + (FRAME_NAMES[frame] ? frame : 'wood');
    document.querySelectorAll('#frame-color-row [data-frame]').forEach(b => {
      b.classList.toggle('on', b.getAttribute('data-frame') === frame);
    });
  }
  function closeModal(){
    $('frame-modal').hidden = true;
    currentId = null;
  }
  function setFrame(frame){
    if(!currentId || !FRAME_NAMES[frame]) return;
    const f = frames.find(x => x.id === currentId);
    if(!f) return;
    f.frame = frame;
    save();
    updateModalFrame(frame);
    render();
    PH.sfx.plink();
  }
  function removeCurrent(){
    if(!currentId) return;
    frames = frames.filter(x => x.id !== currentId);
    save();
    render();
    closeModal();
    PH.sfx.popSoft();
    PH.toast('벽에서 액자를 뗐어요 🫳');
  }

  document.addEventListener('DOMContentLoaded', function(){
    wallEl = $('wall-frames');
    render();
    PH.tap($('frame-modal-close'), closeModal);
    const modal = $('frame-modal');
    if(modal) modal.addEventListener('pointerdown', e => { if(e.target === modal) closeModal(); });
    document.querySelectorAll('#frame-color-row [data-frame]').forEach(b => {
      PH.tap(b, () => setFrame(b.getAttribute('data-frame')));
    });
    PH.tap($('frame-remove'), removeCurrent);
  });

  PH.frames = {
    render, addFrame, openModal,
    get list(){ return frames.slice(); },
    MAX
  };
})();
