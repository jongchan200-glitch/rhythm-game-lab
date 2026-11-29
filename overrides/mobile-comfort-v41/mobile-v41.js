/* V41: shared mobile comfort, live judgement HUD and interruption lifecycle.
 * No new score formula, chart, audio, inventory or record key. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),keyboard=$('keyboard'),overlay=$('overlay'),field=$('field');
if(!keyboard||!overlay||!field)throw Error('V41 gameplay layout unavailable');
const KEY='rhythm_lab_fullscreen_preference_v41',root=document.documentElement;
let preferred=true;
try{preferred=localStorage.getItem(KEY)!=='off'}catch{}
const fsActive=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fsEnter=root.requestFullscreen||root.webkitRequestFullscreen;
const fsLeave=document.exitFullscreen||document.webkitExitFullscreen;
let requesting=false,lastFullscreen=fsActive();
function syncFullscreen(){
 for(const b of document.querySelectorAll('.v35-fullscreen')){
  b.setAttribute('aria-checked',String(preferred));
  b.setAttribute('aria-label','전체 화면');
  b.title=preferred?(fsActive()?'전체 화면 사용 중':'전체 화면 자동 전환 대기'):'전체 화면 사용 안 함';
 }
}
function setPreferred(on){
 preferred=!!on;try{localStorage.setItem(KEY,preferred?'on':'off')}catch{}
 syncFullscreen();
}
function requestFullscreen(){
 if(!preferred||fsActive()||requesting||!fsEnter||document.fullscreenEnabled===false)return;
 requesting=true;
 try{Promise.resolve(fsEnter.call(root,{navigationUI:'hide'})).catch(()=>{}).finally(()=>{requesting=false;syncFullscreen()})}
 catch{requesting=false;syncFullscreen()}
}
function toggleFullscreen(){
 setPreferred(!preferred);
 if(preferred)requestFullscreen();
 else if(fsActive()&&fsLeave){try{Promise.resolve(fsLeave.call(document)).catch(()=>{})}catch{}}
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('.v35-fullscreen');
 if(b){e.preventDefault();e.stopImmediatePropagation();toggleFullscreen();return}
},true);
// A fullscreen request can consume transient user activation. Let start/play
// and other button handlers run first; do not request it in pointerup before click.
document.addEventListener('click',e=>{if(e.isTrusted&&!e.target.closest?.('.v35-fullscreen'))requestFullscreen()});
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
 const active=fsActive();
 if(lastFullscreen&&!active&&preferred&&playing&&!paused)interrupt('전체 화면 해제');
 lastFullscreen=active;syncFullscreen();
});
document.addEventListener('fullscreenerror',syncFullscreen);
syncFullscreen();
// Display the exact existing counters. BAD is the remaining judged count,
// the same source used by the V40 record payload. No second scoring engine.
const labels=['PERFECT','GREAT','GOOD','BAD','MISS'];
const hud=document.createElement('div');hud.id='v41Judgements';hud.className='v41-judgements';
hud.setAttribute('aria-label','실시간 판정 횟수');
const cells=labels.map(label=>{
 const cell=document.createElement('span');cell.className='v41-judgement v41-'+label.toLowerCase();
 const title=document.createElement('span');title.className='v41-label';title.textContent=label;
 const value=document.createElement('b');value.dataset.grade=label;value.textContent='0';
 cell.append(title,value);hud.append(cell);return value;
});
keyboard.after(hud);
const counts=()=>[perfects,greats,goods,Math.max(0,judged-perfects-greats-goods-misses),misses];
let displayed=[];
function updateCounts(){
 const next=counts();
 for(let i=0;i<next.length;i++){if(next[i]!==displayed[i])cells[i].textContent=String(next[i]);}
 displayed=next;
}
const oldHud=updateHud;
updateHud=function(...args){const out=oldHud.apply(this,args);updateCounts();return out};
updateCounts();
// Independent resume overlay avoids interfering with V40 initial countdown.
// Music time remains frozen; no note processing while paused.
const veil=document.createElement('div');veil.className='v41-resume';veil.hidden=true;
veil.innerHTML='<small class="v41-resume-label">일시정지</small><strong class="v41-resume-count"></strong><button class="v41-resume-button" type="button">계속하기</button>';
field.append(veil);
const msg=veil.querySelector('.v41-resume-label'),count=veil.querySelector('.v41-resume-count'),resumeButton=veil.querySelector('button');
let timer=null,generation=0,reason='',autoResume=false,settingsResume=false,resuming=false,interruptions=0,backDialogOpen=false;
const lifecycleEvents=[];function trace(event){lifecycleEvents.push({event,playing,paused,audioPaused:audio?.paused,hidden:document.hidden,settingsResume,autoResume,resuming});if(lifecycleEvents.length>20)lifecycleEvents.shift()}
function cancelTimer(){generation++;if(timer!==null){clearTimeout(timer);timer=null}resuming=false}
function showPaused(label){
 veil.hidden=false;msg.textContent=label||'일시정지';count.textContent='Ⅱ';resumeButton.hidden=false;
}
function freeze(label,automatic=false){
 if(!playing||!audio)return false;
 const wasRunning=!paused;
 cancelTimer();
 // Freeze the media and judgement clock before any input cleanup.
 paused=true;audio.pause();
 if(wasRunning){interruptions++;window.RhythmV41Hold?.suspend?.();}
 resetControls();$('pause').textContent='▶';trace('frozen');
 reason=label;autoResume=automatic;showPaused(label);return true;
}
function interrupt(label){
 trace('interrupt:'+label);
 if(!playing||!audio)return;
 if(backDialogOpen||settingsResume)return;
 if(!paused||resuming||autoResume)freeze(label,true);
}
function resume(){
 if(!playing||!paused||!audio||document.hidden||backDialogOpen||!$('settings').hidden||resuming)return;
 cancelTimer();autoResume=false;resuming=true;const token=generation,sessionAudio=audio,start=performance.now();
 veil.hidden=false;msg.textContent='연주 재개';resumeButton.hidden=true;
 function tick(){
  if(token!==generation)return;
  if(!playing||!paused||audio!==sessionAudio){cancelTimer();veil.hidden=true;return}
  if(document.hidden){freeze('화면 이탈',true);return}
  const remaining=3000-(performance.now()-start);
  if(remaining>0){count.textContent=String(Math.max(1,Math.ceil(remaining/1000)));timer=setTimeout(tick,Math.min(80,remaining));return}
  count.textContent='GO!';
  try{
   Promise.resolve(sessionAudio.play()).then(()=>{
    if(token!==generation||!playing||audio!==sessionAudio){if(playing&&audio===sessionAudio&&paused)sessionAudio.pause();return}
    if(document.hidden){freeze('화면 이탈',true);return}
    if(!autoplay&&!attemptCounted){const r=rec();writeRec({count:r.count+1});attemptCounted=true}
    paused=false;resuming=false;reason='';$('pause').textContent='Ⅱ';
    timer=setTimeout(()=>{if(token===generation){veil.hidden=true;timer=null}},300);
   }).catch(()=>{if(token===generation){cancelTimer();showPaused('계속하기를 눌러 주세요')}})
  }catch{cancelTimer();showPaused('계속하기를 눌러 주세요')}
 }
 tick();
}
resumeButton.addEventListener('click',resume);
$('pause').addEventListener('click',e=>{
 if(!playing)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(paused){if(resuming)freeze('일시정지');else resume()}
 else freeze('일시정지');
},true);
$('gear').addEventListener('click',()=>{
 if(playing&&!paused){settingsResume=true;freeze('설정');veil.hidden=true}
},true);
$('closeSettings').addEventListener('click',()=>{
 if(settingsResume){settingsResume=false;queueMicrotask(()=>{if(playing&&!document.hidden)resume()})}
},true);
function onReturn(){
 trace('return');
 if(playing&&paused&&autoResume&&!document.hidden&&!backDialogOpen&&!settingsResume)resume();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt('화면 이탈');else onReturn()},true);
// Capturing blur from a button losing focus is NOT window deactivation.
// In particular hiding the focused home Play button used to pause a just-started game.
// Non-capturing listeners receive window-level events, not non-bubbling
// focus loss from buttons. Do not rely on WindowProxy event target identity.
window.addEventListener('blur',()=>interrupt('화면 이탈'));
window.addEventListener('focus',onReturn);
window.addEventListener('pagehide',()=>interrupt('화면 이탈'));
window.addEventListener('pageshow',onReturn);
// One same-document guard during an active run. Back never silently destroys a run.
// Browsers/OS may still bypass JS (e.g. app kill); no claim of total prevention.
const back=document.createElement('div');back.className='v41-back';back.hidden=true;
back.innerHTML='<section role="dialog" aria-modal="true" aria-label="게임 종료 확인"><strong>연주를 종료할까요?</strong><p>현재 진행 중인 연주는 저장되지 않습니다.</p><div><button type="button" data-resume>계속 연주</button><button type="button" data-exit>게임 종료</button></div></section>';
document.body.append(back);
const guard=()=>{try{if(!history.state?.rhythmV41Guard)history.pushState({...history.state,rhythmV41Guard:true},'')}catch{}};
let clearingGuard=false;
function releaseGuard(){
 if(clearingGuard)return;
 try{if(history.state?.rhythmV41Guard){clearingGuard=true;history.back()}}catch{clearingGuard=false}
}
window.addEventListener('popstate',()=>{
 if(clearingGuard){clearingGuard=false;if(playing)guard();return}
 if(!playing)return;
 guard();freeze('뒤로 가기');backDialogOpen=true;veil.hidden=true;back.hidden=false;
});
back.querySelector('[data-resume]').onclick=()=>{back.hidden=true;backDialogOpen=false;resume()};
back.querySelector('[data-exit]').onclick=()=>{
 back.hidden=true;backDialogOpen=false;cancelTimer();autoResume=false;settingsResume=false;veil.hidden=true;
 audio?.pause();playing=false;paused=false;finished=false;resetControls();$('auto').disabled=false;
 $('pause').textContent='Ⅱ';$('settings').hidden=true;overlay.hidden=false;
 if(current)choose(current.id);
 releaseGuard();
};
const oldInit=initGame;
initGame=function(...args){
 cancelTimer();veil.hidden=true;back.hidden=true;backDialogOpen=false;autoResume=false;settingsResume=false;reason='';interruptions=0;window.RhythmV41Hold?.clear?.();
 const out=oldInit.apply(this,args);updateCounts();if(playing)guard();return out;
};
new MutationObserver(()=>{
 if(!overlay.hidden&&!playing){cancelTimer();veil.hidden=true;back.hidden=true;backDialogOpen=false;autoResume=false;settingsResume=false;releaseGuard()}
}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
window.RhythmV41={version:41,counts,preferred:()=>preferred,active:fsActive,interruptions:()=>interruptions,state:()=>({paused,resuming,reason,autoResume,backDialogOpen,settingsResume,events:lifecycleEvents.slice()})};
})();
