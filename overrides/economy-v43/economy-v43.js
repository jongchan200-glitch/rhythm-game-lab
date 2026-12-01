/* V43: single paid run, actual effects, verified completion rewards. */
(()=>{
'use strict';
let active=null;
const shop=window.RhythmShopV33,wallet=window.RhythmCoinV18;
const $=id=>document.getElementById(id);
const has=id=>!!active?.equipped.includes(id);
const notice=document.createElement('div');notice.className='v43-effect';notice.hidden=true;$('field').append(notice);
let timer;
function announce(label){notice.textContent=label;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,750)}
function begin(){
 active=null;
 if(autoplay||Number(audio?.playbackRate)!==1||!window.RhythmV40.validChart(current))return true;
 const cost=Math.max(1,Math.min(5,Math.floor(Number(current.difficulty)||1)));
 const run=shop.prepareRun(cost);
 if(!run)return false;
 active={...run,id:crypto.randomUUID(),trackId:current.id,guard:run.equipped.includes('guard')?3:0,combo:run.equipped.includes('combo')?3:0,revive:run.equipped.includes('continue')?1:0,drink:run.equipped.find(id=>id.startsWith('drink'))||null,completed:false,started:false};
 return true;
}
function abortStart(){if(active&&!active.started&&!active.completed){if(shop.refundRun(active))active=null}}
function started(){if(active)active.started=true}
function earningAllowed(){return !!active&&active.trackId===current?.id&&!autoplay&&!window.RhythmV40.isPractice()&&Number(audio?.playbackRate)===1}
function complete(){
 if(!active||active.completed||!earningAllowed()||!window.RhythmV40.eligible())return false;
 if(!shop.awardChest(active.id))return false;
 active.completed=true;return true;
}
function coinMultiplier(){return has('coin4')?4:has('coin3')?3:has('coin2')?2:1}
function judgeMultiplier(){return has('judge3')?3:has('judge2')?2:1}
function healthAfter(health,delta,label){
 if(!active||autoplay)return Math.max(0,Math.min(100,health+delta));
 if(delta<0&&active.guard>0&&(label==='BAD'||label==='MISS')){active.guard--;announce('실수 방어 · '+active.guard+'회');delta=0}
 let value=Math.max(0,Math.min(100,health+delta));
 if(delta<0&&active.drink){const n=Number(active.drink.slice(5)),threshold=n===100?25:100-n;if(value<=threshold){value=Math.min(100,value+n);active.drink=null;announce('에너지 +'+n+'%')}}
 if(value===0&&active.revive>0){active.revive--;value=50;announce('이어하기 · 에너지 50%')}
 return value;
}
function protectCombo(previous){if(active&&active.combo>0&&previous>0&&!autoplay){active.combo--;announce('콤보 보호 · '+active.combo+'회');return previous}return 0}
function equipment(){return active?active.equipped.slice():[]}
window.RhythmJudgementV39.multiplier=judgeMultiplier;
const originalSuccess=registerSuccess;
let skinTimer;
const fx=document.createElement('div');fx.className='v43-skin-fx';fx.hidden=true;$('field').append(fx);
registerSuccess=function(n,delta,auto=false){const pending=n?.state==='pending',label=pending?grade(delta)[0]:null;const result=originalSuccess.apply(this,arguments);if(pending&&!auto&&n.state==='done'&&(shop.skinActive('skin-hit')||shop.skinActive('skin-judge'))){fx.textContent=shop.skinActive('skin-judge')?label:'';fx.hidden=false;fx.classList.remove('v43-flash');void fx.offsetWidth;fx.classList.add('v43-flash');clearTimeout(skinTimer);skinTimer=setTimeout(()=>fx.hidden=true,350)}return result};
// Native reward adapter remains disconnected on web. No fake ad impression.
let adAdapter=null,adBusy=false,testCount=0;
function setAdAdapter(fn){if(typeof fn!=='function')throw Error('Invalid rewarded-ad adapter');adAdapter=fn}
async function rewardAds(count){if(adBusy||!adAdapter)return 0;adBusy=true;let paid=0;try{for(let i=0;i<Math.min(3,Math.max(1,Math.floor(count||1)));i++){const result=await adAdapter();if(result?.verified!==true||result?.completed!==true)break;if(!wallet.transact(10,()=>{}))break;paid+=10}}finally{adBusy=false}return paid}
const drawer=$('rhDrawerBody');
function adPanel(){
 if(!drawer||!drawer.textContent.includes('현재 코인')||drawer.querySelector('.v43-ad-test'))return;
 const box=document.createElement('section');box.className='v43-ad-test';
 box.innerHTML='<strong>보상형 광고 · 1회 10엽전</strong><p>실제 광고 SDK는 Android 앱에서 연결 예정입니다. 아래는 광고 시청 없이 웹 검수용으로 지급하는 시험 보상입니다.</p><button type="button">검수용 10엽전 받기</button><small></small>';
 const b=box.querySelector('button'),small=box.querySelector('small');
 const update=()=>{b.disabled=testCount>=3;small.textContent='이번 페이지 시험 지급 '+testCount+'/3회'};
 b.onclick=()=>{if(testCount<3&&wallet.transact(10,()=>{})){testCount++;update()}};update();drawer.append(box);
}
if(drawer){new MutationObserver(adPanel).observe(drawer,{childList:true,subtree:false});adPanel()}
window.RhythmV43={begin,abortStart,started,earningAllowed,complete,coinMultiplier,judgeMultiplier,healthAfter,protectCombo,equipment,setAdAdapter,rewardAds,status:()=>active?{...active,equipped:active.equipped.slice()}:null};
})();