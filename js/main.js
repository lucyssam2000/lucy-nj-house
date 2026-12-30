/* =========================================================
   🏡 루시의 플레이하우스 — main.js
   입장 화면 · 코디(옷) 선택 · 캐릭터 전환 · 문 열고 들어가기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  function $(sel){ return document.querySelector(sel); }
  function $id(id){ return document.getElementById(id); }

  function buildMapMe(){
    const head = $('.map-head');
    if(!head || head.querySelector('.map-me')) return;
    const me = document.createElement('div');
    me.className = 'map-me';
    me.id = 'map-me';
    me.innerHTML = `<div class="char-look" data-current-look></div>
      <div class="map-me-text"><b data-current-name></b><span data-current-label></span></div>`;
    head.appendChild(me);
  }

  function renderOutfitUI(){
    const id = PH.state.char;
    const info = PH.chars[id];
    const styleWrap = $id('outfit-styles');
    const colorWrap = $id('outfit-colors');
    if(!styleWrap || !colorWrap) return;
    const cur = PH.outfitOf(id);
    const styles = PH.styles[info.gender];

    styleWrap.innerHTML = '';
    styles.forEach(st => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ochip' + (cur.style === st.id ? ' on' : '');
      b.dataset.ostyle = st.id;
      b.textContent = `${st.emoji} ${st.name}`;
      PH.tap(b, () => {
        PH.saveOutfit(id, { style: st.id });
        renderOutfitUI();
        PH.sfx.plink();
      });
      styleWrap.appendChild(b);
    });

    colorWrap.innerHTML = '';
    Object.values(PH.outfitColors).forEach(col => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ocolor' + (cur.color === col.id ? ' on' : '');
      b.dataset.ocolor = col.id;
      b.title = col.name;
      b.setAttribute('aria-label', '옷 색 ' + col.name);
      b.style.background = col.hex;
      PH.tap(b, () => {
        PH.saveOutfit(id, { color: col.id });
        renderOutfitUI();
        PH.sfx.bubble();
      });
      colorWrap.appendChild(b);
    });
  }

  document.addEventListener('DOMContentLoaded', function(){
    buildMapMe();

    // 입구 캐릭터 선택
    document.querySelectorAll('#entry-who-row .who-card').forEach(card => {
      PH.tap(card, () => {
        const id = card.getAttribute('data-char');
        PH.sound.ensure();
        PH.setChar(id);
        renderOutfitUI();
        PH.sfx.popSoft();
      });
    });

    // 맵 캐릭터 전환 (스크롤 영역이므로 click 전용 → 오터치 방지)
    document.querySelectorAll('#map-chars .char-chip').forEach(chip => {
      PH.clickTap(chip, () => {
        const id = chip.getAttribute('data-char');
        if(id === PH.state.char) return;
        PH.setChar(id);
        PH.sfx.popSoft();
      });
    });
    // 드레스방 무대 캐릭터 전환
    document.querySelectorAll('#dress-chars .char-chip').forEach(chip => {
      PH.clickTap(chip, () => {
        const id = chip.getAttribute('data-char');
        if(id === PH.state.char) return;
        PH.setChar(id);
        PH.sfx.popSoft();
      });
    });

    // 첫 화면(하얀 집 외관) → 옷 고르기(드레스룸) 화면
    const startBtn = $id('start-btn');
    PH.tap(startBtn, () => {
      PH.sound.ensure();
      PH.sound.playBgm();
      PH.sfx.sparkle();
      PH.go('outfit');
    });

    // 옷 고르기 → 다시 집 앞으로
    const outfitBack = $id('outfit-back');
    PH.tap(outfitBack, () => {
      PH.sfx.popSoft();
      PH.go('entry');
    });

    // 문 열고 들어가기 (옷 고르기 화면의 최종 버튼)
    const enterBtn = $id('enter-btn');
    PH.tap(enterBtn, () => {
      PH.sound.ensure();
      PH.sound.playBgm();
      PH.sfx.sparkle();
      PH.go('map');
    });

    // 초기 상태 반영
    PH.setChar(PH.state.char);
    renderOutfitUI();
    document.addEventListener('ph:outfit', () => {
      if(PH.current === 'entry') renderOutfitUI();
    });
  });

  // 디버그/검증 도우미
  PH.version = '2.0.0';
})();
