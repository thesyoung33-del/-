// Original educational match-puzzle engine for 미추홀 달콤 팡팡!
export const CANDIES=[
 {name:'딸기',color:'#ee355c',shape:'🍓'},
 {name:'오렌지',color:'#ff8b27',shape:'🍊'},
 {name:'별',color:'#ffc938',shape:'⭐'},
 {name:'청사과',color:'#50bd64',shape:'🍏'},
 {name:'하트',color:'#3599ee',shape:'💙'},
 {name:'포도',color:'#a05ce2',shape:'🍇'}
];
export const WORLDS=[
 {name:'딸기 마을',desc:'기본 매칭과 특수 캔디',color:'#f38da9',icon:'🍓',art:'strawberry'},
 {name:'초콜릿 계곡',desc:'초콜릿을 깨고 길을 열어요',color:'#c88962',icon:'🍫',art:'chocolate'},
 {name:'젤리 숲',desc:'캔디 수집과 연쇄 콤보',color:'#74c8a4',icon:'🌿',art:'jelly'},
 {name:'아이스크림 왕국',desc:'얼음과 선물 미션',color:'#87c8ed',icon:'🍦',art:'ice'},
 {name:'무지개 캔디 성',desc:'다양한 미션을 함께 도전',color:'#ac8be9',icon:'🌈',art:'rainbow'}
];
export const MODES={
 easy:{name:'새싹',label:'하급 · 2개 찾기',size:4,types:3},
 normal:{name:'무지개',label:'중급 · 3개 매칭',size:6,types:5},
 hard:{name:'대모험',label:'상급 · 3개 매칭',size:8,types:6}
};
export function levelFor(mode,stage){
 stage=Math.max(1,Math.min(100,Number(stage)||1));
 const w=Math.floor((stage-1)/20),s=(stage-1)%20,hard=mode==='hard';
 const {size,types}=MODES[mode]||MODES.normal;
 let moves=mode==='easy'?Infinity:Math.max(19,(hard?27:30)-w-Math.floor(s/9));
 let goals=[],ice=0,chocolate=0,gifts=0;
 const score=(base)=>({kind:'score',target:base+(hard?160:0)+w*75+s*14});
 const collect=(base)=>({kind:'collect',type:(stage*3+w)%types,target:base+(hard?3:0)+Math.floor(s/5)});
 if(mode==='easy'){
   goals=[{kind:'pairs',target:6+(s%3)}];
 }else if(w===0){
   if(s<2||s%4===0)goals=[score(300)];
   else if(s%4===1||s%4===2)goals=[collect(8)];
   else goals=[{kind:'special',target:1},score(140)];
 }else if(w===1){
   chocolate=Math.min(size*size-4,5+Math.floor(s/3)+(hard?2:0));
   goals=s%3===0?[{kind:'chocolate',target:chocolate},score(230)]:[{kind:'chocolate',target:chocolate}];
 }else if(w===2){
   goals=s%3===1?[collect(10),{kind:'combo',target:hard?3:2}]:s%3===2?[collect(13),score(240)]:[collect(15)];
 }else if(w===3){
   if(s%3===2){gifts=hard&&s>10?2:1;goals=[{kind:'gift',target:gifts},score(230)]}
   else{ice=Math.min(size*size-3,6+Math.floor(s/3)+(hard?2:0));goals=[{kind:'ice',target:ice},...(s%3===0?[collect(8)]:[])]}
 }else{
   if(s%4===0){ice=7+Math.floor(s/4);goals=[{kind:'ice',target:ice},collect(10)]}
   else if(s%4===1){chocolate=7+Math.floor(s/4);goals=[{kind:'chocolate',target:chocolate},score(320)]}
   else if(s%4===2){gifts=hard?2:1;goals=[{kind:'gift',target:gifts},collect(10)]}
   else {ice=6+Math.floor(s/5);chocolate=5+Math.floor(s/5);goals=[{kind:'ice',target:ice},{kind:'chocolate',target:chocolate},score(280)]}
 }
 return {mode,stage,w,size,types,moves,goals,ice,chocolate,gifts};
}
export function rngFrom(seed){
 let a=(Number(seed)||1)>>>0;
 return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
}
const candy=(t,special=null)=>({t,special});
const ordinary=p=>p&&p.special!=='logo'&&p.special!=='gift';
const isPower=p=>p&&p.special&&p.special!=='gift';
const copy=p=>p?{...p}:null;
export class CandyGame{
 constructor(mode='normal',stage=1,seed=0,practice=false){
  this.level=levelFor(MODES[mode]?mode:'normal',stage);this.mode=this.level.mode;this.stage=this.level.stage;this.n=this.level.size;this.types=this.level.types;this.practice=practice;this.rng=rngFrom(seed||this.stage*92357+this.n*197);
  this.moves=this.level.moves;this.score=0;this.combo=0;this.progress={score:0,pairs:0,special:0,combo:0,chocolate:0,ice:0,gift:0,collect:Array(6).fill(0),logo:0};this.board=[];this.obstacles=Array(this.n*this.n).fill(null);
  this.status='playing';this.generate();this.placeObstacles();this.ensurePlayable();
 }
 int(max){return Math.floor(this.rng()*max)}
 piece(){return candy(this.int(this.types))}
 r(i){return Math.floor(i/this.n)}
 c(i){return i%this.n}
 adj(a,b){return a>=0&&b>=0&&a<this.board.length&&b<this.board.length&&Math.abs(this.r(a)-this.r(b))+Math.abs(this.c(a)-this.c(b))===1}
 swap(a,b){[this.board[a],this.board[b]]=[this.board[b],this.board[a]]}
 shuffleArray(arr){for(let i=arr.length-1;i>0;i--){const j=this.int(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
 snapshot(){return {board:this.board.map(copy),obstacles:[...this.obstacles]}}
 frame(kind,extra={}){return {kind,...this.snapshot(),...extra}}
 generate(){
  const k=this.n*this.n;
  if(this.mode==='easy'){this.board=this.shuffleArray(Array.from({length:k/2},()=>{let t=this.int(this.types);return [candy(t),candy(t)]}).flat());return}
  this.board=[];
  // Avoid pre-existing runs and 2×2 blocks when creating a new puzzle.
  for(let i=0;i<k;i++){
   const r=this.r(i),c=this.c(i),valid=Array.from({length:this.types},(_,t)=>t).filter(t=>!(
    (c>=2&&this.board[i-1]?.t===t&&this.board[i-2]?.t===t)||
    (r>=2&&this.board[i-this.n]?.t===t&&this.board[i-this.n*2]?.t===t)||
    (r>=1&&c>=1&&this.board[i-1]?.t===t&&this.board[i-this.n]?.t===t&&this.board[i-this.n-1]?.t===t)));
   this.board.push(candy(valid[this.int(valid.length)]??this.int(this.types)));
  }
  for(const i of this.shuffleArray(Array.from({length:this.n},(_,i)=>i)).slice(0,this.level.gifts))this.board[i]=candy(-1,'gift');
 }
 placeObstacles(){
  const candidates=this.shuffleArray(this.board.map((p,i)=>p?.special!=='gift'?i:-1).filter(i=>i>=0));
  for(let j=0;j<this.level.ice;j++)this.obstacles[candidates[j]]='ice';
  for(let j=this.level.ice;j<this.level.ice+this.level.chocolate;j++)if(candidates[j]!==undefined)this.obstacles[candidates[j]]='chocolate';
 }
 matches(){
  if(this.mode==='easy')return [];
  const n=this.n,arr=[],t=i=>ordinary(this.board[i])?this.board[i].t:-1;
  for(const axis of ['h','v'])for(let line=0;line<n;line++){
   const ix=k=>axis==='h'?line*n+k:k*n+line;
   for(let a=0;a<n;){let q=t(ix(a)),b=a+1;while(b<n&&q>=0&&t(ix(b))===q)b++;
    if(q>=0&&b-a>=3)arr.push({axis,cells:Array.from({length:b-a},(_,j)=>ix(a+j))});a=b;}
  }
  for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++){
   const i=r*n+c,cs=[i,i+1,i+n,i+n+1],q=t(i);
   if(q>=0&&cs.every(j=>t(j)===q))arr.push({axis:'square',cells:cs});
  }
  return arr;
 }
 groups(runs){
  let out=[];
  for(let run of runs){
   let cells=new Set(run.cells),list=[run];
   for(let i=out.length-1;i>=0;i--)if([...out[i].cells].some(x=>cells.has(x))){
    for(let x of out[i].cells)cells.add(x);list.push(...out[i].runs);out.splice(i,1)
   }
   out.push({cells,runs:list});
  }return out;
 }
 direct(a,b){
  const p=this.board[a],q=this.board[b];
  return p&&q&&p.special!=='gift'&&q.special!=='gift'&&(p.special==='logo'||q.special==='logo'||(isPower(p)&&isPower(q)))
 }
 possible(){
  if(this.mode==='easy'){
   for(let i=0;i<this.board.length;i++)if(this.board[i])for(let j=i+1;j<this.board.length;j++)if(this.board[j]?.t===this.board[i].t)return [i,j];return null;
  }
  for(let a=0;a<this.board.length;a++)for(const b of [a+1,a+this.n])if(this.adj(a,b)&&this.board[a]&&this.board[b]){
   if(this.direct(a,b))return [a,b];
   this.swap(a,b);const ok=this.matches().length>0;this.swap(a,b);if(ok)return [a,b];
  }return null;
 }
 ensurePlayable(){
  if(this.mode==='easy'||this.possible())return false;
  this.shuffle();return true;
 }
 shuffle(){
  if(this.mode==='easy'){let present=this.board.filter(Boolean);this.board=this.shuffleArray([...present,...Array(this.board.length-present.length).fill(null)]);return}
  for(let i=0;i<220;i++){
   this.shuffleArray(this.board);if(!this.matches().length&&this.possible())return;
  }
  // Extremely rare deadlock: generate fresh plain candies while retaining missing gifts and powers.
  const gifts=this.board.filter(x=>x?.special==='gift').length,backup=this.board.filter(x=>isPower(x));
  const orig=this.level.gifts;this.level.gifts=gifts;
  for(let i=0;i<100;i++){this.generate();if(this.possible())break}
  this.level.gifts=orig;
  for(const p of backup){const i=this.board.findIndex(x=>x&&!x.special);if(i>=0){let old=this.board[i];this.board[i]=p;if(this.matches().length)this.board[i]=old}}
 }
 goalValue(g){return g.kind==='collect'?this.progress.collect[g.type]:this.progress[g.kind]||0}
 won(){return this.level.goals.every(g=>this.goalValue(g)>=g.target)}
 updateStatus(){this.status=this.won()?'won':this.moves<=0&&!this.practice?'lost':'playing'}
 addScore(n){this.score=Math.min(999999,this.score+n);this.progress.score=this.score}
 neighbors(i){return [i-1,i+1,i-this.n,i+this.n].filter(j=>this.adj(i,j))}
 gravity(){
  let gifts=0;const moved=[];
  for(let c=0;c<this.n;c++){
   let dest=this.n-1;
   for(let r=this.n-1;r>=0;r--){let i=r*this.n+c,p=this.board[i];if(!p)continue;let j=dest*this.n+c;this.board[i]=null;this.board[j]=p;if(i!==j)moved.push(j);dest--}
   if(this.mode!=='easy')for(let r=dest;r>=0;r--){let i=r*this.n+c;this.board[i]=this.piece();moved.push(i)}
  }
  if(this.mode!=='easy')for(let i=(this.n-1)*this.n;i<this.board.length;i++)if(this.board[i]?.special==='gift'){this.board[i]=null;gifts++;this.progress.gift++;this.addScore(150)}
  return {moved,gifts};
 }
 removeObstacles(clear){
  let affected=new Set(clear);
  for(let i of clear)for(let j of this.neighbors(i))if(this.obstacles[j]==='chocolate')affected.add(j);
  for(let i of affected){let type=this.obstacles[i];if(type){this.progress[type]++;this.obstacles[i]=null;this.addScore(15)}}
 }
 resolve(runs,initial=[],preferred=[],logoTarget=null){
  const frames=[];let forced=initial.slice(),turnCombo=0;
  while((runs.length||forced.length)&&turnCombo<40){
   turnCombo++;this.combo=turnCombo;this.progress.combo=Math.max(this.progress.combo,turnCombo);
   const clear=new Set(forced),create=new Map(),forcedSet=new Set(forced);
   const meteors=[],activated=[],powerHits=[],groups=this.groups(runs);
   // Reserve all matched cells first: a meteor must hit one additional candy,
   // not an already-matched tile or a gift.
   for(const group of groups)for(const i of group.cells)clear.add(i);
   for(const group of groups){
    const rs=group.runs,lines=rs.filter(r=>r.axis!=='square'),longest=[...lines].sort((a,b)=>b.cells.length-a.cells.length)[0];
    for(let i of group.cells)clear.add(i);
    let special=null,candidates=[...group.cells];
    if(longest?.cells.length>=5){special='logo';candidates=longest.cells}
    else if(lines.some(r=>r.axis==='h')&&lines.some(r=>r.axis==='v'))special='bomb';
    else if(longest?.cells.length===4){special=longest.axis==='h'?'rocketH':'rocketV';candidates=longest.cells}
    else if(rs.some(r=>r.axis==='square')){
     const source=rs.find(r=>r.axis==='square').cells.slice();
     const hit=this.board.map((p,i)=>p&&p.special!=='gift'&&!clear.has(i)?i:-1).filter(i=>i>=0);
     if(hit.length){const target=hit[this.int(hit.length)];clear.add(target);meteors.push({source,target})}
    }
    if(special){
     const pos=[...preferred,...candidates].find(i=>candidates.includes(i)&&ordinary(this.board[i])&&!this.board[i].special&&!forcedSet.has(i)&&!create.has(i));
     if(pos!==undefined)create.set(pos,candy(special==='logo'?-1:this.board[pos].t,special));
    }
   }
   // Expand specials reached by any clear, preventing duplicate activation.
   const q=[...clear],seen=new Set(),add=i=>{if(i>=0&&i<this.board.length&&this.board[i]&&this.board[i].special!=='gift'&&!clear.has(i)){clear.add(i);q.push(i)}};
   for(let k=0;k<q.length;k++){
    const i=q[k],p=this.board[i];if(!p||!isPower(p)||seen.has(i))continue;seen.add(i);activated.push(p.special);
    const effect={kind:p.special,origin:i,targets:[],color:p.t};
    const hit=j=>{if(j>=0&&j<this.board.length&&this.board[j]&&this.board[j].special!=='gift'){effect.targets.push(j);add(j)}};
    if(p.special==='rocketH'){for(let j=this.r(i)*this.n;j<(this.r(i)+1)*this.n;j++)hit(j)}
    else if(p.special==='rocketV'){for(let j=this.c(i);j<this.board.length;j+=this.n)hit(j)}
    else if(p.special==='bomb'){for(let r=this.r(i)-1;r<=this.r(i)+1;r++)for(let c=this.c(i)-1;c<=this.c(i)+1;c++)if(r>=0&&r<this.n&&c>=0&&c<this.n)hit(r*this.n+c)}
    else if(p.special==='logo'){
     let target=logoTarget==='all'?'all':Number.isInteger(logoTarget)&&logoTarget>=0?logoTarget:this.int(this.types);
     effect.color=target;
     for(let j=0;j<this.board.length;j++)if(target==='all'||this.board[j]?.t===target)hit(j);
    }
    powerHits.push(effect);
   }
   if(forced.length||activated.length)for(let i of create.keys())if(clear.has(i)&&forcedSet.has(i))create.delete(i);
   for(let i of create.keys())clear.delete(i);
   for(let i of [...clear])if(!this.board[i]||this.board[i].special==='gift')clear.delete(i);
   if(!clear.size&&!create.size)break;
   const made=[...create.values()].map(p=>p.special);
   // Keep exact origins and destinations for the visual timeline. No effect
   // is allowed to pick its own target independently of the game engine.
   const births=[...create].map(([origin,p])=>({origin,kind:p.special,color:p.t}));
   frames.push(this.frame('clear',{clear:[...clear],created:[...create.keys()],specials:made,births,activated,meteor:meteors.length>0,meteors,powerHits,combo:turnCombo}));
   this.removeObstacles(clear);
   for(let i of clear){let p=this.board[i];if(p?.t>=0)this.progress.collect[p.t]++;this.board[i]=null}
   this.progress.special+=create.size;this.progress.logo+=made.filter(x=>x==='logo').length;
   for(let [i,p] of create)this.board[i]=p;
   this.addScore(clear.size*10*Math.min(turnCombo,5)+create.size*25);
   let fall=this.gravity();frames.push(this.frame('fall',{moved:fall.moved,gifts:fall.gifts}));
   while(fall.gifts){fall=this.gravity();frames.push(this.frame('fall',{moved:fall.moved,gifts:fall.gifts}))}
   runs=this.matches();forced=[];preferred=[];logoTarget=null;
  }
  if(this.matches().length){this.shuffle();frames.push(this.frame('shuffle'))}
  if(this.ensurePlayable())frames.push(this.frame('shuffle'));
  this.updateStatus();return frames;
 }
 tryMove(a,b){
  if(this.status!=='playing'||a===b||!this.board[a]||!this.board[b])return {ok:false,reason:'선택할 캔디를 골라요.',frames:[]};
  if(this.mode==='easy'){
   if(this.board[a].t!==this.board[b].t)return {ok:false,reason:'괜찮아요! 같은 모양을 찾아봐요.',frames:[]};
   return this.easyPair(a,b);
  }
  if(!this.adj(a,b))return {ok:false,reason:'옆 칸의 캔디와 바꿔 봐요.',frames:[]};
  let p=this.board[a],q=this.board[b],direct=this.direct(a,b);
  let logoTarget=p.special==='logo'&&q.special==='logo'?'all':p.special==='logo'?q.t:q.special==='logo'?p.t:null;
  this.swap(a,b);let matches=this.matches();
  if(!matches.length&&!direct){this.swap(a,b);return {ok:false,reason:'괜찮아요! 다른 캔디를 바꿔 봐요.',frames:[]}}
  const frames=[this.frame('swap',{from:a,to:b})];if(!this.practice)this.moves--;
  frames.push(...this.resolve(matches,direct?[a,b]:[],[b,a],logoTarget));return {ok:true,frames};
 }
 easyPair(a,b){
  let t=this.board[a].t,frames=[this.frame('clear',{clear:[a,b],combo:1})];this.board[a]=this.board[b]=null;this.progress.pairs++;this.progress.collect[t]+=2;this.combo=1;this.progress.combo=1;this.addScore(20);
  let fall=this.gravity();frames.push(this.frame('fall',{moved:fall.moved}));this.updateStatus();return {ok:true,frames};
 }
 hammer(i){
  if(this.status!=='playing'||!this.board[i]||this.board[i].special==='gift')return {ok:false,reason:'다른 캔디를 골라요.',frames:[]};
  if(this.mode==='easy'){let j=this.board.findIndex((p,k)=>k!==i&&p?.t===this.board[i].t);return j>=0?this.easyPair(i,j):{ok:false,frames:[]}}
  return {ok:true,frames:this.resolve([], [i])};
 }
 addMoves(n=5){if(this.mode==='easy'||this.practice||this.status!=='playing')return false;this.moves+=n;return true}
}
export const goalLabel=g=>({score:'점수',pairs:'같은 짝 찾기',collect:CANDIES[g.type]?.name+' 캔디',special:'특수 캔디 만들기',combo:'연쇄 콤보',chocolate:'초콜릿 제거',ice:'얼음 제거',gift:'선물 상자',logo:'미추홀 캔디'}[g.kind]||g.kind);
