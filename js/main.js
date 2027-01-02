/* =========================================================
   🏡 루시의 뉴저지 하얀 집 — main.js
   입장 화면 · 놀러 오기(이름 쓰고 게스트 선택) · 맵 환영 배지 · 문 열고 들어가기
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  function $id(id){ return document.getElementById(id); }

  function updateWelcome(){
    const title = $id('map-welcome-title');
    const sub = $id('map-welcome-sub');
    if(title) title.textContent = `${PH.displayName()}님, 루시의 뉴저지 하얀 집에 어서 와요!`;
    if(sub) sub.textContent = `같이 노는 친구 ${PH.chars[PH.state.char].name} · 호스트 루시`;
  }

  function updateVisitUI(){
    const id = PH.state.char;
    const guest = PH.chars[id].name;
    const entered = PH.getEnteredName();
    const tag = $id('visit-guest-tag');
    // 이름을 쓰는 동안 그 글자 그대로 배지에 살아 움직여요 (빈칸이면 루미/루이)
    if(tag) tag.innerHTML = `${entered || guest} <small>놀러 온 친구</small>`;
    const hello = $id('visit-hello');
    if(hello){
      hello.textContent = entered ? `${entered}님, 반가워요! 같이 놀자~` : '어서 와요! 같이 놀자~';
    }
    const nameInput = $id('visit-name-input');
    if(nameInput) nameInput.placeholder = id === 'rui' ? '예: 루이' : '예: 루미';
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
      // 이름 칸은 늘 빈칸에서 시작해요 (예시 글씨로 무엇을 쓰면 되는지 알려 줘요)
      PH.state.name = '';
      nameInput.value = '';
      nameInput.addEventListener('input', () => {
        // 조합 중인 한글은 건드리지 않고, 입력된 글자 그대로 최대 10자까지 반영해요
        const v = nameInput.value.slice(0, 10);
        PH.setName(v);
        updateVisitUI();
        updateWelcome();
      });
      nameInput.addEventListener('compositionend', () => {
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
      PH.sfx.doorbell();
      PH.go('visit');
    });

    // ---- 놀러 오기 → 다시 집 앞으로 ----
    PH.tap($id('visit-back'), () => {
      PH.sfx.popSoft();
      PH.go('entry');
    });

    // ---- 집 단면도 → 현관(친구·이름 바꾸기)으로 hop! ----
    PH.tap($id('map-back'), () => {
      PH.sfx.popSoft();
      const ni = $id('visit-name-input');
      if(ni) ni.value = PH.state.name || '';
      updateVisitUI();
      PH.go('visit');
    });

    // ---- 이름 쓰고 놀러 가기! ----
    PH.tap($id('enter-btn'), () => {
      if(nameInput) PH.setName(nameInput.value);
      PH.sound.ensure();
      PH.sound.playBgm();
      PH.sfx.doorbell();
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

  /* ---------- 🔒 사용 약속 · 저작권 · 은은한 워터마크 ---------- */
  const AGREE_KEY = 'playhouse.agree.v1';
  function agreeAccepted(){
    try{ return localStorage.getItem(AGREE_KEY) === '1'; }catch(e){ return false; }
  }
  PH.agree = {
    get accepted(){ return agreeAccepted(); },
    get open(){ const m = $id('agree-modal'); return !!(m && !m.hidden); },
    show(){ const m = $id('agree-modal'); if(m) m.hidden = false; },
    accept(){
      try{ localStorage.setItem(AGREE_KEY, '1'); }catch(e){}
      const m = $id('agree-modal'); if(m) m.hidden = true;
    }
  };

  function injectCredits(){
    const line = '유료 강의·기관 사용은 인스타 DM 문의 · <span>© 2026 루시쌤 (@lucy_ssam_2000)</span>';
    // 집 단면도 맨 아래
    const mapScroll = $id('map-scroll');
    if(mapScroll && !mapScroll.querySelector('.map-credit')){
      const d = document.createElement('div');
      d.className = 'foot-credit map-credit';
      d.innerHTML = line;
      mapScroll.appendChild(d);
    }
    // 방 오른쪽 패널 맨 아래
    document.querySelectorAll('.room-panel').forEach(p => {
      if(p.querySelector('.panel-credit')) return;
      const d = document.createElement('div');
      d.className = 'panel-credit';
      d.innerHTML = line;
      p.appendChild(d);
    });
    // 뒷뜰 도구 바 맨 아래 (탭마다 하나씩)
    document.querySelectorAll('.yard-bar').forEach(p => {
      if(p.querySelector('.panel-credit')) return;
      const d = document.createElement('div');
      d.className = 'panel-credit yard-credit';
      d.innerHTML = line;
      p.appendChild(d);
    });
    // 트램펄린 · 암석 패널 맨 아래
    ['yard-trampoline', 'yard-nature'].forEach(id => {
      const p = $id(id);
      if(p && !p.querySelector('.yard-credit')){
        const d = document.createElement('div');
        d.className = 'panel-credit yard-credit';
        d.innerHTML = line;
        p.appendChild(d);
      }
    });
    // 별빛 다락방 아래
    const starsUi = document.querySelector('#attic-stage .stars-ui');
    if(starsUi && !starsUi.querySelector('.stars-credit')){
      const d = document.createElement('div');
      d.className = 'foot-credit stars-credit';
      d.innerHTML = line;
      starsUi.appendChild(d);
    }
  }

  document.addEventListener('DOMContentLoaded', function(){
    const modal = $id('agree-modal');
    const go = $id('agree-go');
    if(!agreeAccepted()){ if(modal) modal.hidden = false; }
    if(go) go.addEventListener('click', () => {
      PH.sound.ensure();
      PH.agree.accept();
      try{ PH.sfx.sparkle(); }catch(e){}
    });
    // 키보드(Enter/Space)로도 동의할 수 있게
    document.addEventListener('keydown', e => {
      if(!PH.agree.open) return;
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); PH.agree.accept(); }
    });
    injectCredits();
    setTimeout(injectCredits, 0);   // nature.js 등 다른 스크립트가 패널을 그린 뒤에도 꼬리말이 남도록
  });

  // 디버그/검증 도우미
  PH.version = '7.3.0';
})();

/* 📵 롱프레스(길게 누르기) 이미지 저장·복사 메뉴 방지 — 모든 요소·모든 방 (입력칸만 예외) */
(function(){
  'use strict';
  window.addEventListener('contextmenu', function(e){
    var t = e.target;
    if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA' && !t.isContentEditable)) e.preventDefault();
  }, { capture: true });
  window.addEventListener('dragstart', function(e){
    var t = e.target;
    if(t && t.tagName === 'IMG' && !t.hasAttribute('draggable')) e.preventDefault();
  }, { capture: true });
})();
