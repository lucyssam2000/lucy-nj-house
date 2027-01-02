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
      PH.toast('🎵 위의 🎵 음악을 켜면 라디오가 들려요');
      return;
    }
    if(K.playing) stopKaraoke(true);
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
    drum: '네 가지 드럼 패드를 톡톡! 🥁',
    karaoke: '노래를 고르고 ▶ 노래 시작! 마이크를 켜면 에코와 점수가 나와요 🎤'
  };
  function setInstrument(name){
    if(!HINTS[name]) return;
    if(activeInst === 'karaoke' && name !== 'karaoke'){ stopKaraoke(true); stopMic(); }
    activeInst = name;
    document.querySelectorAll('#inst-tabs [data-inst]').forEach(b => b.classList.toggle('on', b.getAttribute('data-inst') === name));
    document.querySelectorAll('[data-inst-panel]').forEach(p => { p.hidden = p.getAttribute('data-inst-panel') !== name; });
    if(hintEl) hintEl.textContent = HINTS[name];
    PH.sfx.tick();
  }

  /* ---------- 🎤 노래방 (공개 동요 4곜 · 온디바이스 오르골 반주 · 바운싱 자막 · 마이크 에코/점수) ---------- */
  const KNOTE = { 'C3':130.81,'D3':146.83,'E3':164.81,'F3':174.61,'G3':196.00,'A3':220.00,'B3':246.94,
    'C4':261.63,'D4':293.66,'E4':329.63,'F4':349.23,'G4':392.00,'A4':440.00,'B4':493.88,
    'C5':523.25,'D5':587.33,'E5':659.25,'F5':698.46,'G5':783.99,'A5':880.00,'B5':987.77,'C6':1046.50 };
  const SONGS = {
    star: { name:'반짝반짝 작은 별', emoji:'⭐', bpm:126, lines:[
      { text:'반짝반짝 작은 별', notes:[['C4',1],['C4',1],['G4',1],['G4',1],['A4',1],['A4',1],['G4',2]] },
      { text:'아름답게 비치네', notes:[['F4',1],['F4',1],['E4',1],['E4',1],['D4',1],['D4',1],['C4',2]] },
      { text:'동쪽 하늘에서도', notes:[['G4',1],['G4',1],['F4',1],['F4',1],['E4',1],['E4',1],['D4',2]] },
      { text:'서쪽 하늘에서도', notes:[['G4',1],['G4',1],['F4',1],['F4',1],['E4',1],['E4',1],['D4',2]] },
      { text:'반짝반짝 작은 별', notes:[['C4',1],['C4',1],['G4',1],['G4',1],['A4',1],['A4',1],['G4',2]] },
      { text:'아름답게 비치네', notes:[['F4',1],['F4',1],['E4',1],['E4',1],['D4',1],['D4',1],['C4',2]] }
    ]},
    butterfly: { name:'나비야', emoji:'🦋', bpm:134, lines:[
      { text:'나비야 나비야', notes:[['C4',1],['D4',1],['E4',1],['C4',1],['C4',1],['D4',1],['E4',1],['C4',1]] },
      { text:'이리 날아오너라', notes:[['E4',1],['F4',1],['G4',2],['E4',1],['F4',1],['G4',2]] },
      { text:'노랑나비 흰나비', notes:[['G4',1],['A4',1],['G4',1],['F4',1],['E4',1],['C4',1],[null,2]] },
      { text:'춤을 추며 오너라', notes:[['C4',1],['G4',1],['C4',2],['C4',1],['G4',1],['C4',2]] }
    ]},
    bear: { name:'곰 세 마리', emoji:'🐻', bpm:128, lines:[
      { text:'곰 세 마리가 한집에 있어', notes:[['G4',1],['E4',1],['G4',1],['E4',1],['G4',1],['G4',1],['E4',2],['D4',1],['E4',1],['D4',1],['E4',1],['C4',2]] },
      { text:'아빠 곰 엄마 곰 애기 곰', notes:[['E4',1],['G4',1],['G4',1],['E4',1],['D4',1],['C4',1],['D4',1],['C4',1],['D4',1],['E4',1],['C4',1],['C4',1]] },
      { text:'아빠 곰은 뚱뚱해', notes:[['E4',1],['G4',1],['G4',1],['E4',1],['D4',1],['C4',1],['D4',2]] },
      { text:'엄마 곰은 날씬해', notes:[['E4',1],['G4',1],['G4',1],['E4',1],['D4',1],['E4',1],['C4',2]] },
      { text:'애기 곰은 너무 귀여워', notes:[['C5',1],['C5',1],['A4',1],['G4',1],['A4',1],['G4',1],['E4',1],['G4',1]] },
      { text:'으쓱으쓱 잘한다', notes:[['G4',1],['G4',1],['A4',1],['G4',1],['E4',1],['D4',1],['C4',2]] }
    ]},
    birthday: { name:'생일 축하합니다', emoji:'🎂', bpm:118, lines:[
      { text:'생일 축하합니다', notes:[['G4',1],['G4',1],['A4',1],['G4',1],['C5',1],['B4',1]] },
      { text:'생일 축하합니다', notes:[['G4',1],['G4',1],['A4',1],['G4',1],['D5',1],['C5',1]] },
      { text:'생일 축하합니다', notes:[['G4',1],['G4',1],['G5',1],['E5',1],['C5',1],['B4',1],['A4',1]] },
      { text:'사랑하는 친구야', notes:[['F5',1],['F5',1],['E5',1],['C5',1],['D5',1],['C5',2]] }
    ]}
  };
  const K = {
    songId:'star', playing:false, finished:false, score:null, t0:0, totalDur:0,
    lines:[], notes:[], nextNote:0, timer:0, raf:0, lineIdx:-1, charEls:[], charTimes:[], activeChar:-1,
    ctx:null, bus:null, oscs:[],
    micOn:false, micState:'off', stream:null, src:null, analyser:null, buf:null, echoNodes:[],
    energy:0, energySum:0, energyN:0, cheer:0, claps:0
  };

  // ⏱️ 반주와 가사가 모두 이 한 시계(AudioContext.currentTime)만 보고 움직여요
  function kNow(){
    if(K.ctx && typeof K.ctx.currentTime === 'number') return K.ctx.currentTime;
    if(window.PH && PH.sound && PH.sound.ctx) return PH.sound.ctx.currentTime;
    return performance.now() / 1000;
  }
  function kEl(id){ return document.getElementById(id); }

  /* 반주 자동 편곡: 밝고 신나는 템포 + 코드(반주 화음) + 걷는 베이스 + 은은한 셰이커·브러시 리듬 */
  const CHORD_DEFS = { C:[60,64,67], F:[65,69,72], G:[67,71,74], Am:[69,72,76], Dm:[62,65,69], Em:[64,67,71] };
  const ROOT_BASS = { C:36, D:38, E:40, F:41, G:43, A:45, B:47 };
  function m2f(m){ return 440 * Math.pow(2, (m - 69) / 12); }
  function buildSong(id){
    const song = SONGS[id] || SONGS.star;
    const beat = 60 / song.bpm;
    const lines = []; const melody = [];
    let t = 0;
    song.lines.forEach(line => {
      let beats = 0;
      const noteTimes = [];
      line.notes.forEach(([n, b]) => {
        const ns = t + beats * beat, nd = b * beat;
        noteTimes.push({ n, start: ns, dur: nd });
        if(n && KNOTE[n]) melody.push({ kind:'lead', f: KNOTE[n], t: ns, dur: nd * 0.92, vol: 0.25 });
        beats += b;
      });
      const start = t, dur = beats * beat;
      lines.push({ text: line.text, start, dur, end: start + dur, noteTimes });
      t += dur;
    });
    const total = t;
    const bars = Math.ceil(Math.round(total / beat) / 4);
    // 한 마디(4박)마다 멜로디와 가장 잘 어울리는 코드 고르기
    const chords = [];
    for(let b = 0; b < bars; b++){
      const bs = b * 4 * beat, be = bs + 4 * beat;
      const pcs = melody.filter(n => n.t >= bs - 0.001 && n.t < be).map(n => {
        const m = Math.round(69 + 12 * Math.log2(n.f / 440));
        return ((m % 12) + 12) % 12;
      });
      let best = 'C', bestScore = -1;
      Object.keys(CHORD_DEFS).forEach(name => {
        const tonePcs = CHORD_DEFS[name].map(m => m % 12);
        let sc = 0;
        pcs.forEach(pc => { if(tonePcs.indexOf(pc) >= 0) sc += 1; });
        if(name === 'C') sc += 0.18;
        if(name === 'F' || name === 'G') sc += 0.06;
        if(sc > bestScore){ bestScore = sc; best = name; }
      });
      chords.push(best);
    }
    const acc = [];
    // 코드 스탭: 1박(쫀득) · 3박(가볍게) · 2.5박 살짝 콤핑
    for(let b = 0; b < bars; b++){
      const tones = CHORD_DEFS[chords[b]].map(m => m2f(m - 12));   // 도레미파솔 한 옥타브 아래
      const bs = b * 4 * beat;
      [0, 2].forEach((ob, k) => {
        if(bs + ob * beat >= total) return;
        tones.forEach(f => acc.push({ kind:'chord', f, t: bs + ob * beat, dur: beat * 1.25, vol: k === 0 ? 0.075 : 0.045 }));
      });
      if(bs + 2.5 * beat < total) tones.slice(0, 2).forEach(f => acc.push({ kind:'chord', f, t: bs + 2.5 * beat, dur: beat * 0.5, vol: 0.032 }));
    }
    // 걷는 베이스: 매 박 root → fifth → third → 다음 마디 root로 살랑 걷기
    for(let bar = 0; bar < bars; bar++){
      const name = chords[bar];
      const root = ROOT_BASS[name[0]] + 12;                        // C3~B3 근처
      const tones = CHORD_DEFS[name].map(m => m - 12);
      const third = tones[1], fifth = tones[2];
      const nextName = chords[(bar + 1) % bars];
      const nextRoot = ROOT_BASS[nextName[0]] + 12;
      const approach = nextRoot >= root ? nextRoot - 1 : nextRoot + 1;
      const seq = [root, fifth, third, approach];
      for(let q = 0; q < 4; q++){
        const bt = bar * 4 + q;
        if(bt * beat >= total - 0.04) break;
        acc.push({ kind:'bass', f: m2f(seq[q]), t: bt * beat, dur: beat * 0.82, vol: 0.15 });
      }
    }
    // 은은한 리듬: 셰이커 8분음표 · 부드러운 킥(1·3박) · 브러시(2·4박) — 스네어/거친 소리 없이 포근하게
    const n8 = Math.ceil(total / (beat / 2));
    for(let i = 0; i < n8; i++){
      const tt = i * (beat / 2), pos = i % 8;
      if(tt >= total - 0.02) break;
      acc.push({ kind:'hat', t: tt, dur: 0.04, vol: pos % 2 === 0 ? 0.042 : 0.026 });
      if(pos === 0 || pos === 4) acc.push({ kind:'kick', t: tt, dur: 0.16, vol: 0.16 });
      if(pos === 2 || pos === 6) acc.push({ kind:'brush', t: tt, dur: 0.09, vol: 0.042 });
    }
    const notes = melody.concat(acc).sort((a, b) => a.t - b.t);
    return { song, beat, lines, notes, chords, totalDur: total + 0.45 };
  }

  // 글자마다 '노래 시작 시각'을 멜로디 음 길이에 맞춰 배정 (글자 수가 음 수와 같으면 음 박자 그대로!)
  function buildCharTimes(line, count){
    const nt = (line.noteTimes || []).filter(x => x.n);
    if(count > 0 && nt.length === count){
      return nt.map(n => ({ s: n.start - line.start, e: n.start + n.dur - line.start }));
    }
    return Array.from({ length: count }, (_, i) => ({ s: line.dur * i / count, e: line.dur * (i + 1) / count }));
  }
  function kRenderLine(idx){
    const lineEl = kEl('karaoke-line'), nextEl = kEl('karaoke-next');
    if(!lineEl) return;
    K.charEls = []; K.charTimes = []; K.activeChar = -1;
    lineEl.innerHTML = '';
    const line = K.lines[idx];
    if(!line){ if(nextEl) nextEl.textContent = ''; return; }
    [...line.text].forEach(ch => {
      if(ch === ' '){ lineEl.appendChild(document.createTextNode(' ')); return; }
      const s = document.createElement('span');
      s.className = 'kchar'; s.textContent = ch; s.style.setProperty('--p', '0');
      lineEl.appendChild(s); K.charEls.push(s);
    });
    K.charTimes = buildCharTimes(line, K.charEls.length);
    if(nextEl){
      const nx = K.lines[idx + 1];
      nextEl.textContent = nx ? ('다음  ' + nx.text) : (K.finished ? '정말 멋져요! 👏' : '마지막 줄이에요!');
    }
  }
  function kUpdateLyrics(t){
    if(!K.lines.length) return;
    let idx = K.lines.findIndex(l => t >= l.start && t < l.end);
    if(idx < 0) idx = t < K.lines[0].start ? 0 : K.lines.length - 1;
    if(idx !== K.lineIdx){ K.lineIdx = idx; kRenderLine(idx); }
    const line = K.lines[idx];
    const lt = t - line.start;                 // 줄 시작부터 흐른 시간(초) — 반주 시계와 같은 시계예요
    const times = K.charTimes;
    let active = 0;
    for(let i = 0; i < K.charEls.length; i++){
      const sp = times[i] || { s: line.dur * i / Math.max(1, K.charEls.length), e: line.dur * (i + 1) / Math.max(1, K.charEls.length) };
      const p = Math.max(0, Math.min(1, (lt - sp.s) / Math.max(0.02, sp.e - sp.s)));
      K.charEls[i].style.setProperty('--p', p.toFixed(3));
      if(lt >= sp.s) active = i;
    }
    if(active !== K.activeChar){
      if(K.activeChar >= 0 && K.charEls[K.activeChar]) K.charEls[K.activeChar].classList.remove('hit');
      const cur = K.charEls[active];
      if(cur){ cur.classList.remove('hit'); void cur.offsetWidth; cur.classList.add('hit'); }
      K.activeChar = active;
    }
  }

  function kBus(){
    const c = K.ctx;
    if(!c) return null;
    if(!K.bus){ K.bus = c.createGain(); K.bus.gain.value = 0.62; K.bus.connect(c.destination); }
    return K.bus;
  }
  function kPlayNote(c, bus, f, t, dur, vol, kind){
    const g = c.createGain();
    const atk = kind === 'chord' ? 0.03 : kind === 'bass' ? 0.016 : 0.012;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol), t + atk);
    const rel = kind === 'chord' ? Math.max(0.5, dur * 1.5) : kind === 'bass' ? Math.max(0.32, dur * 1.25) : Math.max(0.42, dur * 1.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + rel);
    g.connect(bus);
    const partials = kind === 'bass'
      ? [[1, 1, 'sine'], [2, 0.14, 'triangle']]
      : kind === 'chord'
        ? [[1, 1, 'triangle'], [2, 0.22, 'sine'], [3, 0.05, 'sine']]
        : [[1, 1, 'triangle'], [2, 0.36, 'sine'], [3, 0.13, 'sine'], [4, 0.05, 'sine']];   // 반짝이는 리드(오르골 느낌)
    partials.forEach(([m, a, type]) => {
      const o = c.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f * m, t);
      const og = c.createGain(); og.gain.value = a;
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + rel + 0.06);
      K.oscs.push(o);
    });
  }
  function kPlayPerc(c, bus, kind, t, vol){
    if(kind === 'kick'){
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(145, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.22);
      K.oscs.push(o);
      return;
    }
    const src = c.createBufferSource();
    src.buffer = PH.sound.noiseBuffer(); src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    if(kind === 'hat'){ flt.frequency.value = 6200; flt.Q.value = 0.9; }
    else { flt.frequency.value = 1700; flt.Q.value = 0.7; }    // 부드러운 브러시
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, vol), t + (kind === 'hat' ? 0.006 : 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.05 : 0.12));
    src.connect(flt); flt.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.8); src.stop(t + 0.16);
  }
  function scheduleKaraokeNotes(){
    if(!K.ctx) return;
    const t = kNow();
    while(K.nextNote < K.notes.length && K.t0 + K.notes[K.nextNote].t <= t + 0.24){
      const n = K.notes[K.nextNote++];
      const bus = kBus();
      if(!bus) continue;
      const when = K.t0 + n.t;
      if(n.kind === 'hat' || n.kind === 'kick' || n.kind === 'brush') kPlayPerc(K.ctx, bus, n.kind, when, n.vol);
      else kPlayNote(K.ctx, bus, n.f, when, n.dur, n.vol, n.kind || 'lead');
    }
  }

  function updateKaraokeUI(){
    const root = $('karaoke'), play = $('karaoke-play'), mic = $('karaoke-mic'), score = $('karaoke-score');
    if(!root) return;
    root.classList.toggle('playing', K.playing);
    if(play){
      play.textContent = K.playing ? '⏹ 그만 부르기' : (K.finished ? '🔁 한 번 더!' : '▶ 노래 시작');
      play.classList.toggle('stop', K.playing);
    }
    if(mic){
      mic.textContent = K.micOn ? '🎤 마이크 끄기' : (K.micState === 'starting' ? '🎤 켜는 중…' : '🎤 마이크 켜기');
      mic.classList.toggle('on', K.micOn);
    }
    if(score) score.textContent = K.playing ? '🎶 열창 중…' : (K.finished && K.score ? `🎉 ${K.score}점!` : '🎤 점수 —');
    document.querySelectorAll('#karaoke-songs [data-song]').forEach(b => b.classList.toggle('on', b.getAttribute('data-song') === K.songId));
  }
  function kSetBars(pow){
    const bars = $('karaoke-bars'); if(!bars) return;
    const sec = kNow();
    const kids = bars.children;
    const p = Math.max(0, Math.min(1, pow));
    for(let i = 0; i < kids.length; i++){
      const w = 0.45 + 0.55 * Math.abs(Math.sin(sec * 6.5 + i * 0.85));
      kids[i].style.height = (14 + p * 82 * w).toFixed(1) + '%';
    }
  }
  function kUpdateMeter(){
    if(K.analyser && K.buf){
      K.analyser.getByteTimeDomainData(K.buf);
      let sum = 0;
      for(let i = 0; i < K.buf.length; i++){ const v = (K.buf[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / K.buf.length);
      K.energy = K.energy * 0.72 + Math.min(1, rms * 5.2) * 0.28;
      if(K.playing){ K.energySum += K.energy; K.energyN++; }
    } else {
      K.energy *= 0.86;
    }
    K.cheer *= 0.9;
    const pow = Math.min(1, K.energy * 0.9 + K.cheer * 0.75);
    kSetBars(pow);
  }

  function kFireworks(clapCheer){
    const fx = $('karaoke-fx'); if(!fx) return;
    const emojis = clapCheer ? ['👏','⭐','✨','🎉','💖'] : ['🌟','✨','🎉','💖','🎈','⭐','🎊'];
    const n = clapCheer ? 10 : 30;
    for(let i = 0; i < n; i++){
      const s = document.createElement('span');
      s.className = 'kfx';
      s.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const ang = Math.random() * Math.PI * 2;
      const dist = 26 + Math.random() * 90;
      s.style.left = (42 + Math.random() * 16) + '%';
      s.style.top = (30 + Math.random() * 30) + '%';
      s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 18) + 'px');
      s.style.animationDelay = (Math.random() * 0.28) + 's';
      fx.appendChild(s);
      setTimeout(() => { try{ s.remove(); }catch(e){} }, 2500);
    }
  }
  function finishKaraoke(){
    K.playing = false;
    cancelAnimationFrame(K.raf); K.raf = 0;
    clearInterval(K.timer); K.timer = 0;
    K.finished = true;
    const avg = K.energyN ? K.energySum / K.energyN : 0;
    const voiceBonus = K.micOn ? Math.round(avg * 55) : 0;
    const clapBonus = Math.round(K.claps * 0.7);
    K.score = Math.max(95, Math.min(100, 95 + Math.min(5, Math.round(voiceBonus * 0.6 + clapBonus))));
    if(K.micOn && avg > 0.25) K.score = Math.min(100, K.score + 1);
    K.energy = 0;
    // 반주 정리
    K.oscs.forEach(o => { try{ o.stop(); }catch(e){} }); K.oscs = [];
    if(K.bus){ try{ K.bus.disconnect(); }catch(e){} K.bus = null; }
    if(!radioOn) PH.sound.duckBgm(false);
    const score = $('karaoke-score');
    if(score) score.textContent = `🎉 ${K.score}점!`;
    const nextEl = $('karaoke-next');
    if(nextEl) nextEl.textContent = K.score >= 100 ? '완벽해요! 👑✨' : (K.score >= 98 ? '정말 멋져요! 👏' : '신나게 불렀어요! 🎶');
    K.charEls.forEach(el => el.style.setProperty('--p', '1'));
    kFireworks(false);
    PH.sfx.sparkle();
    PH.sfx.clap(0.8);
    kSetBars(0);
    updateKaraokeUI();
  }

  function stopKaraoke(silent){
    K.playing = false;
    cancelAnimationFrame(K.raf); K.raf = 0;
    clearInterval(K.timer); K.timer = 0;
    K.oscs.forEach(o => { try{ o.stop(); }catch(e){} }); K.oscs = [];
    if(K.bus){ try{ K.bus.disconnect(); }catch(e){} K.bus = null; }
    if(!radioOn) PH.sound.duckBgm(false);
    K.finished = false; K.score = null; K.lineIdx = -1; K.activeChar = -1;
    kRenderLine(0);
    kSetBars(0);
    updateKaraokeUI();
  }
  function startKaraoke(){
    if(K.playing){ stopKaraoke(false); return; }
    // 상단 🎵 음악이 꺼져 있어도 ▶ 노래 시작을 누르면 음악을 자동으로 켜고 반주를 시작해요
    if(!PH.sound.musicOn){
      PH.sound.toggleMusic();
      PH.toast('🎵 음악을 켜고 노래방 반주를 시작할게요!');
    }
    if(radioOn) stopRadio(true);
    K.ctx = PH.sound.ensure();
    const built = buildSong(K.songId);
    K.lines = built.lines; K.notes = built.notes; K.totalDur = built.totalDur; K.nextNote = 0;
    K.lineIdx = -1; K.activeChar = -1; K.finished = false; K.score = null;
    K.energy = 0; K.energySum = 0; K.energyN = 0; K.cheer = 0; K.claps = 0;
    PH.sound.duckBgm(true);
    K.t0 = kNow() + 0.35;
    K.playing = true;
    kRenderLine(0);
    updateKaraokeUI();
    kSetBars(0);
    PH.sfx.tick();
    scheduleKaraokeNotes();
    K.timer = setInterval(scheduleKaraokeNotes, 40);
    K.raf = requestAnimationFrame(karaokeLoop);
  }
  function karaokeLoop(){
    if(!K.playing){ K.raf = 0; return; }
    const t = kNow() - K.t0;
    scheduleKaraokeNotes();
    kUpdateLyrics(t);
    kUpdateMeter();
    if(t >= K.totalDur){ finishKaraoke(); return; }
    K.raf = requestAnimationFrame(karaokeLoop);
  }
  function selectSong(id){
    if(!SONGS[id] || id === K.songId) return;
    if(K.playing) stopKaraoke(true);
    K.songId = id; K.finished = false; K.score = null; K.lineIdx = -1;
    const built = buildSong(id);
    K.lines = built.lines; K.notes = built.notes; K.totalDur = built.totalDur; K.playing = false;
    K.charEls = []; K.activeChar = -1;
    kRenderLine(0);
    kSetBars(0);
    updateKaraokeUI();
    PH.sfx.tick();
  }

  function micFail(msg){
    K.micState = 'off'; K.micOn = false;
    const nextEl = $('karaoke-next');
    if(nextEl) nextEl.textContent = '👏 응원 박수와 함께 즐겨요!';
    PH.toast(msg, 2600);
    updateKaraokeUI();
  }
  function stopMic(){
    if(K.src){ try{ K.src.disconnect(); }catch(e){} K.src = null; }
    K.echoNodes.forEach(n => { try{ n.disconnect(); }catch(e){} }); K.echoNodes = [];
    if(K.stream){ try{ K.stream.getTracks().forEach(t => t.stop()); }catch(e){} K.stream = null; }
    K.analyser = null; K.buf = null; K.micOn = false; K.micState = 'off'; K.energy = 0;
    kSetBars(0);
    updateKaraokeUI();
  }
  function toggleMic(){
    if(K.micOn || K.micState === 'starting'){ stopMic(); PH.sfx.popSoft(); return; }
    const md = navigator.mediaDevices;
    if(!md || !md.getUserMedia){ micFail('이 브라우저에서는 마이크를 쓸 수 없어요 — 반주에 맞춰 👏 응원 박수로 즐겨요!'); return; }
    K.micState = 'starting'; updateKaraokeUI();
    md.getUserMedia({ audio: true }).then(stream => {
      const c = PH.sound.ensure();
      if(!c){ try{ stream.getTracks().forEach(t => t.stop()); }catch(e){} micFail('소리 장치를 열 수 없어요 — 반주와 자막으로 즐겨요!'); return; }
      const src = c.createMediaStreamSource(stream);
      const an = c.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.6;
      src.connect(an);
      // 노래방 에코: 은은하고 깔끔한 코인노래방 톤 (delay 0.19s · feedback 0.18 · wet 0.22)
      const dry = c.createGain(); dry.gain.value = 0.24;
      const send = c.createGain(); send.gain.value = 0.5;
      const delay = c.createDelay(0.6); delay.delayTime.value = 0.19;
      const fb = c.createGain(); fb.gain.value = 0.18;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      const wet = c.createGain(); wet.gain.value = 0.22;
      src.connect(dry); dry.connect(c.destination);
      src.connect(send); send.connect(delay); delay.connect(fb); fb.connect(delay);
      delay.connect(lp); lp.connect(wet); wet.connect(c.destination);
      K.stream = stream; K.src = src; K.analyser = an; K.buf = new Uint8Array(an.fftSize);
      K.echoNodes = [dry, send, delay, fb, lp, wet];
      K.micOn = true; K.micState = 'on';
      PH.toast('🎤 마이크 켜짐! 에코와 함께 신나게 불러 보아요');
      PH.sfx.bubble();
      updateKaraokeUI();
    }).catch(() => {
      micFail('마이크 권한이 없거나 쓸 수 없어요 — 반주에 맞춰 👏 응원 박수로 즐겨요!');
    });
  }
  function karaokeClap(){
    K.claps++;
    K.cheer = 1;
    PH.sfx.clap(1);
    kFireworks(true);
  }
  function initKaraokeUI(){
    if(!$('karaoke')) return;
    document.querySelectorAll('#karaoke-songs [data-song]').forEach(b => {
      PH.tap(b, () => selectSong(b.getAttribute('data-song')));
    });
    PH.tap($('karaoke-play'), startKaraoke);
    PH.tap($('karaoke-mic'), toggleMic);
    PH.tap($('karaoke-clap'), karaokeClap);
    K.lines = buildSong(K.songId).lines;
    K.notes = buildSong(K.songId).notes;
    K.totalDur = buildSong(K.songId).totalDur;
    kRenderLine(0);
    kSetBars(0);
    updateKaraokeUI();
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
    initKaraokeUI();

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
        if(K.playing) stopKaraoke(true);
      }
      updateRadioUI();
    });

    updateRadioUI();
    setInstrument('piano');
    inited = true;
  });

  // 🔇 v7.4 — 앱 숨김·종료(silenceAll) 때 라디오·노래방·계절 앰비언트까지 전부 즉시 정지
  PH.sound.onSilence(function(){
    if(radioOn) stopRadio(true);
    if(K.playing) stopKaraoke(true);
    if(K.micOn || K.micState !== 'off') stopMic();
    Amb.stop();
    if(bossa){ try{ bossa.pause(); bossa.currentTime = 0; }catch(e){} }
  });

  PH.rooms.music = {
    onEnter(){
      if(!inited) return;
      updateRadioUI();
    },
    onLeave(){
      // 방을 나가면 라디오·앰비언스·노래방(마이크 포함)을 멈추고 집 BGM을 되살려요
      if(radioOn) stopRadio(true);
      if(K.playing) stopKaraoke(true);
      if(K.micOn || K.micState !== 'off') stopMic();
    }
  };

  PH.music = {
    get instrument(){ return activeInst; },
    get season(){ return season; },
    get radioOn(){ return radioOn; },
    get seasonInfo(){ return SEASONS[season]; },
    get seasonCount(){ return Object.keys(SEASONS).length; },
    get karaoke(){ const ln = K.lines[K.lineIdx] || {}; return { song:K.songId, songName:(SONGS[K.songId] || {}).name, playing:K.playing, finished:K.finished, score:K.score, lineIdx:K.lineIdx, lineText:ln.text || '', lineStart:ln.start == null ? -1 : ln.start, lineDur:ln.dur || 0, clock: K.playing ? Math.max(0, kNow() - K.t0) : -1, totalDur:K.totalDur, songCount:Object.keys(SONGS).length, micOn:K.micOn, micState:K.micState, claps:K.claps, energy:K.energy }; },
    setInstrument, setSeason, toggleRadio, startRadio, stopRadio,
    startKaraoke, stopKaraoke, selectSong, toggleMic, stopMic, karaokeClap,
    get karaokeSongs(){ return Object.keys(SONGS).map(id => ({ id, name: SONGS[id].name, emoji: SONGS[id].emoji })); },
    playNote(f, inst){ if(inst === 'xylo') playXylo(f); else playPiano(f); },
    playDrum, playUke: (i) => { const st = UKE_STRINGS[i] || UKE_STRINGS[0]; playUke(st.f, 0); }
  };
})();
