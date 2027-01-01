/* 미술방 단계별 따라 그리기 — 10가지 귀여운 동물 (곰·고양이·토끼·강아지·여우·판다·병아리·돼지·거북이·공룡)
   · 1 / 6단계 배너 안에 [다음 ▶] 버튼이 함께 있어요 (390×844 한 화면에 쏙!)
   · 따라 그리기 모드에서는 미술방 그림판·도구 패널을 잠시 숨겨 스크롤 없이 그림에만 집중! */
(function(){
'use strict';
var css=''
+'.da-wrap{width:100%;max-width:600px;margin:0 auto;text-align:center;font-family:var(--jua,inherit)}'
+'.da-wrap[hidden]{display:none !important}'
+'.da-btn{background:#fffaf1;border:2px solid rgba(120,100,70,.24);color:#4a3626;border-radius:999px;padding:6px 11px 5px;font-family:var(--jua,inherit);font-size:13px;cursor:pointer;margin:2px;box-shadow:0 3px 0 rgba(120,100,70,.14);touch-action:manipulation;line-height:1.1}'
+'.da-btn:active{transform:translateY(2px);box-shadow:none}'
+'.da-btn.on{background:var(--green-l,#e3f3e8);border-color:var(--green,#5a9d76);color:#2f6446;box-shadow:0 3px 0 rgba(60,120,87,.3)}'
+'.da-panel{background:rgba(255,250,240,.97);border:2.5px solid rgba(122,82,48,.3);border-radius:18px;padding:8px 9px 9px;margin:2px auto 0;box-shadow:0 8px 20px rgba(90,60,20,.16);width:100%}'
+'.da-animals{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:4px;justify-content:flex-start;margin-bottom:4px;padding:1px 1px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}'
+'.da-animals::-webkit-scrollbar{display:none}'
+'.da-animals .da-btn{flex:none;font-size:12.5px;padding:5px 9px 4px;margin:0;white-space:nowrap}'
+'.da-bubble{display:flex;align-items:center;gap:6px;position:relative;background:#fffdf5;border:2px solid rgba(230,150,180,.5);border-radius:14px;padding:5px 6px 5px 10px;font-family:var(--jua,inherit);font-size:13px;color:#7a4660;margin:2px 0 6px;line-height:1.22;text-align:left}'
+'.da-bubble:after{content:"";position:absolute;left:24px;bottom:-8px;border:5px solid transparent;border-top:7px solid rgba(230,150,180,.5)}'
+'.da-step-text{flex:1;min-width:0}'
+'.da-next-inline{flex:none;background:linear-gradient(180deg,#ffd884,#f3b94e);border:2px solid #c89232;color:#5c3a0c;border-radius:999px;padding:5px 10px 4px;font-family:var(--jua,inherit);font-size:12.5px;cursor:pointer;box-shadow:0 2px 0 #a87a26;white-space:nowrap;touch-action:manipulation}'
+'.da-next-inline:active{transform:translateY(2px);box-shadow:none}'
+'.da-stage{position:relative;width:min(100%,min(88vw,calc(100dvh - 380px),380px));min-width:240px;aspect-ratio:1;margin:0 auto;background:#fffdf8;border:2px solid rgba(120,100,70,.22);border-radius:16px;overflow:hidden;touch-action:none;box-shadow:inset 0 0 0 6px rgba(255,244,226,.7)}'
+'.da-stage canvas{position:absolute;inset:0;width:100%;height:100%}'
+'.da-colors{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:6px 0 2px}'
+'.da-color{width:26px;height:26px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 0 0 1.5px rgba(120,100,70,.28);cursor:pointer;padding:0}'
+'.da-color.on{box-shadow:0 0 0 3px #5a9d76;transform:scale(1.1)}'
+'.da-tools{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px;margin-top:2px}'
+'.da-tools .da-btn{font-size:11.5px;padding:4px 8px 3px}'
+'@media (max-width:700px){.da-tools{gap:2px}.da-tools .da-btn{margin:0;font-size:10px;padding:3px 5px 2px}}'
+'@media (max-width:380px){.da-tools .da-btn{font-size:9.4px;padding:3px 4px 2px}}'
+'.da-msg{font-size:11.5px;color:#8a5a33;font-weight:700;margin-top:3px;min-height:14px}'
/* 🖌️ 따라 그리기 모드: 미술방 그림판·도구 패널을 잠시 숨겨 한 화면에 쏙! */
+'#screen-art.da-mode .art-canvas-wrap,#screen-art.da-mode .art-panel{display:none !important}'
+'#screen-art.da-mode .art-body{overflow:hidden !important}'
+'#screen-art.da-mode .art-work{gap:4px}'
+'@media (min-width: 981px){.da-animals{flex-wrap:wrap;justify-content:center;overflow:visible}.da-panel{max-width:620px}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

function C(g,x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.stroke();}
function E(g,x,y,rx,ry,rot){g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,7);g.stroke();}
function L(g,x1,y1,x2,y2){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function T(g,x1,y1,x2,y2,x3,y3){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineTo(x3,y3);g.closePath();g.stroke();}
function eyes(g){C(g,245,285,16);C(g,355,285,16);}
function cheeks(g){E(g,205,350,28,16);E(g,395,350,28,16);}

var ANIMALS={
 bear:{name:'🐻 곰',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,310,155);}],
  ['귀도 그려요',function(g){C(g,180,180,52);C(g,420,180,52);C(g,180,180,26);C(g,420,180,26);}],
  ['눈도 동그랗게 그려요',eyes],
  ['코는 까맣게 색칠해요',function(g){E(g,300,360,62,45);E(g,300,340,26,17);L(g,300,357,300,380);}],
  ['입이랑 볼도 그려요',function(g){g.beginPath();g.arc(282,382,18,0,3.2);g.stroke();g.beginPath();g.arc(318,382,18,0,3.2);g.stroke();cheeks(g);}],
  ['몸통도 그려요',function(g){g.beginPath();g.arc(300,560,120,3.4,6.0);g.stroke();E(g,300,545,58,42);}]]},
 cat:{name:'🐱 고양이',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,320,150);}],
  ['뾰족 귀를 그려요',function(g){T(g,180,215,205,95,280,175);T(g,420,215,395,95,320,175);}],
  ['눈도 동그랗게 그려요',eyes],
  ['작은 코랑 입을 그려요',function(g){T(g,285,345,315,345,300,362);g.beginPath();g.arc(282,365,18,0,3.2);g.stroke();g.beginPath();g.arc(318,365,18,0,3.2);g.stroke();}],
  ['수염을 쭉쭉 그려요',function(g){L(g,120,340,205,355);L(g,125,385,205,375);L(g,480,340,395,355);L(g,475,385,395,375);cheeks(g);}],
  ['머리 줄무늬도 그려요',function(g){L(g,255,180,255,220);L(g,300,170,300,215);L(g,345,180,345,220);}]]},
 rabbit:{name:'🐰 토끼',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,340,140);}],
  ['긴 귀를 쫑긋 그려요',function(g){E(g,225,150,42,115,-0.18);E(g,375,150,42,115,0.18);E(g,225,160,20,80,-0.18);E(g,375,160,20,80,0.18);}],
  ['눈도 동그랗게 그려요',function(g){C(g,248,325,15);C(g,352,325,15);}],
  ['코랑 앞니를 그려요',function(g){E(g,300,372,20,13);L(g,300,385,300,405);g.strokeRect(282,405,36,34);L(g,300,405,300,439);}],
  ['볼이랑 리본을 그려요',function(g){cheeks(g);T(g,400,220,455,190,455,255);T(g,400,220,350,190,350,255);C(g,400,222,16);}],
  ['몸통도 그려요',function(g){g.beginPath();g.arc(300,575,110,3.4,6.0);g.stroke();E(g,300,555,50,36);}]]},
 dog:{name:'🐶 강아지',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,310,150);}],
  ['축 처진 귀를 그려요',function(g){E(g,160,300,48,105,0.25);E(g,440,300,48,105,-0.25);}],
  ['눈도 동그랗게 그려요',eyes],
  ['코는 까맣게 색칠해요',function(g){E(g,300,365,66,48);E(g,300,345,28,19);L(g,300,364,300,388);}],
  ['혀랑 볼을 그려요',function(g){g.beginPath();g.arc(300,395,26,0,3.14);g.stroke();L(g,300,395,300,418);cheeks(g);}],
  ['머리 점이랑 목걸이를 그려요',function(g){C(g,390,220,34);g.beginPath();g.arc(300,475,105,0.5,2.65);g.stroke();C(g,300,478,18);}]]},
 fox:{name:'🦊 여우',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,325,140);}],
  ['뾰족 귀를 세워요',function(g){T(g,190,235,200,95,285,180);T(g,410,235,400,95,315,180);}],
  ['눈도 동그랗게 그려요',function(g){C(g,250,315,15);C(g,350,315,15);}],
  ['작은 코를 그려요',function(g){E(g,300,368,20,14);L(g,300,382,300,398);g.beginPath();g.arc(282,398,16,0,3.2);g.stroke();g.beginPath();g.arc(318,398,16,0,3.2);g.stroke();}],
  ['볼이랑 뺨 털을 그려요',function(g){E(g,205,370,26,15);E(g,395,370,26,15);L(g,150,360,200,382);L(g,450,360,400,382);}],
  ['몸통과 꼬리를 그려요',function(g){g.beginPath();g.arc(300,560,112,3.4,6.0);g.stroke();E(g,450,505,74,30,0.5);}]]},
 panda:{name:'🐼 판다',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,320,148);}],
  ['동그란 귀를 그려요',function(g){C(g,185,190,52);C(g,415,190,52);}],
  ['눈두덩을 그려요',function(g){E(g,245,305,34,44,-0.25);E(g,355,305,34,44,0.25);C(g,245,307,12);C(g,355,307,12);}],
  ['코랑 입을 그려요',function(g){E(g,300,368,22,15);L(g,300,383,300,398);g.beginPath();g.arc(282,398,16,0,3.2);g.stroke();g.beginPath();g.arc(318,398,16,0,3.2);g.stroke();}],
  ['볼도 그려요',function(g){E(g,205,355,26,15);E(g,395,355,26,15);}],
  ['몸통도 그려요',function(g){g.beginPath();g.arc(300,560,118,3.4,6.0);g.stroke();E(g,300,548,52,38);}]]},
 chick:{name:'🐥 병아리',steps:[
  ['머리 동그라미를 그려요',function(g){C(g,300,250,105);}],
  ['알록달록 부리를 그려요',function(g){T(g,270,268,330,268,300,298);}],
  ['눈도 동그랗게 그려요',function(g){C(g,262,228,13);C(g,338,228,13);}],
  ['볼도 그려요',function(g){E(g,230,272,22,13);E(g,370,272,22,13);}],
  ['동그란 몸통을 그려요',function(g){C(g,300,395,125);}],
  ['날개랑 발을 그려요',function(g){g.beginPath();g.arc(215,400,55,-1.2,0.9);g.stroke();L(g,270,515,255,555);L(g,270,555,250,555);L(g,330,515,345,555);L(g,330,555,350,555);}]]},
 pig:{name:'🐷 돼지',steps:[
  ['동그라미 먼저 그려요',function(g){C(g,300,320,148);}],
  ['뾰족 귀를 그려요',function(g){T(g,195,215,185,105,285,172);T(g,405,215,415,105,315,172);}],
  ['눈도 동그랗게 그려요',function(g){C(g,250,300,14);C(g,350,300,14);}],
  ['돼지코를 그려요',function(g){E(g,300,370,58,40);C(g,280,370,9);C(g,320,370,9);}],
  ['입이랑 볼을 그려요',function(g){g.beginPath();g.arc(300,415,20,0.2,2.9);g.stroke();E(g,205,350,26,15);E(g,395,350,26,15);}],
  ['몸통도 그려요',function(g){g.beginPath();g.arc(300,560,115,3.4,6.0);g.stroke();E(g,300,548,50,36);}]]},
 turtle:{name:'🐢 거북이',steps:[
  ['동그란 등껍질을 그려요',function(g){C(g,300,340,145);}],
  ['머리를 그려요',function(g){C(g,300,175,58);}],
  ['눈이랑 입을 그려요',function(g){C(g,280,165,10);C(g,320,165,10);g.beginPath();g.arc(300,195,18,0.2,2.9);g.stroke();}],
  ['네 다리를 그려요',function(g){E(g,170,390,44,28,-0.4);E(g,430,390,44,28,0.4);E(g,210,475,44,28,0.2);E(g,390,475,44,28,-0.2);}],
  ['등껍질 무늬를 그려요',function(g){T(g,300,255,235,340,365,340);L(g,235,340,270,430);L(g,365,340,330,430);L(g,270,430,330,430);}],
  ['꼬리를 그려요',function(g){T(g,300,480,268,530,332,530);}]]},
 dino:{name:'🦖 공룡',steps:[
  ['얼굴 동그라미를 그려요',function(g){C(g,310,270,110);}],
  ['등 가시를 그려요',function(g){T(g,235,222,210,160,268,228);T(g,290,190,296,125,330,195);T(g,358,182,396,130,390,198);}],
  ['눈도 동그랗게 그려요',function(g){C(g,290,255,12);C(g,345,255,12);}],
  ['웃는 입을 그려요',function(g){g.beginPath();g.arc(318,300,36,0.25,2.85);g.stroke();}],
  ['동그란 몸통을 그려요',function(g){g.beginPath();g.arc(300,430,120,3.3,6.0);g.stroke();}],
  ['팔·다리·꼬리를 그려요',function(g){L(g,205,430,160,470);E(g,250,520,32,22);E(g,350,520,32,22);g.beginPath();g.moveTo(420,465);g.quadraticCurveTo(500,470,520,395);g.stroke();}]]}
};
var KEYS=Object.keys(ANIMALS);
var cur='bear',step=0,done=false,color='#5b3a29',size=7,drawing=false,last=null,mode='pen',undoStack=[],els={};

function guide(){
 var g=els.guide.getContext('2d');g.clearRect(0,0,600,600);
 if(done)return;
 var steps=ANIMALS[cur].steps;
 for(var i=0;i<=step&&i<steps.length;i++){
  g.strokeStyle=i===step?'rgba(210,110,150,0.55)':'rgba(140,110,80,0.28)';
  g.lineWidth=i===step?7:5;g.setLineDash([14,10]);g.lineCap='round';
  steps[i][1](g);
 }
 g.setLineDash([]);
}
function say(){
 var steps=ANIMALS[cur].steps;
 var txt=done?'🎉 완성! 가이드가 사라졌어요. 자유롭게 색칠해요!'
  :steps[step][0]+' ('+(step+1)+'/'+steps.length+')';
 if(els.stepText) els.stepText.textContent=txt;
 else els.bubble.textContent=txt;
 if(els.next){
  els.next.textContent=done?'처음부터':(step===steps.length-1?'완성! 🎨':'다음 ▶');
 }
 guide();
}
function resetDa(){
 cur='bear'; step=0; done=false; mode='pen'; undoStack=[];
 updateToolUI();
 if(els.draw){ var g=els.draw.getContext('2d'); g.clearRect(0,0,600,600); }
 if(els.wrap){
  els.wrap.querySelectorAll('[data-animal]').forEach(function(x){ x.classList.toggle('on', x.dataset.animal===cur); });
 }
 if(els.msg) els.msg.textContent='';
 say();
}
function pos(e){var r=els.draw.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*600/r.height};}
function updateToolUI(){
 if(!els.wrap) return;
 els.wrap.querySelectorAll('.da-tools [data-act]').forEach(function(b){
  var act=b.getAttribute('data-act');
  b.classList.toggle('on', act==='fill'?mode==='fill' : act==='pen-med'?mode==='pen' : false);
 });
}
function pushUndo(){
 if(!els.draw) return;
 var g=els.draw.getContext('2d');
 undoStack.push(g.getImageData(0,0,600,600));
 if(undoStack.length>14) undoStack.shift();
}
function undoDraw(){
 if(!undoStack.length){ if(els.msg) els.msg.textContent='되돌릴 것이 없어요'; return false; }
 var snap=undoStack.pop();
 var g=els.draw.getContext('2d');
 g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.putImageData(snap,0,0); g.restore();
 if(els.msg) els.msg.textContent='쓱— 되돌렸어요 ↩️';
 if(window.PH && PH.sfx) PH.sfx.popSoft();
 return true;
}
function fillAt(p){
 var layer=window.PH && PH.floodFillLayer ? PH.floodFillLayer(els.draw,p.x,p.y,color,{scale:1,minCount:16}) : null;
 if(!layer){ if(window.PH && PH.sfx) PH.sfx.popSoft(); if(els.msg) els.msg.textContent='그린 선 안쪽을 톡 눌러 주세요 🪣'; return false; }
 pushUndo();
 var g=els.draw.getContext('2d');
 g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='source-over'; g.drawImage(layer,0,0); g.restore();
 if(window.PH && PH.sfx){ PH.sfx.bubble(); PH.sfx.plink(); }
 if(els.msg) els.msg.textContent='페인트가 보들보들! 🪣';
 return true;
}
function composite(){
 var c=document.createElement('canvas');c.width=c.height=600;var g=c.getContext('2d');
 g.fillStyle='#ffffff';g.fillRect(0,0,600,600);g.drawImage(els.draw,0,0);return c;
}
function buildPanel(){
 var wrap=document.createElement('div');wrap.className='da-wrap';wrap.hidden=true;
 var colors=['#5b3a29','#222222','#e74c3c','#f39c12','#f7d154','#7ac74f','#4aa3df','#9b59b6','#ff8fb5','#ffffff'];
 var html='<div class="da-panel">'
 +'<div class="da-animals">'+KEYS.map(function(k){return '<button type="button" class="da-btn da-animal" data-animal="'+k+'">'+ANIMALS[k].name+'</button>';}).join('')+'</div>'
 +'<div class="da-bubble"><span class="da-step-text"></span><button type="button" class="da-next-inline" data-act="next">다음 ▶</button></div>'
 +'<div class="da-stage"><canvas width="600" height="600" class="da-guide"></canvas><canvas width="600" height="600" class="da-draw"></canvas></div>'
 +'<div class="da-colors">'+colors.map(function(c){return '<button type="button" aria-label="색 '+c+'" class="da-color" data-color="'+c+'" style="background:'+c+'"></button>';}).join('')+'</div>'
 +'<div class="da-tools"><button type="button" class="da-btn" data-act="thin">얇게</button><button type="button" class="da-btn" data-act="thick">굵게</button>'
 +'<button type="button" class="da-btn" data-act="erase">지우개</button><button type="button" class="da-btn" data-act="fill">🪣 페인트 붓기</button>'
 +'<button type="button" class="da-btn" data-act="undo">↩️ 되돌리기</button><button type="button" class="da-btn" data-act="clear">다 지우기</button>'
 +'<button type="button" class="da-btn" data-act="save">💾 PNG</button></div>'
 +'<div class="da-msg"></div></div>';
 wrap.innerHTML=html;
 els.wrap=wrap;
 els.panel=wrap.querySelector('.da-panel');
 els.bubble=wrap.querySelector('.da-bubble');
 els.stepText=wrap.querySelector('.da-step-text');
 els.guide=wrap.querySelector('.da-guide');els.draw=wrap.querySelector('.da-draw');
 els.next=wrap.querySelector('[data-act="next"]');els.msg=wrap.querySelector('.da-msg');
 wrap.querySelectorAll('[data-animal]').forEach(function(b){b.onclick=function(){cur=b.dataset.animal;step=0;done=false;undoStack=[];els.draw.getContext('2d').clearRect(0,0,600,600);wrap.querySelectorAll('[data-animal]').forEach(function(x){x.classList.toggle('on',x===b);});say();};});
 var firstAn=wrap.querySelector('[data-animal="'+cur+'"]'); if(firstAn) firstAn.classList.add('on');
 wrap.querySelectorAll('.da-color').forEach(function(b){b.onclick=function(){color=b.dataset.color;wrap.querySelectorAll('.da-color').forEach(function(x){x.classList.toggle('on',x===b);});};});
 wrap.querySelector('[data-act="thin"]').onclick=function(){size=4;mode='pen';updateToolUI();};
 wrap.querySelector('[data-act="thick"]').onclick=function(){size=14;mode='pen';updateToolUI();};
 wrap.querySelector('[data-act="erase"]').onclick=function(){color='#ffffff';mode='pen';wrap.querySelectorAll('.da-color').forEach(function(x){x.classList.remove('on');});updateToolUI();};
 wrap.querySelector('[data-act="fill"]').onclick=function(){mode='fill';updateToolUI();if(els.msg) els.msg.textContent='색을 고르고 선 안쪽을 톡! 🪣';if(window.PH && PH.sfx) PH.sfx.tick();};
 wrap.querySelector('[data-act="undo"]').onclick=undoDraw;
 wrap.querySelector('[data-act="clear"]').onclick=function(){pushUndo();var g=els.draw.getContext('2d');g.clearRect(0,0,600,600);if(window.PH && PH.sfx) PH.sfx.swoosh();};
 els.next.onclick=function(){
  if(done){step=0;done=false;els.draw.getContext('2d').clearRect(0,0,600,600);}
  else if(step>=ANIMALS[cur].steps.length-1){done=true;}
  else step++;
  say();
  try{ window.dispatchEvent(new Event('resize')); }catch(e){}
 };
 wrap.querySelector('[data-act="save"]').onclick=function(){
  var a=document.createElement('a');a.download='lucy-drawing.png';a.href=composite().toDataURL('image/png');a.click();
  els.msg.textContent='그림을 저장했어요! 💾';
 };
 var g=els.draw.getContext('2d');g.lineCap='round';g.lineJoin='round';
 els.draw.addEventListener('pointerdown',function(e){if(mode==='fill'){e.preventDefault();fillAt(pos(e));return;}pushUndo();drawing=true;last=pos(e);try{els.draw.setPointerCapture(e.pointerId);}catch(err){}});
 els.draw.addEventListener('pointermove',function(e){if(!drawing)return;var p=pos(e);g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p;});
 ['pointerup','pointercancel'].forEach(function(ev){els.draw.addEventListener(ev,function(){drawing=false;});});
 els.draw.addEventListener('touchmove',function(e){e.preventDefault();},{passive:false});
 say();
 return wrap;
}
function closeDa(){ if(!els.wrap||els.wrap.hidden) return; els.wrap.hidden=true; if(els.toggle) els.toggle.classList.remove('on'); var scr=document.getElementById('screen-art'); if(scr) scr.classList.remove('da-mode'); if(window.PH && PH.art && PH.art.syncTabs) PH.art.syncTabs(); try{ window.dispatchEvent(new Event('resize')); }catch(e){} }
function toggleDa(){
 if(!els.wrap) return;
 var open=els.wrap.hidden;
 if(open) resetDa();
 els.wrap.hidden=!open;
 if(els.toggle) els.toggle.classList.toggle('on', open);
 var scr=document.getElementById('screen-art'); if(scr) scr.classList.toggle('da-mode', open);
 if(window.PH && PH.art && PH.art.syncTabs) PH.art.syncTabs();
 if(open) say();
 try{ window.dispatchEvent(new Event('resize')); }catch(e){}
}
function inject(){
 if(document.querySelector('.da-wrap'))return;
 var topline=document.querySelector('.art-topline');
 if(!topline)return;
 var free=document.getElementById('art-free');
 if(!free)return;
 var wrap=buildPanel();
 topline.parentNode.insertBefore(wrap, topline.nextSibling);
 // 자유 그리기 옆에 [🖌️ 따라 그리기] 버튼을 같은 모양으로 나란히
 var pair=document.createElement('span');
 pair.className='da-pair';
 pair.style.cssText='display:inline-flex;gap:4px;align-items:center';
 free.parentNode.insertBefore(pair, free);
 pair.appendChild(free);
 var toggle=document.createElement('button');
 toggle.type='button';
 toggle.className=(free.className?free.className.replace(/\bon\b/,'').trim():'chip big')+' da-toggle';
 toggle.classList.remove('on');
 toggle.textContent='🖌️ 따라 그리기';
 pair.appendChild(toggle);
 els.toggle=toggle;
 toggle.addEventListener('pointerdown',function(e){ if(e.cancelable) e.preventDefault(); toggleDa(); });
 toggle.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); toggleDa(); } });
 // 자유 그리기를 누르면 따라 그리기 패널은 닫고 자유 그림판으로!
 free.addEventListener('click',function(){ closeDa(); });
 // 🎨 미술방에 들어올 때마다 따라 그리기는 언제나 🐻 곰부터 다시 시작해요
 var room=window.PH && PH.rooms && PH.rooms.art;
 if(room && !room.__daHooked){
  var onEnter=room.onEnter;
  room.onEnter=function(){ if(onEnter) try{ onEnter.apply(this, arguments); }catch(e){ console.error(e); } resetDa(); };
  room.__daHooked=true;
 }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', inject);
else inject();
window.DRAWALONG={ inject:inject, toggle:toggleDa, close:closeDa, reset:resetDa, fillAt:function(x,y){ return fillAt({x:x,y:y}); }, undo:undoDraw, get mode(){ return mode; }, get open(){ return !!(els.wrap && !els.wrap.hidden); }, get animal(){ return cur; }, get step(){ return step; }, get total(){ return KEYS.length; }, ANIMALS:ANIMALS };
})();
