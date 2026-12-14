import * as MW from './online.js';
export function attachEasy(game, choices){
 const $=id=>document.getElementById(id);let user=null,session=null,run=0;
 const status=$('onlineStatus'),result=$('onlineResult');
 const ready=MW.resume().then(p=>{user=p;if(p){$('nick').value=p.nickname;$('nick').readOnly=true;status.textContent=p.classId+' · '+p.nickname+' · 온라인 참여';}else status.textContent='오프라인 놀이 · 게임 월드에서 온라인 참여 가능';}).catch(()=>{status.textContent='연결 실패 · 오프라인으로 놀이할 수 있어요.'});
 return {begin(){run++;session=user?{...user,mode:choices?'choices_'+$('level').value:'basic'}:null;result.textContent='';},async complete(score){const id=run,p=session;session=null;if(!p){result.textContent='놀이 완료! 오프라인 기록';return}result.textContent='⭐ 다섯 개의 별을 모았어요! 기록 저장 중…';try{await ready;const current=await MW.resume();if(!current||current.uid!==p.uid||current.nickname!==p.nickname||current.classId!==p.classId)throw Error('학생 정보 변경');const r=await MW.submit(game,p.mode,score);if(id===run)result.textContent=r.saved?'🎉 성공 기록을 온라인에 저장했어요!':'⭐ 이미 성공 기록이 있어요. 참 잘했어요!';}catch(e){if(id===run)result.textContent='놀이 성공! 온라인 저장 실패: '+e.message;}}};
}
