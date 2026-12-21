import {CandyGame,CANDIES,WORLDS,MODES,goalLabel,levelFor} from './candy-engine-v3.js?v=2';
import {candyEffects} from './candy-fx-v1.js?v=1';
const $=id=>document.getElementById(id);
const STORE='michoo.candy.kingdom.v3', REC='michoo.candy.kingdom.records.v3', SETTINGS='michoo.candy.kingdom.settings.v3';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
let storageWorks=true;
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{storageWorks=false;return false}};
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const blank=()=>({version:3,mode:'normal',nickname:'',progress:{easy:{},normal:{},hard:{}},collection:[],gifts:0,daily:{date:'',claimed:false,completed:false}});
let data=Object.assign(blank(),read(STORE,{}));data.progress=Object.assign({easy:{},normal:{},hard:{}},data.progress||{});for(let m of Object.keys(MODES))if(!data.progress[m]||typeof data.progress[m]!=='object')data.progress[m]={};
data.gifts=Math.max(0,Math.min(99,Number(data.gifts)||0));data.collection=Array.isArray(data.collection)?data.collection.filter(x=>Number.isInteger(x)&&x>=0&&x<6):[];
let settings={motion:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false,sound:true,music:false,voice:false,hint:true,delay:5,...read(SETTINGS,{})};
settings.delay=[3,5,8,12].includes(+settings.delay)?+settings.delay:5;
let mode=MODES[data.mode]?data.mode:'normal',world=0,selectedStage=1,game=null,screenName='start',online=null,busy=false,selection=-1,cursor=0,hints=[],pointer=null,suppressClickUntil=0,keyboard=false,token=0,lastAction=Date.now(),hammer=1,shuffle=1,hammerArmed=false,lastResult=null;
let audio=null,musicTimer=null,noteIndex=0,currentCells=[];
const fx=candyEffects($('effects'),()=>currentCells);
const specialNames={logo:'미추홀 캔디',rocketH:'가로 로켓 캔디',rocketV:'세로 로켓 캔디',bomb:'별빛 폭탄 캔디',gift:'선물 상자'};
const art=w=>'./candy-world-'+WORLDS[w].art+'.webp';
const src=t=>'./candy-piece-'+t+'.webp';
const onlineKey=(m,s)=>'kingdom_'+m+'_'+s;
function safeProgress(m){return data.progress[m]||{}}
function unlocked(m=mode){let p=safeProgress(m),n=1;while(n<100&&Number(p[n]?.stars)>0)n++;return n}
function completed(m=mode){return Object.keys(safeProgress(m)).filter(s=>+s>=1&&+s<=100&&Number(safeProgress(m)[s]?.stars)>0).length}
function store(){data.mode=mode;data.nickname=$('name').value.trim().slice(0,20);save(STORE,data)}
function daily(){if(data.daily?.date!==today()){data.daily={date:today(),claimed:false,completed:false};store()}return data.daily}
function addGift(n=1){data.gifts=Math.min(99,data.gifts+n);store()}
function modeLabel(m){return MODES[m].name}
function makeImg(t){const img=document.createElement('img');img.src=src(t);img.alt='';img.className='candy-img';img.draggable=false;return img}
function msg(text,speak=false){$('message').textContent=text;if(speak)voice(text)}
function voice(text){if(!settings.voice||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=.87;speechSynthesis.speak(u)}catch{}}
function unlockAudio(){if(!settings.sound&&!settings.music)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}}
function tone(freq,delay=0,vol=.035,duration=.16,type='sine'){if(!audio)return;try{let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.03)}catch{}}
function sound(kind='pop',c=1){if(!settings.sound)return;unlockAudio();let ns=kind==='win'?[523,659,784,1047]:kind==='special'?[440,587,784,988]:kind==='bad'?[330,294]:[523+Math.min(c,6)*28,659+Math.min(c,6)*28];ns.forEach((f,i)=>tone(f,i*.065,.038))}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null}}
function syncMusic(){stopMusic();if(!settings.music||screenName!=='game'||document.hidden)return;unlockAudio();const notes=[392,0,523,440,0,349,392,0,330,392,0,440,523,0,392,0];musicTimer=setInterval(()=>{let f=notes[noteIndex++%notes.length];if(f)tone(f,0,.012,.39,'sine')},420)}
function setWorld(w){world=Math.max(0,Math.min(4,w));document.body.dataset.world=world;document.documentElement.style.setProperty('--world',WORLDS[world].color);document.documentElement.style.setProperty('--world-art','url("'+art(world)+'")')}
function screen(s){screenName=s;for(const id of ['start','game','end'])$(id).hidden=id!==s;syncMusic();window.scrollTo({top:0,behavior:'instant'})}
function getRecords(){const r=read(REC,[]);return Array.isArray(r)?r.filter(x=>x&&typeof x.name==='string'&&MODES[x.mode]&&Number.isFinite(x.score)):[]}
function renderRanking(){
 let list=getRecords().filter(r=>r.mode===mode).sort((a,b)=>b.score-a.score).slice(0,10);
 $('recordMode').textContent=modeLabel(mode)+' · 새 모험 기록';
 for(let id of ['ranking','ranking2']){const el=$(id);el.replaceChildren();for(let r of list){const li=document.createElement('li');li.textContent=r.name+' · '+r.stage+'단계 · '+r.score.toLocaleString()+'점'+(r.won?' · ⭐'+r.stars:'');el.append(li)}if(!list.length){const li=document.createElement('li');li.textContent='첫 기록에 도전해 보세요!';el.append(li)}}
 const old=read('candy-rainbow-v2',[]);$('classicRanking').replaceChildren();
 if(Array.isArray(old))for(let r of old.filter(r=>r&&typeof r.name==='string'&&Number.isFinite(r.score)).sort((a,b)=>b.score-a.score).slice(0,10)){let li=document.createElement('li');li.textContent=r.name+' · '+r.score.toLocaleString()+'점'+(r.stage?' · '+r.stage+'단계':'');$('classicRanking').append(li)}
 if(!$('classicRanking').children.length){let li=document.createElement('li');li.textContent='저장된 기존 기록이 없어요.';$('classicRanking').append(li)}
}
function renderDaily(){
 let d=daily();$('dailyClaim').disabled=d.claimed;$('dailyClaim').textContent=d.claimed?'오늘 선물 수령 완료':'🎁 오늘의 선물 받기';$('dailyText').textContent=d.claimed?'내일도 놀러 오세요!':'무료 추가 이동 선물 1개';$('dailyStatus').textContent=d.completed?'완료! 보너스 선물 1개 획득':'0 / 1';$('dailyBar').style.width=d.completed?'100%':'0%';$('wallet').textContent=data.gifts;$('gameGiftCount').textContent=data.gifts;
}
function renderCollection(){
 let el=$('collection');el.replaceChildren();for(let [i,c] of CANDIES.entries()){let d=document.createElement('div');d.className='collection-item'+(data.collection.includes(i)?'':' locked');let img=makeImg(i),label=document.createElement('small');label.textContent=data.collection.includes(i)?c.name:'미발견';d.append(img,label);el.append(d)}$('collectionCount').textContent=data.collection.length+' / 6';
}
function renderLobby(){
 const n=unlocked(),p=safeProgress(mode);$('heroCount').textContent=completed();$('heroWorld').textContent=WORLDS[Math.floor((n-1)/20)].name;$('heroSubtitle').textContent=completed()===100?'모든 왕국을 정복했어요!':n+'단계에 도전해요!';
 $('continue').textContent=completed()?'▶ '+n+'단계 이어하기':'▶ 모험 시작';
 document.querySelectorAll('[data-mode]').forEach(b=>{const active=b.dataset.mode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 $('worlds').replaceChildren();
 for(let [i,w] of WORLDS.entries()){
  const b=document.createElement('button');b.className='world-card'+(i===world?' active':'');b.setAttribute('aria-pressed',String(i===world));b.setAttribute('aria-label',w.name+' '+(i*20+1)+'~'+(i*20+20)+'단계');let img=document.createElement('img');img.src=art(i);img.alt='';img.loading='lazy';let label=document.createElement('b');label.textContent=w.name;b.append(img,label);b.onclick=()=>{setWorld(i);selectedStage=i*20+1;renderLobby()};$('worlds').append(b)
 }
 $('worldRange').textContent=(world*20+1)+'–'+(world*20+20)+' 단계';$('worldName').textContent=WORLDS[world].name;$('worldDescription').textContent=WORLDS[world].desc;
 const stars=Array.from({length:20},(_,j)=>Math.min(3,Number(p[world*20+j+1]?.stars)||0)).reduce((a,b)=>a+b,0);$('worldStars').textContent=stars+' / 60';
 $('levels').replaceChildren();for(let j=0;j<20;j++){
  let s=world*20+j+1,rec=p[s],isCompleted=Number(rec?.stars)>0,open=s<=n;
  let b=document.createElement('button');b.className='level-button '+(isCompleted?'completed':open?'unlocked':'locked')+(s===selectedStage?' selected':'');let span=document.createElement('span');span.textContent=isCompleted?'★'.repeat(rec.stars)+'☆'.repeat(3-rec.stars):open?'도전':'🔒 연습';b.append(document.createTextNode(s),span);
  b.setAttribute('aria-label',s+'단계 '+(isCompleted?'별 '+rec.stars+'개':open?'도전':'연습 모드로 체험'));
  b.onclick=()=>{selectedStage=s;startGame(s,!open)};$('levels').append(b)
 }
 $('levelHint').textContent='잠긴 단계도 누르면 연습할 수 있어요. 실제 모험에서 성공하면 다음 단계가 열려요.';
 renderDaily();renderCollection();renderRanking();online?.select(onlineKey(mode,n));
}
const goalIcon=g=>({score:'🏆',pairs:'🧩',collect:CANDIES[g.type]?.shape||'🍬',special:'🚀',combo:'✨',ice:'🧊',chocolate:'🍫',gift:'🎁'}[g.kind]||'⭐');
function renderMission(){
 if(!game)return;const root=$('missions'),compact=$('compactMissions');root.replaceChildren();compact.replaceChildren();
 for(const g of game.level.goals){const value=Math.min(g.target,game.goalValue(g)),done=value>=g.target;
  let div=document.createElement('div');div.className='mission-item'+(done?' done':'');
  let top=document.createElement('div');top.className='mission-top';
  let label=document.createElement('b');label.textContent=goalIcon(g)+' '+goalLabel(g);let num=document.createElement('span');num.className='number';num.textContent=value.toLocaleString()+' / '+g.target.toLocaleString()+(done?' ✓':'');top.append(label,num);
  let track=document.createElement('div');track.className='progress-track';track.setAttribute('role','progressbar');track.setAttribute('aria-label',goalLabel(g));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',g.target);track.setAttribute('aria-valuenow',value);
  let fill=document.createElement('i');fill.style.width=(value/g.target*100)+'%';track.append(fill);div.append(top,track);root.append(div);
  let chip=document.createElement('span');chip.className='chip'+(done?' done':'');chip.textContent=goalIcon(g)+' '+goalLabel(g)+' '+value+'/'+g.target;compact.append(chip);
 }
 $('stageProgress').textContent=game.level.goals.filter(g=>game.goalValue(g)>=g.target).length+'/'+game.level.goals.length+' 완료';
}
function renderHud(){
 if(!game)return;$('score').textContent=game.score.toLocaleString();$('moves').textContent=game.practice||game.mode==='easy'?'∞':game.moves;$('combo').textContent=game.combo;renderMission();
 $('hammerCount').textContent=hammer;$('shuffleCount').textContent=shuffle;$('gameGiftCount').textContent=data.gifts;
 $('hammer').disabled=busy||!hammer;$('shuffle').disabled=busy||!shuffle;$('hint').disabled=busy;$('extraMoves').disabled=busy||!data.gifts||game.mode==='easy'||game.practice;
 $('hammer').classList.toggle('active',hammerArmed);
}
function ensureCells(){
 const board=$('board'),n=game.n;if(currentCells.length===n*n)return;
 board.replaceChildren();board.style.setProperty('--n',n);board.setAttribute('aria-rowcount',n);board.setAttribute('aria-colcount',n);currentCells=[];
 for(let i=0;i<n*n;i++){
  const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.i=i;b.setAttribute('role','gridcell');b.setAttribute('aria-rowindex',Math.floor(i/n)+1);b.setAttribute('aria-colindex',i%n+1);b.tabIndex=i===0?0:-1;currentCells.push(b);board.append(b);
 }
}
function pieceEl(p){
 let d=document.createElement('span');d.className='piece';if(p.special==='logo'){d.classList.add('logo-piece');let im=document.createElement('img');im.src='./candy-school-logo.webp';im.alt='';d.append(im)}
 else if(p.special==='gift'){d.classList.add('gift-piece');d.textContent='🎁'}
 else {let im=makeImg(p.t),fallback=document.createElement('span');fallback.className='fallback-candy';fallback.textContent=CANDIES[p.t].shape;im.onerror=()=>d.classList.add('sprite-failed');d.append(im,fallback);if(p.special){d.classList.add(p.special==='bomb'?'bomb-piece':p.special==='rocketH'?'rocket-h-piece':'rocket-v-piece');let s=document.createElement('span');s.className='special-marker'+(p.special==='bomb'?' bomb':'');s.textContent=p.special==='rocketH'?'↔':p.special==='rocketV'?'↕':'★';d.append(s)}}
 return d;
}
function renderBoard(frame=null){
 if(!game)return;ensureCells();let active=document.activeElement,restore=keyboard&&active?.closest('#board');
 const b=frame?.board||game.board,obs=frame?.obstacles||game.obstacles,clears=new Set(frame?.clear||[]),moved=new Set(frame?.moved||[]),created=new Set(frame?.created||[]);
 for(let [i,el] of currentCells.entries()){
  let p=b[i],o=obs[i];el.className='cell'+(p?'':' empty')+(o?' '+o:'')+(i===selection?' selected':'')+(hints.includes(i)?' hinted':'')+(clears.has(i)?' popping':'')+(moved.has(i)?' falling':'')+(created.has(i)?' created':'');
  el.setAttribute('aria-selected',String(i===selection));el.tabIndex=i===cursor?0:-1;el.setAttribute('aria-label',(game.r(i)+1)+'행 '+(game.c(i)+1)+'열 '+(p?(specialNames[p.special]||CANDIES[p.t]?.name+' 캔디'):'빈칸')+(o?' · '+(o==='ice'?'얼음':'초콜릿'):''));
  // Rebuild only when the piece actually changes, keeping focus and loaded images stable.
  const signature=p?String(p.t)+':'+String(p.special)+':'+String(o):'empty:'+String(o);
  if(el.dataset.signature!==signature){el.dataset.signature=signature;el.replaceChildren();if(p)el.append(pieceEl(p));if(o){let tag=document.createElement('span');tag.className='obstacle-tag';tag.setAttribute('aria-hidden','true');tag.textContent=o==='ice'?'❄':'🍫';el.append(tag)}}
 }
 if(restore)currentCells[cursor]?.focus({preventScroll:true});
}
function effectSound(kind){
 if(!settings.sound)return;unlockAudio();
 const notes=kind==='meteor'?[440,587,784,1047,1319]:kind==='impact'?[523,349,262]:kind==='rocket'?[330,494,740,1109]:kind==='bomb'?[330,247,165]:kind==='logo'?[523,659,784,1047,1319,1568]:[523,784,1047];
 notes.forEach((f,i)=>tone(f,i*(kind==='meteor'?.108:.055),kind==='impact'||kind==='bomb'?.045:.026,kind==='meteor'?.19:.16,kind==='impact'||kind==='bomb'?'triangle':'sine'));
}
function frameMessage(f){
 if(f.kind==='shuffle')return '새로운 캔디로 섞었어요!';
 if(f.gifts)return '🎁 선물 상자를 모았어요!';
 if(f.specials?.includes('logo'))return '🌈 미추홀 캔디 탄생! 옆 캔디와 바꿔요!';
 if(f.activated?.includes('logo'))return '🌈 미추홀 캔디 파워!';
 if(f.specials?.includes('bomb'))return '💥 별빛 폭탄 캔디 탄생!';
 if(f.specials?.some(s=>s.startsWith('rocket')))return '🚀 로켓 캔디 탄생!';
 if(f.activated?.includes('bomb'))return '💥 별빛 폭탄! 주변 캔디 팡!';
 if(f.activated?.some(s=>s.startsWith('rocket')))return '🚀 로켓 발사! 한 줄을 팡!';
 if(f.activated?.length)return '특수 캔디 파워! 팡팡!';
 if(f.meteor)return '☄️ 별똥별 팡!';
 if(f.combo>1)return '✨ '+f.combo+' 연쇄 콤보!';
 if(f.kind==='clear')return '팡팡! 잘했어요!';
 return null;
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// The UI plays the engine's exact frame timeline: launch, impact, clear, fall.
async function animate(result){
 if(!result.ok){msg(result.reason||'다른 캔디를 골라요.');sound('bad');renderBoard();return false}
 busy=true;const my=token;selection=-1;hints=[];hammerArmed=false;renderHud();
 const active=()=>my===token&&screenName==='game';
 for(const f of result.frames){
  if(!active())return false;
  if(f.kind==='clear'&&!settings.motion){
   fx.clear();
   const meteors=f.meteors||[],powers=f.powerHits||[],departed=new Set();
   if(meteors.length){
    const clear=new Set(f.clear||[]);
    for(const m of meteors)for(const i of m.source)if(clear.has(i))departed.add(i);
    // Show the matched square disappearing while the target remains on screen.
    renderBoard({...f,clear:[...departed],created:[]});
    msg('☄️ 별똥별 출발! 다른 캔디를 찾아가요!');
    fx.pops({...f,clear:[...departed],combo:1});
    effectSound('meteor');
    const duration=fx.meteorFlights(meteors);
    await sleep(duration||1);if(!active())return false;
    for(const m of meteors)departed.add(m.target);
    renderBoard({...f,clear:[...departed],created:[]});
    if(!settings.motion){fx.meteorImpact(meteors);effectSound('impact')}
    msg('☄️ 별똥별 명중! 팡!');
   }else renderBoard({...f,clear:[],created:[]});
   if(powers.length&&!settings.motion){
    const kind=powers.some(p=>p.kind==='logo')?'logo':powers.some(p=>p.kind==='bomb')?'bomb':'rocket';
    msg(kind==='logo'?'🌈 미추홀 캔디 파워!':kind==='bomb'?'💥 별빛 폭탄!':'🚀 로켓 발사!');
    effectSound(kind);const duration=fx.powers(f);
    await sleep(Math.min(duration,340));if(!active())return false;
   }
   renderBoard(f);
   if(!settings.motion){fx.births(f);fx.pops(f,[...departed]);if(!powers.length&&!meteors.length)sound(f.specials?.length?'special':'pop',f.combo||1)}
   if(f.specials?.length){const message=frameMessage(f);if(message)msg(message)}
   else if(!meteors.length&&!powers.length){const message=frameMessage(f);if(message)msg(message)}
   await sleep(settings.motion?1:f.births?.length?365:meteors.length?285:powers.length?285:225);
  }else{
   renderBoard(f);const message=frameMessage(f);if(message)msg(message);
   if(f.kind==='clear')sound(f.specials?.length||f.activated?.length||f.meteor?'special':'pop',f.combo||1);
   if(f.gifts)sound('special');
   await sleep(settings.motion?1:f.kind==='fall'?235:f.kind==='swap'?100:150);
  }
 }
 if(!active())return false;
 busy=false;lastAction=Date.now();renderBoard();renderHud();
 if(game.status!=='playing')finish();else if(game.mode==='easy')msg('참 잘했어요! 같은 캔디를 또 찾아요.');
 return true
}
function choose(i){
 if(!game||busy||screenName!=='game'||!game.board[i])return;lastAction=Date.now();hints=[];
 if(hammerArmed){const res=game.hammer(i);if(res.ok)hammer--;else msg(res.reason||'다른 캔디를 골라요.');animate(res);return}
 if(selection===i){selection=-1;renderBoard();return}
 if(selection>=0&&(game.mode==='easy'||game.adj(selection,i))){const a=selection;selection=-1;cursor=i;animate(game.tryMove(a,i));return}
 selection=i;cursor=i;renderBoard();
}
function swapAttempt(a,b){if(busy||hammerArmed||!game||screenName!=='game')return;lastAction=Date.now();selection=-1;hints=[];cursor=b;animate(game.tryMove(a,b))}
function showHint(automatic=false){
 if(!game||busy||screenName!=='game')return;hints=game.possible()||[];lastAction=Date.now();if(!hints.length)return;renderBoard();
 if(!automatic)msg(game.mode==='easy'?'노란 테두리의 같은 캔디를 골라요!':'노란 테두리의 옆 캔디와 바꿔 봐요!',true);
}
function startGame(stage,practice=false){
 unlockAudio();if(!MODES[mode])mode='normal';stage=Math.max(1,Math.min(100,Number(stage)||1));if(stage>unlocked()&&!practice)practice=true;
 token++;$('game').dataset.mode=mode;$('game').querySelector('.special-guide h2').textContent=mode==='easy'?'새싹 게임 도움':'특수 캔디';selectedStage=stage;setWorld(Math.floor((stage-1)/20));game=new CandyGame(mode,stage,0,practice);selection=-1;cursor=0;hints=[];keyboard=false;busy=false;hammer=1;shuffle=1;hammerArmed=false;pointer=null;lastAction=Date.now();fx.clear();store();
 $('gameTitle').textContent=WORLDS[world].name+' · '+stage+'단계';$('gameMode').textContent=MODES[mode].name+(practice?' · 연습 모드':' 모드');$('gameRule').textContent=mode==='easy'?'같은 캔디 두 개를 찾아요. 멀리 있어도 괜찮아요!':'옆 칸의 캔디를 바꿔 가로·세로 3개 이상 모아요.';
 $('missionGuide').textContent=practice?'연습 기록은 순위에 반영하지 않아요. 이동 횟수는 무제한이에요.':'미션을 모두 달성하면 다음 단계가 열려요.';
 $('calmText').textContent=mode==='easy'?'시간과 이동 제한이 없어요. 틀려도 괜찮아요.':'필요하면 힌트를 사용하고, 설정에서 효과를 줄일 수 있어요.';
 screen('game');renderBoard();renderHud();if(!practice)online?.select(onlineKey(mode,stage));let guide=mode==='easy'?'같은 모양을 두 개 골라요!':'같은 캔디 3개 이상을 모아요!';msg(guide,true);
 currentCells[0]?.focus({preventScroll:true});
}
function awardStars(){
 if(game.mode==='easy')return 3;
 const left=game.moves,limit=game.level.moves;
 return left>=Math.max(2,Math.floor(limit*.3))?3:left>=Math.max(1,Math.floor(limit*.13))?2:1;
}
function finish(){
 if(!game||screenName!=='game'||game.status==='playing')return;
 const won=game.status==='won',stars=won?awardStars():0,practice=game.practice,nickname=$('name').value.trim()||'달콤 친구';
 lastResult={name:nickname,score:game.score,mode,stage:game.stage,stars,won,practice,date:new Date().toISOString()};
 if(!practice){
  if(won){const p=safeProgress(mode);p[game.stage]={stars:Math.max(stars,Number(p[game.stage]?.stars)||0),score:Math.max(game.score,Number(p[game.stage]?.score)||0)}}
  for(let i=0;i<game.types;i++)if(game.progress.collect[i]>0&&!data.collection.includes(i))data.collection.push(i);
  let d=daily();if(won&&!d.completed){d.completed=true;addGift()}
  let records=[lastResult,...getRecords()].sort((a,b)=>b.score-a.score).slice(0,300);save(REC,records);store();
 }
 $('endTitle').textContent=won?'정말 잘했어요!':'다시 도전해 볼까요?';$('endStars').textContent=won?'★'.repeat(stars)+'☆'.repeat(3-stars):'☆ ☆ ☆';$('result').textContent=modeLabel(mode)+' · '+game.stage+'단계 '+(won?'성공!':'도전 종료')+(practice?' · 연습':'')+' · '+nickname;
 $('resultScore').textContent=game.score.toLocaleString()+'점';$('next').hidden=!(won&&game.stage<100&&!practice);$('status').textContent=practice?'연습 결과는 순위나 모험 기록에 반영하지 않습니다.':storageWorks?'진행 기록이 이 기기에 저장되었습니다.':'이 브라우저에서는 진행 기록이 저장되지 않을 수 있어요.';
 renderRanking();screen('end');if(won){sound('win');voice('정말 잘했어요! 단계 성공!')}else voice('괜찮아요. 다시 도전해 볼까요?');
 if(!practice&&game.score>0)online?.complete(onlineKey(mode,game.stage),Math.round(game.score));else online?.skip(practice?'연습 모드 · 온라인 순위 미반영':'온라인 순위 미반영');
}
function goLobby(){token++;fx.clear();busy=false;hammerArmed=false;selection=-1;hints=[];pointer=null;if('speechSynthesis'in window)try{speechSynthesis.cancel()}catch{};game=null;setWorld(Math.floor((unlocked()-1)/20));selectedStage=unlocked();screen('start');renderLobby()}
function resultText(){if(!lastResult)return '';return '🍬 미추홀 달콤 팡팡! · 디저트 왕국 대모험\n'+lastResult.name+' · '+modeLabel(lastResult.mode)+' '+lastResult.stage+'단계\n'+lastResult.score.toLocaleString()+'점 · '+(lastResult.won?'성공! 별 '+lastResult.stars+'개':'도전 종료')+(lastResult.practice?' (연습)':'')}
async function copyResult(){try{await navigator.clipboard.writeText(resultText());$('status').textContent='기록을 복사했어요!'}catch{window.prompt('기록을 복사하세요.',resultText())}}
function savePng(){
 if(!lastResult)return;let c=document.createElement('canvas');c.width=900;c.height=560;let ctx=c.getContext('2d');let grad=ctx.createLinearGradient(0,0,900,560);grad.addColorStop(0,'#fff0ca');grad.addColorStop(1,'#f0d9ff');ctx.fillStyle=grad;ctx.fillRect(0,0,900,560);CANDIES.forEach((x,i)=>{ctx.fillStyle=x.color;ctx.fillRect(i*150,0,150,15)});ctx.textAlign='center';ctx.fillStyle='#743879';ctx.font='bold 40px sans-serif';ctx.fillText('미추홀 달콤 팡팡!',450,90);ctx.font='26px sans-serif';ctx.fillText('디저트 왕국 대모험',450,133);ctx.font='bold 40px sans-serif';ctx.fillText(lastResult.name,450,218,790);ctx.font='bold 80px sans-serif';ctx.fillText(lastResult.score.toLocaleString()+'점',450,326);ctx.font='30px sans-serif';ctx.fillText(modeLabel(lastResult.mode)+' · '+lastResult.stage+'단계 '+(lastResult.won?'성공':'도전 종료'),450,395);ctx.fillStyle='#c78913';ctx.font='45px sans-serif';ctx.fillText('★'.repeat(lastResult.stars)+'☆'.repeat(3-lastResult.stars),450,475);let a=document.createElement('a');a.download='michoo-candy-record.png';a.href=c.toDataURL('image/png');a.click()
}
function applySettings(){
 document.body.classList.toggle('reduce-motion',settings.motion);if(settings.motion)fx.clear();$('settingMotion').checked=settings.motion;$('settingSound').checked=settings.sound;$('settingMusic').checked=settings.music;$('settingVoice').checked=settings.voice;$('settingHint').checked=settings.hint;$('settingDelay').value=settings.delay;$('soundToggle').textContent=settings.sound?'🔊 소리 켜짐':'🔇 소리 꺼짐';$('motionToggle').textContent=settings.motion?'✨ 효과 줄임':'✨ 일반 효과';save(SETTINGS,settings);syncMusic()
}
function changeSetting(k,v){settings[k]=v;applySettings()}
for(let [id,k] of [['settingMotion','motion'],['settingSound','sound'],['settingMusic','music'],['settingVoice','voice'],['settingHint','hint']])$(id).onchange=e=>{unlockAudio();changeSetting(k,e.target.checked)};
$('settingDelay').onchange=e=>changeSetting('delay',+e.target.value);
for(const id of ['settingsOpen','gameSettings'])$(id).onclick=()=>{$('settings').showModal();lastAction=Date.now()};
for(const id of ['helpOpen','gameHelp'])$(id).onclick=()=>{$('help').showModal();lastAction=Date.now()};
$('helpCandy').replaceChildren(...CANDIES.map((_,i)=>makeImg(i)));
$('soundToggle').onclick=()=>{unlockAudio();changeSetting('sound',!settings.sound)};
$('motionToggle').onclick=()=>changeSetting('motion',!settings.motion);
$('continue').onclick=()=>startGame(unlocked(),false);$('practice').onclick=()=>startGame(selectedStage,true);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;selectedStage=unlocked();setWorld(Math.floor((selectedStage-1)/20));store();renderLobby()});
$('dailyClaim').onclick=()=>{let d=daily();if(d.claimed)return;d.claimed=true;addGift();renderDaily();sound('win')};
$('name').onchange=store;
$('again').onclick=()=>lastResult&&startGame(lastResult.stage,lastResult.practice);$('next').onclick=()=>lastResult?.won&&startGame(Math.min(100,lastResult.stage+1),false);$('change').onclick=goLobby;
$('home').onclick=()=>{$('leaveDialog').returnValue='cancel';$('leaveDialog').showModal()};$('leaveDialog').addEventListener('close',()=>{if($('leaveDialog').returnValue==='leave')goLobby()});
$('hint').onclick=()=>{unlockAudio();showHint()};
$('hammer').onclick=()=>{if(busy||!hammer||!game)return;hammerArmed=!hammerArmed;selection=-1;hints=[];msg(hammerArmed?'🔨 제거할 캔디를 골라요!':'망치 선택을 취소했어요.');renderBoard();renderHud()};
$('shuffle').onclick=()=>{if(busy||!shuffle||!game)return;shuffle--;game.shuffle();selection=-1;hints=[];animate({ok:true,frames:[game.frame('shuffle')]})};
$('extraMoves').onclick=()=>{if(busy||data.gifts<=0||!game)return;if(game.addMoves()){data.gifts--;store();renderHud();msg('🎁 이동 기회 5회가 추가됐어요!');sound('special')}};
$('copy').onclick=copyResult;$('share').onclick=async()=>{if(navigator.share){try{await navigator.share({title:'미추홀 달콤 팡팡!',text:resultText()});return}catch(e){if(e.name==='AbortError')return}}copyResult()};$('png').onclick=savePng;
const board=$('board');
board.addEventListener('click',e=>{const b=e.target.closest('.cell');if(!b||Date.now()<suppressClickUntil)return;unlockAudio();choose(+b.dataset.i)});
board.addEventListener('pointerdown',e=>{if(busy||e.button!==0)return;let el=e.target.closest('.cell');if(!el)return;keyboard=false;pointer={i:+el.dataset.i,x:e.clientX,y:e.clientY,id:e.pointerId}});
board.addEventListener('pointerup',e=>{let p=pointer;pointer=null;if(!p||p.id!==e.pointerId||!game||game.mode==='easy')return;let dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.max(Math.abs(dx),Math.abs(dy))<14)return;let j=p.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*game.n);if(game.adj(p.i,j)){suppressClickUntil=Date.now()+300;swapAttempt(p.i,j)}});
board.addEventListener('pointercancel',()=>pointer=null);
board.addEventListener('keydown',e=>{
 if(!game||busy)return;let k=e.key.toLowerCase(),dirs={arrowleft:-1,a:-1,arrowright:1,d:1,arrowup:-game.n,w:-game.n,arrowdown:game.n,s:game.n};if(!(k in dirs)&&!['enter',' ','escape'].includes(k))return;e.preventDefault();keyboard=true;
 let el=e.target.closest('.cell');if(el)cursor=+el.dataset.i;lastAction=Date.now();
 if(k in dirs){let j=cursor+dirs[k];if(game.adj(cursor,j)){cursor=j;renderBoard();currentCells[j].focus({preventScroll:true})}}else if(k==='escape'){selection=-1;hammerArmed=false;renderBoard();renderHud()}else{unlockAudio();choose(cursor)}
});
setInterval(()=>{if(settings.hint&&screenName==='game'&&!busy&&!hammerArmed&&!$('settings').open&&!$('help').open&&!$('leaveDialog').open&&Date.now()-lastAction>settings.delay*1000&&!hints.length)showHint(true)},500);
document.addEventListener('visibilitychange',()=>{pointer=null;lastAction=Date.now();syncMusic()});window.addEventListener('pagehide',stopMusic);
$('name').value=data.nickname||'';setWorld(Math.floor((unlocked()-1)/20));selectedStage=unlocked();applySettings();renderLobby();
// Same existing Firebase interface, separate ranking mode IDs so classic scores are not overwritten.
import('./game-online.js?v=1081').then(({attach})=>{
 const modes=[];for(let m of Object.keys(MODES))for(let s=1;s<=100;s++)modes.push([onlineKey(m,s),'왕국 '+modeLabel(m)+' '+s+'단계']);
 modes.push(['easy','기존 하급'],['normal','기존 중급'],...Array.from({length:20},(_,i)=>['hard_'+(i+1),'기존 상급 '+(i+1)+'단계']));
 online=window.MWGame=attach({game:'candy',modes,defaultMode:onlineKey(mode,unlocked()),nameInput:'name',home:'start',end:'end',unit:'점'});
 if(game&&!game.practice)online.select(onlineKey(mode,game.stage));
}).catch(()=>{const p=document.createElement('p');p.className='muted tiny';p.textContent='온라인 순위 연결을 사용할 수 없어도 게임은 정상적으로 플레이할 수 있어요.';$('start').append(p)});
