'use strict';
// 信封短句由作者提供，详情根据 TapTap 游戏介绍和作者补充的玩法整理。
const letters = [
  {
    style: 'stars-game', title: 'NO.B3S23', type: '宇宙沙盒', stamp: '3',
    cover: 'galaxy.webp', caption: '每一次落笔，都会诞生新奇迹。',
    url: 'https://tap.cn/lHOmPp40L',
    lead: '在这个源自康威生命游戏的宇宙沙盒里，你将扮演创世神，在星海里画下生命。同样的规则下，有些星星静止不动，有些反复明灭，还有些结成飞船，驶向远方。',
    heading: '从星开始',
    body: '暂停时间，拿起画笔，落笔绘下生命，奏出琴音。画好后，试着单步推进，看看星星如何演化，抑或加速时间，放任文明生长。游戏里有 600 余张蓝图等着你在演化中发现并收藏。',
    ending: '随着收藏渐丰，更多画笔会陆续解锁。星尘笔遵循经典的康威规则，四季笔让四种颜色代代相传，昼夜笔让生命在激活、冷却与休眠之间轮转，文明笔则用数字记录成长，让生命积攒抵御死亡的机会。',
    gallery: [
      ['stars-1', '用星尘笔画出的小鸟轮廓'],
      ['stars-2', '四种颜色的生命在星海中演化'],
      ['stars-5', '记录发现的成就界面'],
      ['stars-4', '星图上的生命结构和右侧图鉴']
    ]
  },
  {
    style: 'knight-game', title: '和堂吉诃德一起攻克难关', type: '横版物理解谜', stamp: '5',
    cover: 'castle.webp', caption: '与骑士同行，利用BUG攻克难关。',
    url: 'https://www.taptap.cn/app/1143445?os=pc',
    lead: '巨人掳走了杜尔西内娅公主，骑士堂吉诃德要去救她。<br>在这款 2D 横版物理解谜游戏中，你将扮演桑丘，与骑士一同踏上营救公主的旅程。',
    heading: '你的回合！',
    body: '故事里冒出了奇怪的 Bug，给两人的旅途添了一道道难关。桑丘和堂吉诃德轮流行动。轮到你时，运用物理规则搭起桥梁，帮骑士继续前进。',
    ending: '旅途中，你会逐渐获得粘贴物块、跳上台阶、击碎障碍的能力。有时也会找到意想不到的通关方法哦。',
    gallery: [
      ['knight-2', '桑丘的回合，用木板跨越断桥'],
      ['knight-4', '旅店里的角色对话'],
      ['knight-3', '展开手账式游戏菜单'],
      ['knight-6', '纸偶剧场里的篝火与骑士']
    ]
  },
  {
    style:'soon', title:'信件还在路上…', caption:'下一场冒险，正在寄往这里。', stamp:'4', cover:'post.webp'
  }
];
const $ = (s, root=document) => root.querySelector(s);
const track = $('.carousel'), rail = $('.letters'), dialog = $('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const count = letters.length;
const wrap = i => ((i % count) + count) % count;
const number = n => String(n + 1).padStart(2, '0');
let position = 0, current = 0, stride = 1, frame, driftFrame, drag;
let opening = false, moving = false;
const slideTime = 18000;

// Reuse the same eight images while the carousel recycles envelope elements.
const poses = ['book','sit','sea','photo-pose','ride','shop','journey','dive'].map(name=>{
  const image=new Image();
  image.src='assets/'+(name==='photo-pose'?'photo':name)+'.webp';
  return {name,image};
});
const recentPoses=[];
function pickVisitor(card,index) {
  // Logical neighbours can be on either side after a drag or a loop boundary.
  const excluded=new Set(recentPoses);
  for(const other of arrivals){
    if(other.index!==null && other.index!==index && Math.abs(other.index-index)<=2)
      excluded.add(other.pose);
  }
  const choices=poses.filter(p=>!excluded.has(p));
  const pose=choices[Math.floor(Math.random()*choices.length)];
  recentPoses.push(pose);
  if(recentPoses.length>2) recentPoses.shift();
  const visitor=$('.visitor',card);
  visitor.className='visitor '+pose.name;
  visitor.src=pose.image.src;
  return pose;
}
const dots = letters.map(({title},i) => {
  const dot = document.createElement('button');
  dot.setAttribute('aria-label','定位到' + title);
  dot.onclick = () => move(current + wrap(i-current+1)-1);
  $('.dots').append(dot);
  return dot;
});
function cover(l) {
  const background='<img src="assets/'+l.cover+'" alt="">';
  if(l.style !== 'knight-game') return background;
  return background+`<span class="knight-art" aria-hidden="true">
    <img class="knight" src="assets/knight.webp" alt="">
    <img class="lance" src="assets/knight-lances.png" alt="">
    <img class="hand" src="assets/knight-hand.png" alt="">
  </span>`;
}
// A second set keeps the visible edges continuous when the carousel wraps.
const cards = [...letters,...letters].map((l,i) => {
  const el = document.createElement(l.url ? 'button' : 'div');
  el.classList.add('letter',l.style);
  el.append($('#envelope').content.cloneNode(true));
  if(l.url){
    el.type='button';
    el.setAttribute('aria-haspopup','dialog');
    el.setAttribute('aria-label','拆开信封，' + l.title);
  }
  $('.photo',el).innerHTML = cover(l);
  $('.stamp img',el).src = 'assets/'+l.stamp+'.png';
  $('.postmark b',el).textContent = 'Nº '+number(wrap(i));
  $('strong',el).textContent = l.title;
  $('.genre',el).textContent = l.type || '';
  $('.summary',el).textContent = l.caption;
  if(l.type) el.setAttribute('aria-description',l.type+'。'+l.caption);
  rail.append(el);
  return el;
});
let lastNearest, entryLimit;
const arrivals=cards.map(()=>({index:null,pose:null,fromRight:false}));
function paint() {
  const nearest = Math.round(position);
  cards.forEach((card,i) => {
    const index = i - Math.round((i-position)/cards.length)*cards.length;
    const d = index-position, distance = Math.abs(d);
    const k = Math.min(1,distance);
    const arrival=arrivals[i];
    if(d >= entryLimit) {
      arrival.fromRight=true;
    } else if(d > -entryLimit && (arrival.fromRight || arrival.index!==index)) {
      arrival.pose=pickVisitor(card,index);
      arrival.index=index;
      arrival.fromRight=false;
    }
    if (nearest !== lastNearest || card.hidden) {
      if(card.matches('button')) card.tabIndex = index === nearest ? 0 : -1;
      card.setAttribute('aria-hidden', Math.abs(index-nearest) > 1 ? 'true' : 'false');
      card.dataset.index = index;
    }
    const hidden = distance >= 2.5;
    if(card.hidden !== hidden) card.hidden = hidden;
    if(hidden) return;
    card.style.opacity = Math.min(1,(2.5-distance)*2);
    card.style.zIndex = Math.round(100-distance*30);
    card.style.transform = 'translate(-50%,-50%) translate('+ (stride*d)+'px,'+(k*7)+'%) rotate('+(d*4.6)+'deg) scale('+(1-.175*k)+')';
  });
  if (nearest !== lastNearest) {
    dots.forEach((el,i) => el.setAttribute('aria-current',String(i === wrap(nearest))));
    lastNearest = nearest;
  }
}
function layout(){
  const width=cards.find(c=>!c.hidden).offsetWidth;
  stride = width * (innerWidth<740 ? 1.01 : 1.055);
  // Include the stickers' overhang so the draw happens just before the first pixels appear.
  entryLimit = Math.min(2.5,(rail.clientWidth/2 + width*.56)/stride);
  paint();
}
function schedule() {
  cancelAnimationFrame(driftFrame);
  if(reduced.matches || document.hidden || moving || opening || dialog.open || drag ||
      track.matches(':focus-visible, :has(:focus-visible)')) return;
  let last=performance.now();
  function drift(now) {
    position += Math.max(0,Math.min(now-last,100))/slideTime;
    last=now;
    current=Math.round(position);
    paint();
    driftFrame=requestAnimationFrame(drift);
  }
  driftFrame=requestAnimationFrame(drift);
}
function move(to,ms=570,done){
  if(opening && !done) return;
  cancelAnimationFrame(driftFrame);
  cancelAnimationFrame(frame);
  const start=position, t0=performance.now();
  moving=true;
  current=to;
  const duration = reduced.matches || Math.abs(start-to)<.002 ? 0 : ms;
  function tick(t) {
    const p=duration ? Math.max(0,Math.min(1,(t-t0)/duration)) : 1;
    position=start+(to-start)*(.5-.5*Math.cos(Math.PI*p));
    paint();
    if(p<1) frame=requestAnimationFrame(tick);
    else {
      moving=false;
      if(rail.contains(document.activeElement)) ($('.letter[tabindex="0"]') || track).focus({preventScroll:true});
      if(done) done();
      schedule();
    }
  }
  tick(t0);
}
$('.prev').onclick=()=>move(current-1);
$('.next').onclick=()=>move(current+1);
document.addEventListener('visibilitychange',schedule);
window.addEventListener('resize',layout);
reduced.addEventListener('change',schedule);
track.onfocusin=()=>queueMicrotask(schedule);
track.onfocusout=()=>queueMicrotask(schedule);
document.addEventListener('keydown',e=>{
  if(dialog.open || opening || drag || e.metaKey || e.altKey || e.ctrlKey) return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault(); move(current+(e.key==='ArrowLeft'?-1:1));
  } else if(e.key==='Enter' && e.target===track) $('.letter[tabindex="0"]')?.click();
});
track.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || opening) return;
  if(e.pointerType==='mouse') e.preventDefault();
  drag={id:e.pointerId,start:e.clientX,at:position,time:e.timeStamp,slid:false,card:e.target.closest('.letter')};
  cancelAnimationFrame(frame);
  moving=false;
  cancelAnimationFrame(driftFrame);
};
track.onpointermove=e=>{
  if(!drag || e.pointerId!==drag.id) return;
  const dx=e.clientX-drag.start;
  if(!drag.slid && Math.abs(dx)<7) return;
  drag.slid=true;
  track.setPointerCapture(e.pointerId);
  position=drag.at-dx/stride;
  paint();
};
function release(e){
  if(!drag || e.pointerId!==drag.id) return;
  const tap=drag.card && !drag.slid && e.type==='pointerup' &&
    drag.card.contains(document.elementFromPoint(e.clientX,e.clientY));
  if(tap){
    const card=drag.card;
    drag=null;
    if(card.matches('button')) openCard(card);
    else schedule();
    return;
  }
  const delta=position-drag.at;
  const quick=e.timeStamp-drag.time<310 && Math.abs(delta)>.055;
  const advance=drag.slid && (Math.abs(delta)>.18 || quick);
  const target=advance ? Math.round(drag.at)+Math.sign(delta)*Math.max(1,Math.round(Math.abs(delta))) : Math.round(position);
  drag=null;
  move(target,420);
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
// Pointer taps and swipes are resolved at release. Keyboard activation sends a click.
track.addEventListener('click',e=>{
  if(!e.detail) openCard(e.target.closest('button.letter'));
});
function openCard(card){
  if(!card || opening || drag) return;
  opening=true;
  const index=Number(card.dataset.index);
  move(index,430,()=>{
    card.classList.add('unseal');
    setTimeout(()=>{
      show(detail(wrap(index)));
      card.classList.remove('unseal');
      opening=false;
    },reduced.matches ? 0 : 670);
  });
}
let lastWheel=0;
track.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)<=Math.abs(e.deltaY) || e.ctrlKey) return;
  e.preventDefault();
  if(e.timeStamp-lastWheel>430 && Math.abs(e.deltaX)>3) move(current+Math.sign(e.deltaX));
  lastWheel=e.timeStamp;
},{passive:false});

function detail(i){
  const l=letters[i];
  return `<div class="inside ${l.style}">
    <div class="hero">${cover(l)}</div>
    <div class="writing">
      <small>LETTER Nº ${number(i)} &nbsp; / &nbsp; ${l.type}</small>
      <h2 id="subject">${l.title}</h2>
      <p>${l.lead}</p>
      <div class="links"><a class="go" href="${l.url}" target="_blank" rel="noopener">前往 TapTap 试玩<svg><use href="#external"/></svg></a></div>
      <h3>${l.heading}</h3><p>${l.body}</p>
      <figure class="gallery" aria-label="${l.title}游戏图集">
        ${l.gallery.map(([file,alt],index)=>`<button type="button" aria-haspopup="dialog" aria-label="放大查看，${alt}" data-slide="${index}">
          <img src="assets/gallery/${file}.jpg" alt="${alt}">
        </button>`).join('')}
      </figure>
      <p>${l.ending}</p>
      <button class="back">← 回到信箱</button>
    </div></div>`;
}
const viewer=$('#viewer');
let slide=0;
function viewSlide(index) {
  const photos=dialog.querySelectorAll('.gallery img');
  slide=(index+photos.length)%photos.length;
  const photo=photos[slide];
  const large=$('img',viewer);
  large.src=photo.src;
  large.alt=photo.alt;
  $('output',viewer).textContent=(slide+1)+' / '+photos.length;
  if(!viewer.open) viewer.showModal();
}
$('article',dialog).addEventListener('click',event=>{
  const thumb=event.target.closest('[data-slide]');
  if(thumb) viewSlide(Number(thumb.dataset.slide));
});
$('.dismiss',viewer).onclick=()=>viewer.close();
$('.before',viewer).onclick=()=>viewSlide(slide-1);
$('.after',viewer).onclick=()=>viewSlide(slide+1);
viewer.onclick=e=>{if(e.target===viewer) viewer.close()};
viewer.onkeydown=e=>{
  if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
    e.preventDefault();
    viewSlide(slide+(e.key==='ArrowLeft'?-1:1));
  }
};
function show(content){
  cancelAnimationFrame(driftFrame);
  $('article').innerHTML=content;
  if($('.back',dialog)) $('.back',dialog).onclick=()=>dialog.close();
  dialog.showModal();
  dialog.scrollTop=0;
}
$('.credit').onclick=()=>show(`<div class="note credits"><img src="assets/7.png" alt=""><h2 id="subject">素材说明</h2>
  <p>美术素材来自鹰角网络《明日方舟》<br>「直到大地变成一颗酸橙」及《酸橙色信笺》<br><a href="https://www.skland.com/article?id=6098813" target="_blank" rel="noopener">官方素材包</a></p></div>`);
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
dialog.onclose=()=>{ $('article').replaceChildren(); schedule() };
layout();
schedule();
