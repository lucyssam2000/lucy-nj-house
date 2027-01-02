/* =========================================================
   🏡 루시의 뉴저지 하얀 집 — core.js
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

  /* ---------- 캐릭터 · 방문자 이름 ---------- */
  PH.chars = {
    lucy: { id:'lucy', name:'루시', tag:'집 주인 · 호스트', gender:'girl', img:'assets/char-lucy.webp', host:true },
    lumi: { id:'lumi', name:'루미', tag:'놀러 온 친구', gender:'girl', img:'assets/char-lumi.webp?v=7.3' },
    rui:  { id:'rui',  name:'루이', tag:'놀러 온 친구', gender:'boy',  img:'assets/char-rui.webp?v=7.3' }
  };
  PH.guests = ['lumi', 'rui'];

  PH.state = PH.state || {};
  PH.state.char = PH.store.get('char', 'lumi');
  if(PH.state.char !== 'lumi' && PH.state.char !== 'rui') PH.state.char = 'lumi';
  const savedName = PH.store.get('name', '');
  PH.state.name = (typeof savedName === 'string' ? savedName : '').trim().slice(0, 10);

  // 방문자가 직접 쓴 이름 (빈칸이면 고른 친구 이름을 그대로 써요)
  PH.getEnteredName = function(){ return PH.state.name || ''; };
  PH.displayName = function(){
    return PH.state.name || (PH.chars[PH.state.char] || PH.chars.lumi).name;
  };
  PH.setName = function(raw){
    const v = String(raw == null ? '' : raw).trim().slice(0, 10);
    PH.state.name = v;
    PH.store.set('name', v);
    document.dispatchEvent(new CustomEvent('ph:name'));
    return v;
  };

  PH.charLookInner = function(charId){
    const c = PH.chars[charId] || PH.chars.lumi;
    return `<img src="${c.img}" alt="${c.name}" draggable="false">`;
  };
  PH.refreshLooks = function(root){
    (root || document).querySelectorAll('[data-look]').forEach(el => {
      const id = el.getAttribute('data-look');
      el.innerHTML = PH.charLookInner(id);
    });
    document.dispatchEvent(new CustomEvent('ph:look'));
  };

  PH.charListeners = [];
  PH.onChar = function(fn){ PH.charListeners.push(fn); };
  PH.setChar = function(id){
    if(id !== 'lumi' && id !== 'rui') id = 'lumi';
    PH.state.char = id;
    PH.store.set('char', id);
    document.querySelectorAll('.who-card,.char-chip').forEach(b => {
      b.classList.toggle('selected', b.getAttribute('data-char') === id);
    });
    document.querySelectorAll('[data-current-look]').forEach(el => {
      el.setAttribute('data-look', id);
    });
    document.querySelectorAll('[data-current-name]').forEach(el => { el.textContent = PH.chars[id].name; });
    PH.refreshLooks();
    PH.charListeners.forEach(fn => { try{ fn(id); }catch(e){ console.error(e); } });
  };

  /* ---------- 호스트 루시 — 모든 방에 늘 곁에 (말풍선 + 통통·박수, 음성 없음) ---------- */
  const HOST_LINES = {
    slime:      ['우와 잘한다!', '{name}, 쫀득쫀득~', '슬라임이 반짝반짝!', '같이 놀자~'],
    keycap:     ['딸깍딸깍! 좋아~', '우와 잘한다!', '{name}, 예쁜 키캡!', '같이 놀자~'],
    dress:      ['{name}, 너무 예뻐!', '공주님 같아~', '우와 잘한다!', '같이 놀자~'],
    tea:        ['냠냠 맛있겠다!', '우와 잘한다!', '{name}, 멋져!', '같이 놀자~'],
    art:        ['우와 잘한다!', '{name}, 그림이 멋져!', '색이 예뻐~', '같이 놀자~'],
    music:      ['우와 잘한다!', '{name}, 노래 좋아!', '같이 놀자~', '음악이 신나~'],
    stars:      ['별이 반짝반짝!', '{name}, 별자리 예뻐!', '우와 잘한다!', '같이 놀자~'],
    snap:       ['찰칵! 너무 예뻐!', '{name}, 사진 잘 나왔다!', '우와 잘한다!', '기념사진 찍자~'],
    trampoline: ['우와 잘한다! 높이 뛰어!', '{name}, 통통!', '같이 놀자~', '더 높이!'],
    bbq:        ['지글지글 맛있겠다!', '{name}, 잘 굽는다!', '우와 잘한다!', '같이 먹자~'],
    garden:     ['{name}, 꽃밭 너무 예뻐!', '꽃이 활짝!', '우와 잘한다!', '같이 놀자~'],
    nature:     ['{name}, 반짝이는 보물 찾았네!', '우와 잘한다!', '돌멩이가 예뻐~', '같이 찾아보자~']
  };
  PH.host = (function(){
    let hideTimer = 0, lastPick = 0, lastText = '';
    function corner(){
      const scr = document.querySelector('.screen.active');
      return scr ? scr.querySelector('.host-corner') : null;
    }
    function key(){
      const scr = document.body.dataset.screen;
      if(scr === 'backyard') return (window.YARD && window.YARD.tab) || 'trampoline';
      return scr;
    }
    function say(text, ms){
      const c = corner();
      if(!c || !text) return false;
      const b = c.querySelector('.host-bubble');
      if(!b) return false;
      b.textContent = text;
      b.classList.add('show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => b.classList.remove('show'), ms || 2400);
      return true;
    }
    function line(k){
      const pool = HOST_LINES[k] || HOST_LINES.art;
      let t = PH.pick(pool);
      if(t === lastText && pool.length > 1) t = pool[(pool.indexOf(t) + 1) % pool.length];
      lastText = t;
      return t.replace(/\{name\}/g, PH.displayName());
    }
    function pop(c, cls){
      if(!c) return;
      c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls);
      setTimeout(() => c.classList.remove(cls), 700);
    }
    function react(){
      const c = corner();
      if(!c) return;
      const b = c.querySelector('.host-bubble');
      const now = performance.now();
      if(b && b.classList.contains('show') && now - lastPick < 700){
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => b.classList.remove('show'), 2400);
        pop(c, 'hop');
        return;
      }
      lastPick = now;
      say(line(key()));
      pop(c, (Math.random() < 0.5 ? 'hop' : 'clap'));
    }
    function greet(){
      const t = line(key());
      if(say(t, 2600)) pop(corner(), 'hop');
    }
    return { say, react, greet, lines: HOST_LINES, get activeKey(){ return key(); } };
  })();

  /* ---------- 사운드 (🎵 음악 · 🔊 효과음 완전 분리) ---------- */
  const Sound = PH.sound = {
    // 🔇 v7.4 — 모든 앱은 소리 OFF에서 시작 (사용자가 직접 켤 때만)
    sfxOn: false,       // 효과음 (클리커·슬라임·악기·버튼)
    musicOn: false,     // 음악 (집 BGM · 라디오 보사노바)
    duck: false,        // 라디오 재생 중 집 BGM 일시정지
    ctx: null,
    master: null,       // 효과음 출력 gain
    masterBase: 1.0,
    bgm: null,
    bgmVol: 0.16,       // 집 BGM 기본 볼륨 (은은하게)
    _noise: null,
    musicListeners: [],
    stoppers: [],       // 소리 OFF·앱 숨김 시 즉시 멈출 루프(효과음 계열)
    silenceHooks: [],   // 앱 숨김·종료 시 추가로 멈출 것(라디오·노래방 등)
    init(){
      if(this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.masterBase;
      // 부드러운 리미터(컴프레서) — 효과음을 크게 올려도 찌그러지지 않고 또렷하게!
      try{
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 24;
        comp.ratio.value = 8;
        comp.attack.value = 0.003;
        comp.release.value = 0.2;
        const out = this.ctx.createGain();
        out.gain.value = 1.22;
        this.master.connect(comp);
        comp.connect(out);
        out.connect(this.ctx.destination);
        this.comp = comp; this.out = out;
      }catch(e){
        this.master.connect(this.ctx.destination);
      }
      this.bgm = document.getElementById('bgm');
      return this.ctx;
    },
    ensure(){
      const c = this.init();
      // 🔇 v7.4 — 소리·음악이 모두 OFF면 깨우지 않는다
      if(c && c.state === 'suspended' && (this.sfxOn || this.musicOn)) c.resume().catch(()=>{});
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
  // 🔇 v7.4 — 이전에 저장된 '켬' 상태는 무시한다. 페이지를 열면 늘 소리 OFF로 시작.
  Sound.sfxOn = false;
  Sound.musicOn = false;

  /* ---------- 🔇 v7.4 — 모든 소리 즉시 정지 도우미 ---------- */
  Sound.addStopper = function(fn){
    if(typeof fn === 'function' && this.stoppers.indexOf(fn) < 0) this.stoppers.push(fn);
  };
  Sound.onSilence = function(fn){
    if(typeof fn === 'function' && this.silenceHooks.indexOf(fn) < 0) this.silenceHooks.push(fn);
  };
  Sound.stopAllLoops = function(){
    this.stoppers.slice().forEach(fn => { try{ fn(); }catch(e){ console.error(e); } });
  };
  Sound.muteMaster = function(v){
    if(!this.ctx || !this.master) return;
    try{
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(v, t);
      this.master.gain.value = v;
    }catch(e){}
  };
  Sound.suspendCtx = function(){
    try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }catch(e){}
  };
  // 🔇 앱을 나가거나 숨기거나 닫을 때: <audio>·라디오·노래방·앰비언트·효과음 전부 즉시 정지
  Sound.silenceAll = function(){
    // 1) 먼저 플래그를 내려 어떤 콜백도 다시 재생하지 못하게 한다
    Sound.sfxOn = false; Sound.musicOn = false;
    // 2) <audio> 전부 정지·되감기
    document.querySelectorAll('audio').forEach(a => {
      try{ a.pause(); }catch(e){}
      try{ a.currentTime = 0; }catch(e){}
    });
    // 3) 루프·라디오·노래방·앰비언트 정지
    try{ this.stopAllLoops(); }catch(e){}
    this.silenceHooks.slice().forEach(fn => { try{ fn(); }catch(e){ console.error(e); } });
    Sound.musicListeners.forEach(fn => { try{ fn(false); }catch(e){} });
    // 4) 효과음 마스터 0 + 컨텍스트 정지
    this.muteMaster(0);
    this.suspendCtx();
    try{ this.syncButtons(); }catch(e){}
  };
  document.addEventListener('visibilitychange', function(){ if(document.hidden) Sound.silenceAll(); });
  window.addEventListener('pagehide', function(){ Sound.silenceAll(); });
  window.addEventListener('beforeunload', function(){ Sound.silenceAll(); });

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
      // 쫀득~ 말랑: 둥글고 부드러운 저-중역 소리만 (거친 노이즈 없이) · 폰 스피커에서도 쫀득하게 들리도록 볼륨 UP
      power = power || 1;
      const base = 150 + Math.random() * 50;
      tone({ f: base, f2: 76 + Math.random()*16, type:'sine', dur: .19, vol: Math.min(.78, .5 * power), attack: .012 });
      tone({ f: base * 2.05, f2: base * 0.92, type:'triangle', dur: .13, vol: Math.min(.34, .2 * power), attack: .01, delay: .012, lp: 900 });
      noise({ dur: .09, vol: Math.min(.22, .105 * power), type:'lowpass', f: 520, f2: 190, q: .5, attack: .012 });
    },
    bubble(boost){
      // 💧 뽕! 뽕! 물방울 — 크고 통통하게 터지는 소리
      boost = boost == null ? 1 : boost;
      const f = 380 + Math.random() * 480;
      tone({ f, f2: f * 2.5, type:'sine', dur: .1, vol: Math.min(1.05, .5 * boost), attack: .004 });
      tone({ f: f * 0.5, f2: f * 1.55, type:'sine', dur: .14, vol: Math.min(.66, .21 * boost), attack: .008, delay: .014 });
      noise({ dur: .026, vol: Math.min(.42, .125 * boost), type:'bandpass', f: 1400, q: 2 });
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
    keyPudding(){
      // 🍮 쫀득 푸딩 — 몽글몽글 올라갔다 내려오는 젤리 소리
      const f = 235 + Math.random()*30;
      tone({ f, f2: f * 1.72, type:'sine', dur: .13, vol: .3, attack: .008 });
      tone({ f: f * 0.55, f2: f * 0.86, type:'triangle', dur: .15, vol: .13, attack: .012, delay: .01, lp: 900 });
      noise({ dur: .05, vol: .045, type:'lowpass', f: 620, f2: 240, q: .5, attack: .01 });
    },
    keyDrop(){
      // 💧 물방울 — 동글동글 방울 톡
      const f = 540 + Math.random()*150;
      tone({ f, f2: f * 2.0, type:'sine', dur: .095, vol: .3, attack: .004 });
      tone({ f: f * 1.5, type:'sine', dur: .055, vol: .06, delay: .022 });
    },
    keyMarimba(){
      // 🪵 맑은 마림바 — 나무 건반의 따뜻한 또롱
      const f = PH.pick([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]);
      tone({ f, type:'sine', dur: .36, vol: .3, attack: .004 });
      tone({ f: f * 4, type:'sine', dur: .09, vol: .08, attack: .003 });
      tone({ f: f * 2, type:'triangle', dur: .14, vol: .06, attack: .004, delay: .004, lp: 2600 });
      noise({ dur: .025, vol: .05, type:'lowpass', f: 1400, q: .8 });
    },
    keyWood(){
      // 🥢 나무 탁탁 — 통나무 탁 하는 둥근 소리
      const f = 315 + Math.random()*60;
      tone({ f, f2: f * 0.55, type:'sine', dur: .1, vol: .32, attack: .003 });
      tone({ f: f * 1.9, f2: f * 0.9, type:'triangle', dur: .045, vol: .1, attack: .002 });
      noise({ dur: .04, vol: .08, type:'bandpass', f: 900, q: 1.3 });
    },
    keyChime(){
      // 🔔 유리 차임 — 부드러운 유리 방울 (높은 배음만 줄여 포근하게)
      const f = PH.pick([1046.5, 1174.66, 1318.51]);
      tone({ f, type:'sine', dur: .5, vol: .16, attack: .006, lp: 2400 });
      tone({ f: f * 1.5, type:'sine', dur: .26, vol: .05, attack: .006, lp: 2400 });
      tone({ f: f * 0.5, type:'sine', dur: .2, vol: .04 });
    },
    keyJelly(){
      // 🍬 통통 젤리 — 말랑하게 튀어 오르는 소리
      const base = 175 + Math.random()*30;
      tone({ f: base, f2: base * 2.85, type:'sine', dur: .17, vol: .3, attack: .008 });
      tone({ f: base * 2, f2: base * 1.2, type:'triangle', dur: .14, vol: .09, attack: .006, delay: .02, lp: 1100 });
      noise({ dur: .05, vol: .04, type:'lowpass', f: 700, f2: 260, q: .5 });
    },
    keyCrisp(){
      // ⚡ 경쾌한 클릭 — 맑고 또렷한 한 방
      tone({ f: 1250 + Math.random()*120, f2: 700, type:'triangle', dur: .038, vol: .22, attack: .002 });
      noise({ dur: .02, vol: .16, type:'bandpass', f: 2400, q: 1.8 });
      tone({ f: 220, f2: 150, type:'sine', dur: .055, vol: .2, delay: .018 });
    },
    keyBell(){
      // 🎐 부드러운 벨 — 포근한 종소리
      const f = PH.pick([659.25, 783.99, 880]);
      tone({ f, type:'sine', dur: .64, vol: .23, attack: .01 });
      tone({ f: f * 2.01, type:'sine', dur: .38, vol: .065, attack: .008 });
      tone({ f: f * 3.0, type:'sine', dur: .18, vol: .028, attack: .005 });
    },
    plink(){
      // 💧 톡 — 부드러운 물방울 한 방울 (날카로운 금속음 없이)
      const f = 520 + Math.random()*160;
      tone({ f, f2: f * 1.55, type:'sine', dur: .13, vol: .16, attack: .006, lp: 1800 });
    },
    water(boost){
      // 💧 물방울 톡톡 — 크림·관찰·보석 등 어디에나 쓰는 가장 부드러운 소리
      boost = boost == null ? 1 : boost;
      const n = 2 + Math.floor(Math.random() * 2);
      for(let i = 0; i < n; i++){
        const d = i * (0.055 + Math.random() * 0.03);
        const f = 520 + Math.random() * 420;
        tone({ f, f2: f * 1.9, type:'sine', dur: .11, vol: Math.min(.3, .17 * boost), attack: .005, delay: d, lp: 2000 });
      }
    },
    wood(){
      // 🪵 퉁 — 나무를 손끝으로 톡 두드리는 포근한 소리 (재질감 있는 저음)
      const f = 230 + Math.random() * 60;
      tone({ f, f2: f * 0.68, type:'sine', dur: .13, vol: .2, attack: .004, lp: 1100 });
      tone({ f: f * 1.9, f2: f * 1.0, type:'triangle', dur: .05, vol: .05, attack: .003, lp: 1400 });
      noise({ dur: .03, vol: .035, type:'lowpass', f: 700, q: .6 });
    },
    cream(){
      // 🥣 보들보들 — 휘핑크림을 골고루 바를 때 나는 부드러운 크림 스르륵 소리
      noise({ dur: .42, vol: .1, type:'lowpass', f: 620, f2: 300, q: .6, attack: .05 });
      noise({ dur: .3, vol: .05, type:'bandpass', f: 460, f2: 250, q: .8, attack: .06, delay: .06 });
      tone({ f: 168, f2: 214, type:'sine', dur: .3, vol: .09, attack: .05, lp: 700 });
      for(let i = 0; i < 3; i++){
        const f = 430 + Math.random() * 260;
        tone({ f, f2: f * 1.7, type:'sine', dur: .09, vol: .07, attack: .01, delay: .1 + i * .09, lp: 1600 });
      }
    },
    clack(power){
      // 톡! 동그랗게 톡톡 — 비즈·파츠를 슬라임에 넣을 때: 동글동글한 통통 소리
      power = power == null ? 1 : power;
      const base = 205 + Math.random() * 55;
      tone({ f: base, f2: base * 0.56, type:'sine', dur: .12, vol: Math.min(.6, .34 * power), attack: .006 });
      tone({ f: base * 2.2, f2: base * 1.15, type:'triangle', dur: .06, vol: Math.min(.2, .1 * power), attack: .005, delay: .008, lp: 1200 });
      noise({ dur: .055, vol: Math.min(.14, .075 * power), type:'lowpass', f: 520, f2: 180, q: .5, attack: .008 });
    },
    dough(power){
      // 🥟 반죽 통통통! 둥-둥-둥-둥! 탁자에 동글동글 쫀득쫀득 두드리는 소리 · 폰 스피커에서도 큼직하게
      power = power == null ? 1 : power;
      const n = 3 + Math.floor(Math.random() * 2);
      for(let i = 0; i < n; i++){
        const d = i * (0.085 + Math.random() * 0.028);
        const f = 138 + Math.random() * 55;
        tone({ f, f2: f * 0.5, type:'sine', dur: .16, vol: Math.min(1.0, .44 * power), attack: .008, delay: d });
        tone({ f: f * 2.35, f2: f * 1.12, type:'triangle', dur: .085, vol: Math.min(.36, .15 * power), attack: .006, delay: d + .006, lp: 1050 });
        noise({ dur: .09, vol: Math.min(.28, .1 * power), type:'lowpass', f: 460, f2: 150, q: .45, attack: .012, delay: d });
        // 어택: 손바닥이 탁자에 닿는 또렷한 통통
        noise({ dur: .028, vol: Math.min(.2, .06 * power), type:'bandpass', f: 620 + Math.random() * 160, q: 1.1, delay: d });
      }
      // 쫀득 늘어나는 꼬리 (아주 낮은 울림)
      tone({ f: 104, f2: 66, type:'sine', dur: .3, vol: Math.min(.5, .26 * power), attack: .035, delay: .04 });
    },
    crunch(power){
      // (예전 '칭칭이/찡찡이' 거친 소리를 없애고 반죽 두드리는 쫀득 소리로 바꿨어요)
      this.dough(power);
    },
    slice(times){
      // 🔪 쓱— 부드러운 케이크 써는 소리: 낮게 훑는 칼날 바람(필터드 노이즈) + 포근한 톡 (쇠소리·차임 없음)
      times = times == null ? 1 : times;
      for(let i = 0; i < times; i++){
        const d = i * 0.14;
        noise({ dur: .26, vol: .15, type:'bandpass', f: 1700, f2: 480, q: .8, attack: .06, delay: d });
        noise({ dur: .2, vol: .08, type:'lowpass', f: 1100, f2: 380, q: .6, attack: .05, delay: d + .02 });
        tone({ f: 205, f2: 118, type:'sine', dur: .1, vol: .15, attack: .012, delay: d + .11, lp: 800 });
        noise({ dur: .07, vol: .05, type:'lowpass', f: 560, q: .7, attack: .012, delay: d + .12 });
      }
    },
    sliceTick(){
      // 칼날이 케이크를 스쳐 지나가는 자잘한 소리 (아주 부드러운 필터드 노이즈)
      noise({ dur: .07, vol: .055, type:'lowpass', f: 1500, f2: 800, q: .7, attack: .02 });
    },
    hammer(strikes){
      // 🔨 탕! 탕! — 돌을 망치로 내리치는 나무·돌 느낌의 둥근 소리 (쇠소리·사각파 없음)
      strikes = strikes == null ? 1 : strikes;
      for(let i = 0; i < strikes; i++){
        const d = i * 0.16;
        tone({ f: 205 - i * 8, f2: 88, type:'sine', dur: .1, vol: .42, attack: .002, delay: d, lp: 1200 });
        noise({ dur: .05, vol: .26, type:'lowpass', f: 1500, f2: 500, q: .9, attack: .002, delay: d });
        noise({ dur: .16, vol: .14, type:'bandpass', f: 900, f2: 420, q: 1.1, attack: .01, delay: d + .04 });
        tone({ f: 98, f2: 58, type:'sine', dur: .16, vol: .2, delay: d + .01, lp: 500 });
      }
    },
    rockBreak(){
      // 바위가 쩍- 갈라지며 보석이 드러나는 소리 — 낮고 포근한 울림 + 물방울 톡 (날카로운 챙챙 없음)
      noise({ dur: .3, vol: .24, type:'bandpass', f: 760, f2: 320, q: .9, attack: .02 });
      tone({ f: 196, f2: 130, type:'sine', dur: .28, vol: .16, attack: .01, lp: 900 });
      [392, 523.25].forEach((f, i) => tone({ f, type:'sine', dur: .5, vol: .085, attack: .01, delay: i * .06, lp: 1800 }));
      this.water(.9);
    },
    shutter(){
      // 📸 찰칵! — 카메라 셔터 소리 (부드러운 노이즈 중심)
      noise({ dur: .035, vol: .38, type:'bandpass', f: 2600, q: 1.3, attack: .002 });
      noise({ dur: .05, vol: .26, type:'lowpass', f: 2400, attack: .002, delay: .055 });
      tone({ f: 150, f2: 70, type:'triangle', dur: .07, vol: .3, attack: .002, lp: 900 });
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
      // 🎐 포근한 종 — 아주 부드러운 사인 한 음 (챙챙 튀는 배음 없이)
      vol = vol == null ? .28 : vol;
      dur = dur == null ? 1.05 : dur;
      tone({ f: freq, type:'sine', dur, vol: vol * .82, attack: .012, lp: 2000 });
      tone({ f: freq * 2, type:'sine', dur: dur * .5, vol: vol * .16, attack: .01, lp: 2200 });
    },
    chime(){
      // (v7.0) 챙챙 금속 차임 폐지 → 나무 퉁-퉁 두 음으로 교체
      this.wood();
      tone({ f: 294, f2: 262, type:'sine', dur: .2, vol: .13, attack: .01, delay: .085, lp: 1200 });
    },
    sparkle(){
      // (v7.0) 높은 반짝 차임 폐지 → 물방울 톡톡으로 교체
      this.water(1);
    },
    doorbell(){
      // 🛎️ 띵동~ — 조용하고 귀여운 두 음 도어벨 (부드러운 사인/트라이앵글 감쇠 · 낮은 볼륨)
      // 솔(G5) → 레(D5)로 살짝 내려앉는 포근한 초인종 소리
      const notes = [{ f: 783.99, d: 0 }, { f: 587.33, d: .30 }];
      notes.forEach(n => {
        tone({ f: n.f, type:'sine', dur: .9, vol: .085, attack: .014, delay: n.d, lp: 2600 });
        tone({ f: n.f * 2, type:'sine', dur: .44, vol: .026, attack: .012, delay: n.d });
        tone({ f: n.f * 3.0, type:'sine', dur: .2, vol: .01, attack: .01, delay: n.d });
        tone({ f: n.f / 2, type:'triangle', dur: .5, vol: .04, attack: .016, delay: n.d, lp: 900 });
      });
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
    crackle(power){
      // 🔥 모닥불 타닥타닥 — 장작 타는 소리
      power = power == null ? 1 : power;
      for(let i = 0; i < 3; i++){
        const d = Math.random() * .18;
        noise({ dur: .018 + Math.random() * .02, vol: (.045 + Math.random() * .06) * power, type:'bandpass', f: 1200 + Math.random() * 2600, q: 1.8, delay: d });
      }
      tone({ f: 92 + Math.random() * 40, f2: 58, type:'sine', dur: .13, vol: .045 * power });
      noise({ dur: .3, vol: .028 * power, type:'lowpass', f: 380, attack: .04 });
    },
    yum(){
      // 😋 냠냠! 맛있는 소리
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ f, f2: f * 1.12, type:'triangle', dur: .16, vol: .22, delay: i * .09 });
      });
      noise({ dur: .12, vol: .05, type:'lowpass', f: 900, delay: .05 });
    },
    tick(){ tone({ f: 420, f2: 330, type:'sine', dur: .045, vol: .07, attack: .003, lp: 1200 }); }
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
      // 🔇 v7.4 — 음악 OFF: 집 BGM·라디오·노래방·계절 앰비언트 전부 즉시 정지
      if(Sound.bgm){ try{ Sound.bgm.pause(); }catch(e){} try{ Sound.bgm.currentTime = 0; }catch(e){} }
    }
    Sound.musicListeners.forEach(fn => { try{ fn(Sound.musicOn); }catch(e){ console.error(e); } });
    if(!Sound.musicOn && !Sound.sfxOn) Sound.suspendCtx();
    this.syncButtons();
    if(Sound.sfxOn) PH.sfx.tick();
  };
  PH.sound.toggleSfx = function(){
    Sound.sfxOn = !Sound.sfxOn;
    this.init();
    PH.store.set('sfx', Sound.sfxOn);
    if(Sound.sfxOn){
      try{ if(Sound.ctx && Sound.ctx.state === 'suspended') Sound.ctx.resume().catch(()=>{}); }catch(e){}
      Sound.muteMaster(Sound.masterBase);
    } else {
      // 🔇 v7.4 — 소리 OFF: 루프 정지 + 효과음 마스터 0 (음악까지 꺼져 있으면 컨텍스트도 재움)
      Sound.stopAllLoops();
      Sound.muteMaster(0);
      if(!Sound.musicOn) Sound.suspendCtx();
    }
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
    // 방에 들어가면 호스트 루시가 반갑게 맞아요 (말풍선 + 통통)
    const scrEl = document.getElementById('screen-' + name);
    if(scrEl && scrEl.querySelector('.host-corner')){
      requestAnimationFrame(() => { try{ PH.host.greet(); }catch(err){ console.error(err); } });
    }
  };

  /* ---------- 호스트 루시 반응 (모든 방의 버튼·캔버스·놀이 영역 톡!) ---------- */
  const HOST_TRIGGER = 'button, canvas, select, input, [role="button"], .tramp-scene, .bbq-grate, .camp-cook, .garden-lawn, .piano, .xylo-bars, .inst-panel, .dress-canvas-wrap, .art-canvas-wrap, .kitchen-scene, .slime-stage, .keycap-board';
  let lastHostTap = 0;
  document.addEventListener('pointerdown', function(e){
    lastHostTap = performance.now();
    const t = e.target;
    if(!(t && t.closest)) return;
    const scr = t.closest('.screen.active');
    if(!scr || !scr.querySelector('.host-corner')) return;
    if(t.closest('.host-corner')) return;
    if(t.closest(HOST_TRIGGER)){ try{ PH.host.react(); }catch(err){ console.error(err); } }
  }, true);
  document.addEventListener('click', function(e){
    if(performance.now() - lastHostTap < 450) return;
    const t = e.target;
    if(!(t && t.closest)) return;
    const scr = t.closest('.screen.active');
    if(!scr || !scr.querySelector('.host-corner')) return;
    if(t.closest('.host-corner')) return;
    if(t.closest('button, select, [role="button"]')){ try{ PH.host.react(); }catch(err){ console.error(err); } }
  }, true);

  /* ---------- 전역 위임 ---------- */
  document.addEventListener('DOMContentLoaded', function(){
    document.querySelectorAll('[data-home]').forEach(b => PH.tap(b, ()=> PH.go('map')));
    // 집 단면 맵의 방문은 절대 pointerdown으로 열지 않음: 이동 없는 순수 click만 (스크롤 오터치 방지)
    document.querySelectorAll('[data-go]').forEach(b => PH.clickTap(b, ()=>{ PH.sfx.popSoft(); PH.go(b.getAttribute('data-go')); }));
    document.querySelectorAll('[data-music]').forEach(b => PH.tap(b, ()=> PH.sound.toggleMusic()));
    document.querySelectorAll('[data-sfx]').forEach(b => PH.tap(b, ()=> PH.sound.toggleSfx()));
    PH.sound.syncButtons();
  });

  /* ---------- 🕒 시간대(낮/노을/밤) — 폰 시계에 맞춰 입장 화면·집 단면도가 은은하게 바뀌어요 ----------
     07~16 낮 · 17~18 노을 · 19~06 밤 (lucy-play와 같은 규칙) */
  PH.tod = (function(){
    const KEY = 'playhouse.tod.v1';
    const MODES = ['auto', 'day', 'sunset', 'night'];
    let mode = 'auto';
    try{ const m = localStorage.getItem(KEY); if(MODES.indexOf(m) >= 0) mode = m; }catch(e){}
    function auto(){
      const h = new Date().getHours();
      if(h >= 7 && h < 17) return 'day';
      if(h >= 17 && h < 19) return 'sunset';
      return 'night';
    }
    function eff(){ return mode === 'auto' ? auto() : mode; }
    function apply(){
      const t = eff();
      document.body.dataset.theme = t;
      document.body.dataset.todMode = mode;
      const meta = document.querySelector('meta[name="theme-color"]');
      if(meta) meta.setAttribute('content', t === 'night' ? '#1c2448' : t === 'sunset' ? '#e9a86e' : '#f3e3c3');
      return t;
    }
    function set(m){ if(MODES.indexOf(m) < 0) return; mode = m; try{ localStorage.setItem(KEY, m); }catch(e){} apply(); }
    function update(){ if(mode === 'auto') apply(); }
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
    else apply();
    setInterval(update, 30000);
    return { get theme(){ return eff(); }, get mode(){ return mode; }, auto, set, update, MODES };
  })();
})();
