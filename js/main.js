/* =========================================================
   🏡 루시의 플레이하우스 — main.js
   입장 화면 · 놀러 오기(이름 쓰고 게스트 선택) · 맵 환영 배지 · 문 열고 들어가기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  function $id(id){ return document.getElementById(id); }

  function updateWelcome(){
    const title = $id('map-welcome-title');
    const sub = $id('map-welcome-sub');
    if(title) title.textContent = `${PH.displayName()}님, 루시네 집에 어서 와요!`;
    if(sub) sub.textContent = `같이 노는 친구 ${PH.chars[PH.state.char].name} · 호스트 루시`;
  }

  function updateVisitUI(){
    const id = PH.state.char;
    const tag = $id('visit-guest-tag');
    if(tag) tag.innerHTML = `${PH.chars[id].name} <small>놀러 온 친구</small>`;
    const hello = $id('visit-hello');
    if(hello){
      const n = PH.getEnteredName();
      hello.textContent = n ? `${n}님, 반가워요! 같이 놀자~` : '어서 와요! 같이 놀자~';
    }
  }

  document.addEventListener('DOMContentLoaded', function(){
    // ---- 놀러 오기 화면: 게스트 친구 선택 ----
    document.querySelectorAll('#visit-who-row .who-card').forEach(card => {
      PH.tap(card, () => {
        const id = card.getAttribute('data-char');
        PH.sound.ensure();
        PH.setChar(id);
        updateVisitUI();
        updateWelcome();
        PH.sfx.popSoft();
      });
    });

    // ---- 맵: 같이 노는 친구 전환 ----
    document.querySelectorAll('#map-chars .char-chip').forEach(chip => {
      PH.clickTap(chip, () => {
        const id = chip.getAttribute('data-char');
        if(id === PH.state.char) return;
        PH.setChar(id);
        updateWelcome();
        PH.sfx.popSoft();
      });
    });

    // ---- 드레스방: 무대 친구 전환 ----
    document.querySelectorAll('#dress-chars .char-chip').forEach(chip => {
      PH.clickTap(chip, () => {
        const id = chip.getAttribute('data-char');
        if(id === PH.state.char) return;
        PH.setChar(id);
        PH.sfx.popSoft();
      });
    });

    // ---- 내 이름 입력 (localStorage 저장) ----
    const nameInput = $id('visit-name-input');
    if(nameInput){
      nameInput.value = PH.getEnteredName();
      nameInput.addEventListener('input', () => {
        // 조합 중인 한글은 건드리지 않고, 입력된 글자 그대로 최대 10자까지 저장해요
        const v = nameInput.value.slice(0, 10);
        PH.setName(v);
        updateVisitUI();
        updateWelcome();
      });
      nameInput.addEventListener('keydown', e => {
        if(e.key === 'Enter'){
          e.preventDefault();
          PH.setName(nameInput.value);
          nameInput.blur();
          const btn = $id('enter-btn');
          if(btn) btn.click();
        }
      });
    }

    // ---- 첫 화면(하얀 집 외관) → 놀러 오기(현관) 화면 ----
    PH.tap($id('start-btn'), () => {
      PH.sound.ensure();
      PH.sound.playBgm();
      PH.sfx.sparkle();
      PH.go('visit');
    });

    // ---- 놀러 오기 → 다시 집 앞으로 ----
    PH.tap($id('visit-back'), () => {
      PH.sfx.popSoft();
      PH.go('entry');
    });

    // ---- 이름 쓰고 놀러 가기! ----
    PH.tap($id('enter-btn'), () => {
      if(nameInput) PH.setName(nameInput.value);
      PH.sound.ensure();
      PH.sound.playBgm();
      PH.sfx.sparkle();
      updateVisitUI();
      updateWelcome();
      PH.go('map');
    });

    // 초기 상태 반영
    PH.setChar(PH.state.char);
    updateVisitUI();
    updateWelcome();
    PH.onChar(() => { updateVisitUI(); updateWelcome(); });
    document.addEventListener('ph:name', () => { updateVisitUI(); updateWelcome(); });
  });

  // 디버그/검증 도우미
  PH.version = '5.0.0';
})();
