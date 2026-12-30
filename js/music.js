/* =========================================================
   📻 음악감상실 — 악기 4종(피아노·실로폰·우쿨렐레·드럼) + 빈티지 라디오
   계절별 보사노바 재즈 플레이리스트 (assets/bossa.mp3 + 계절 앰비언스)
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH;

  const SEASONS = {
    spring: { name:'🌸 봄', title:'🌸 봄 햇살 보사노바', mood:'따뜻한 봄바람, 가벼운 보사노바 리듬과 새소리 🐦', rate:1.00, freq:'87.5 FM' },
    summer: { name:'☀️ 여름', title:'☀️ 여름 바닷바람 보사노바', mood:'시원한 파도 소리와 경쾌한 여름 리듬 🌊', rate:1.08, freq:'91.3 FM' },
    autumn: { name:'🍂 가을', title:'🍂 가을 노을 보사노바', mood:'노을빛처럼 따뜻하고 조금 느긋한 가을 리듬 🍁', rate:0.92, freq:'95.7 FM' },
    winter: { name:'❄️ 겨울', title:'❄️ 겨울 벽난로 보사노바', mood:'벽난로 장작 소리와 나른한 겨울 리듬 🔥', rate:0.84, freq:'99.9 FM' }
  };
  const WHITE_KEYS = [
    { n:'도', f:261.63 }, { n:'레', f:293.66 }, { n:'미', f:329.63 }, { n:'파', f:349.23 },
    { n:'솔', f:392.00 }, { n:'라', f:440.00 }, { n:'시', f:493.88 }, { n:'도', f:523.25 }
  ];
  const BLACK_KEYS = [
    { n:'도#', f:277.18, after:0 }, { n:'레#', f:311.13, after:1 }, { n:'파#', f:369.99, after:3 },
    { n:'솔#', f:415.30, after:4 }, { n:'라#', f:466.16, after:5 }
  ];
  const XYLO = [
    { n:'도', f:523.25, c:'#ffb3c7' }, { n:'레', f:587.33, c:'#ffd28f' }, { n:'미', f:659.25, c:'#ffe88f' }, { n:'파', f:698.46, c:'#b9ecb0' },
    { n:'솔', f:783.99, c:'#a8e3ef' }, { n:'라', f:880.00, c:'#b3c9ff' }, { n:'시', f:987.77, c:'#cdb6ff' }, { n:'도', f:1046.50, c:'#ffb0e0' }
  ];
  const UKE_STRINGS = [
    { n:'G', f:392.00 }, { n:'C', f:261.63 }, { n:'E', f:329.63 }, { n:'A', f:440.00 }
  ];
  const DRUMS = { kick:'킥', snare:'스네어', hihat:'하이햇', cymbal:'심벌' };

  let pianoEl, xyloEl, ukeEl, drumEl, tabsEl, hintEl;
  let bossa = null;
  let radioOn = false;
  let season = 'spring';
  let activeInst = 'piano';
  let activeKeys = new Map();      // pointerId → key element (piano/xylo glissando)
  let inited = false;

  function $(id){ return document.getElementById(id); }

  /* ---------- 악기 음색 합성 (효과음 채널) ---------- */
  function playPiano(f){
    PH.sfx.tone({ f, type:'triangle', dur:1.4, vol:0.30, attack:0.004 });
    PH.sfx.tone({ f: f * 2, type:'sine', dur:0.55, vol:0.065, attack:0.003 });
    PH.sfx.tone({ f: f * 3, type:'sine', dur:0.24, vol:0.026, attack:0.002 });
    PH.sfx.noise({ dur:0.02, vol:0.05, type:'bandpass', f:2200, q:1.2 });
  }
  function playXylo(f){
    PH.sfx.tone({ f, type:'sine', dur:0.34, vol:0.34, attack:0.002 });
    PH.sfx.tone({ f: f * 3.02, type:'sine', dur:0.09, vol:0.1, attack:0.002 });
    PH.sfx.tone({ f: f * 6.05, type:'sine', dur:0.04, vol:0.04, attack:0.002 });
    PH.sfx.noise({ dur:0.018, vol:0.07, type:'bandpass', f:3000, q:1.5 });
  }
  function playUke(f, delay){
    PH.sfx.tone({ f, type:'sawtooth', dur:0.95, vol:0.2, attack:0.004, lp:2300, lp2:650, q:1.3, delay: delay || 0 });
    PH.sfx.tone({ f: f * 2, type:'triangle', dur:0.5, vol:0.06, attack:0.003, lp:3200, delay: delay || 0 });
    PH.sfx.noise({ dur:0.02, vol:0.05, type:'bandpass', f:2400, q:1.6, delay: delay || 0 });
  }
  function playDrum(kind){
    if(kind === 'kick'){
      PH.sfx.tone({ f:130, f2:42, type:'sine', dur:0.24, vol:0.55, attack:0.002 });
      PH.sfx.noise({ dur:0.05, vol:0.14, type:'lowpass', f:400 });
    } else if(kind === 'snare'){
      PH.sfx.noise({ dur:0.17, vol:0.3, type:'bandpass', f:1900, q:0.7 });
      PH.sfx.tone({ f:190, f2:120, type:'triangle', dur:0.09, vol:0.22 });
    } else if(kind === 'hihat'){
      PH.sfx.noise({ dur:0.055, vol:0.22, type:'highpass', f:7500 });
    } else if(kind === 'cymbal'){
      PH.sfx.noise({ dur:0.75, vol:0.22, type:'highpass', f:5200, attack:0.004 });
      PH.sfx.tone({ f:4200, type:'triangle', dur:0.3, vol:0.045 });
    }
  }

  /* ---------- 악기 UI 만들기 ---------- */
  function buildPiano(){
    if(!pianoEl) return;
    pianoEl.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'piano-white-row';
    WHITE_KEYS.forEach((k, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pk-white';
      b.dataset.freq = String(k.f);
      b.dataset.key = String(i);
      b.setAttribute('aria-label', `피아노 ${k.n}`);
      b.innerHTML = `<span>${k.n}</span>`;
      row.appendChild(b);
    });
    BLACK_KEYS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pk-black';
      b.dataset.freq = String(k.f);
      b.dataset.key = 'b' + k.after;
      b.setAttribute('aria-label', `피아노 ${k.n}`);
      b.style.left = ((k.after + 1) / WHITE_KEYS.length * 100) + '%';
      b.innerHTML = `<span>${k.n}</span>`;
      row.appendChild(b);
    });
    pianoEl.appendChild(row);
  }
  function buildXylo(){
    if(!xyloEl) return;
    xyloEl.innerHTML = '';
    XYLO.forEach((k, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'xbar';
      b.dataset.freq = String(k.f);
      b.dataset.key = 'x' + i;
      b.style.setProperty('--bc', k.c);
      b.setAttribute('aria-label', `실로폰 ${k.n}`);
      b.innerHTML = `<span>${k.n}</span>`;
      xyloEl.appendChild(b);
    });
  }

  function releaseKey(pointerId){
    if(!activeKeys.has(pointerId)) return;
    const el = activeKeys.get(pointerId);
    activeKeys.delete(pointerId);
    if(el) el.classList.remove('down');
  }
  function pressKeyEl(el, pointerId){
    const f = Number(el.dataset.freq);
    if(activeInst === 'piano') playPiano(f);
    else playXylo(f);
    el.classList.add('down');
    activeKeys.set(pointerId, el);
  }
  function bindGlissando(container){
    if(!container) return;
    container.addEventListener('pointerdown', e => {
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      const key = e.target.closest('[data-freq]');
      if(!key) return;
      e.preventDefault();
      PH.sound.ensure();
      try{ container.setPointerCapture(e.pointerId); }catch(err){}
      pressKeyEl(key, e.pointerId);
    });
    container.addEventListener('pointermove', e => {
      if(!activeKeys.has(e.pointerId)) return;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const key = under && under.closest ? under.closest('[data-freq]') : null;
      const cur = activeKeys.get(e.pointerId);
      if(key && key !== cur && container.contains(key)){
        if(cur) cur.classList.remove('down');
        pressKeyEl(key, e.pointerId);
      }
    });
    const up = e => releaseKey(e.pointerId);
    container.addEventListener('pointerup', up);
    container.addEventListener('pointercancel', up);
    container.addEventListener('lostpointercapture', up);
    container.addEventListener('touchmove', e => e.preventDefault(), { passive:false });
    container.addEventListener('contextmenu', e => e.preventDefault());
  }

  function bindUke(){
    document.querySelectorAll('#uke-strings .uke-string').forEach(s => {
      const idx = Number(s.dataset.string);
      const st = UKE_STRINGS[idx] || UKE_STRINGS[0];
      PH.tap(s, () => {
        PH.sound.ensure();
        s.classList.remove('twang'); void s.offsetWidth; s.classList.add('twang');
        playUke(st.f, 0);
      });
    });
    const strum = () => {
      PH.sound.ensure();
      UKE_STRINGS.forEach((st, i) => playUke(st.f, i * 0.055));
      document.querySelectorAll('#uke-strings .uke-string').forEach((s, i) => {
        setTimeout(() => { s.classList.remove('twang'); void s.offsetWidth; s.classList.add('twang'); }, i * 55);
      });
      PH.sfx.plink();
    };
    const body = document.querySelector('#uke .uke-body');
    if(body) PH.tap(body, strum);
    const strumBtn = $('uke-strum');
    if(strumBtn) PH.tap(strumBtn, strum);
    // 스페이스/Enter 키로도 스트럼
  }
  function bindDrums(){
    document.querySelectorAll('#drum-kit .drum-pad').forEach(pad => {
      const kind = pad.dataset.drum;
      const hit = (e) => {
        if(e && e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 0) return;
        if(e) e.preventDefault();
        PH.sound.ensure();
        pad.classList.add('down');
        setTimeout(() => pad.classList.remove('down'), 130);
        playDrum(kind);
      };
      pad.addEventListener('pointerdown', hit);
      pad.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); hit(null); } });
    });
  }

  /* ---------- 계절 앰비언스 (음악 채널) ---------- */
  const Amb = {
    timer: 0, nodes: [], out: null, bedGain: null, bedPhase: 0, season: 'spring', next: 0,
    stop(){
      if(this.timer){ clearInterval(this.timer); this.timer = 0; }
      this.nodes.forEach(n => { try{ if(n.stop) n.stop(); }catch(e){} try{ n.disconnect(); }catch(e){} });
      this.nodes = [];
      this.out = null; this.bedGain = null;
    },
    start(s){
      this.stop();
      const c = PH.sound.ensure();
      if(!c) return;
      this.season = s;
      const out = c.createGain(); out.gain.value = 1; out.connect(c.destination);
      this.out = out; this.nodes.push(out);
      if(s !== 'spring'){
        const src = c.createBufferSource();
        src.buffer = PH.sound.noiseBuffer(); src.loop = true;
        const flt = c.createBiquadFilter();
        if(s === 'summer'){ flt.type = 'bandpass'; flt.frequency.value = 480; flt.Q.value = 0.7; }
        else if(s === 'autumn'){ flt.type = 'bandpass'; flt.frequency.value = 900; flt.Q.value = 0.9; }
        else { flt.type = 'lowpass'; flt.frequency.value = 520; flt.Q.value = 0.6; }
        const g = c.createGain(); g.gain.value = 0;
        src.connect(flt); flt.connect(g); g.connect(out); src.start();
        this.bedGain = g; this.bedPhase = 0;
        this.nodes.push(src);
      }
      this.next = performance.now() + 500;
      this.timer = setInterval(() => this.tick(), 120);
      this.tick();
    },
    tick(){
      const c = PH.sound.ctx;
      if(!c || !this.out) return;
      const t = c.currentTime;
      if(this.bedGain){
        this.bedPhase += 0.13;
        let base = 0, amp = 0;
        if(this.season === 'summer'){ base = 0.05; amp = 0.045 * (0.5 + 0.5 * Math.sin(this.bedPhase * 0.85)); }
        else if(this.season === 'autumn'){ base = 0.032; amp = 0.022 * (0.5 + 0.5 * Math.sin(this.bedPhase * 0.65 + 1)); }
        else { base = 0.02; amp = 0.01 * Math.sin(this.bedPhase * 1.3); }
        this.bedGain.gain.setTargetAtTime(Math.max(0, base + amp), t, 0.25);
      }
      const now = performance.now();
      if(now > this.next){
        if(this.season === 'spring'){ this.next = now + PH.rand(1300, 2800); this.chirp(t); }
        else if(this.season === 'winter'){ this.next = now + PH.rand(90, 320); this.crackle(t); }
        else this.next = now + PH.rand(600, 1200);
      }
    },
    chirp(t){
      const c = PH.sound.ctx;
      for(let i = 0; i < 3; i++){
        const osc = c.createOscillator(), g = c.createGain();
        const t0 = t + i * 0.11 + Math.random() * 0.03;
        const f0 = 1900 + Math.random() * 500;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, t0);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.45, t0 + 0.05);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.95, t0 + 0.1);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(g); g.connect(this.out);
        osc.start(t0); osc.stop(t0 + 0.16);
      }
    },
    crackle(t){
      const c = PH.sound.ctx;
      const src = c.createBufferSource(); src.buffer = PH.sound.noiseBuffer();
      const flt = c.createBiquadFilter(); flt.type = 'bandpass';
      flt.frequency.value = PH.rand(1400, 3200); flt.Q.value = 2.5;
      const g = c.createGain();
      const dur = PH.rand(0.02, 0.06);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(PH.rand(0.05, 0.13), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt); flt.connect(g); g.connect(this.out);
      src.start(t, Math.random() * 0.8); src.stop(t + dur + 0.03);
    }
  };

  /* ---------- 라디오 · 계절 플레이리스트 ---------- */
  function updateRadioUI(){
    const s = SEASONS[season];
    const freq = $('radio-freq'), title = $('radio-title'), mood = $('season-mood'), btn = $('radio-toggle'), eq = $('radio-eq');
    if(freq) freq.textContent = s.freq;
    if(title) title.textContent = s.title;
    if(mood) mood.textContent = s.mood;
    if(btn){ btn.textContent = radioOn ? '📻 라디오 끄기' : '📻 라디오 톡!'; btn.classList.toggle('playing', radioOn); }
    if(eq) eq.classList.toggle('on', radioOn && PH.sound.musicOn);
    const scr = $('screen-music');
    if(scr) scr.dataset.season = season;
    document.querySelectorAll('#season-tabs [data-season]').forEach(b => b.classList.toggle('on', b.getAttribute('data-season') === season));
  }
  function applySeasonAudio(){
    const s = SEASONS[season];
    if(bossa){
      try{ bossa.preservesPitch = true; bossa.webkitPreservesPitch = true; }catch(e){}
      bossa.playbackRate = s.rate;
      bossa.volume = 0.42;
    }
    if(radioOn && PH.sound.musicOn){
      PH.sound.duckBgm(true);
      const p = bossa && bossa.play();
      if(p && p.catch) p.catch(()=>{});
      Amb.start(season);
    }
    updateRadioUI();
  }
  function startRadio(){
    if(!PH.sound.musicOn){
      PH.toast('🎵 음악이 꺼져 있어요 — 위의 🎵 음악을 켜면 라디오가 들려요');
      return;
    }
    PH.sound.ensure();
    radioOn = true;
    applySeasonAudio();
    PH.sfx.tick();
  }
  function stopRadio(silent){
    radioOn = false;
    if(bossa) try{ bossa.pause(); }catch(e){}
    Amb.stop();
    PH.sound.duckBgm(false);
    updateRadioUI();
    if(!silent) PH.sfx.popSoft();
  }
  function toggleRadio(){ if(radioOn) stopRadio(); else startRadio(); }
  function setSeason(next){
    if(!SEASONS[next] || next === season) return;
    season = next;
    applySeasonAudio();
    PH.sfx.plink();
    if(radioOn) PH.toast(`${SEASONS[season].name} 플레이리스트 — ${SEASONS[season].title}`);
  }

  /* ---------- 악기 탭 ---------- */
  const HINTS = {
    piano: '건반을 누르거나 쓸어 넘겨 보아요 🎹',
    xylo: '알록달록 막대를 톡톡 두드려 보아요 🎼',
    uke: '현을 톡 튕겨 보아요 · 우쿨렐레 몸통을 톡 누르면 통통 스트럼! 🪕',
    drum: '네 가지 드럼 패드를 톡톡! 🥁'
  };
  function setInstrument(name){
    if(!HINTS[name]) return;
    activeInst = name;
    document.querySelectorAll('#inst-tabs [data-inst]').forEach(b => b.classList.toggle('on', b.getAttribute('data-inst') === name));
    document.querySelectorAll('[data-inst-panel]').forEach(p => { p.hidden = p.getAttribute('data-inst-panel') !== name; });
    if(hintEl) hintEl.textContent = HINTS[name];
    PH.sfx.tick();
  }

  document.addEventListener('DOMContentLoaded', function(){
    pianoEl = $('piano');
    xyloEl = $('xylo-bars');
    ukeEl = $('uke');
    drumEl = $('drum-kit');
    tabsEl = $('inst-tabs');
    hintEl = $('inst-hint');
    bossa = $('bossa');
    if(!pianoEl || !document.getElementById('screen-music')) return;

    buildPiano();
    buildXylo();
    bindGlissando(pianoEl);
    bindGlissando(xyloEl);
    bindUke();
    bindDrums();

    document.querySelectorAll('#inst-tabs [data-inst]').forEach(b => {
      PH.tap(b, () => setInstrument(b.getAttribute('data-inst')));
    });
    document.querySelectorAll('#season-tabs [data-season]').forEach(b => {
      PH.tap(b, () => setSeason(b.getAttribute('data-season')));
    });
    PH.tap($('radio-toggle'), toggleRadio);

    PH.sound.onMusic(on => {
      if(!bossa) return;
      if(on){
        if(radioOn){ PH.sound.duckBgm(true); const p = bossa.play(); if(p && p.catch) p.catch(()=>{}); Amb.start(season); }
      } else {
        try{ bossa.pause(); }catch(e){}
        Amb.stop();
      }
      updateRadioUI();
    });

    updateRadioUI();
    setInstrument('piano');
    inited = true;
  });

  PH.rooms.music = {
    onEnter(){
      if(!inited) return;
      updateRadioUI();
    },
    onLeave(){
      // 방을 나가면 라디오·앰비언스를 멈추고 집 BGM을 되살려요
      if(radioOn) stopRadio(true);
    }
  };

  PH.music = {
    get instrument(){ return activeInst; },
    get season(){ return season; },
    get radioOn(){ return radioOn; },
    get seasonInfo(){ return SEASONS[season]; },
    get seasonCount(){ return Object.keys(SEASONS).length; },
    setInstrument, setSeason, toggleRadio, startRadio, stopRadio,
    playNote(f, inst){ if(inst === 'xylo') playXylo(f); else playPiano(f); },
    playDrum, playUke: (i) => { const st = UKE_STRINGS[i] || UKE_STRINGS[0]; playUke(st.f, 0); }
  };
})();
