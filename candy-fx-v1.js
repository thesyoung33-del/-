// Original, board-aligned visual effects. All destinations come from the engine.
const palette=['#ff5777','#ffad3f','#ffce36','#6bdb71','#57baff','#b685f9'];
const rainbow=['#ff719c','#ffc94b','#65dfbb','#65a9ff','#bc8bff'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const color=t=>palette[t]||'#ffd65c';
const px=n=>n+'px';
export function candyEffects(layer,getCells){
 const point=i=>{
  const a=getCells()[i]?.getBoundingClientRect(),b=layer.getBoundingClientRect();
  return a?{x:a.left-b.left+a.width/2,y:a.top-b.top+a.height/2,size:Math.min(a.width,a.height)}:null;
 };
 function el(cls,p=null,life=650){
  const n=document.createElement('span');n.className=cls;n.setAttribute('aria-hidden','true');
  if(p){n.style.left=px(p.x);n.style.top=px(p.y);n.style.setProperty('--size',px(p.size||45))}
  layer.append(n);if(life)setTimeout(()=>n.remove(),life);return n;
 }
 function ring(p,tint='#ffd74e',kind='fx-impact',life=520){
  if(!p)return;const n=el(kind,p,life);n.style.setProperty('--tint',tint);return n;
 }
 function burst(p,tint,count=7,wide=1){
  if(!p)return;
  for(let i=0;i<count;i++){let angle=(i/count)*Math.PI*2+Math.random()*.34,dist=(p.size*(.38+Math.random()*.55))*wide;
   let n=el(i%3===0?'fx-shard fx-star-shard':'fx-shard',p,520);
   n.style.setProperty('--tint',tint);n.style.setProperty('--dx',px(Math.cos(angle)*dist));n.style.setProperty('--dy',px(Math.sin(angle)*dist));n.style.setProperty('--spin',(Math.random()*280-140)+'deg');
  }
 }
 function beam(a,b,tint,kind='fx-ray'){
  if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)return;
  const n=el(kind,a,620);n.style.width=px(len);n.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');n.style.setProperty('--tint',tint);n.append(document.createElement('i'));
 }
 function meteorFlights(meteors){
  let duration=0;
  for(let k=0;k<meteors.length;k++){
   const m=meteors[k],source=m.source.map(point).filter(Boolean),to=point(m.target);if(!source.length||!to)continue;
   const from={x:source.reduce((s,p)=>s+p.x,0)/source.length,y:source.reduce((s,p)=>s+p.y,0)/source.length,size:source[0].size};
   const bounds=layer.getBoundingClientRect(),dx=to.x-from.x,dy=to.y-from.y,len=Math.max(1,Math.hypot(dx,dy)),bend=Math.min(100,len*.34)*(k%2?-1:1);
   const cx=clamp((from.x+to.x)/2-dy/len*bend,15,bounds.width-15),cy=clamp((from.y+to.y)/2+dx/len*bend,15,bounds.height-15);
   const delay=Math.min(90*k,180),flight=720;
   ring(from,'#ffe46b','fx-launch',flight+delay);ring(to,'#ffe7a0','fx-target',flight+delay+100);
   const node=el('fx-comet',null,flight+delay+130);node.style.setProperty('--comet',px(clamp(from.size*.48,24,42)));
   node.dataset.target=String(m.target);node.dataset.source=m.source.join(',');
   const tail=document.createElement('i');tail.className='fx-comet-tail';const head=document.createElement('i');head.className='fx-comet-head';const glow=document.createElement('i');glow.className='fx-comet-glow';node.append(tail,glow,head);
   const keyframes=Array.from({length:35},(_,i)=>{const t=i/34,u=1-t, x=u*u*from.x+2*u*t*cx+t*t*to.x,y=u*u*from.y+2*u*t*cy+t*t*to.y, vx=2*u*(cx-from.x)+2*t*(to.x-cx),vy=2*u*(cy-from.y)+2*t*(to.y-cy);
    return {offset:t,transform:'translate('+px(x)+','+px(y)+') rotate('+Math.atan2(vy,vx)+'rad)',opacity:t<.06?t/.06:t>.96?(1-t)/.04:1};
   });
   if(node.animate)node.animate(keyframes,{duration:flight,delay,fill:'both',easing:'linear'});else node.style.transform=keyframes[0].transform;
   duration=Math.max(duration,flight+delay);
  }
  return duration;
 }
 function meteorImpact(meteors){
  for(const m of meteors){const p=point(m.target);ring(p,'#f6c02f');burst(p,'#ffcf4d',12,1.3)}
 }
 function powers(frame){
  const hits=frame.powerHits||[],cleared=new Set(frame.clear||[]);let duration=0,allLogo=false;
  for(const e of hits){
   const p=point(e.origin);if(!p)continue;duration=Math.max(duration,430);
   if(e.kind==='rocketH'||e.kind==='rocketV'){
    const targets=e.targets.map(point).filter(Boolean),horizontal=e.kind==='rocketH';
    if(targets.length){targets.sort((a,b)=>horizontal?a.x-b.x:a.y-b.y);const first={...targets[0]},last={...targets[targets.length-1]},pad=p.size*.48;if(horizontal){first.x-=pad;last.x+=pad}else{first.y-=pad;last.y+=pad}beam(p,first,color(e.color),'fx-rocket-ray');beam(p,last,color(e.color),'fx-rocket-ray')}
    ring(p,color(e.color),'fx-launch');burst(p,color(e.color),10,1.25)
   }else if(e.kind==='bomb'){
    ring(p,'#ffad60','fx-bomb-wave',610);burst(p,'#ffc060',14,1.9);ring(p,'#ffda82','fx-impact',540)
   }else if(e.kind==='logo'){
    ring(p,'#e2b8ff','fx-logo-ring',650);burst(p,'#ffda72',12,1.35);
    if(e.color==='all'){if(!allLogo){el('fx-rainbow-sweep',null,650);allLogo=true}duration=Math.max(duration,510)}
    else{for(const [k,i] of e.targets.entries())if(cleared.has(i)&&i!==e.origin){const b=point(i);beam(p,b,rainbow[k%rainbow.length],'fx-rainbow-ray');ring(b,rainbow[k%rainbow.length],'fx-target-hit',560)}duration=Math.max(duration,500)}
   }
  }
  return duration;
 }
 function births(frame){
  for(const birth of frame.births||[]){const p=point(birth.origin);if(!p)continue;ring(p,birth.kind==='logo'?'#ffcf59':color(birth.color),'fx-birth',550);burst(p,birth.kind==='logo'?'#ffdf64':color(birth.color),10,1.1)}
 }
 function pops(frame,skip=[]){
  const missing=new Set(skip);
  for(const i of (frame.clear||[]).filter(i=>!missing.has(i)).slice(0,24)){const p=point(i);if(!p)continue;burst(p,color(frame.board[i]?.t),3,.78)}
  if(frame.combo>1){const n=el('combo-float',null,850);n.textContent=frame.combo+' 연쇄 콤보!'}
 }
 function clear(){for(const a of layer.getAnimations?.({subtree:true})||[])a.cancel();layer.replaceChildren()}
 return {meteorFlights,meteorImpact,powers,births,pops,clear};
}
