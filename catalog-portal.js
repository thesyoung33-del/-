import {defaults,ordered,unpack,validFile,validImage,categories} from './catalog.js?v=114';
const grid=document.querySelector('.games'),status=document.getElementById('catalogStatus');
const originals=new Map([...grid.querySelectorAll('article')].map(a=>[a.querySelector('a.play').getAttribute('href').split('.')[0],a.cloneNode(true)]));
let last='',busy=false;
const specialGames=[
{id:'santa-concert',title:'산타의 크리스마스 음악회',description:'산타와 함께 크리스마스 음악을 연주해요!',category:'모험',icon:'🎹',image:'santa-concert-card-v2.webp',file:'santas-christmas-concert.html',online:false,visible:true,featured:false,order:900},
{id:'santa-sleigh',title:'산타 썰매 대모험',description:'산타의 썰매를 타고 신나는 겨울 모험을 떠나요!',category:'모험',icon:'🛷',image:'santa-sleigh-card-v2.webp',file:'santa-sleigh-run.html',online:false,visible:true,featured:false,order:901}
];
const specialFiles=new Set(specialGames.map(game=>game.file));
// Default artwork for these games; a valid image set by the administrator takes priority.
const thumbnailByFile=new Map(Object.entries({
  "block.html": "game-block-card-v1.webp",
  "candy.html": "game-candy-card-v1.webp",
  "fruit.html": "game-fruit-card-v1.webp",
  "memory.html": "game-memory-card-v1.webp",
  "hangul.html": "game-hangul-card-v1.webp",
  "number.html": "game-number-card-v1.webp",
  "maze.html": "game-maze-card-v1.webp",
  "rainbow.html": "game-rainbow-card-v1.webp",
  "cross.html": "game-cross-card-v1.webp",
  "animal.html": "game-animal-card-v1.webp",
  "dino.html": "game-dino-card-v1.webp",
  "feed.html": "game-feed-card-v1.webp",
  "matchfruit.html": "game-matchfruit-card-v1.webp",
  "snow.html": "game-snow-card-v1.webp",
  "gem.html": "game-gem-card-v1.webp",
  "coloring.html": "game-coloring-card-v1.webp",
  "pixel.html": "game-pixel-card-v1.webp",
  "star.html": "game-star-card-v1.webp"
}));
function draw(rows){
const byId=new Map(rows.map(r=>[r.id,r]));
for(const special of specialGames){
const existing=byId.get(special.id)||[...byId.values()].find(r=>r.file===special.file);
if(existing){byId.delete(existing.id);byId.set(existing.id,{...special,...existing,id:existing.id,title:existing.title?.trim()||special.title,description:existing.description?.trim()||special.description,image:special.image});}
else byId.set(special.id,special);
}
const frag=document.createDocumentFragment();
for(const r of ordered([...byId.values()]).filter(r=>r.visible&&validFile(r.file)&&categories.includes(r.category))){
const original=originals.get(r.id),a=original?original.cloneNode(true):document.createElement('article');
if(!original){a.className='game';a.innerHTML='<div class="art c0"></div><div class="info"><small></small><h3></h3><p></p><a class="play">▶ 게임 시작</a></div>';}
a.dataset.cat=r.category;a.dataset.name=r.title;a.dataset.online=String(r.online);
a.querySelector('h3').textContent=r.title;a.querySelector('p').textContent=r.description;
const isSanta=specialFiles.has(r.file);
a.classList.toggle('santa-game',isSanta);
a.classList.toggle('thumbnail-game',thumbnailByFile.has(r.file));
a.querySelector('small').textContent=isSanta?'크리스마스 특별 게임':r.category+' · '+(r.online?'온라인':'일반');
const art=a.querySelector('.art');
const image=r.image&&validImage(r.image)?r.image:thumbnailByFile.get(r.file);
if(image){
const img=document.createElement('img');img.src=image;img.alt=r.title;img.decoding='async';
if(thumbnailByFile.has(r.file))img.loading='lazy';
art.replaceChildren(img);
}else if(!original||r.icon!==defaults.find(x=>x.id===r.id)?.icon){art.textContent=r.icon||'🎮';}
a.querySelector('a').href=r.file+(r.file==='candy.html'?'?v=302':'?v=115');
frag.append(a);
}
grid.replaceChildren(frag);document.querySelector('#search').dispatchEvent(new Event('input'));
}
async function refresh(){if(busy||document.hidden)return;busy=true;try{const res=await fetch('https://mch-dgt-day-default-rtdb.asia-southeast1.firebasedatabase.app/gameCatalog.json',{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const value=await res.json(),key=JSON.stringify(value);if(key!==last){draw(unpack(value));last=key;}status.textContent='게임 목록 최신 상태';}catch(e){status.textContent='게임 목록 연결 실패 · 마지막 표시 목록 유지';}finally{busy=false;}}
refresh();setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);
