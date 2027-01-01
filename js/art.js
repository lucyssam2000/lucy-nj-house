/* =========================================================
   🎨 미술방 — 혼자 퀵드로우 · 그림첩 · PNG · 벽 액자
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
    eraser: { type:'eraser', size:24 }
  };

  const PROMPTS = [
    { word:'고양이', emoji:'🐱', score(f){
        let s = 0;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 2 && f.n <= 16) s += 1.0;
        if(f.roundStrokes >= 1) s += 0.7;
        if(f.symLR > 0.5) s += 0.7;
        if(f.thinLines >= 2) s += 1.3;
        if(f.aspect > 0.65 && f.aspect < 1.7) s += 0.6;
        if(f.cat.brown + f.cat.dark + f.cat.orange > 0.2) s += 0.7;
        return s; } },
    { word:'하트', emoji:'💖', score(f){
        let s = 0;
        if(f.closedLoops >= 1) s += 1.4;
        if(f.symLR > 0.68) s += 1.8;
        if(f.aspect > 0.72 && f.aspect < 1.4) s += 0.8;
        if(f.cat.pink + f.cat.red > 0.4) s += 2.0;
        if(f.n <= 6) s += 0.7;
        return s; } },
    { word:'집', emoji:'🏠', score(f){
        let s = 0;
        if(f.hLines >= 2) s += 1.0;
        if(f.vLines >= 2) s += 1.0;
        if(f.closedLoops >= 1) s += 0.9;
        if(f.aspect > 0.8 && f.aspect < 1.9) s += 0.8;
        if(f.cat.brown + f.cat.red + f.cat.orange > 0.3) s += 1.0;
        if(f.n >= 4 && f.n <= 16) s += 0.8;
        if(f.symLR > 0.45) s += 0.4;
        return s; } },
    { word:'해', emoji:'☀️', score(f){
        let s = 0;
        if(f.roundStrokes >= 1) s += 1.9;
        if(f.cat.yellow + f.cat.orange > 0.45) s += 2.1;
        if(f.n >= 5) s += 0.5;
        if(f.hLines + f.vLines >= 3) s += 0.4;
        if(f.symLR > 0.5) s += 0.5;
        return s; } },
    { word:'꽃', emoji:'🌸', score(f){
        let s = 0;
        if(f.roundStrokes >= 2 || f.closedLoops >= 2) s += 1.5;
        if(f.cat.pink + f.cat.purple + f.cat.red > 0.35) s += 1.4;
        if(f.cat.yellow > 0.05) s += 0.5;
        if(f.cat.green > 0.08) s += 0.9;
        if(f.vLines >= 1) s += 0.5;
        if(f.n >= 4) s += 0.4;
        return s; } },
    { word:'자동차', emoji:'🚗', score(f){
        let s = 0;
        if(f.aspect > 1.35) s += 1.7;
        if(f.closedLoops >= 2) s += 1.1;
        if(f.roundStrokes >= 1) s += 0.7;
        if(f.hLines >= 1) s += 0.6;
        if(f.n >= 4 && f.n <= 20) s += 0.4;
        if(f.hasMultiColor) s += 0.6;
        return s; } },
    { word:'아이스크림', emoji:'🍦', score(f){
        let s = 0;
        if(f.aspect < 0.85) s += 1.7;
        if(f.closedLoops >= 2) s += 1.0;
        if(f.cat.pink + f.cat.orange + f.cat.brown > 0.4) s += 1.0;
        if(f.cat.yellow + f.cat.green > 0.15) s += 0.5;
        if(f.n >= 3 && f.n <= 14) s += 0.6;
        if(f.vLines >= 1 || f.hLines >= 1) s += 0.4;
        return s; } },
    { word:'나무', emoji:'🌳', score(f){
        let s = 0;
        if(f.cat.green > 0.3) s += 2.3;
        if(f.cat.brown > 0.12) s += 1.2;
        if(f.aspect < 1.1) s += 0.8;
        if(f.closedLoops >= 1) s += 0.6;
        if(f.vLines >= 1) s += 0.5;
        return s; } },
    { word:'별', emoji:'⭐', score(f){
        let s = 0;
        if(f.cat.yellow > 0.4) s += 1.9;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 4 && f.n <= 16) s += 0.6;
        if(f.aspect > 0.7 && f.aspect < 1.5) s += 0.6;
        if(f.hLines >= 2) s += 0.4;
        return s; } },
    { word:'케이크', emoji:'🎂', score(f){
        let s = 0;
        if(f.hLines >= 2) s += 1.3;
        if(f.closedLoops >= 1) s += 0.8;
        if(f.aspect > 0.78 && f.aspect < 1.5) s += 0.8;
        if(f.cat.pink + f.cat.orange + f.cat.brown > 0.35) s += 1.0;
        if(f.cat.red > 0.05) s += 0.5;
        if(f.n >= 3 && f.n <= 14) s += 0.5;
        return s; } },
    { word:'구름', emoji:'☁️', score(f){
        let s = 0;
        if(f.aspect > 1.3) s += 1.2;
        if(f.cat.blue + f.cat.light > 0.4) s += 1.3;
        if(f.roundStrokes >= 1 || f.closedLoops >= 1) s += 0.9;
        if(f.n <= 6) s += 1.0;
        if(f.fill < 0.35) s += 0.3;
        return s; } },
    { word:'물고기', emoji:'🐟', score(f){
        let s = 0;
        if(f.aspect > 1.25) s += 1.4;
        if(f.cat.blue + f.cat.orange > 0.35) s += 1.2;
        if(f.closedLoops >= 1) s += 1.0;
        if(f.n >= 2 && f.n <= 10) s += 0.7;
        if(f.symLR > 0.3) s += 0.4;
        return s; } },
    { word:'우산', emoji:'☂️', score(f){
        let s = 0;
        if(f.aspect < 1.15) s += 0.8;
        if(f.vLines >= 1) s += 1.2;
        if(f.roundStrokes >= 1) s += 1.0;
        if(f.hasMultiColor) s += 0.8;
        if(f.n >= 3 && f.n <= 14) s += 0.5;
        if(f.fill < 0.4) s += 0.4;
        return s; } },
    { word:'사과', emoji:'🍎', score(f){
        let s = 0;
        if(f.cat.red > 0.5) s += 2.3;
        if(f.roundStrokes >= 1) s += 1.4;
        if(f.aspect > 0.8 && f.aspect < 1.25) s += 0.9;
        if(f.cat.green > 0.05) s += 0.8;
        if(f.vLines >= 1) s += 0.4;
        return s; } },
    { word:'나비', emoji:'🦋', score(f){
        let s = 0;
        if(f.symLR > 0.65) s += 1.6;
        if(f.closedLoops >= 2) s += 1.4;
        if(f.hasMultiColor) s += 1.2;
        if(f.aspect > 0.7 && f.aspect < 1.5) s += 0.6;
        if(f.n >= 3) s += 0.5;
        return s; } },
    { word:'눈사람', emoji:'⛄', score(f){
        let s = 0;
        if(f.roundStrokes >= 2) s += 1.7;
        if(f.aspect < 0.95) s += 0.9;
        if(f.cat.light + f.cat.blue > 0.4) s += 1.4;
        if(f.cat.orange > 0.04) s += 0.5;
        if(f.n >= 3) s += 0.4;
        return s; } },
    { word:'로켓', emoji:'🚀', score(f){
        let s = 0;
        if(f.aspect < 0.9) s += 1.4;
        if(f.closedLoops >= 1) s += 0.9;
        if(f.cat.red + f.cat.blue + f.cat.orange > 0.4) s += 0.9;
        if(f.n >= 3 && f.n <= 12) s += 0.6;
        return s; } }
  ];

  /* =========================================================
     ✨ 확장 제시어 483개 — 1학년 눈높이의 쉽고 재미있는 단어 + 이모지
     7가지 주제(동물 / 음식 / 학교·놀이 / 탈것·장소 / 자연 / 집안·옷 / 문화·계절)
     총 PROMPTS 17 + EXTRA_PROMPTS 483 = 500개 (중복 0)
     ========================================================= */
  const EXTRA_PROMPTS = [
    // ── 동물 (77개)
    {word:'강아지',emoji:'🐶',cat:'동물'},{word:'송아지',emoji:'🐮',cat:'동물'},{word:'소',emoji:'🐄',cat:'동물'},{word:'돼지',emoji:'🐷',cat:'동물'},
    {word:'토끼',emoji:'🐰',cat:'동물'},{word:'햄스터',emoji:'🐹',cat:'동물'},{word:'다람쥐',emoji:'🐿️',cat:'동물'},{word:'고슴도치',emoji:'🦔',cat:'동물'},
    {word:'사자',emoji:'🦁',cat:'동물'},{word:'호랑이',emoji:'🐯',cat:'동물'},{word:'곰',emoji:'🐻',cat:'동물'},{word:'판다',emoji:'🐼',cat:'동물'},
    {word:'코알라',emoji:'🐨',cat:'동물'},{word:'여우',emoji:'🦊',cat:'동물'},{word:'늑대',emoji:'🐺',cat:'동물'},{word:'기린',emoji:'🦒',cat:'동물'},
    {word:'코끼리',emoji:'🐘',cat:'동물'},{word:'원숭이',emoji:'🐵',cat:'동물'},{word:'하마',emoji:'🦛',cat:'동물'},{word:'코뿔소',emoji:'🦏',cat:'동물'},
    {word:'낙타',emoji:'🐫',cat:'동물'},{word:'얼룩말',emoji:'🦓',cat:'동물'},{word:'사슴',emoji:'🦌',cat:'동물'},{word:'양',emoji:'🐑',cat:'동물'},
    {word:'염소',emoji:'🐐',cat:'동물'},{word:'말',emoji:'🐴',cat:'동물'},{word:'닭',emoji:'🐔',cat:'동물'},{word:'수탉',emoji:'🐓',cat:'동물'},
    {word:'병아리',emoji:'🐤',cat:'동물'},{word:'오리',emoji:'🦆',cat:'동물'},{word:'거위',emoji:'🪿',cat:'동물'},{word:'칠면조',emoji:'🦃',cat:'동물'},
    {word:'펭귄',emoji:'🐧',cat:'동물'},{word:'참새',emoji:'🐦',cat:'동물'},{word:'비둘기',emoji:'🕊️',cat:'동물'},{word:'독수리',emoji:'🦅',cat:'동물'},
    {word:'부엉이',emoji:'🦉',cat:'동물'},{word:'앵무새',emoji:'🦜',cat:'동물'},{word:'백조',emoji:'🦢',cat:'동물'},{word:'공작',emoji:'🦚',cat:'동물'},
    {word:'제비',emoji:'🐦‍⬛',cat:'동물'},{word:'박쥐',emoji:'🦇',cat:'동물'},{word:'쥐',emoji:'🐭',cat:'동물'},{word:'거북이',emoji:'🐢',cat:'동물'},
    {word:'뱀',emoji:'🐍',cat:'동물'},{word:'도마뱀',emoji:'🦎',cat:'동물'},{word:'악어',emoji:'🐊',cat:'동물'},{word:'개구리',emoji:'🐸',cat:'동물'},
    {word:'두꺼비',emoji:'🐸',cat:'동물'},{word:'달팽이',emoji:'🐌',cat:'동물'},{word:'지렁이',emoji:'🪱',cat:'동물'},{word:'거미',emoji:'🕷️',cat:'동물'},
    {word:'전갈',emoji:'🦂',cat:'동물'},{word:'개미',emoji:'🐜',cat:'동물'},{word:'벌',emoji:'🐝',cat:'동물'},{word:'무당벌레',emoji:'🐞',cat:'동물'},
    {word:'메뚜기',emoji:'🦗',cat:'동물'},{word:'애벌레',emoji:'🐛',cat:'동물'},{word:'딱정벌레',emoji:'🪲',cat:'동물'},{word:'파리',emoji:'🪰',cat:'동물'},
    {word:'모기',emoji:'🦟',cat:'동물'},{word:'바퀴벌레',emoji:'🪳',cat:'동물'},{word:'새우',emoji:'🦐',cat:'동물'},{word:'게',emoji:'🦀',cat:'동물'},
    {word:'문어',emoji:'🐙',cat:'동물'},{word:'오징어',emoji:'🦑',cat:'동물'},{word:'조개',emoji:'🐚',cat:'동물'},{word:'고래',emoji:'🐳',cat:'동물'},
    {word:'돌고래',emoji:'🐬',cat:'동물'},{word:'상어',emoji:'🦈',cat:'동물'},{word:'해파리',emoji:'🪼',cat:'동물'},{word:'불가사리',emoji:'⭐',cat:'동물'},
    {word:'산호',emoji:'🪸',cat:'동물'},{word:'물개',emoji:'🦭',cat:'동물'},{word:'북극곰',emoji:'🐻‍❄️',cat:'동물'},{word:'공룡',emoji:'🦕',cat:'동물'},
    {word:'티라노사우루스',emoji:'🦖',cat:'동물'},
    // ── 음식 (87개)
    {word:'바나나',emoji:'🍌',cat:'음식'},{word:'딸기',emoji:'🍓',cat:'음식'},{word:'포도',emoji:'🍇',cat:'음식'},{word:'수박',emoji:'🍉',cat:'음식'},
    {word:'오렌지',emoji:'🍊',cat:'음식'},{word:'레몬',emoji:'🍋',cat:'음식'},{word:'복숭아',emoji:'🍑',cat:'음식'},{word:'배',emoji:'🍐',cat:'음식'},
    {word:'체리',emoji:'🍒',cat:'음식'},{word:'파인애플',emoji:'🍍',cat:'음식'},{word:'키위',emoji:'🥝',cat:'음식'},{word:'망고',emoji:'🥭',cat:'음식'},
    {word:'멜론',emoji:'🍈',cat:'음식'},{word:'블루베리',emoji:'🫐',cat:'음식'},{word:'코코넛',emoji:'🥥',cat:'음식'},{word:'토마토',emoji:'🍅',cat:'음식'},
    {word:'아보카도',emoji:'🥑',cat:'음식'},{word:'올리브',emoji:'🫒',cat:'음식'},{word:'감귤',emoji:'🍊',cat:'음식'},{word:'당근',emoji:'🥕',cat:'음식'},
    {word:'브로콜리',emoji:'🥦',cat:'음식'},{word:'옥수수',emoji:'🌽',cat:'음식'},{word:'감자',emoji:'🥔',cat:'음식'},{word:'고구마',emoji:'🍠',cat:'음식'},
    {word:'양파',emoji:'🧅',cat:'음식'},{word:'마늘',emoji:'🧄',cat:'음식'},{word:'오이',emoji:'🥒',cat:'음식'},{word:'양배추',emoji:'🥬',cat:'음식'},
    {word:'피망',emoji:'🫑',cat:'음식'},{word:'가지',emoji:'🍆',cat:'음식'},{word:'버섯',emoji:'🍄',cat:'음식'},{word:'고추',emoji:'🌶️',cat:'음식'},
    {word:'호박',emoji:'🎃',cat:'음식'},{word:'콩',emoji:'🫘',cat:'음식'},{word:'완두콩',emoji:'🫛',cat:'음식'},{word:'땅콩',emoji:'🥜',cat:'음식'},
    {word:'밤',emoji:'🌰',cat:'음식'},{word:'피자',emoji:'🍕',cat:'음식'},{word:'햄버거',emoji:'🍔',cat:'음식'},{word:'감자튀김',emoji:'🍟',cat:'음식'},
    {word:'핫도그',emoji:'🌭',cat:'음식'},{word:'샌드위치',emoji:'🥪',cat:'음식'},{word:'타코',emoji:'🌮',cat:'음식'},{word:'부리토',emoji:'🌯',cat:'음식'},
    {word:'카레',emoji:'🍛',cat:'음식'},{word:'초밥',emoji:'🍣',cat:'음식'},{word:'라면',emoji:'🍜',cat:'음식'},{word:'우동',emoji:'🍲',cat:'음식'},
    {word:'떡볶이',emoji:'🍢',cat:'음식'},{word:'만두',emoji:'🥟',cat:'음식'},{word:'김밥',emoji:'🍙',cat:'음식'},{word:'볶음밥',emoji:'🍚',cat:'음식'},
    {word:'비빔밥',emoji:'🍚',cat:'음식'},{word:'치킨',emoji:'🍗',cat:'음식'},{word:'스테이크',emoji:'🥩',cat:'음식'},{word:'계란후라이',emoji:'🍳',cat:'음식'},
    {word:'달걀',emoji:'🥚',cat:'음식'},{word:'베이컨',emoji:'🥓',cat:'음식'},{word:'치즈',emoji:'🧀',cat:'음식'},{word:'버터',emoji:'🧈',cat:'음식'},
    {word:'빵',emoji:'🍞',cat:'음식'},{word:'바게트',emoji:'🥖',cat:'음식'},{word:'크루아상',emoji:'🥐',cat:'음식'},{word:'도넛',emoji:'🍩',cat:'음식'},
    {word:'와플',emoji:'🧇',cat:'음식'},{word:'팬케이크',emoji:'🥞',cat:'음식'},{word:'쿠키',emoji:'🍪',cat:'음식'},{word:'사탕',emoji:'🍬',cat:'음식'},
    {word:'초콜릿',emoji:'🍫',cat:'음식'},{word:'롤리팝',emoji:'🍭',cat:'음식'},{word:'컵케이크',emoji:'🧁',cat:'음식'},{word:'파이',emoji:'🥧',cat:'음식'},
    {word:'푸딩',emoji:'🍮',cat:'음식'},{word:'꿀',emoji:'🍯',cat:'음식'},{word:'팝콘',emoji:'🍿',cat:'음식'},{word:'샐러드',emoji:'🥗',cat:'음식'},
    {word:'스파게티',emoji:'🍝',cat:'음식'},{word:'팥빙수',emoji:'🍧',cat:'음식'},{word:'튀김',emoji:'🍤',cat:'음식'},{word:'우유',emoji:'🥛',cat:'음식'},
    {word:'주스',emoji:'🧃',cat:'음식'},{word:'콜라',emoji:'🥤',cat:'음식'},{word:'녹차',emoji:'🍵',cat:'음식'},{word:'커피',emoji:'☕',cat:'음식'},
    {word:'버블티',emoji:'🧋',cat:'음식'},{word:'스무디',emoji:'🥤',cat:'음식'},{word:'밀크셰이크',emoji:'🥛',cat:'음식'},
    // ── 학교·놀이 (60개)
    {word:'연필',emoji:'✏️',cat:'학교·놀이'},{word:'색연필',emoji:'🖍️',cat:'학교·놀이'},{word:'크레파스',emoji:'🖍️',cat:'학교·놀이'},{word:'펜',emoji:'🖊️',cat:'학교·놀이'},
    {word:'만년필',emoji:'🖋️',cat:'학교·놀이'},{word:'붓',emoji:'🖌️',cat:'학교·놀이'},{word:'팔레트',emoji:'🎨',cat:'학교·놀이'},{word:'물감',emoji:'🎨',cat:'학교·놀이'},
    {word:'공책',emoji:'📓',cat:'학교·놀이'},{word:'노트',emoji:'📔',cat:'학교·놀이'},{word:'일기장',emoji:'📔',cat:'학교·놀이'},{word:'교과서',emoji:'📖',cat:'학교·놀이'},
    {word:'책',emoji:'📚',cat:'학교·놀이'},{word:'가방',emoji:'🎒',cat:'학교·놀이'},{word:'필통',emoji:'👝',cat:'학교·놀이'},{word:'자',emoji:'📏',cat:'학교·놀이'},
    {word:'가위',emoji:'✂️',cat:'학교·놀이'},{word:'물풀',emoji:'🧴',cat:'학교·놀이'},{word:'도화지',emoji:'📄',cat:'학교·놀이'},{word:'알림장',emoji:'📒',cat:'학교·놀이'},
    {word:'시간표',emoji:'📅',cat:'학교·놀이'},{word:'지우개',emoji:'🧽',cat:'학교·놀이'},{word:'컴퍼스',emoji:'📐',cat:'학교·놀이'},{word:'각도기',emoji:'📐',cat:'학교·놀이'},
    {word:'클립',emoji:'📎',cat:'학교·놀이'},{word:'압정',emoji:'📌',cat:'학교·놀이'},{word:'자석',emoji:'🧲',cat:'학교·놀이'},{word:'메모지',emoji:'🗒️',cat:'학교·놀이'},
    {word:'편지',emoji:'✉️',cat:'학교·놀이'},{word:'도장',emoji:'🔖',cat:'학교·놀이'},{word:'인형',emoji:'🧸',cat:'학교·놀이'},{word:'테디베어',emoji:'🧸',cat:'학교·놀이'},
    {word:'로봇',emoji:'🤖',cat:'학교·놀이'},{word:'블록',emoji:'🧱',cat:'학교·놀이'},{word:'퍼즐',emoji:'🧩',cat:'학교·놀이'},{word:'요요',emoji:'🪀',cat:'학교·놀이'},
    {word:'비눗방울',emoji:'🫧',cat:'학교·놀이'},{word:'풍선',emoji:'🎈',cat:'학교·놀이'},{word:'물총',emoji:'🔫',cat:'학교·놀이'},{word:'종이비행기',emoji:'🛩️',cat:'학교·놀이'},
    {word:'연',emoji:'🪁',cat:'학교·놀이'},{word:'주사위',emoji:'🎲',cat:'학교·놀이'},{word:'카드',emoji:'🃏',cat:'학교·놀이'},{word:'게임기',emoji:'🎮',cat:'학교·놀이'},
    {word:'조이스틱',emoji:'🕹️',cat:'학교·놀이'},{word:'숨바꼭질',emoji:'🙈',cat:'학교·놀이'},{word:'술래잡기',emoji:'🏃',cat:'학교·놀이'},{word:'줄넘기',emoji:'🪢',cat:'학교·놀이'},
    {word:'미끄럼틀',emoji:'🛝',cat:'학교·놀이'},{word:'팽이',emoji:'🌀',cat:'학교·놀이'},{word:'구슬',emoji:'🔮',cat:'학교·놀이'},{word:'기차놀이',emoji:'🚂',cat:'학교·놀이'},
    {word:'병원놀이',emoji:'🩺',cat:'학교·놀이'},{word:'가게놀이',emoji:'🛒',cat:'학교·놀이'},{word:'칠판',emoji:'📋',cat:'학교·놀이'},{word:'분필',emoji:'🖍️',cat:'학교·놀이'},
    {word:'스케치북',emoji:'🖼️',cat:'학교·놀이'},{word:'색종이',emoji:'🎨',cat:'학교·놀이'},{word:'지구본',emoji:'🌍',cat:'학교·놀이'},{word:'돋보기',emoji:'🔍',cat:'학교·놀이'},
    // ── 탈것·장소 (52개)
    {word:'버스',emoji:'🚌',cat:'탈것·장소'},{word:'트럭',emoji:'🚚',cat:'탈것·장소'},{word:'기차',emoji:'🚆',cat:'탈것·장소'},{word:'지하철',emoji:'🚇',cat:'탈것·장소'},
    {word:'비행기',emoji:'✈️',cat:'탈것·장소'},{word:'헬리콥터',emoji:'🚁',cat:'탈것·장소'},{word:'유람선',emoji:'🛳️',cat:'탈것·장소'},{word:'요트',emoji:'⛵',cat:'탈것·장소'},
    {word:'택시',emoji:'🚕',cat:'탈것·장소'},{word:'오토바이',emoji:'🏍️',cat:'탈것·장소'},{word:'자전거',emoji:'🚲',cat:'탈것·장소'},{word:'킥보드',emoji:'🛴',cat:'탈것·장소'},
    {word:'소방차',emoji:'🚒',cat:'탈것·장소'},{word:'경찰차',emoji:'🚓',cat:'탈것·장소'},{word:'구급차',emoji:'🚑',cat:'탈것·장소'},{word:'트랙터',emoji:'🚜',cat:'탈것·장소'},
    {word:'덤프트럭',emoji:'🚛',cat:'탈것·장소'},{word:'기중기',emoji:'🏗️',cat:'탈것·장소'},{word:'경주차',emoji:'🏎️',cat:'탈것·장소'},{word:'공항',emoji:'🛫',cat:'탈것·장소'},
    {word:'우주선',emoji:'🛸',cat:'탈것·장소'},{word:'인공위성',emoji:'🛰️',cat:'탈것·장소'},{word:'망원경',emoji:'🔭',cat:'탈것·장소'},{word:'우주인',emoji:'👨‍🚀',cat:'탈것·장소'},
    {word:'행성',emoji:'🪐',cat:'탈것·장소'},{word:'달',emoji:'🌙',cat:'탈것·장소'},{word:'지구',emoji:'🌍',cat:'탈것·장소'},{word:'유성',emoji:'☄️',cat:'탈것·장소'},
    {word:'은하수',emoji:'🌌',cat:'탈것·장소'},{word:'아파트',emoji:'🏢',cat:'탈것·장소'},{word:'학교',emoji:'🏫',cat:'탈것·장소'},{word:'병원',emoji:'🏥',cat:'탈것·장소'},
    {word:'도서관',emoji:'📖',cat:'탈것·장소'},{word:'편의점',emoji:'🏪',cat:'탈것·장소'},{word:'마트',emoji:'🛒',cat:'탈것·장소'},{word:'공원',emoji:'🏞️',cat:'탈것·장소'},
    {word:'놀이터',emoji:'🛝',cat:'탈것·장소'},{word:'박물관',emoji:'🏛️',cat:'탈것·장소'},{word:'미술관',emoji:'🖼️',cat:'탈것·장소'},{word:'다리',emoji:'🌉',cat:'탈것·장소'},
    {word:'성',emoji:'🏰',cat:'탈것·장소'},{word:'탑',emoji:'🗼',cat:'탈것·장소'},{word:'궁전',emoji:'🏯',cat:'탈것·장소'},{word:'오두막',emoji:'🛖',cat:'탈것·장소'},
    {word:'텐트',emoji:'⛺',cat:'탈것·장소'},{word:'섬',emoji:'🏝️',cat:'탈것·장소'},{word:'해변',emoji:'🏖️',cat:'탈것·장소'},{word:'우체국',emoji:'🏣',cat:'탈것·장소'},
    {word:'은행',emoji:'🏦',cat:'탈것·장소'},{word:'영화관',emoji:'🎬',cat:'탈것·장소'},{word:'회전목마',emoji:'🎠',cat:'탈것·장소'},{word:'동굴',emoji:'🕳️',cat:'탈것·장소'},
    // ── 자연 (49개)
    {word:'비',emoji:'🌧️',cat:'자연'},{word:'바람',emoji:'🌬️',cat:'자연'},{word:'무지개',emoji:'🌈',cat:'자연'},{word:'번개',emoji:'⚡',cat:'자연'},
    {word:'천둥',emoji:'🌩️',cat:'자연'},{word:'태풍',emoji:'🌀',cat:'자연'},{word:'토네이도',emoji:'🌪️',cat:'자연'},{word:'안개',emoji:'🌫️',cat:'자연'},
    {word:'눈',emoji:'❄️',cat:'자연'},{word:'소나기',emoji:'🌦️',cat:'자연'},{word:'노을',emoji:'🌇',cat:'자연'},{word:'장미',emoji:'🌹',cat:'자연'},
    {word:'튤립',emoji:'🌷',cat:'자연'},{word:'해바라기',emoji:'🌻',cat:'자연'},{word:'벚꽃',emoji:'🌸',cat:'자연'},{word:'히비스커스',emoji:'🌺',cat:'자연'},
    {word:'부케',emoji:'💐',cat:'자연'},{word:'클로버',emoji:'🍀',cat:'자연'},{word:'단풍잎',emoji:'🍁',cat:'자연'},{word:'낙엽',emoji:'🍂',cat:'자연'},
    {word:'잎',emoji:'🍃',cat:'자연'},{word:'선인장',emoji:'🌵',cat:'자연'},{word:'소나무',emoji:'🌲',cat:'자연'},{word:'대나무',emoji:'🎋',cat:'자연'},
    {word:'풀',emoji:'🌿',cat:'자연'},{word:'벼',emoji:'🌾',cat:'자연'},{word:'새싹',emoji:'🌱',cat:'자연'},{word:'씨앗',emoji:'🌱',cat:'자연'},
    {word:'파도',emoji:'🌊',cat:'자연'},{word:'바다',emoji:'🌊',cat:'자연'},{word:'산',emoji:'⛰️',cat:'자연'},{word:'화산',emoji:'🌋',cat:'자연'},
    {word:'강',emoji:'🏞️',cat:'자연'},{word:'들판',emoji:'🌄',cat:'자연'},{word:'숲',emoji:'🌲',cat:'자연'},{word:'조약돌',emoji:'🪨',cat:'자연'},
    {word:'바위',emoji:'🪨',cat:'자연'},{word:'불',emoji:'🔥',cat:'자연'},{word:'얼음',emoji:'🧊',cat:'자연'},{word:'하늘',emoji:'🌤️',cat:'자연'},
    {word:'별똥별',emoji:'🌠',cat:'자연'},{word:'소풍',emoji:'🧺',cat:'자연'},{word:'호수',emoji:'🏞️',cat:'자연'},{word:'계곡',emoji:'⛰️',cat:'자연'},
    {word:'민들레',emoji:'🌼',cat:'자연'},{word:'코스모스',emoji:'🌸',cat:'자연'},{word:'연꽃',emoji:'🪷',cat:'자연'},{word:'개나리',emoji:'🌼',cat:'자연'},
    {word:'잔디',emoji:'🌱',cat:'자연'},
    // ── 집안·옷 (69개)
    {word:'티셔츠',emoji:'👕',cat:'집안·옷'},{word:'바지',emoji:'👖',cat:'집안·옷'},{word:'원피스',emoji:'👗',cat:'집안·옷'},{word:'치마',emoji:'👗',cat:'집안·옷'},
    {word:'코트',emoji:'🧥',cat:'집안·옷'},{word:'재킷',emoji:'🧥',cat:'집안·옷'},{word:'후드티',emoji:'🧥',cat:'집안·옷'},{word:'양말',emoji:'🧦',cat:'집안·옷'},
    {word:'운동화',emoji:'👟',cat:'집안·옷'},{word:'부츠',emoji:'👢',cat:'집안·옷'},{word:'모자',emoji:'🧢',cat:'집안·옷'},{word:'밀짚모자',emoji:'👒',cat:'집안·옷'},
    {word:'안경',emoji:'👓',cat:'집안·옷'},{word:'선글라스',emoji:'🕶️',cat:'집안·옷'},{word:'장갑',emoji:'🧤',cat:'집안·옷'},{word:'스카프',emoji:'🧣',cat:'집안·옷'},
    {word:'넥타이',emoji:'👔',cat:'집안·옷'},{word:'수영복',emoji:'🩱',cat:'집안·옷'},{word:'잠옷',emoji:'🩳',cat:'집안·옷'},{word:'왕관',emoji:'👑',cat:'집안·옷'},
    {word:'시계',emoji:'⌚',cat:'집안·옷'},{word:'목걸이',emoji:'📿',cat:'집안·옷'},{word:'반지',emoji:'💍',cat:'집안·옷'},{word:'리본',emoji:'🎀',cat:'집안·옷'},
    {word:'지갑',emoji:'👛',cat:'집안·옷'},{word:'동전',emoji:'🪙',cat:'집안·옷'},{word:'지폐',emoji:'💵',cat:'집안·옷'},{word:'열쇠',emoji:'🔑',cat:'집안·옷'},
    {word:'자물쇠',emoji:'🔒',cat:'집안·옷'},{word:'의자',emoji:'🪑',cat:'집안·옷'},{word:'소파',emoji:'🛋️',cat:'집안·옷'},{word:'침대',emoji:'🛏️',cat:'집안·옷'},
    {word:'문',emoji:'🚪',cat:'집안·옷'},{word:'창문',emoji:'🪟',cat:'집안·옷'},{word:'거울',emoji:'🪞',cat:'집안·옷'},{word:'텔레비전',emoji:'📺',cat:'집안·옷'},
    {word:'전화기',emoji:'☎️',cat:'집안·옷'},{word:'전등',emoji:'💡',cat:'집안·옷'},{word:'촛불',emoji:'🕯️',cat:'집안·옷'},{word:'화분',emoji:'🪴',cat:'집안·옷'},
    {word:'이불',emoji:'🛌',cat:'집안·옷'},{word:'비누',emoji:'🧼',cat:'집안·옷'},{word:'칫솔',emoji:'🪥',cat:'집안·옷'},{word:'샴푸',emoji:'🧴',cat:'집안·옷'},
    {word:'욕조',emoji:'🛁',cat:'집안·옷'},{word:'변기',emoji:'🚽',cat:'집안·옷'},{word:'샤워기',emoji:'🚿',cat:'집안·옷'},{word:'쓰레기통',emoji:'🗑️',cat:'집안·옷'},
    {word:'바구니',emoji:'🧺',cat:'집안·옷'},{word:'빗자루',emoji:'🧹',cat:'집안·옷'},{word:'망치',emoji:'🔨',cat:'집안·옷'},{word:'드라이버',emoji:'🪛',cat:'집안·옷'},
    {word:'톱',emoji:'🪚',cat:'집안·옷'},{word:'계단',emoji:'🪜',cat:'집안·옷'},{word:'사다리',emoji:'🪜',cat:'집안·옷'},{word:'액자',emoji:'🖼️',cat:'집안·옷'},
    {word:'냄비',emoji:'🍲',cat:'집안·옷'},{word:'프라이팬',emoji:'🍳',cat:'집안·옷'},{word:'접시',emoji:'🍽️',cat:'집안·옷'},{word:'숟가락',emoji:'🥄',cat:'집안·옷'},
    {word:'포크',emoji:'🍴',cat:'집안·옷'},{word:'젓가락',emoji:'🥢',cat:'집안·옷'},{word:'컵',emoji:'🥤',cat:'집안·옷'},{word:'주전자',emoji:'🫖',cat:'집안·옷'},
    {word:'칼',emoji:'🔪',cat:'집안·옷'},{word:'우체통',emoji:'📮',cat:'집안·옷'},{word:'베개',emoji:'🛏️',cat:'집안·옷'},{word:'슬리퍼',emoji:'🩴',cat:'집안·옷'},
    {word:'앞치마',emoji:'🥻',cat:'집안·옷'},
    // ── 문화·계절 (89개)
    {word:'축구공',emoji:'⚽',cat:'문화·계절'},{word:'야구공',emoji:'⚾',cat:'문화·계절'},{word:'농구공',emoji:'🏀',cat:'문화·계절'},{word:'배구공',emoji:'🏐',cat:'문화·계절'},
    {word:'테니스공',emoji:'🎾',cat:'문화·계절'},{word:'탁구공',emoji:'🏓',cat:'문화·계절'},{word:'배드민턴',emoji:'🏸',cat:'문화·계절'},{word:'볼링',emoji:'🎳',cat:'문화·계절'},
    {word:'골프',emoji:'⛳',cat:'문화·계절'},{word:'수영',emoji:'🏊',cat:'문화·계절'},{word:'달리기',emoji:'🏃',cat:'문화·계절'},{word:'스케이트',emoji:'⛸️',cat:'문화·계절'},
    {word:'스키',emoji:'⛷️',cat:'문화·계절'},{word:'서핑',emoji:'🏄',cat:'문화·계절'},{word:'스케이트보드',emoji:'🛹',cat:'문화·계절'},{word:'권투',emoji:'🥊',cat:'문화·계절'},
    {word:'태권도',emoji:'🥋',cat:'문화·계절'},{word:'양궁',emoji:'🏹',cat:'문화·계절'},{word:'펜싱',emoji:'🤺',cat:'문화·계절'},{word:'낚시',emoji:'🎣',cat:'문화·계절'},
    {word:'승마',emoji:'🏇',cat:'문화·계절'},{word:'컬링',emoji:'🥌',cat:'문화·계절'},{word:'아이스하키',emoji:'🏒',cat:'문화·계절'},{word:'등산',emoji:'🧗',cat:'문화·계절'},
    {word:'피아노',emoji:'🎹',cat:'문화·계절'},{word:'기타',emoji:'🎸',cat:'문화·계절'},{word:'바이올린',emoji:'🎻',cat:'문화·계절'},{word:'드럼',emoji:'🥁',cat:'문화·계절'},
    {word:'트럼펫',emoji:'🎺',cat:'문화·계절'},{word:'색소폰',emoji:'🎷',cat:'문화·계절'},{word:'플루트',emoji:'🪈',cat:'문화·계절'},{word:'우쿨렐레',emoji:'🪕',cat:'문화·계절'},
    {word:'악보',emoji:'🎼',cat:'문화·계절'},{word:'음표',emoji:'🎵',cat:'문화·계절'},{word:'마이크',emoji:'🎤',cat:'문화·계절'},{word:'헤드폰',emoji:'🎧',cat:'문화·계절'},
    {word:'스피커',emoji:'🔊',cat:'문화·계절'},{word:'의사',emoji:'👨‍⚕️',cat:'문화·계절'},{word:'간호사',emoji:'👩‍⚕️',cat:'문화·계절'},{word:'선생님',emoji:'👩‍🏫',cat:'문화·계절'},
    {word:'경찰관',emoji:'👮',cat:'문화·계절'},{word:'소방관',emoji:'👨‍🚒',cat:'문화·계절'},{word:'요리사',emoji:'👨‍🍳',cat:'문화·계절'},{word:'미용사',emoji:'💇',cat:'문화·계절'},
    {word:'화가',emoji:'👩‍🎨',cat:'문화·계절'},{word:'과학자',emoji:'🧑‍🔬',cat:'문화·계절'},{word:'농부',emoji:'👨‍🌾',cat:'문화·계절'},{word:'군인',emoji:'🪖',cat:'문화·계절'},
    {word:'탐험가',emoji:'🧭',cat:'문화·계절'},{word:'파일럿',emoji:'👨‍✈️',cat:'문화·계절'},{word:'사진사',emoji:'📸',cat:'문화·계절'},{word:'발레리나',emoji:'🩰',cat:'문화·계절'},
    {word:'우체부',emoji:'📬',cat:'문화·계절'},{word:'택배기사',emoji:'📦',cat:'문화·계절'},{word:'용',emoji:'🐉',cat:'문화·계절'},{word:'유니콘',emoji:'🦄',cat:'문화·계절'},
    {word:'마녀',emoji:'🧙‍♀️',cat:'문화·계절'},{word:'마법사',emoji:'🧙',cat:'문화·계절'},{word:'요정',emoji:'🧚',cat:'문화·계절'},{word:'인어공주',emoji:'🧜‍♀️',cat:'문화·계절'},
    {word:'해적',emoji:'🏴‍☠️',cat:'문화·계절'},{word:'왕',emoji:'🤴',cat:'문화·계절'},{word:'공주',emoji:'👸',cat:'문화·계절'},{word:'유령',emoji:'👻',cat:'문화·계절'},
    {word:'좀비',emoji:'🧟',cat:'문화·계절'},{word:'외계인',emoji:'👽',cat:'문화·계절'},{word:'마법봉',emoji:'🪄',cat:'문화·계절'},{word:'요술램프',emoji:'🪔',cat:'문화·계절'},
    {word:'크리스마스트리',emoji:'🎄',cat:'문화·계절'},{word:'산타클로스',emoji:'🎅',cat:'문화·계절'},{word:'루돌프',emoji:'🦌',cat:'문화·계절'},{word:'선물',emoji:'🎁',cat:'문화·계절'},
    {word:'썰매',emoji:'🛷',cat:'문화·계절'},{word:'불꽃놀이',emoji:'🎆',cat:'문화·계절'},{word:'폭죽',emoji:'🧨',cat:'문화·계절'},{word:'한복',emoji:'👘',cat:'문화·계절'},
    {word:'세배',emoji:'🙇',cat:'문화·계절'},{word:'송편',emoji:'🥟',cat:'문화·계절'},{word:'보름달',emoji:'🌕',cat:'문화·계절'},{word:'복주머니',emoji:'🧧',cat:'문화·계절'},
    {word:'청사초롱',emoji:'🏮',cat:'문화·계절'},{word:'할로윈',emoji:'🎃',cat:'문화·계절'},{word:'파티',emoji:'🎉',cat:'문화·계절'},{word:'운동회',emoji:'🏅',cat:'문화·계절'},
    {word:'리코더',emoji:'🪈',cat:'문화·계절'},{word:'탬버린',emoji:'🪘',cat:'문화·계절'},{word:'추석',emoji:'🌕',cat:'문화·계절'},{word:'설날',emoji:'🧧',cat:'문화·계절'},
    {word:'동화책',emoji:'📚',cat:'문화·계절'},
  ];

  const ALL_PROMPTS = PROMPTS.concat(EXTRA_PROMPTS);
  const PROMPT_CATS = [...new Set(EXTRA_PROMPTS.map(p => p.cat))];

  let wrap, bgCanvas, drawCanvas, work, topline, reactRow, reactEl, promptEl, sparksLayer, nextRow;
  let pmModal = null, pmEmoji = null, pmWord = null;
  let metaEl = null;
  let board = null;
  let color = '#5b8def';
  let brushKey = 'med';
  let drawing = false, drawPointer = null;
  let currentPrompt = null;
  let guessTimer = null;
  let viewingId = null;

  function $(id){ return document.getElementById(id); }

  /* ---------- 색 분류 ---------- */
  function colorCat(hex){
    const [r, g, b] = PH.hexToRgb(hex);
    const rn = r/255, gn = g/255, bn = b/255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if(d > 0.001){
      s = d / (1 - Math.abs(2 * l - 1) || 1);
      if(max === rn) h = 60 * (((gn - bn) / d) % 6);
      else if(max === gn) h = 60 * ((bn - rn) / d + 2);
      else h = 60 * ((rn - gn) / d + 4);
      if(h < 0) h += 360;
    }
    if(l > 0.94) return 'light';
    if(l < 0.24 || s < 0.12) return 'dark';
    if(h >= 20 && h < 48 && l < 0.56) return 'brown';
    if(h < 15 || h >= 345) return l > 0.6 ? 'pink' : (l > 0.52 ? 'pink' : 'red');
    if(h >= 300 && h < 345) return l > 0.6 ? 'pink' : 'purple';
    if(h >= 15 && h < 45) return 'orange';
    if(h >= 45 && h < 70) return 'yellow';
    if(h >= 70 && h < 170) return 'green';
    if(h >= 170 && h < 260) return 'blue';
    if(h >= 260 && h < 300) return 'purple';
    return 'light';
  }

  /* ---------- 그림 분석 ---------- */
  function computeFeatures(strokes){
    const S = strokes.filter(s => s.type === 'stroke' && s.b !== 'eraser' && s.points.length);
    if(!S.length) return null;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, totalLen = 0;
    const catW = { pink:0, red:0, orange:0, yellow:0, green:0, blue:0, purple:0, dark:0, light:0, brown:0 };
    let closedLoops = 0, roundStrokes = 0, hLines = 0, vLines = 0, thinLines = 0;
    let ptCount = 0;

    S.forEach(st => {
      const pts = st.points;
      let len = 0;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for(let i = 0; i < pts.length; i++){
        const px = pts[i][0], py = pts[i][1];
        if(px < minX) minX = px; if(px > maxX) maxX = px;
        if(py < minY) minY = py; if(py > maxY) maxY = py;
        if(i > 0) len += Math.hypot(px - pts[i-1][0], py - pts[i-1][1]);
      }
      ptCount += pts.length;
      totalLen += len;
      if(minX < x0) x0 = minX; if(maxX > x1) x1 = maxX;
      if(minY < y0) y0 = minY; if(maxY > y1) y1 = maxY;
      const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
      const a = w / h;
      const closeDist = pts.length > 1 ? Math.hypot(pts[0][0] - pts[pts.length-1][0], pts[0][1] - pts[pts.length-1][1]) : 9999;
      const closed = pts.length >= 8 && len > 50 && closeDist < Math.max(30, len * 0.15);
      if(closed){
        closedLoops++;
        // 원형도: 무게중심에서 반지름 변화가 작은지
        let cx = 0, cy = 0;
        for(const p of pts){ cx += p[0]; cy += p[1]; }
        cx /= pts.length; cy /= pts.length;
        let mr = 0;
        const radii = [];
        for(let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 40))){
          const rr = Math.hypot(pts[i][0] - cx, pts[i][1] - cy);
          radii.push(rr); mr += rr;
        }
        mr /= radii.length;
        let vr = 0;
        radii.forEach(rr => { vr += (rr - mr) * (rr - mr); });
        const cv = mr > 0 ? Math.sqrt(vr / radii.length) / mr : 1;
        if(cv < 0.15 && a > 0.68 && a < 1.48 && len / Math.max(w, h) > 1.9) roundStrokes++;
      }
      if(a > 2.4 && w > 40) hLines++;
      if(1 / a > 2.4 && h > 40) vLines++;
      if(st.size <= 5 && len > 22) thinLines++;
      catW[colorCat(st.color)] += len;
    });

    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    const aspect = bw / bh;
    const cat = {};
    Object.keys(catW).forEach(k => { cat[k] = totalLen > 0 ? catW[k] / totalLen : 0; });
    const catCount = Object.values(cat).filter(v => v > 0.06).length;

    // 대칭도 (64x64 격자)
    const G = 64;
    const grid = new Uint8Array(G * G);
    S.forEach(st => {
      st.points.forEach(p => {
        const gx = Math.min(G - 1, Math.max(0, Math.floor((p[0] - x0) / (bw + 0.001) * G)));
        const gy = Math.min(G - 1, Math.max(0, Math.floor((p[1] - y0) / (bh + 0.001) * G)));
        grid[gy * G + gx] = 1;
      });
    });
    // 1칸 팽창
    const grid2 = new Uint8Array(G * G);
    for(let y = 0; y < G; y++) for(let x = 0; x < G; x++){
      if(!grid[y * G + x]) continue;
      for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
        const xx = x + dx, yy = y + dy;
        if(xx >= 0 && xx < G && yy >= 0 && yy < G) grid2[yy * G + xx] = 1;
      }
    }
    let interLR = 0, unionLR = 0, interUD = 0, unionUD = 0, cellCount = 0;
    for(let y = 0; y < G; y++) for(let x = 0; x < G; x++){
      const a = grid2[y * G + x], b = grid2[y * G + (G - 1 - x)];
      if(a && b) interLR++;
      if(a || b) unionLR++;
      const c = grid2[(G - 1 - y) * G + x];
      if(a && c) interUD++;
      if(a || c) unionUD++;
      if(grid[y * G + x]) cellCount++;
    }
    const bboxCells = Math.max(1, Math.ceil(bw / 800 * G + 0.5) * Math.ceil(bh / 800 * G + 0.5));
    // bbox 실제 셀 범위로 다시 계산
    const gx0 = Math.floor(x0 / 800 * G), gx1 = Math.min(G - 1, Math.floor(x1 / 800 * G));
    const gy0 = Math.floor(y0 / 800 * G), gy1 = Math.min(G - 1, Math.floor(y1 / 800 * G));
    const bboxCells2 = Math.max(1, (gx1 - gx0 + 1) * (gy1 - gy0 + 1));

    return {
      n: S.length,
      len: totalLen,
      w: bw, h: bh, aspect,
      closedLoops, roundStrokes, hLines, vLines, thinLines,
      symLR: unionLR ? interLR / unionLR : 0,
      symUD: unionUD ? interUD / unionUD : 0,
      fill: cellCount / bboxCells2,
      cat,
      hasMultiColor: catCount >= 3,
      ptCount
    };
  }

  function guessPrompt(features){
    const scored = PROMPTS.map(p => ({ p, s: p.score(features) }))
      .sort((a, b) => b.s - a.s);
    return scored;
  }

  // 🖍️ 너무 심심한 그림(한 줄 긋기 같은 것)은 정답이 아니에요 — 여러 획·넓이·촘촘함을 함께 봐요
  function isTooSimple(f){
    if(!f) return true;
    if(f.n < 2) return true;                    // 획이 한 개뿐
    if(f.len < 240) return true;                // 너무 짧음
    if(Math.min(f.w, f.h) < 100) return true;   // 가로·세로 한쪽이 거의 선
    if((f.w * f.h) < 36000) return true;        // 그림이 차지한 넓이가 너무 작음
    if(f.ptCount < 36) return true;             // 점이 너무 적음
    return false;
  }
  const TOO_SIMPLE_MSG = '음~ 조금만 더 그려 볼까? 😊';

  function speakGuess(fromButton){
    if(!board || !board.hasContent()){
      reactEl.textContent = '먼저 그림을 그려 보세요! ✏️';
      reactEl.classList.add('pop');
      return null;
    }
    const f = computeFeatures(board.strokes);
    if(!f || isTooSimple(f)){
      if(fromButton === true){
        reactEl.classList.remove('thinking');
        reactEl.textContent = TOO_SIMPLE_MSG;
        reactEl.classList.remove('pop'); void reactEl.offsetWidth; reactEl.classList.add('pop');
        PH.sfx.popSoft();
      }
      return null;
    }
    const ranked = guessPrompt(f);
    const top = ranked[0];
    const isExtraPrompt = !!(currentPrompt && typeof currentPrompt.score !== 'function');
    const promptMatch = currentPrompt && !isExtraPrompt ? ranked.find(r => r.p.word === currentPrompt.word) : null;

    let text;
    if(isExtraPrompt){
      // 확장 제시어는 도형 점수 함수가 없어요 → 엉뚱한 오답 대신 칭찬 + 제시어로 자연스럽게 응원!
      const p = currentPrompt;
      const last = p.word.charCodeAt(p.word.length - 1) - 0xAC00;
      const josa = (last >= 0 && last % 28 > 0) ? '을' : '를';
      const cheers = [
        `우와! 정말 열심히 그렸네요! 🎨 혹시 ${p.emoji} ${p.word}? 맞나요? 😊`,
        `멋진 그림이에요! ✨ 혹시 ${p.emoji} ${p.word}${josa} 그린 걸까요? 친구랑 같이 맞혀 봐요! 🎉`,
        `와~ 상상력이 반짝반짝! 🌟 ${p.emoji} ${p.word} 맞아요? 가족에게도 보여 주고 맞혀 보게 해요 💛`
      ];
      text = PH.pick(cheers);
    } else if(promptMatch && promptMatch.s >= top.s - 1.4 && promptMatch.s >= 2.4){
      const p = promptMatch.p;
      if(top.p.word === p.word){
        text = `우와! ${p.emoji} ${p.word} 같아요! 정말 잘 그렸어요! 🎉`;
      } else {
        text = `${p.emoji} ${p.word}을(를) 그렸구나! 제시어랑 딱이에요! ✨`;
      }
    } else if(top.s >= 5.2){
      text = `와! 이건 ${top.p.emoji} ${top.p.word} 같아요! 너무 멋져요! 🌟`;
    } else {
      text = `음… 혹시 ${top.p.emoji} ${top.p.word}? 어때요? 😊`;
    }
    reactEl.classList.remove('thinking');
    reactEl.textContent = text;
    reactEl.classList.remove('pop');
    void reactEl.offsetWidth;
    reactEl.classList.add('pop');
    PH.sfx.chime();
    if(nextRow){
      nextRow.hidden = false;   // ✨ 다음 그림 그리기 · 📚 그림첩에 저장 버튼 노출
      requestAnimationFrame(layout);   // 버튼이 보일 자리만큼 그림판을 살짝 줄여요
    }
    return isExtraPrompt ? currentPrompt.word : top.p.word;
  }
  function hideNextRow(){
    if(nextRow && !nextRow.hidden){ nextRow.hidden = true; requestAnimationFrame(layout); }
  }

  /* 맞힌 뒤: 저장할 시간은 충분히 주고, 「✨ 다음 그림 그리기」를 누르면 그림판을 깔끔하게 비우고 새 제시어로 */
  function nextDrawing(){
    if(board && board.hasContent()) board.clear();
    hideNextRow();
    rollPrompt({ modal: false });
    PH.sfx.swoosh();
    PH.sfx.sparkle();
    PH.toast('새 도화지! 다음 그림을 그려 보아요 🎨');
  }

  function scheduleGuess(){
    clearTimeout(guessTimer);
    guessTimer = setTimeout(() => {
      if(PH.current !== 'art' || !board || !board.hasContent()) return;
      const f = computeFeatures(board.strokes);
      if(f && !isTooSimple(f)) speakGuess(false);
    }, 700);
  }

  /* ---------- 🎲 제시어를 크게! 가운데 팝업 ---------- */
  function openPromptModal(p){
    if(!pmModal || !p) return;
    if(pmEmoji) pmEmoji.textContent = p.emoji || '🎨';
    if(pmWord) pmWord.textContent = p.word || '';
    pmModal.hidden = false;
    PH.sfx.sparkle();
    PH.sfx.bell(1046.5, .18, .7);
  }
  function closePromptModal(){
    if(!pmModal || pmModal.hidden) return;
    pmModal.hidden = true;
    PH.sfx.popSoft();
  }

  /* ---------- 제시어 덱: 500개를 섞어서 500개를 다 뽑기 전에는 같은 단어가 다시 나오지 않아요 ---------- */
  let promptDeck = [], deckPos = 0;
  function buildPromptDeck(){
    promptDeck = ALL_PROMPTS.map((_, i) => i);
    for(let i = promptDeck.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = promptDeck[i]; promptDeck[i] = promptDeck[j]; promptDeck[j] = t;
    }
    deckPos = 0;
  }
  function drawPrompt(){
    if(!promptDeck.length || deckPos >= promptDeck.length){
      buildPromptDeck();
      // 새 덱의 첫 단어가 바로 직전 제시어와 같으면 한 칸 바꿔서 연속 반복을 막아요
      if(promptDeck.length > 1 && currentPrompt && ALL_PROMPTS[promptDeck[0]].word === currentPrompt.word){
        const t = promptDeck[0]; promptDeck[0] = promptDeck[1]; promptDeck[1] = t;
      }
    }
    return ALL_PROMPTS[promptDeck[deckPos++]];
  }
  function rollPrompt(opts){
    const next = drawPrompt();
    currentPrompt = next;
    promptEl.textContent = `${next.emoji} ${next.word}`;
    hideNextRow();
    // (v7.0) 새 제시어가 나오면 도화지를 깨끗이 비워요 — 바로 새 그림을 시작!
    if(board && board.hasContent()){
      board.clear();
      if(board.undoStack) board.undoStack.length = 0;
    }
    PH.sfx.sparkle();
    reactEl.textContent = `제시어는 ${next.emoji} ${next.word}! 천천히 편하게 그려 보세요 🖍️`;
    reactEl.classList.remove('thinking');
    reactEl.classList.remove('pop'); void reactEl.offsetWidth; reactEl.classList.add('pop');
    // 가운데 큰 팝업은 "🎲 제시어 뽑기"를 직접 눌렀을 때만! (방에 들어오거나 다른 곳을 눌러도 뜨지 않아요)
    const showModal = !!(opts && (opts === true || opts.modal));
    if(showModal) openPromptModal(next);
  }
  function setFreeDraw(){
    // 🖌️ 자유 그리기: 누르는 즉시 캔버스를 깨끗이 비워 새 그림을 시작해요
    currentPrompt = null;
    promptEl.textContent = '자유롭게 그려요 ✏️';
    if(board){
      board.clear();
      if(board.undoStack) board.undoStack.length = 0;
    }
    hideNextRow();
    reactEl.textContent = '새 도화지! 자유롭게 그리고 싶은 걸 그려 보아요 🖌️';
    reactEl.classList.remove('thinking');
    PH.sfx.swoosh();
    PH.sfx.tick();
    PH.toast('그림판을 깨끗이 비웠어요! 자유롭게 그려요 🖌️');
  }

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
    g.fillText('🏡 루시의 플레이하우스', w - 30, h - 26);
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
    // 모바일: 한 화면에 캔버스+도구가 다 들어오게 — 남은 높이를 먼저 재서 정사각형을 꽉 채워요
    if(window.innerWidth <= 980){
      const panel = document.querySelector('.art-panel');
      const bodyEl = work.parentElement;                     // .art-body
      const panelH = panel ? panel.getBoundingClientRect().height : 0;
      const bodyH = bodyEl ? bodyEl.clientHeight : window.innerHeight;
      const topH = topline ? topline.offsetHeight : 0;
      const reactH = reactRow ? reactRow.offsetHeight : 0;
      const availH = Math.max(180, bodyH - panelH - topH - reactH - 26);
      const availW = Math.max(200, (bodyEl ? bodyEl.clientWidth : window.innerWidth) - 10);
      const side = Math.floor(Math.max(180, Math.min(availW, availH, 460)));
      wrap.style.width = side + 'px';
      wrap.style.height = side + 'px';
      return;
    }
    const rect = work.getBoundingClientRect();
    if(rect.width < 20 || rect.height < 20) return;
    const topH = topline ? topline.offsetHeight : 0;
    const reactH = reactRow ? reactRow.offsetHeight : 0;
    const availW = rect.width - 4;
    const availH = rect.height - topH - reactH - 20;
    let side = Math.min(availW, availH);
    side = Math.max(170, Math.min(side, 760));
    wrap.style.width = Math.floor(side) + 'px';
    wrap.style.height = Math.floor(side) + 'px';
  }

  /* ---------- 갤러리 ---------- */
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
      listEl.innerHTML = '<div class="drawer-empty">아직 그림첩이 비어 있어요 🎨<br>그림을 그린 뒤 「📚 내 그림첩에 저장」을 눌러 보세요!</div>';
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

  function makeComposite(){
    return board.composite(artBg);
  }
  function currentTitle(){
    if(currentPrompt) return `${currentPrompt.emoji} ${currentPrompt.word}`;
    return '🖍️ 자유 그림';
  }
  function saveToGallery(){
    if(!board.hasContent()){ PH.toast('먼저 그림을 그려 주세요 ✏️'); return; }
    const dataUrl = makeComposite().toDataURL('image/png');
    const items = getGallery();
    items.unshift({
      id: PH.uid(),
      dataUrl,
      title: currentTitle(),
      prompt: currentPrompt ? currentPrompt.word : null,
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
    a.download = `루시의플레이하우스_그림_${PH.fileStamp()}.png`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 500);
    PH.sfx.plink();
    PH.toast('PNG 그림 파일로 저장했어요! 💾');
  }
  function hangDataUrl(dataUrl, title){
    // (1층 벽 액자 기능은 거실 스냅사진관으로 바뀌었어요 — 남은 호출은 조용히 무시)
    return false;
  }
  function hangCurrent(){
    PH.toast('그림은 📚 내 그림첩에 저장할 수 있어요!');
  }

  /* ---------- 캔버스 이벤트 ---------- */
  // 손가락 위치 → 그림 좌표. 캔버스가 화면에서 어떤 크기·배율로 보여도
  // 실제로 그려진 사각형(rect)을 매번 새로 재서 1:1로 맞춰요 (선이 손가락 밑에서 벗어나거나 잘리지 않게)
  function getCanvasPoint(e){
    const r = drawCanvas.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) return { x: AW / 2, y: AH / 2 };
    // CSS 변환(확대/축소)까지 반영된 실제 표시 크기 기준
    const scaleX = AW / r.width, scaleY = AH / r.height;
    const x = (e.clientX - r.left) * scaleX;
    const y = (e.clientY - r.top) * scaleY;
    return {
      x: Math.max(0.5, Math.min(AW - 0.5, x)),
      y: Math.max(0.5, Math.min(AH - 0.5, y))
    };
  }
  const logicalPos = getCanvasPoint;
  function eventPoints(e){
    // 빠른 손가락도 빠짐없이: 합쳐진(coalesced) 포인터 이벤트까지 모두 사용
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
    clearTimeout(guessTimer);
    const p = getCanvasPoint(e);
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
    scheduleGuess();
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
        hideNextRow();
        reactEl.textContent = '새 도화지! 오늘은 무엇을 그려 볼까요? 🎨';
        reactEl.classList.remove('pop');
        PH.toast('그림판을 모두 지웠어요 🧹');
      }
    });
    PH.tap($('art-next'), nextDrawing);
    PH.tap($('art-next-save'), () => { saveToGallery(); });
    PH.tap($('art-roll'), () => rollPrompt({ modal: true }));
    const freeBtn = $('art-free');
    if(freeBtn) PH.tap(freeBtn, setFreeDraw);
    PH.tap($('art-guess'), () => speakGuess(true));
    pmModal = $('art-prompt-modal');
    pmEmoji = $('art-prompt-modal-emoji');
    pmWord = $('art-prompt-modal-word');
    if(pmModal){
      PH.tap($('art-prompt-go'), closePromptModal);
      pmModal.addEventListener('pointerdown', e => { if(e.target === pmModal) closePromptModal(); });
    }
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
    metaEl = document.querySelector('.art-meta');
    reactRow = document.querySelector('.art-react-row');
    reactEl = $('art-react');
    promptEl = $('art-prompt-text');
    nextRow = $('art-next-row');
    if(!wrap || !drawCanvas) return;

    bgCanvas.width = Math.round(AW * SCALE);
    bgCanvas.height = Math.round(AH * SCALE);
    drawBg();
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(drawBg).catch(()=>{});

    board = new PH.DrawBoard(drawCanvas, AW, AH, SCALE);
    const cntEl = $('art-prompt-count');
    if(cntEl){
      cntEl.textContent = `총 ${ALL_PROMPTS.length}개! · ${PROMPT_CATS.length}가지 주제`;
      cntEl.title = `제시어 ${ALL_PROMPTS.length}개 (${PROMPT_CATS.join(' · ')}) — ${ALL_PROMPTS.length}개를 다 뽑기 전에는 같은 단어가 반복되지 않아요`;
    }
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
      requestAnimationFrame(() => { layout(); drawBg(); });
    }
  };

  PH.art = {
    openPromptModal, closePromptModal, isTooSimple,
    get promptModalOpen(){ return !!(pmModal && !pmModal.hidden); },
    get board(){ return board; },
    get prompt(){ return currentPrompt; },
    get deckLeft(){ return Math.max(0, promptDeck.length - deckPos); },
    PROMPTS, EXTRA_PROMPTS,
    get allPrompts(){ return ALL_PROMPTS; },
    speakGuess, rollPrompt, nextDrawing, saveToGallery, savePng, hangCurrent, setFreeDraw,
    computeFeatures: () => board ? computeFeatures(board.strokes) : null
  };
})();
