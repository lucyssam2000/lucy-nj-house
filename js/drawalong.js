/* 미술방 단계별 따라 그리기 (오리지널 곰·고양이·토끼·강아지) */
(function(){
'use strict';
var css='.da-wrap{margin:14px auto;max-width:560px;text-align:center;font-family:inherit}'
+'.da-btn{background:#fff7e8;border:2px solid #d9a05b;color:#6b4423;border-radius:999px;padding:10px 16px;font-size:17px;font-weight:700;cursor:pointer;margin:4px}'
+'.da-toggle{white-space:nowrap}'+'.art-topline{flex-wrap:nowrap;gap:6px}'+'.art-topline>button{flex:0 0 auto}'+'.art-topline>:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'.da-panel{background:#fffdf6;border:3px solid #ecd9b8;border-radius:22px;padding:14px;margin-top:10px;box-shadow:0 6px 18px rgba(120,80,30,.15)}'
+'.da-bubble{position:relative;background:#fff;border:2px solid #f0c9d8;border-radius:18px;padding:12px 14px;font-size:19px;font-weight:700;color:#5b3a29;margin:8px 0 12px}'
+'.da-bubble:after{content:"";position:absolute;left:44px;bottom:-12px;border:6px solid transparent;border-top:8px solid #f0c9d8}'
+'.da-stage{position:relative;width:min(92vw,520px);aspect-ratio:1;margin:0 auto;background:#fff;border:3px solid #e8d5b5;border-radius:18px;overflow:hidden;touch-action:none}'
+'.da-stage canvas{position:absolute;inset:0;width:100%;height:100%}'
+'.da-colors{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}'
+'.da-color{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #d8c3a5;cursor:pointer}'
+'.da-color.on{box-shadow:0 0 0 4px #e58bb1;transform:scale(1.12)}'
+'.da-frame-home{margin:10px auto;max-width:300px;background:#8a5a33;padding:12px;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.25)}'
+'.da-frame-home img{width:100%;display:block;background:#fff;border:6px solid #fff8ea}'
+'.da-frame-home div{color:#fff3d6;font-weight:700;text-align:center;padding-top:6px}';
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
  ['머리 점이랑 목걸이를 그려요',function(g){C(g,390,220,34);g.beginPath();g.arc(300,475,105,0.5,2.65);g.stroke();C(g,300,478,18);}]]}
};
var cur='bear',step=0,done=false,color='#5b3a29',size=7,drawing=false,last=null,els={};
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
 els.bubble.textContent=done?'🎉 완성! 가이드가 사라졌어요. 자유롭게 색칠해요!':
  '루시: '+steps[step][0]+'  ('+(step+1)+' / '+steps.length+'단계)';
 els.next.textContent=done?'처음부터 다시':(step===steps.length-1?'완성! 색칠하기 🎨':'다음 단계 ▶');
 guide();
}
function pos(e){var r=els.draw.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*600/r.height};}
function composite(){
 var c=document.createElement('canvas');c.width=c.height=600;var g=c.getContext('2d');
 g.fillStyle='#ffffff';g.fillRect(0,0,600,600);g.drawImage(els.draw,0,0);return c;
}
function build(){
 var wrap=document.createElement('div');wrap.className='da-wrap';
 var colors=['#5b3a29','#222222','#e74c3c','#f39c12','#f7d154','#7ac74f','#4aa3df','#9b59b6','#ff8fb5','#ffffff'];
 var html='<button type="button" class="da-toggle">✏️ 따라 그리기</button>'
 +'<div class="da-panel" hidden>'
 +Object.keys(ANIMALS).map(function(k){return '<button type="button" class="da-btn" data-animal="'+k+'">'+ANIMALS[k].name+'</button>';}).join('')
 +'<div class="da-bubble"></div>'
 +'<div class="da-stage"><canvas width="600" height="600" class="da-guide"></canvas><canvas width="600" height="600" class="da-draw"></canvas></div>'
 +'<div class="da-colors">'+colors.map(function(c){return '<button type="button" aria-label="색 '+c+'" class="da-color" data-color="'+c+'" style="background:'+c+'"></button>';}).join('')+'</div>'
 +'<div><button type="button" class="da-btn" data-act="thin">얇게</button><button type="button" class="da-btn" data-act="thick">굵게</button>'
 +'<button type="button" class="da-btn" data-act="erase">지우개</button><button type="button" class="da-btn" data-act="clear">모두 지우기</button></div>'
 +'<div><button type="button" class="da-btn" data-act="next"></button>'
 +'<button type="button" class="da-btn" data-act="save">💾 그림 저장 (PNG)</button>'
 +'<button type="button" class="da-btn" data-act="frame">🖼️ 액자에 걸기</button></div>'
 +'<div class="da-msg" style="font-weight:700;color:#8a5a33;margin-top:6px"></div></div>';
 wrap.innerHTML=html;
 els.panel=wrap.querySelector('.da-panel');els.bubble=wrap.querySelector('.da-bubble');
 els.guide=wrap.querySelector('.da-guide');els.draw=wrap.querySelector('.da-draw');
 els.next=wrap.querySelector('[data-act="next"]');els.msg=wrap.querySelector('.da-msg');
 wrap.querySelector('.da-toggle').onclick=function(){els.panel.hidden=!els.panel.hidden;say();};
 wrap.querySelectorAll('[data-animal]').forEach(function(b){b.onclick=function(){cur=b.dataset.animal;step=0;done=false;els.draw.getContext('2d').clearRect(0,0,600,600);say();};});
 wrap.querySelectorAll('.da-color').forEach(function(b){b.onclick=function(){color=b.dataset.color;wrap.querySelectorAll('.da-color').forEach(function(x){x.classList.toggle('on',x===b);});};});
 wrap.querySelector('[data-act="thin"]').onclick=function(){size=4;};
 wrap.querySelector('[data-act="thick"]').onclick=function(){size=14;};
 wrap.querySelector('[data-act="erase"]').onclick=function(){color='#ffffff';};
 wrap.querySelector('[data-act="clear"]').onclick=function(){els.draw.getContext('2d').clearRect(0,0,600,600);};
 els.next.onclick=function(){
  if(done){step=0;done=false;els.draw.getContext('2d').clearRect(0,0,600,600);}
  else if(step>=ANIMALS[cur].steps.length-1){done=true;}
  else step++;
  say();
 };
 wrap.querySelector('[data-act="save"]').onclick=function(){
  var a=document.createElement('a');a.download='lucy-drawing.png';a.href=composite().toDataURL('image/png');a.click();
  els.msg.textContent='그림을 저장했어요! 💾';
 };
 wrap.querySelector('[data-act="frame"]').onclick=function(){
  try{localStorage.setItem('lucy-framed-drawing',composite().toDataURL('image/png'));
  els.msg.textContent='액자에 걸었어요! 현관 미술관에서 볼 수 있어요 🖼️';showFrame();}
  catch(e){els.msg.textContent='액자에 걸지 못했어요.';}
 };
 var g=els.draw.getContext('2d');g.lineCap='round';g.lineJoin='round';
 els.draw.addEventListener('pointerdown',function(e){drawing=true;last=pos(e);els.draw.setPointerCapture(e.pointerId);});
 els.draw.addEventListener('pointermove',function(e){if(!drawing)return;var p=pos(e);g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p;});
 ['pointerup','pointercancel'].forEach(function(ev){els.draw.addEventListener(ev,function(){drawing=false;});});
 say();
 return wrap;
}
function showFrame(){
 var data=null;try{data=localStorage.getItem('lucy-framed-drawing');}catch(e){}
 if(!data)return;
 var heads=[].slice.call(document.querySelectorAll('div,section,h2,h3')).filter(function(el){
  return el.children.length<4&&el.textContent.indexOf('우리 집 미술관')>-1;});
 if(!heads.length)return;
 var host=heads[heads.length-1];
 var box=document.getElementById('da-frame-home');
 if(!box){box=document.createElement('div');box.id='da-frame-home';box.className='da-frame-home';
  box.innerHTML='<img alt="액자에 걸린 내 그림"><div>🖼️ 내가 그린 그림</div>';host.appendChild(box);}
 box.querySelector('img').src=data;
}
function inject(){
 showFrame();
 if(document.querySelector('.da-wrap'))return;
 var btns=[].slice.call(document.querySelectorAll('button'));
 var target=btns.filter(function(b){return b.textContent.indexOf('제시어 뽑기')>-1;})[0];
 if(!target)return;
 var anchor=target.parentElement||target;
 var wrap=build();anchor.parentNode.insertBefore(wrap,anchor.nextSibling);var free=btns.filter(function(b){return b.textContent.indexOf('자유 그리기')>-1;})[0];var toggle=wrap.querySelector('.da-toggle');if(free&&toggle){toggle.className=(free.className?free.className+' ':'')+'da-toggle';toggle.textContent='따라 그리기';free.parentNode.insertBefore(toggle,free.nextSibling);}
}
setInterval(inject,700);inject();
})();
