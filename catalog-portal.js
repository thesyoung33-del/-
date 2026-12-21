import {defaults,ordered,unpack,validFile,validImage,categories} from './catalog.js?v=113';
const grid=document.querySelector('.games'),status=document.getElementById('catalogStatus');
const originals=new Map([...grid.querySelectorAll('article')].map(a=>[a.querySelector('a.play').getAttribute('href').split('.')[0],a.cloneNode(true)]));
let last='',busy=false;
function draw(rows){const frag=document.createDocumentFragment();for(const r of ordered(rows).filter(r=>r.visible&&validFile(r.file)&&categories.includes(r.category))){const original=originals.get(r.id),a=original?original.cloneNode(true):document.createElement('article');if(!original){a.className='game';a.innerHTML='<div class="art c0"></div><div class="info"><small></small><h3></h3><p></p><a class="play">▶ 게임 시작</a></div>';}a.dataset.cat=r.category;a.dataset.name=r.title;a.dataset.online=String(r.online);a.querySelector('h3').textContent=r.title;a.querySelector('p').textContent=r.description;a.querySelector('small').textContent=r.category+' · '+(r.online?'온라인':'일반');const art=a.querySelector('.art');if(r.image&&validImage(r.image)){const img=document.createElement('img');img.src=r.image;img.alt='';art.replaceChildren(img);}else if(!original||r.icon!==defaults.find(x=>x.id===r.id)?.icon){art.textContent=r.icon||'🎮';}a.querySelector('a').href=r.file+'?v=113';frag.append(a);}
for(const r of [
{id:'santa-concert',title:'산타의 크리스마스 음악회',description:'산타와 함께 크리스마스 음악을 연주해요!',category:'모험',icon:'🎹',image:'santa-concert.webp',file:'santas-christmas-concert.html'},
{id:'santa-sleigh',title:'산타 썰매 대모험',description:'산타의 썰매를 타고 신나는 겨울 모험을 떠나요!',category:'모험',icon:'🛷',image:'santa-sleigh.webp',file:'santa-sleigh-run.html'}
]){
const a=document.createElement('article');a.className='game';a.dataset.cat=r.category;a.dataset.name=r.title;a.dataset.online='false';
const art=document.createElement('div');art.className='art c2';const img=document.createElement('img');img.src=r.image;img.alt=r.title;img.onerror=()=>{art.replaceChildren();const emoji=document.createElement('span');emoji.textContent=r.icon;art.append(emoji);};art.append(img);
const info=document.createElement('div');info.className='info';const small=document.createElement('small');small.textContent='크리스마스 특별 게임';const h=document.createElement('h3');h.textContent=r.title;const p=document.createElement('p');p.textContent=r.description;const link=document.createElement('a');link.className='play';link.href=r.file;link.textContent='▶ 게임 시작';
info.append(small,h,p,link);a.append(art,info);frag.append(a);
}
grid.replaceChildren(frag);document.querySelector('#search').dispatchEvent(new Event('input'));}
async function refresh(){if(busy||document.hidden)return;busy=true;try{const res=await fetch('https://mch-dgt-day-default-rtdb.asia-southeast1.firebasedatabase.app/gameCatalog.json',{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const value=await res.json(),key=JSON.stringify(value);if(key!==last){draw(unpack(value));last=key;}status.textContent='게임 목록 최신 상태';}catch(e){status.textContent='게임 목록 연결 실패 · 마지막 표시 목록 유지';}finally{busy=false;}}
refresh();setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);
