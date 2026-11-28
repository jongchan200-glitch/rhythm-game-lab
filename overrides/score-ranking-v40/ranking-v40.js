/* V40 ranking view: no invented online users or ranks. */
(()=>{
'use strict';
const R=window.RhythmV40;
const panel=document.createElement('section');panel.className='v40-rank';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','오늘의 랭킹');
panel.innerHTML='<div class="v40-rank-head"><button type="button" class="v40-close" aria-label="닫기">‹</button><div><small>HANUL · RHYTHM STAGE</small><h2>오늘의 랭킹</h2></div><span class="v40-date"></span></div><div class="v40-rank-track"><button type="button" class="v40-prev" aria-label="이전 곡">‹</button><div><span class="v40-track-mode"></span><select class="v40-track" aria-label="랭킹 곡 선택"></select></div><button type="button" class="v40-next" aria-label="다음 곡">›</button></div><div class="v40-rank-notice">온라인 연결 전 · 랭킹 화면 검수용</div><div class="v40-rank-list"></div><div class="v40-me"></div>';
document.body.append(panel);
const $=s=>panel.querySelector(s),select=$('.v40-track'),list=$('.v40-rank-list'),me=$('.v40-me');
const fmt=n=>Number(n).toLocaleString('ko-KR');
const change=v=>v==='NEW'?'NEW':typeof v==='number'?(v>0?'▲ '+v:v<0?'▼ '+(-v):'—'):'—';
function el(tag,cls,txt){const x=document.createElement(tag);x.className=cls;if(txt!==undefined)x.textContent=txt;return x}
let ticket=0;
async function render(){
 const id=select.value,t=R.tracks().find(x=>x.id===id);if(!t)return;
 const request=++ticket;
 $('.v40-track-mode').textContent=(t.difficulty>=4?'HARD':'일반')+' · '+'★'.repeat(Number(t.difficulty)||1);
 const [snap,personal]=await Promise.all([R.ranking.getSnapshot(id),R.ranking.getPersonal(id)]);if(request!==ticket)return;
 $('.v40-date').textContent=snap.date;
 $('.v40-rank-notice').textContent=snap.mode==='preview'?'온라인 연결 전 · 순위 미집계 / 내 기록만 표시':'하루 한 번 갱신 · 오늘의 확정 순위';
 list.replaceChildren();
 for(let i=1;i<=20;i++){
  const data=snap.rows.find(x=>x.rank===i),row=el('div','v40-rank-row v40-rank-'+i);
  row.append(el('span','v40-pos',String(i).padStart(2,'0')),el('span','v40-nick',data?.nickname||'—'),el('span','v40-score',data?fmt(data.score):'—'),el('span','v40-change',change(data?.change)));list.append(row);
 }
 me.replaceChildren();
 const main=el('div','v40-me-line');main.append(el('span','v40-me-label','MY RANK'),el('strong','v40-my-rank',personal.rank??'미집계'),el('strong','v40-my-score',personal.best?fmt(personal.best):'—'),el('span','v40-change',change(personal.change)));me.append(main);
 me.append(el('div','v40-me-detail','내 최고점 · MAX COMBO '+fmt(personal.maxCombo)));
 if(personal.legacy?.count)me.append(el('small','v40-legacy','이전 점수 규칙 기록 '+fmt(personal.legacy.best||0)+' · 별도 보존'));
}
function show(){
 const tracks=R.tracks();if(!tracks.length)return;
 select.replaceChildren(...tracks.map(t=>{const o=document.createElement('option');o.value=t.id;o.textContent=t.title+(t.difficulty>=4?' · HARD':' · 일반');return o}));
 const hard=document.querySelector('#rhHardPage')?.getAttribute('aria-hidden')==='false';
 const id=(hard?window.RhythmHomeV16?.hardAlbum?.():null)||(typeof current!=='undefined'&&current?.id)||document.querySelector('#catalog .songBtn.selected')?.dataset.song;
 if(tracks.some(t=>t.id===id))select.value=id;
 panel.hidden=false;render();
}
function close(){panel.hidden=true;++ticket}
function move(n){select.selectedIndex=(select.selectedIndex+n+select.options.length)%select.options.length;render()}
$('.v40-close').onclick=close;$('.v40-prev').onclick=()=>move(-1);$('.v40-next').onclick=()=>move(1);select.onchange=render;
document.addEventListener('click',e=>{const b=e.target.closest('[data-rh-panel="records"],[data-rh-panel="ranking"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();show()},true);
function nav(){for(const b of document.querySelectorAll('[data-rh-panel="records"]')){b.dataset.rhPanel='ranking';b.setAttribute('aria-label','랭킹');const s=b.querySelector('span');if(s)s.textContent='랭킹'}}
nav();new MutationObserver(nav).observe(document.body,{childList:true,subtree:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();close()}},true);
})();
