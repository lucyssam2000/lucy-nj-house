/* 뒷마당 암석·식물 도감: 걷기-앉기-확대경-빛-암석함 동작 */
(function(){
'use strict';
var css='.nt-scene{position:relative;height:min(58vh,480px);min-height:360px;border-radius:24px;overflow:hidden;background:linear-gradient(#bfe8ff 0 34%,#a8dc8f 34% 100%);border:3px solid #d9c49a}'
+'.nt-scene:before{content:"☀️";position:absolute;top:14px;right:18px;font-size:44px}'
+'.nt-item{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.55);border:2px solid rgba(255,255,255,.9);border-radius:50%;width:64px;height:64px;font-size:36px;cursor:pointer;transition:transform .25s;z-index:2}'
+'.nt-item:hover{transform:translate(-50%,-58%) scale(1.12)}'
+'.nt-item.got:after{content:"✓";position:absolute;right:-2px;top:-6px;background:#7ac74f;color:#fff;border-radius:50%;width:22px;height:22px;font-size:15px;line-height:22px}'
+'.nt-char{position:absolute;width:110px;z-index:3;pointer-events:none;transition:left .95s cubic-bezier(.45,.05,.35,1),top .95s cubic-bezier(.45,.05,.35,1);transform-origin:50% 100%}'
+'.nt-char img{width:100%;display:block;transform-origin:50% 100%;filter:drop-shadow(0 8px 6px rgba(60,90,40,.35));transition:transform .45s cubic-bezier(.34,1.56,.64,1)}'
+'.nt-char.walk img{animation:ntBob .28s ease-in-out infinite alternate}'
+'.nt-char.sit img{transform:translateY(10px) scale(.92) rotate(-4deg)}'
+'.nt-char.stand img{transform:translateY(-8px) scale(.96,1.05)}'
+'@keyframes ntBob{from{transform:translateY(0) rotate(-3deg) scale(1,1)}to{transform:translateY(-11px) rotate(3deg) scale(.97,1.04)}}'
+'.nt-flash{position:absolute;width:190px;height:190px;border-radius:50%;transform:translate(-50%,-50%) scale(.2);background:radial-gradient(circle,rgba(255,255,210,.95),rgba(255,220,90,.45) 45%,transparent 70%);opacity:0;pointer-events:none;z-index:4}'
+'.nt-flash.go{animation:ntFlash .9s ease-out}'
+'@keyframes ntFlash{0%{opacity:0;transform:translate(-50%,-50%) scale(.2)}35%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}'
+'.nt-spark{position:absolute;font-size:26px;pointer-events:none;z-index:5;animation:ntSpark 1s ease-out forwards}'
+'@keyframes ntSpark{to{transform:translate(var(--dx),var(--dy)) rotate(160deg) scale(.4);opacity:0}}'
+'.nt-zoom{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:all .45s cubic-bezier(.34,1.56,.64,1);background:rgba(255,255,255,.94);border:6px solid #c98f4e;border-radius:50%;width:min(62vw,260px);height:min(62vw,260px);display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:6;text-align:center;padding:18px;box-sizing:border-box}'
+'.nt-zoom.show{opacity:1;transform:translate(-50%,-50%) scale(1)}'
+'.nt-zoom .big{font-size:92px;line-height:1.05}'
+'.nt-zoom b{font-size:24px;color:#5b3a29}.nt-zoom span{font-size:16px;color:#7a5a3a}'
+'.nt-mag{position:absolute;font-size:52px;z-index:6;opacity:0;transform:rotate(-18deg) scale(.5);transition:all .4s cubic-bezier(.34,1.56,.64,1);pointer-events:none}'
+'.nt-mag.show{opacity:1;transform:rotate(-12deg) scale(1)}'
+'.nt-fly{position:absolute;font-size:44px;z-index:7;pointer-events:none;transition:all .8s cubic-bezier(.5,-0.1,.3,1)}'
+'.nt-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}'
+'.nt-btn{background:#fff7e8;border:2px solid #d9a05b;color:#6b4423;border-radius:999px;padding:11px 17px;font-size:17px;font-weight:700;cursor:pointer}'
+'.nt-msg{text-align:center;font-size:19px;font-weight:700;color:#5b3a29;min-height:28px;margin:8px}'
+'.nt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;margin:10px 0}'
+'.nt-card{background:#fffdf6;border:2px solid #ecd9b8;border-radius:18px;padding:12px 6px;text-align:center;font-size:42px;cursor:pointer;color:#5b3a29}'
+'.nt-card div{font-size:16px;font-weight:700}.nt-card.locked{opacity:.45;filter:grayscale(1)}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var ITEMS=[
 {id:'spark',kind:'rock',icon:'💎',name:'반짝 돌',desc:'빛을 받으면 반짝반짝 빛나요',x:16,y:58},
 {id:'heart',kind:'rock',icon:'🤍',name:'하트 돌',desc:'하트 모양으로 동글동글해요',x:36,y:78},
 {id:'rainbow',kind:'rock',icon:'🌈',name:'무지개 돌',desc:'여러 색이 층층이 보여요',x:58,y:62},
 {id:'star',kind:'rock',icon:'⭐',name:'별 돌',desc:'별처럼 뾰족한 무늬가 있어요',x:80,y:80},
 {id:'purple',kind:'rock',icon:'🔮',name:'보라 돌',desc:'보랏빛이 은은하게 돌아요',x:90,y:52},
 {id:'shell',kind:'rock',icon:'🐚',name:'조개 돌',desc:'조개처럼 줄무늬가 있어요',x:26,y:90},
 {id:'dandelion',kind:'plant',icon:'🌼',name:'민들레',desc:'노란 꽃이 활짝 피었어요',x:12,y:82},
 {id:'clover',kind:'plant',icon:'🍀',name:'네잎클로버',desc:'잎이 네 장! 행운이 와요',x:46,y:88},
 {id:'tulip',kind:'plant',icon:'🌷',name:'튤립',desc:'분홍 꽃잎이 예쁘게 모였어요',x:68,y:84},
 {id:'sunflower',kind:'plant',icon:'🌻',name:'해바라기',desc:'해를 닮은 큰 꽃이에요',x:86,y:66},
 {id:'mushroom',kind:'plant',icon:'🍄',name:'버섯',desc:'빨간 모자를 쓴 버섯이에요',x:52,y:48},
 {id:'sprout',kind:'plant',icon:'🌿',name:'새싹',desc:'초록 잎이 쑥쑥 자라요',x:30,y:48}
];
var KEY='lucy-nature-collection',busy=false,els={};
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){return[];}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
function msg(t){els.msg.textContent=t;}
function refresh(){
 var got=load();
 els.scene.querySelectorAll('.nt-item').forEach(function(b){b.classList.toggle('got',got.indexOf(b.dataset.id)>-1);});
 els.count.textContent='모은 보물 '+got.length+' / '+ITEMS.length;
}
function sparks(x,y){
 for(var i=0;i<10;i++){
  var s=document.createElement('div');s.className='nt-spark';s.textContent=i%2?'✨':'⭐';
  s.style.left=x+'%';s.style.top=y+'%';
  s.style.setProperty('--dx',(Math.random()*180-90)+'px');
  s.style.setProperty('--dy',(Math.random()*-150-20)+'px');
  els.scene.appendChild(s);setTimeout(function(el){el.remove();},1050,s);
 }
}
function observe(item,btn){
 if(busy)return;busy=true;
 els.zoom.classList.remove('show');els.mag.classList.remove('show');
 msg(item.name+'을(를) 찾았어요! 루시가 걸어가요 👣');
 var ch=els.char;
 var targetX=Math.max(4,Math.min(78,item.x-13)),targetY=Math.max(30,item.y-24);
 var curX=parseFloat(ch.style.left)||8;
 ch.querySelector('img').style.transform='';
 ch.style.left=targetX+'%';ch.style.top=targetY+'%';
 ch.classList.remove('sit','stand');ch.classList.add('walk');
 if(targetX<curX)ch.style.transform='scaleX(-1)';else ch.style.transform='scaleX(1)';
 setTimeout(function(){
  ch.classList.remove('walk');ch.classList.add('sit');
  els.mag.style.left=(item.x-4)+'%';els.mag.style.top=(item.y-16)+'%';
  els.mag.classList.add('show');
  msg('앉아서 확대경으로 봐요 🔍');
  setTimeout(function(){
   els.flash.style.left=item.x+'%';els.flash.style.top=item.y+'%';
   els.flash.classList.remove('go');void els.flash.offsetWidth;els.flash.classList.add('go');
   sparks(item.x,item.y);
   els.zoom.querySelector('.big').textContent=item.icon;
   els.zoom.querySelector('b').textContent=item.name;
   els.zoom.querySelector('span').textContent=item.desc;
   els.zoom.classList.add('show');
   msg('빛이 팍! '+item.name+'이에요 ✨');
   setTimeout(function(){
    els.zoom.classList.remove('show');els.mag.classList.remove('show');
    var fly=document.createElement('div');fly.className='nt-fly';fly.textContent=item.icon;
    fly.style.left=item.x+'%';fly.style.top=item.y+'%';els.scene.appendChild(fly);
    requestAnimationFrame(function(){fly.style.left='4%';fly.style.top='96%';fly.style.transform='scale(.35) rotate(25deg)';fly.style.opacity='.4';});
    setTimeout(function(){
     fly.remove();
     var got=load();if(got.indexOf(item.id)<0){got.push(item.id);save(got);}
     refresh();
     ch.classList.remove('sit');ch.classList.add('stand');
     msg((item.kind==='rock'?'암석함':'식물 도감')+'에 넣었어요! 🎒');
     setTimeout(function(){ch.classList.remove('stand');busy=false;},480);
    },850);
   },1900);
  },650);
 },1000);
}
function showCollection(kind){
 var got=load();els.grid.innerHTML='';
 ITEMS.filter(function(i){return i.kind===kind;}).forEach(function(item){
  var has=got.indexOf(item.id)>-1;
  var card=document.createElement('button');card.type='button';
  card.className='nt-card'+(has?'':' locked');
  card.innerHTML=(has?item.icon:'❓')+'<div>'+(has?item.name:'아직 못 찾음')+'</div>';
  card.onclick=function(){
   if(!has){msg('뒷마당에서 찾아봐요! 🔎');return;}
   els.zoom.querySelector('.big').textContent=item.icon;
   els.zoom.querySelector('b').textContent=item.name;
   els.zoom.querySelector('span').textContent=item.desc;
   els.zoom.classList.add('show');
   setTimeout(function(){els.zoom.classList.remove('show');},2200);
  };
  els.grid.appendChild(card);
 });
 msg(kind==='rock'?'🪨 암석함이에요':'🌱 식물 도감이에요');
}
function build(){
 var panel=document.createElement('section');
 panel.className='yard-panel';panel.id='yard-nature';panel.hidden=true;
 panel.innerHTML='<div class="nt-msg">돌멩이나 식물을 톡 눌러봐요! 🔎</div>'
 +'<div class="nt-scene">'
 +ITEMS.map(function(i){return '<button type="button" class="nt-item" data-id="'+i.id+'" aria-label="'+i.name+'" style="left:'+i.x+'%;top:'+i.y+'%">'+i.icon+'</button>';}).join('')
 +'<div class="nt-flash"></div><div class="nt-mag">🔍</div>'
 +'<div class="nt-char" style="left:8%;top:52%"><img src="assets/char-lucy.webp" alt="루시"></div>'
 +'<div class="nt-zoom"><div class="big">💎</div><b></b><span></span></div></div>'
 +'<div class="nt-bar"><span class="nt-btn nt-count"></span>'
 +'<button type="button" class="nt-btn" data-act="rock">🪨 암석함 보기</button>'
 +'<button type="button" class="nt-btn" data-act="plant">🌱 식물 도감 보기</button></div>'
 +'<div class="nt-grid"></div>';
 els.panel=panel;els.scene=panel.querySelector('.nt-scene');els.char=panel.querySelector('.nt-char');
 els.msg=panel.querySelector('.nt-msg');els.zoom=panel.querySelector('.nt-zoom');
 els.mag=panel.querySelector('.nt-mag');els.flash=panel.querySelector('.nt-flash');
 els.grid=panel.querySelector('.nt-grid');els.count=panel.querySelector('.nt-count');
 panel.querySelectorAll('.nt-item').forEach(function(b){
  b.onclick=function(){
   var item=ITEMS.filter(function(i){return i.id===b.dataset.id;})[0];
   observe(item,b);
  };
 });
 panel.querySelector('[data-act="rock"]').onclick=function(){showCollection('rock');};
 panel.querySelector('[data-act="plant"]').onclick=function(){showCollection('plant');};
 refresh();
 return panel;
}
function inject(){
 if(document.getElementById('yard-nature'))return;
 var tabs=document.getElementById('yard-tabs');
 var stage=document.getElementById('backyard-stage');
 if(!tabs||!stage)return;
 var panel=build();stage.appendChild(panel);
 var btn=document.createElement('button');
 btn.type='button';btn.className='chip';btn.textContent='🔎 암석·식물 도감';
 btn.onclick=function(){
  stage.querySelectorAll('.yard-panel').forEach(function(p){p.hidden=p!==panel;});
  tabs.querySelectorAll('.chip').forEach(function(c){c.classList.toggle('on',c===btn);});
  refresh();
 };
 tabs.appendChild(btn);
}
setInterval(inject,700);inject();
})();
