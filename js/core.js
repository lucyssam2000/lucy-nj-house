/* =========================================================
   🏡 루시의 플레이하우스 — core.js
   상태 · 저장 · 사운드 · 내비게이션 · 코디(옷) 도우미
   ========================================================= */
(function(){
  'use strict';
  const PH = window.PH = window.PH || {};
  PH.rooms = PH.rooms || {};

  /* ---------- 저장소 ---------- */
  PH.store = {
    get(key, def){
      try{
        const raw = localStorage.getItem('playhouse.' + key + '.v1');
        return raw == null ? def : JSON.parse(raw);
      }catch(e){ return def; }
    },
    set(key, val){
      try{
        localStorage.setItem('playhouse.' + key + '.v1', JSON.stringify(val));
        return true;
      }catch(e){
        console.warn('localStorage save failed', key, e);
        return false;
      }
    }
  };

  PH.uid = function(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); };
  PH.rand = function(min, max){ return min + Math.random() * (max - min); };
  PH.pick = function(arr){ return arr[Math.floor(Math.random() * arr.length)]; };
  PH.todayStr = function(d){
    d = d || new Date();
    const p = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}.${p(d.getMonth()+1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  PH.fileStamp = function(d){
    d = d || new Date();
    const p = n => String(n).padStart(2,'0');
    return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
  };

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  let radioStatusTimer = null;
  function hideRadioStatus(){
    const rs = document.getElementById('radio-status');
    if(!rs) return;
    clearTimeout(radioStatusTimer);
    rs.classList.remove('show');
    rs.textContent = '';
  }
  PH.toast = function(msg, ms){
    const el = document.getElementById('toast');
    // 음악감상실에서는 무대(악기 탭·드럼 패드)를 가리지 않게 라디오 표시창 안 상태 줄에 띄워요
    const rs = document.body.dataset.screen === 'music' ? document.getElementById('radio-status') : null;
    if(rs){
      if(el){ el.classList.remove('show'); el.hidden = true; }
      rs.textContent = msg;
      rs.classList.remove('show');
      void rs.offsetWidth;
      rs.classList.add('show');
      clearTimeout(radioStatusTimer);
      radioStatusTimer = setTimeout(()=>{ rs.classList.remove('show'); }, ms || 1900);
      return;
    }
    if(!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(()=> el.classList.add('show'));
    toastTimer = setTimeout(()=>{
      el.classList.remove('show');
      setTimeout(()=>{ el.hidden = true; }, 260);
    }, ms || 1900);
  };

  /* ---------- 클릭/탭(스크롤 오터치 방지) : 일반 click으로만 실행 ---------- */
  PH.clickTap = function(el, fn){
    if(!el) return;
    el.addEventListener('click', function(e){
      try{ fn(e); }catch(err){ console.error(err); }
    });
  };

  /* ---------- 즉시 반응 탭 (pointerdown) — 스크롤 없는 버튼 전용 ---------- */
  PH.tap = function(el, fn){
    if(!el) return;
    let last = 0;
    el.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.cancelable) e.preventDefault();
      const now = performance.now();
      if(now - last < 60) return;
      last = now;
      el.classList.add('pressed');
      setTimeout(()=> el.classList.remove('pressed'), 140);
      try{ fn(e); }catch(err){ console.error(err); }
    });
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        try{ fn(e); }catch(err){ console.error(err); }
      }
    });
  };

  /* ---------- 캐릭터 · 코디(옷) ---------- */
  PH.chars = {
    lucy: { id:'lucy', name:'루시', tag:'집 주인', gender:'girl', img:'assets/char-lucy.webp' },
    lumi: { id:'lumi', name:'루미', tag:'놀러 온 친구', gender:'girl', img:'assets/char-lumi.webp' },
    rui:  { id:'rui',  name:'루이', tag:'놀러 온 친구', gender:'boy',  img:'assets/char-rui.webp' }
  };
  PH.styles = {
    girl: [
      { id:'dress',    name:'원피스',      emoji:'👗' },
      { id:'pinafore', name:'멜빵치마',    emoji:'👚' },
      { id:'teepants', name:'티셔츠+바지', emoji:'👕' }
    ],
    boy: [
      { id:'suspenders', name:'멜빵반바지', emoji:'🩳' },
      { id:'shirtpants', name:'셔츠+바지',  emoji:'👔' },
      { id:'hoodie',     name:'후드티',     emoji:'🧥' }
    ]
  };
  PH.outfitColors = {
    pink:     { id:'pink',     name:'핑크',   hex:'#ff9fc4', dark:'#e06f9b', cup:'#ffcfdf' },
    sky:      { id:'sky',      name:'하늘',   hex:'#8cc8ff', dark:'#5b9fe0', cup:'#cfe7ff' },
    yellow:   { id:'yellow',   name:'노랑',   hex:'#ffd75e', dark:'#d9ae35', cup:'#ffedb8' },
    mint:     { id:'mint',     name:'민트',   hex:'#8fe0c0', dark:'#57b591', cup:'#c9f2e2' },
    lavender: { id:'lavender', name:'라벤더', hex:'#bfa8ff', dark:'#9276e0', cup:'#e0d5ff' },
    cream:    { id:'cream',    name:'크림',   hex:'#f6e3c3', dark:'#c7ad86', cup:'#fff1da' }
  };
  const DEFAULT_OUTFITS = {
    lucy: { style:'pinafore', color:'lavender' },
    lumi: { style:'dress',    color:'pink' },
    rui:  { style:'suspenders', color:'sky' }
  };
  PH.state = PH.state || {};
  PH.state.outfits = Object.assign({}, DEFAULT_OUTFITS, PH.store.get('outfit', {}));
  PH.state.char = PH.store.get('char', 'lumi');
  if(!PH.chars[PH.state.char]) PH.state.char = 'lumi';

  PH.outfitOf = function(charId){
    const c = PH.chars[charId] || PH.chars.lumi;
    const o = PH.state.outfits[charId] || DEFAULT_OUTFITS[charId] || { style: PH.styles[c.gender][0].id, color:'pink' };
    const styles = PH.styles[c.gender];
    const style = styles.some(s => s.id === o.style) ? o.style : styles[0].id;
    const color = PH.outfitColors[o.color] ? o.color : 'pink';
    return { style, color };
  };
  PH.saveOutfit = function(charId, patch){
    const cur = PH.outfitOf(charId);
    PH.state.outfits[charId] = Object.assign({}, cur, patch);
    PH.store.set('outfit', PH.state.outfits);
    PH.refreshLooks();
  };
  PH.styleInfo = function(charId, styleId){
    const g = (PH.chars[charId] || PH.chars.lumi).gender;
    return PH.styles[g].find(s => s.id === styleId) || PH.styles[g][0];
  };
  PH.outfitLabel = function(charId){
    const o = PH.outfitOf(charId);
    const st = PH.styleInfo(charId, o.style);
    const col = PH.outfitColors[o.color];
    return `${st.emoji} ${st.name} · ${col.name}`;
  };

  /* 옷 모양 SVG (viewBox 0 0 200 268) */
  PH.outfitSvg = function(styleId, colorHex){
    const stroke = 'stroke="rgba(80,58,36,.28)" stroke-width="2.6" stroke-linejoin="round"';
    const dark = 'rgba(60,40,20,.16)';
    const light = 'rgba(255,255,255,.55)';
    const common = `fill="${colorHex}" ${stroke}`;
    switch(styleId){
      case 'dress':
        return `
          <path d="M62 24 Q74 10 86 17 L100 31 L114 17 Q126 10 138 24 Q146 62 142 112 L178 246 Q100 266 22 246 L58 112 Q54 62 62 24 Z" ${common}/>
          <path d="M86 17 Q100 37 114 17 L108 8 Q100 19 92 8 Z" fill="#fffdf8" ${stroke}/>
          <rect x="82" y="102" width="36" height="11" rx="4" fill="#fffdf8" opacity=".85"/>
          <path d="M84 130 L68 244 M100 130 L100 252 M116 130 L132 244" stroke="${dark}" stroke-width="2.4" fill="none"/>
          <path d="M74 60 Q88 68 92 84" stroke="${light}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'pinafore':
        return `
          <rect x="67" y="2" width="14" height="72" rx="4" ${common}/>
          <rect x="119" y="2" width="14" height="72" rx="4" ${common}/>
          <path d="M66 64 H134 V118 H66 Z" ${common}/>
          <path d="M58 112 H142 L172 246 Q100 264 28 246 Z" ${common}/>
          <circle cx="78" cy="78" r="3.4" fill="#fffdf8"/><circle cx="122" cy="78" r="3.4" fill="#fffdf8"/>
          <path d="M85 138 L70 246 M100 136 L100 254 M115 138 L130 246" stroke="${dark}" stroke-width="2.4" fill="none"/>
          <path d="M108 132 H138 L164 242 H152 Z" fill="${light}" opacity=".5"/>`;
      case 'teepants':
        return `
          <path d="M64 122 H136 L134 262 H108 L100 172 L92 262 H66 Z" fill="${colorHex}" ${stroke}/>
          <path d="M66 122 H134 L133 190 H67 Z" fill="${dark}" opacity=".55"/>
          <path d="M68 22 Q100 40 132 22 L166 44 L150 72 L136 60 V124 H64 V60 L50 72 L34 44 Z" ${common}/>
          <path d="M86 23 Q100 40 114 23 L107 15 Q100 26 93 15 Z" fill="#fffdf8" ${stroke}/>
          <path d="M78 58 Q92 66 96 84" stroke="${light}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'suspenders':
        return `
          <path d="M64 26 Q100 42 136 26 L168 48 L154 76 L140 62 V124 H60 V62 L46 76 L32 48 Z" fill="#fffaf1" ${stroke}/>
          <path d="M86 27 Q100 42 114 27 L107 18 Q100 30 93 18 Z" fill="#fffdf8" ${stroke}/>
          <rect x="72" y="0" width="14" height="120" rx="4" ${common}/>
          <rect x="114" y="0" width="14" height="120" rx="4" ${common}/>
          <path d="M58 116 H142 L144 174 L128 248 H106 L100 182 L94 248 H72 L56 174 Z" ${common}/>
          <circle cx="79" cy="112" r="4" fill="#fffdf8" ${stroke}/>
          <circle cx="121" cy="112" r="4" fill="#fffdf8" ${stroke}/>
          <path d="M100 122 V178" stroke="${dark}" stroke-width="2.4" fill="none"/>`;
      case 'shirtpants':
        return `
          <path d="M66 116 H134 L132 264 H106 L100 170 L94 264 H70 Z" fill="${colorHex}" ${stroke}/>
          <path d="M68 22 Q100 40 132 22 L166 44 L150 72 L136 60 V120 H64 V60 L50 72 L34 44 Z" ${common}/>
          <path d="M86 23 L100 46 L114 23 L106 14 L100 30 L94 14 Z" fill="#fffdf8" ${stroke}/>
          <circle cx="100" cy="66" r="2.6" fill="#fffdf8"/><circle cx="100" cy="86" r="2.6" fill="#fffdf8"/><circle cx="100" cy="106" r="2.6" fill="#fffdf8"/>
          <path d="M78 56 Q90 62 94 78" stroke="${light}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      case 'hoodie':
      default:
        return `
          <path d="M64 30 Q100 12 136 30 L170 52 L156 130 L142 122 V170 H58 V122 L44 130 L30 52 Z" ${common}/>
          <path d="M70 30 Q100 72 130 30 Q100 4 70 30 Z" fill="${colorHex}" ${stroke}/>
          <path d="M70 30 Q100 58 130 30 Q100 52 70 30 Z" fill="${dark}"/>
          <path d="M76 130 H124 L116 160 H84 Z" fill="${dark}"/>
          <path d="M93 58 Q92 76 90 90 M107 58 Q108 76 110 90" stroke="#fffdf8" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          <circle cx="90" cy="92" r="3" fill="#fffdf8"/><circle cx="110" cy="92" r="3" fill="#fffdf8"/>
          <path d="M70 58 Q84 68 86 88" stroke="${light}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
  };
  PH.charLookInner = function(charId){
    const c = PH.chars[charId] || PH.chars.lumi;
    const o = PH.outfitOf(charId);
    const col = PH.outfitColors[o.color];
    return `<img src="${c.img}" alt="${c.name}" draggable="false"><svg class="outfit-svg" viewBox="0 0 200 268" preserveAspectRatio="none" aria-hidden="true">${PH.outfitSvg(o.style, col.hex)}</svg>`;
  };
  PH.refreshLooks = function(root){
    (root || document).querySelectorAll('[data-look]').forEach(el => {
      const id = el.getAttribute('data-look');
      el.innerHTML = PH.charLookInner(id);
    });
    // 코디 배지 갱신
    document.querySelectorAll('[data-outfit-label]').forEach(el => {
      el.textContent = PH.outfitLabel(el.getAttribute('data-outfit-label'));
    });
    document.querySelectorAll('[data-oc-dot]').forEach(el => {
      const o = PH.outfitOf(el.getAttribute('data-oc-dot'));
      el.style.background = PH.outfitColors[o.color].hex;
    });
    document.querySelectorAll('[data-outfit-badge]').forEach(el => {
      const id = el.getAttribute('data-outfit-badge');
      const o = PH.outfitOf(id);
      const st = PH.styleInfo(id, o.style);
      el.textContent = `${st.emoji} ${st.name}·${PH.outfitColors[o.color].name}`;
    });
    document.dispatchEvent(new CustomEvent('ph:outfit'));
  };

  PH.charListeners = [];
  PH.onChar = function(fn){ PH.charListeners.push(fn); };
  PH.setChar = function(id){
    if(!PH.chars[id]) return;
    PH.state.char = id;
    PH.store.set('char', id);
    document.querySelectorAll('.who-card,.char-chip').forEach(b => {
      b.classList.toggle('selected', b.getAttribute('data-char') === id);
    });
    document.querySelectorAll('[data-current-look]').forEach(el => {
      el.setAttribute('data-look', id);
    });
    document.querySelectorAll('[data-current-name]').forEach(el => { el.textContent = PH.chars[id].name; });
    document.querySelectorAll('[data-current-label]').forEach(el => { el.textContent = PH.chars[id].name + ' · ' + PH.outfitLabel(id); });
    document.querySelectorAll('[data-outfit-badge]').forEach(el => { el.setAttribute('data-outfit-badge', id); });
    PH.refreshLooks();
    PH.charListeners.forEach(fn => { try{ fn(id); }catch(e){ console.error(e); } });
  };

  /* ---------- 사운드 (🎵 음악 · 🔊 효과음 완전 분리) ---------- */
  const Sound = PH.sound = {
    sfxOn: true,        // 효과음 (클리커·슬라임·악기·버튼)
    musicOn: true,      // 음악 (집 BGM · 라디오 보사노바)
    duck: false,        // 라디오 재생 중 집 BGM 일시정지
    ctx: null,
    master: null,       // 효과음 출력 gain
    bgm: null,
    bgmVol: 0.16,       // 집 BGM 기본 볼륨 (은은하게)
    _noise: null,
    musicListeners: [],
    init(){
      if(this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1.0;
      this.master.connect(this.ctx.destination);
      this.bgm = document.getElementById('bgm');
      return this.ctx;
    },
    ensure(){
      const c = this.init();
      if(c && c.state === 'suspended') c.resume().catch(()=>{});
      return c;
    },
    noiseBuffer(){
      const c = this.ctx;
      if(this._noise) return this._noise;
      const len = Math.floor(c.sampleRate * 1.2);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for(let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noise = buf;
      return buf;
    }
  };
  // 구버전 'sound' 키와 호환: 처음엔 둘 다 같은 값에서 시작
  const legacySound = PH.store.get('sound', true) !== false;
  Sound.sfxOn = PH.store.get('sfx', legacySound) !== false;
  Sound.musicOn = PH.store.get('music', legacySound) !== false;

  function ctxIfOn(){
    if(!Sound.sfxOn) return null;
    const c = Sound.ensure();
    return c || null;
  }
  function tone(o){
    const c = ctxIfOn(); if(!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f), t0);
    if(o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.dur);
    if(o.detune) osc.detune.setValueAtTime(o.detune, t0);
    const vol = Math.max(0.0002, o.vol == null ? 0.25 : o.vol);
    const atk = o.attack == null ? 0.004 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    if(o.lp){
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(o.lp, t0);
      if(o.lp2) flt.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp2), t0 + o.dur);
      flt.Q.value = o.q == null ? 0.8 : o.q;
      osc.connect(flt); flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(Sound.master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.04);
  }
  function noise(o){
    const c = ctxIfOn(); if(!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = Sound.noiseBuffer();
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = o.type || 'bandpass';
    flt.Q.value = o.q == null ? 1 : o.q;
    flt.frequency.setValueAtTime(Math.max(30, o.f || 1000), t0);
    if(o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + o.dur);
    const g = c.createGain();
    const vol = Math.max(0.0002, o.vol == null ? 0.15 : o.vol);
    const atk = o.attack == null ? 0.002 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(flt); flt.connect(g); g.connect(Sound.master);
    src.start(t0, Math.random()); src.stop(t0 + o.dur + 0.04);
  }
  PH.sfx = {
    tone, noise,
    squish(power){
      power = power || 1;
      const base = 170 + Math.random() * 70;
      tone({ f: base, f2: 62 + Math.random()*20, type:'sine', dur: .17, vol: Math.min(.4, .3 * power) });
      noise({ dur: .13, vol: .15 * power, type:'lowpass', f: 900, f2: 260, q: .8 });
      tone({ f: 420 + Math.random()*120, f2: 230, type:'triangle', dur: .06, vol: .09 * power });
    },
    bubble(){
      const f = 380 + Math.random() * 480;
      tone({ f, f2: f * 2.4, type:'sine', dur: .075, vol: .3 });
      noise({ dur: .022, vol: .08, type:'bandpass', f: 1400, q: 2 });
    },
    popSoft(){
      tone({ f: 560, f2: 190, type:'sine', dur: .085, vol: .28 });
      noise({ dur: .03, vol: .07, type:'lowpass', f: 1200 });
    },
    keyBlue(){
      noise({ dur: .02, vol: .4, type:'bandpass', f: 3600, q: 2.2 });
      tone({ f: 2500, f2: 1400, type:'square', dur: .018, vol: .055 });
      noise({ dur: .032, vol: .2, type:'bandpass', f: 1300, q: 1.3, delay: .036 });
      tone({ f: 270, f2: 150, type:'triangle', dur: .05, vol: .15, delay: .036 });
    },
    keyThock(){
      tone({ f: 230 + Math.random()*30, f2: 92, type:'sine', dur: .1, vol: .42 });
      noise({ dur: .065, vol: .23, type:'lowpass', f: 820, f2: 320, q: .8 });
      tone({ f: 128, f2: 68, type:'triangle', dur: .12, vol: .17 });
    },
    keySilent(){
      noise({ dur: .036, vol: .12, type:'lowpass', f: 850, q: .7 });
      tone({ f: 330 + Math.random()*30, f2: 235, type:'sine', dur: .055, vol: .14 });
    },
    keyBubble(){
      tone({ f: 270 + Math.random()*40, f2: 840, type:'sine', dur: .095, vol: .33 });
      noise({ dur: .04, vol: .08, type:'bandpass', f: 950, q: 2 });
    },
    plink(){
      tone({ f: 620 + Math.random()*120, f2: 900, type:'sine', dur: .12, vol: .2 });
      tone({ f: 1240, type:'sine', dur: .07, vol: .05 });
    },
    clack(power){
      // 또도독! 비즈·글리터를 슬라임에 툭툭 넣을 때 떨어지는 귀여운 소리
      power = power == null ? 1 : power;
      const base = 1450 + Math.random() * 550;
      for(let i = 0; i < 3; i++){
        const f = base * (0.82 + Math.random() * 0.32) * (1 - i * 0.05);
        const d = i * 0.052 + Math.random() * 0.012;
        tone({ f, f2: f * 0.6, type:'sine', dur: .034, vol: .17 * power, delay: d });
        noise({ dur: .016, vol: .11 * power, type:'bandpass', f: f, q: 6, delay: d });
      }
      tone({ f: 300, f2: 170, type:'sine', dur: .05, vol: .08 * power, delay: .012 });
    },
    crunch(power){
      // 자르르~ 또도독: 파츠가 많은 슬라임을 주무를 때 나는 은은하고 경쾌한 크런치
      power = power == null ? 1 : power;
      const n = 2 + Math.floor(Math.random() * 3);
      for(let i = 0; i < n; i++){
        const f = 1700 + Math.random() * 1800;
        const d = i * 0.03 + Math.random() * 0.01;
        noise({ dur: .022, vol: .07 * power, type:'bandpass', f, q: 3.5, delay: d });
        tone({ f, f2: f * 0.52, type:'sine', dur: .022, vol: .05 * power, delay: d });
      }
      noise({ dur: .12, vol: .04 * power, type:'highpass', f: 3800, attack: .02 });
    },
    clap(power){
      // 짝짝짝! 응원 박수 소리
      power = power == null ? 1 : power;
      for(let i = 0; i < 12; i++){
        const d = i * 0.042 + Math.random() * 0.02;
        noise({ dur: .05, vol: .085 * power, type:'bandpass', f: 1000 + Math.random() * 1000, q: 1.2, delay: d });
        noise({ dur: .03, vol: .045 * power, type:'highpass', f: 3000, delay: d + .01 });
      }
    },
    pour(){
      // 쪼르륵~ 맑고 리얼한 따르기: 물줄기 + 방울 톡톡 + 맑은 고음 살랑
      noise({ dur: .64, vol: .16, type:'bandpass', f: 720, f2: 1250, q: 2.2, attack: .04 });
      noise({ dur: .56, vol: .05, type:'highpass', f: 3200, attack: .06, delay: .05 });
      for(let i = 0; i < 9; i++){
        const f = 300 + Math.random()*520;
        tone({ f, f2: f*2.3, type:'sine', dur: .06, vol: .085, delay: .04 + i * .062 });
      }
      for(let i = 0; i < 4; i++){
        const fb = 1300 + Math.random()*900;
        tone({ f: fb, f2: fb*1.6, type:'sine', dur: .05, vol: .045, delay: .12 + i * .11 });
      }
    },
    steam(){ noise({ dur: .5, vol: .05, type:'highpass', f: 3000, attack: .08 }); },
    bell(freq, vol, dur){
      vol = vol == null ? .28 : vol;
      dur = dur == null ? 1.05 : dur;
      tone({ f: freq, type:'sine', dur, vol, attack: .005 });
      tone({ f: freq * 2, type:'sine', dur: dur * .6, vol: vol * .22 });
      tone({ f: freq * 3.01, type:'triangle', dur: dur * .26, vol: vol * .06 });
      noise({ dur: .02, vol: vol * .1, type:'highpass', f: 4200 });
    },
    chime(){
      const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760];
      PH.sfx.bell(PH.pick(scale), .2, .9);
    },
    sparkle(){
      [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => {
        PH.sfx.bell(f, .16, .7 + i * .15);
      });
      noise({ dur: .3, vol: .05, type:'highpass', f: 5000, attack: .05 });
    },
    horn(){
      tone({ f: 392, f2: 370, type:'square', dur: .2, vol: .12 });
      tone({ f: 392, f2: 370, type:'triangle', dur: .2, vol: .16 });
      tone({ f: 440, f2: 415, type:'square', dur: .3, vol: .12, delay: .27 });
      tone({ f: 440, f2: 415, type:'triangle', dur: .3, vol: .16, delay: .27 });
    },
    swoosh(){ noise({ dur: .22, vol: .09, type:'bandpass', f: 500, f2: 2200, q: 1.2 }); },
    boing(power){
      // 🌳 트램펄린 통통! 스프링이 튀는 소리
      power = power == null ? 1 : power;
      const base = 130 + Math.random() * 30;
      tone({ f: base, f2: base * 3.4, type:'sine', dur: .24, vol: Math.min(.4, .3 * power) });
      tone({ f: base * 2.1, f2: base * 1.1, type:'triangle', dur: .2, vol: Math.min(.2, .14 * power), delay: .03 });
      noise({ dur: .09, vol: .09 * power, type:'lowpass', f: 620, f2: 170, q: .8 });
    },
    sizzle(power){
      // 🌭 바베큐 지글지글
      power = power == null ? 1 : power;
      noise({ dur: .24, vol: .085 * power, type:'highpass', f: 3600, attack: .02 });
      noise({ dur: .12, vol: .06 * power, type:'bandpass', f: 4800 + Math.random() * 1800, q: 1.3 });
      for(let i = 0; i < 2; i++){
        noise({ dur: .018, vol: .08 * power, type:'bandpass', f: 2400 + Math.random() * 2600, q: 3, delay: Math.random() * .16 });
      }
    },
    yum(){
      // 😋 냠냠! 맛있는 소리
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ f, f2: f * 1.12, type:'triangle', dur: .16, vol: .22, delay: i * .09 });
      });
      noise({ dur: .12, vol: .05, type:'lowpass', f: 900, delay: .05 });
    },
    tick(){ tone({ f: 880, type:'sine', dur: .03, vol: .08 }); }
  };

  PH.sound.playBgm = function(){
    this.init();
    if(!Sound.musicOn || Sound.duck) return;
    if(Sound.bgm){
      Sound.bgm.volume = Sound.bgmVol;
      const p = Sound.bgm.play();
      if(p && p.catch) p.catch(()=>{});
    }
  };
  // 라디오 재생 중 집 BGM 덕킹(일시정지)
  PH.sound.duckBgm = function(duck){
    Sound.duck = !!duck;
    if(!Sound.bgm) return;
    if(Sound.duck){
      Sound.bgm.pause();
    } else if(Sound.musicOn){
      Sound.bgm.volume = Sound.bgmVol;
      const p = Sound.bgm.play();
      if(p && p.catch) p.catch(()=>{});
    }
  };
  PH.sound.syncButtons = function(){
    document.querySelectorAll('[data-music]').forEach(b => {
      b.textContent = Sound.musicOn ? '🎵 음악' : '🔇 음악';
      b.classList.toggle('on', Sound.musicOn);
      b.classList.toggle('off', !Sound.musicOn);
      b.setAttribute('aria-pressed', String(Sound.musicOn));
    });
    document.querySelectorAll('[data-sfx]').forEach(b => {
      b.textContent = Sound.sfxOn ? '🔊 효과음' : '🔇 효과음';
      b.classList.toggle('on', Sound.sfxOn);
      b.classList.toggle('off', !Sound.sfxOn);
      b.setAttribute('aria-pressed', String(Sound.sfxOn));
    });
  };
  PH.sound.toggleMusic = function(){
    Sound.musicOn = !Sound.musicOn;
    this.init();
    PH.store.set('music', Sound.musicOn);
    if(Sound.musicOn){
      if(!Sound.duck) this.playBgm();
    } else {
      if(Sound.bgm) Sound.bgm.pause();
    }
    Sound.musicListeners.forEach(fn => { try{ fn(Sound.musicOn); }catch(e){ console.error(e); } });
    this.syncButtons();
    if(Sound.sfxOn) PH.sfx.tick();
  };
  PH.sound.toggleSfx = function(){
    Sound.sfxOn = !Sound.sfxOn;
    this.init();
    PH.store.set('sfx', Sound.sfxOn);
    this.syncButtons();
    if(Sound.sfxOn) PH.sfx.tick();
  };
  PH.sound.onMusic = function(fn){ Sound.musicListeners.push(fn); };
  // (구버전 호환)
  PH.sound.toggle = function(){ this.toggleMusic(); };

  /* ---------- 반짝이 파티클 ---------- */
  PH.spawnSparks = function(container, x, y, count, emojis, dist){
    if(!container) return;
    count = count || 8;
    emojis = emojis || ['✨','💫','⭐','🌟'];
    dist = dist || 90;
    const rect = container.getBoundingClientRect();
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'spark-dot';
      s.textContent = PH.pick(emojis);
      const ang = Math.random() * Math.PI * 2;
      const r = dist * (0.45 + Math.random() * 0.75);
      s.style.left = (x - rect.left) + 'px';
      s.style.top = (y - rect.top) + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * r).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * r - 20).toFixed(1) + 'px');
      s.style.fontSize = PH.rand(13, 24).toFixed(0) + 'px';
      s.style.animationDelay = (Math.random() * 0.08) + 's';
      container.appendChild(s);
      setTimeout(()=> s.remove(), 1100);
    }
  };

  /* ---------- 캔버스 핏 도우미 ---------- */
  PH.fitCanvas = function(wrap, ratio, canvasList){
    if(!wrap) return { w:0, h:0 };
    const parent = wrap.parentElement;
    if(!parent) return { w:0, h:0 };
    const cs = getComputedStyle(parent);
    const availW = parent.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
    // wrap이 flex item인 경우 parent의 실제 컨텐츠 영역 사용
    const pr = parent.getBoundingClientRect();
    let availH = pr.height - parseFloat(cs.paddingTop || 0) - parseFloat(cs.paddingBottom || 0);
    // grid/flex gap 등은 무시 가능
    if(availW <= 0 || availH <= 0) return { w:0, h:0 };
    let w = availW, h = w / ratio;
    if(h > availH){ h = availH; w = h * ratio; }
    w = Math.max(60, Math.floor(w));
    h = Math.max(60, Math.floor(h));
    wrap.style.width = w + 'px';
    wrap.style.height = h + 'px';
    return { w, h };
  };

  /* ---------- 내비게이션 ---------- */
  PH.current = 'entry';
  PH.go = function(name){
    const prev = PH.current;
    if(prev !== name){
      const oldRoom = PH.rooms[prev];
      if(oldRoom && oldRoom.onLeave){ try{ oldRoom.onLeave(); }catch(err){ console.error(err); } }
    }
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
    document.body.dataset.screen = name;
    PH.current = name;
    document.querySelectorAll('.drawer').forEach(d => { d.hidden = true; });
    document.querySelectorAll('.modal').forEach(m => { m.hidden = true; });
    // 방을 옮기면 이전 방의 토스트가 새 방 무대 위에 남지 않게 정리해요
    const oldToast = document.getElementById('toast');
    if(oldToast){ oldToast.classList.remove('show'); oldToast.hidden = true; }
    hideRadioStatus();
    const room = PH.rooms[name];
    if(room && room.onEnter){
      try{ room.onEnter(); }catch(err){ console.error(err); }
    }
    if(name === 'map' && PH.frames && PH.frames.render){
      try{ PH.frames.render(); }catch(err){ console.error(err); }
    }
  };

  /* ---------- 전역 위임 ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    document.querySelectorAll('[data-home]').forEach(b => PH.tap(b, ()=> PH.go('map')));
    // 집 단면 맵의 방문은 절대 pointerdown으로 열지 않음: 이동 없는 순수 click만 (스크롤 오터치 방지)
    document.querySelectorAll('[data-go]').forEach(b => PH.clickTap(b, ()=>{ PH.sfx.popSoft(); PH.go(b.getAttribute('data-go')); }));
    document.querySelectorAll('[data-music]').forEach(b => PH.tap(b, ()=> PH.sound.toggleMusic()));
    document.querySelectorAll('[data-sfx]').forEach(b => PH.tap(b, ()=> PH.sound.toggleSfx()));
    PH.sound.syncButtons();
  });
})();
