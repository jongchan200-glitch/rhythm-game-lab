/* V40: one score rule, versioned local records, replaceable ranking adapter. */
(()=>{
'use strict';
const RULE='note-combo-v40', KEY='rhythm_lab_records_v40', LEGACY='moonlight_demo_records_v1';
const points=Object.freeze({PERFECT:100,GREAT:88,GOOD:55,BAD:2,MISS:0});
const bonus=k=>k<20?0:k<50?10:k<80?15:k<100?20:k<150?25:k<200?30:40;
const gain=(label,k)=>points[label]+(['PERFECT','GREAT'].includes(label)?bonus(k):0);
const total=(score,master)=>Math.round(score)+(master?3000:0);
const signature=ns=>ns.map(n=>[Math.round(Number(n.t)*10000),Number(n.lane),n.kind||'tap'].join(':')).sort().join('|');
const json=(key,fallback={})=>{try{return JSON.parse(localStorage.getItem(key)||'null')||fallback}catch{return fallback}};
const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
let trackMeta={},practice=false;
const key=id=>id+'@'+(trackMeta[id]?.chartVersion||'unknown')+'@'+RULE;
const raw=()=>json(KEY);
const read=()=>Object.fromEntries(Object.keys(trackMeta).map(id=>[id,raw()[key(id)]||{best:0,maxCombo:0,count:0,master:false}]));
function write(all){const store=raw();for(const [id,value] of Object.entries(all))if(trackMeta[id])store[key(id)]=value;return put(KEY,store)}
function configure(tracks){trackMeta=Object.fromEntries(tracks.map(t=>[t.id,t]))}
function reset(){practice=false}
function markPractice(){practice=true}
function validChart(track){return !!track&&!!trackMeta[track.id]&&signature(track.chart)===trackMeta[track.id].signature}
function eligible(){
 if(typeof current==='undefined'||!current||autoplay||practice||Number(audio?.playbackRate)!==1||judged!==notes.length||!notes.length)return false;
 return validChart(current)&&notes.every(n=>n.state==='done'||n.state==='miss');
}
function capture(finalScore,master){
 if(!eligible())return;
 const all=read(),r=all[current.id]||{},best=Number(r.best)||0;
 const idKey='rhythm_lab_local_user_v40';let userId;
 try{userId=localStorage.getItem(idKey);if(!userId){userId=crypto.randomUUID();localStorage.setItem(idKey,userId)}}catch{return}
 const value={recordId:crypto.randomUUID(),userId,trackId:current.id,chartVersion:trackMeta[current.id].chartVersion,scoreRuleVersion:RULE,score:finalScore,maxCombo,counts:{PERFECT:perfects,GREAT:greats,GOOD:goods,BAD:judged-perfects-greats-goods-misses,MISS:misses},completed:true,master,equipment:window.RhythmJudgementV39?.multiplier?.()||1,createdAt:new Date().toISOString(),source:'local-unverified'};
 // Preserve the full result for the best run; no upload of unverified local results.
 if(!r.bestResult||finalScore>best)r.bestResult=value;
 all[current.id]=r;write(all);
}
const date=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const localAdapter={async getSnapshot(trackId){return {date:date(),trackId,chartVersion:trackMeta[trackId]?.chartVersion,scoreRuleVersion:RULE,mode:'preview',rows:[],previous:null}},async getPersonal(trackId){const r=read()[trackId]||{};return {rank:null,best:r.best||0,maxCombo:r.maxCombo||0,change:null,legacy:json(LEGACY)[trackId]||null}}};
let adapter=localAdapter;
const ranking={getSnapshot:id=>adapter.getSnapshot(id),getPersonal:id=>adapter.getPersonal(id),setAdapter:a=>{if(!a||typeof a.getSnapshot!=='function'||typeof a.getPersonal!=='function')throw Error('Invalid ranking adapter');adapter=a}};
window.RhythmV40={RULE,points,bonus,gain,total,configure,read,write,reset,markPractice,validChart,eligible,capture,ranking,tracks:()=>Object.values(trackMeta),maxScore:n=>Array.from({length:n},(_,i)=>gain('PERFECT',i+1)).reduce((a,b)=>a+b,3000)};
})();
