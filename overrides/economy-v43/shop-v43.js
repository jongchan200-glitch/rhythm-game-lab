/* V43: functional unified shop, inventory, consumable reservation, persistent earned chests. */
(()=>{
'use strict';
const $=id=>document.getElementById(id), home=$('rhHome'), overlay=$('overlay');
if(!home||!overlay||!window.RhythmCoinV18)return;
const KEY='rhythm_lab_inventory_v33';
const items=[
 ['coin2','엽전 2배',8,'한 곡 동안 PERFECT로 획득한 엽전 2배.'],
 ['coin3','엽전 3배',15,'한 곡 동안 PERFECT로 획득한 엽전 3배.'],
 ['coin4','엽전 4배',25,'한 곡 동안 PERFECT로 획득한 엽전 4배.'],
 ['drink30','에너지 드링크',6,'에너지가 70% 이하가 되면 자동으로 30% 회복.'],
 ['drink50','파워 드링크',10,'에너지가 50% 이하가 되면 자동으로 50% 회복.'],
 ['drink100','활력 드링크',18,'에너지가 25% 이하가 되면 자동으로 100% 회복.'],
 ['continue','이어하기',20,'에너지가 0이 되면 한 번 자동으로 50% 회복하고 계속 연주.'],
 ['guard','실수 방어',12,'BAD/MISS로 인한 에너지 감소를 처음 3번 방어.'],
 ['combo','콤보 보호',12,'GOOD/BAD/MISS로 콤보가 끊길 때 처음 3번 유지.'],
 ['judge2','판정선 2배',15,'한 곡 동안 PERFECT 판정선과 허용시간 2배.'],
 ['judge3','판정선 3배',25,'한 곡 동안 PERFECT 판정선과 허용시간 3배.'],
 ['expand','슬롯 확장',500,'장착칸을 한 개 영구 개방. 최대 4칸.'],
 ['skin-note','노트 스킨',200,'노트와 연주 필드의 색상 효과 변경. 영구 소유.'],
 ['skin-key','건반 스킨',200,'하단 터치판의 색상 변경. 영구 소유.'],
 ['skin-bg','배경 스킨',300,'연주 배경의 색상과 광원 변경. 영구 소유.'],
 ['skin-theme','테마 스킨',400,'게임 전체 테마 색상 변경. 영구 소유.'],
 ['skin-hit','노트 이펙트',200,'정상 타격 때 청록빛 섬광. 영구 소유.'],
 ['skin-judge','판정 이펙트',200,'판정 때 황금빛 판정 연출. 영구 소유.']
].map(([id,name,price,desc])=>({id,name,price,desc,skin:id.startsWith('skin-'),expand:id==='expand'}));
const group=id=>id.startsWith('coin')?'coin':id.startsWith('drink')?'drink':id.startsWith('judge')?'judge':id;
const countInt=x=>Math.max(0,Math.floor(Number(x)||0));
const byId=Object.fromEntries(items.map(x=>[x.id,x]));
function load(){
 let r;try{r=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
 const capacity=Math.min(4,Math.max(2,countInt(r?.capacity)||2)),owned={},skins={};
 for(const x of items){if(x.expand)continue;const n=countInt(r?.owned?.[x.id])+(x.id==='coin4'?2*countInt(r?.owned?.coin8):0);if(n)owned[x.id]=x.skin?1:Math.min(n,9999);if(x.skin&&n&&r?.skins?.[x.id])skins[x.id]=true;}
 const slots=Array(capacity).fill(null),used=new Set();
 for(let i=0;i<capacity;i++){let id=r?.slots?.[i];if(id==='coin8')id='coin4';const x=byId[id];if(!x||x.skin||x.expand||!owned[id]||used.has(group(id)))continue;slots[i]=id;used.add(group(id));}
 return {capacity,owned,slots,skins,chests:Math.min(999999,countInt(r?.chests)),lastRewardRun:String(r?.lastRewardRun||'')};
}
let state=load(), tab='game', mode='shop', selection=-1;
const clone=()=>JSON.parse(JSON.stringify(state));
const save=next=>{localStorage.setItem(KEY,JSON.stringify(next));state=next;applySkins();refreshChest()};
const art=id=>'assets/items-v33/'+id+(['expand','judge2','judge3','coin3'].includes(id)?'.svg':'.webp');
function icon(id){const i=document.createElement('img');i.src=art(id);i.alt='';i.draggable=false;return i}
function button(cls,label){const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);return b}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function owned(id){return state.owned[id]||0}
function available(id,slot){return owned(id)-state.slots.filter((v,i)=>v===id&&i!==slot).length}
function price(x){return x.expand?(state.capacity===2?500:1000):x.price}
const shell=el('section','v33-shop');shell.hidden=true;shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');shell.setAttribute('aria-label','상점');
const header=el('header','v33-header'),close=button('v33-back','닫기');close.textContent='‹';
const title=el('h2','','상점'),wallet=el('div','v33-wallet');wallet.innerHTML='<img src="assets/korean-v32/coin.svg" alt=""><b data-rh-coin-total>0</b>';header.append(close,title,wallet);
const tabs=el('div','v33-tabs'),tGame=button('','게임 아이템'),tSkin=button('','스킨');tGame.textContent='게임 아이템';tSkin.textContent='스킨';tabs.append(tGame,tSkin);
const sale=el('div','v33-sale'),saleGrid=el('div','v33-grid'),saleLabel=el('h3','','판매 중인 아이템');sale.append(saleLabel,saleGrid);
const bag=el('section','v33-bag'),bagLabel=el('h3','','내 아이템 보관함'),bagGrid=el('div','v33-grid v33-bag-grid');bag.append(bagLabel,bagGrid);
const detail=el('div','v33-detail');detail.hidden=true;
const dialog=el('section','v33-dialog');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
detail.append(dialog);shell.append(header,tabs,sale,bag,detail);home.append(shell);
function syncWallet(){wallet.querySelector('b').textContent=window.RhythmCoinV18.balance().toLocaleString('ko-KR')}
function tile(x,qty,handler){
 const b=button('v33-item',x.name+(qty===undefined?'':' '+qty+'개'));b.dataset.item=x.id;b.append(icon(x.id));
 if(qty!==undefined)b.append(el('span','v33-quantity','×'+qty));
 b.addEventListener('click',handler);return b
}
function refreshSlots(){
 for(const rack of home.querySelectorAll('.v33-rack')){
  rack.replaceChildren();
  for(let i=0;i<state.capacity;i++){
   const id=state.slots[i],b=button('v33-slot',id?byId[id].name+' 장착됨':'아이템 선택');
   b.dataset.slot=String(i);if(id)b.append(icon(id));
   b.addEventListener('click',()=>openInventory(i));rack.append(b)
  }
 }
}
const chestTriggers=[];
for(const page of home.querySelectorAll('.rh-home-page')){
 const rack=el('div','v33-rack');page.querySelector('.rh-play-line')?.before(rack);
 const trigger=button('v43-chest-trigger','보물상자');trigger.innerHTML='<img src="assets/items-v33/chest-closed.svg" alt=""><b>0</b>';trigger.onclick=openChestPanel;rack.after(trigger);chestTriggers.push(trigger);
}
function refresh(){
 syncWallet();refreshSlots();refreshChest();
 saleGrid.replaceChildren();bagGrid.replaceChildren();tabs.hidden=true;bag.hidden=true;
 if(mode==='shop'){
  saleLabel.hidden=true;
  for(const x of items){if(x.expand&&state.capacity>=4)continue;saleGrid.append(tile(x,undefined,()=>showDetail(x,'buy')))}
  for(let i=0;i<3;i++){const blank=el('div','v43-empty-slot');blank.setAttribute('aria-hidden','true');saleGrid.append(blank)}
 }else{
  saleLabel.hidden=false;
  for(const x of items.filter(x=>!x.skin&&!x.expand&&available(x.id,selection)>0)){
   saleGrid.append(tile(x,available(x.id,selection),()=>{const next=clone();next.slots=next.slots.map((v,i)=>i!==selection&&v&&group(v)===group(x.id)?null:v);next.slots[selection]=x.id;try{save(next);closeShop()}catch(e){alert('저장할 수 없습니다.')}}))
  }
  if(!saleGrid.children.length)saleGrid.append(el('p','v33-empty','장착 가능한 아이템이 없습니다.'));
  if(state.slots[selection]){const b=button('v33-unset','장착 해제');b.textContent='해제';b.onclick=()=>{const next=clone();next.slots[selection]=null;try{save(next);closeShop()}catch(e){alert('저장할 수 없습니다.')}};saleGrid.append(b)}
 }
}
function showDetail(x,kind){
 dialog.replaceChildren();const cancel=button('v33-x','닫기');cancel.textContent='×';cancel.onclick=()=>detail.hidden=true;
 const preview=icon(x.id);preview.className='v33-preview';
 dialog.append(cancel,preview,el('h3','',x.name),el('p','v33-desc',x.desc));
 if(x.expand)dialog.append(el('p','v33-desc',state.capacity+' → '+Math.min(4,state.capacity+1)+'칸'));
 else dialog.append(el('p','v33-desc',x.skin?'영구 소유 · 보유 '+owned(x.id)+'개':'보유 '+owned(x.id)+'개 · 한 곡 시작 시 1개 소모'));
 const cost=price(x),buy=button('v33-buy','구매하기 '+cost+'엽전'),feedback=el('div','v33-feedback');feedback.setAttribute('role','status');
 const isSkinOwned=x.skin&&owned(x.id)>0;
 buy.textContent=isSkinOwned?(state.skins[x.id]?'스킨 해제':'스킨 적용'):'구매하기 · '+cost+' 엽전';
 buy.onclick=()=>{
  if(isSkinOwned){const next=clone();next.skins[x.id]=!next.skins[x.id];try{save(next);detail.hidden=true;refresh()}catch{feedback.textContent='저장 실패'}return}
  buy.disabled=true;if(window.RhythmCoinV18.balance()<cost){feedback.textContent='엽전이 부족합니다.';buy.disabled=false;return}
  const next=clone();
  if(x.expand){if(next.capacity>=4)return;next.capacity++;next.slots.push(null)}
  else{if((next.owned[x.id]||0)>=9999){feedback.textContent='최대 보유량입니다.';buy.disabled=false;return}next.owned[x.id]=(next.owned[x.id]||0)+1;if(x.skin)next.skins[x.id]=true}
  const ok=window.RhythmCoinV18.purchase(cost,()=>save(next));
  if(!ok){feedback.textContent='구매 실패 · 엽전은 차감되지 않았습니다.';buy.disabled=false;return}
  detail.hidden=true;refresh();
 };
 const no=button('v43-cancel','취소');no.textContent='취소';no.onclick=()=>detail.hidden=true;
 dialog.append(buy,no,feedback);detail.hidden=false;cancel.focus();
}
function openShop(){
 mode='shop';selection=-1;tab='game';shell.dataset.mode=mode;shell.setAttribute('aria-label','상점');title.textContent='상점';saleLabel.textContent='판매 중인 아이템';
 tabs.hidden=true;bag.hidden=true;detail.hidden=true;
 window.RhythmAlbumPreviewV22?.stop?.();shell.hidden=false;refresh();close.focus();
}
function openInventory(i){
 mode='inventory';selection=i;tab='game';shell.dataset.mode=mode;shell.setAttribute('aria-label','아이템 보관함');title.textContent='아이템 보관함';saleLabel.textContent='내 아이템';
 tabs.hidden=true;bag.hidden=true;detail.hidden=true;
 window.RhythmAlbumPreviewV22?.stop?.();shell.hidden=false;refresh();close.focus();
}
function closeShop(){detail.hidden=true;shell.hidden=true;refreshSlots()}
close.onclick=closeShop;tGame.onclick=()=>{tab='game';refresh()};tSkin.onclick=()=>{tab='skin';refresh()};
detail.addEventListener('click',e=>{if(e.target===detail)detail.hidden=true});
shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!detail.hidden)detail.hidden=true;else closeShop()}});
home.addEventListener('click',e=>{if(e.target.closest('[data-rh-panel="shop"]')){e.preventDefault();e.stopImmediatePropagation();openShop()}},true);
new MutationObserver(()=>{if(overlay.hidden)closeShop()}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
const chestPanel=el('section','v43-chest-panel');chestPanel.hidden=true;chestPanel.setAttribute('role','dialog');chestPanel.setAttribute('aria-label','보물상자');
chestPanel.innerHTML='<header><h2>보물상자</h2><button type="button" aria-label="나가기">×</button></header><p class="v43-chest-count"></p><button class="v43-chest-open" type="button" aria-label="상자 열기"><img src="assets/items-v33/chest-closed.svg" alt="닫힌 보물상자"></button><div class="v43-chest-reward" role="status"></div><p class="v43-chest-hint">상자를 눌러 하나씩 개봉하세요.</p>';
home.append(chestPanel);
const chestOpen=chestPanel.querySelector('.v43-chest-open'),chestImage=chestOpen.querySelector('img'),chestReward=chestPanel.querySelector('.v43-chest-reward');
let chestTimer=null,opening=false;
function applySkins(){for(const id of ['skin-note','skin-key','skin-bg','skin-theme','skin-hit','skin-judge'])document.documentElement.toggleAttribute('data-v43-'+id,!!state.skins[id]);}
function refreshChest(){
 for(const b of chestTriggers){b.querySelector('b').textContent=String(state.chests);b.setAttribute('aria-label','보물상자 '+state.chests+'개')}
 chestPanel.querySelector('.v43-chest-count').textContent='보유 '+state.chests+'개';
 chestOpen.disabled=opening||state.chests===0;
}
function resetChestVisual(){if(chestTimer!==null)clearTimeout(chestTimer);chestTimer=null;opening=false;chestImage.src='assets/items-v33/chest-closed.svg';chestReward.textContent='';chestPanel.classList.remove('v43-jackpot');refreshChest()}
function openChestPanel(){resetChestVisual();chestPanel.hidden=false;window.RhythmAlbumPreviewV22?.stop?.()}
chestPanel.querySelector('header button').onclick=()=>{chestPanel.hidden=true;resetChestVisual()};
function randomInt(n){const buf=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(buf)}while(buf[0]>=limit);return buf[0]%n}
const common=['coin2','drink30','drink50','guard','combo'],rare=['coin3','coin4','drink100','continue','judge2','judge3'];
function rollReward(){
 const r=randomInt(100);
 if(r<50)return {coins:1};if(r<75)return {coins:3};if(r<90)return {coins:5};if(r<95)return {coins:10};if(r<96)return {coins:50,rare:true};
 const pool=r<99?common:rare;return {item:pool[randomInt(pool.length)],rare:r>=99};
}
function openReward(){
 if(!state.chests)return null;
 const next=clone(),reward=rollReward();next.chests--;
 if(reward.item){if((next.owned[reward.item]||0)>=9999)return null;next.owned[reward.item]=(next.owned[reward.item]||0)+1}
 if(!window.RhythmCoinV18.transact(reward.coins||0,()=>save(next)))return null;
 return {...reward,label:reward.item?byId[reward.item].name+' 1개':reward.coins+'엽전'};
}
chestOpen.onclick=()=>{
 if(opening||!state.chests)return;
 const reward=openReward();if(!reward){chestReward.textContent='저장하지 못했습니다. 상자는 차감되지 않았습니다.';return}
 opening=true;chestOpen.disabled=true;chestImage.src='assets/items-v33/chest-open.svg';chestReward.textContent=reward.label+' 획득!';
 chestPanel.classList.toggle('v43-jackpot',!!reward.rare);
 if(reward.rare)navigator.vibrate?.([50,40,80]);
 chestTimer=setTimeout(()=>{chestTimer=null;opening=false;chestImage.src='assets/items-v33/chest-closed.svg';refreshChest()},650);
};
function prepareRun(cost){
 const next=clone(),equipped=[],priorSlots=next.slots.slice();
 for(const id of priorSlots){if(!id||!next.owned[id])continue;equipped.push(id);next.owned[id]--;if(!next.owned[id]){delete next.owned[id];next.slots=next.slots.map(v=>v===id?null:v)}}
 if(!window.RhythmCoinV18.purchase(cost,()=>save(next)))return null;
 refreshSlots();return {cost,equipped,priorSlots};
}
function refundRun(run){
 const next=clone();for(const id of run.equipped)next.owned[id]=(next.owned[id]||0)+1;
 for(let i=0;i<next.slots.length;i++)if(!next.slots[i]&&run.priorSlots[i]&&next.owned[run.priorSlots[i]])next.slots[i]=run.priorSlots[i];
 const ok=window.RhythmCoinV18.transact(run.cost,()=>save(next));if(ok)refreshSlots();return ok;
}
function awardChest(runId){
 if(!runId||state.lastRewardRun===runId||state.chests>=999999)return false;
 const next=clone();next.chests++;next.lastRewardRun=runId;try{save(next);return true}catch{return false}
}
applySkins();refreshChest();refreshSlots();
window.RhythmShopV33={version:43,snapshot:()=>clone(),prepareRun,refundRun,awardChest,openReward,openChestPanel,skinActive:id=>!!state.skins[id]};
// V33.1: mirror the actual engine combo synchronously; no second scoring system.
const counter=$('combo'),field=$('field');
if(counter&&field){
 const display=el('div','v33-combo');display.setAttribute('aria-hidden','true');display.hidden=true;
 const num=el('strong','','0'),word=el('span','','COMBO');display.append(num,word);field.append(display);
 let previous=-1,animation=null;
 function update(){
  const n=typeof combo==='number'?combo:Number(counter.textContent.replace(/[^0-9]/g,''))||0;
  if(!overlay.hidden||!playing||n<20){
   if(!display.hidden){display.hidden=true;field.classList.remove('v33-combo-on');animation?.cancel()}
   previous=n;return;
  }
  if(n===previous&&!display.hidden)return;
  const milestone=n%10===0||previous<20;
  previous=n;display.hidden=false;field.classList.add('v33-combo-on');
  num.textContent=String(n);
  const tier=Math.min(5,Math.floor(n/10));
  display.dataset.tier=String(tier);display.dataset.milestone=milestone?'1':'0';
  display.style.setProperty('--v33-combo-size',({2:72,3:88,4:104,5:120})[tier]+'px');
  animation?.cancel();
  if(display.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const peak=milestone?1.24+Math.min(5,tier)*.045:1.12;
   animation=display.animate([
    {transform:'translate(-50%, 0) scale('+(milestone?.78:1.04)+')',opacity:milestone?.55:.92},
    {transform:'translate(-50%, '+(milestone?-18:-6)+'px) scale('+peak+')',opacity:1,offset:.30},
    {transform:'translate(-50%, 0) scale(1)',opacity:.94}
   ],{duration:milestone?490:170,easing:'cubic-bezier(.17,.82,.24,1)',fill:'forwards'});
  }
 }
 const priorHud=updateHud;
 updateHud=function(...args){const result=priorHud.apply(this,args);update();return result};
 new MutationObserver(update).observe(counter,{childList:true,subtree:true,characterData:true});
 new MutationObserver(update).observe(overlay,{attributes:true,attributeFilter:['hidden']});
 update();
}
})();
