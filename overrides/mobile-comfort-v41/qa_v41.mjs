import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 for(const [width,height] of [[390,844],[360,640]]){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{
    let fs=null;Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>fs});
    Object.defineProperty(document,'fullscreenEnabled',{configurable:true,get:()=>true});
    Element.prototype.requestFullscreen=function(){fs=this;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
    Document.prototype.exitFullscreen=function(){fs=null;document.dispatchEvent(new Event('fullscreenchange'));return Promise.resolve()};
  });
  await p.goto('http://127.0.0.1:8781/?v41');
  await p.waitForFunction(()=>window.RhythmV41&&document.querySelectorAll('#catalog .songBtn:not([disabled])').length===12);
  await p.evaluate(async()=>{await RhythmSongUnlockV38.ready;document.querySelector('#catalog .songBtn[data-song="deathmatch_one_take_v12"]').click()});
  await p.waitForFunction(()=>current?.id==='deathmatch_one_take_v12'&&!RhythmSongUnlockV38.locked(current.id));
  console.log('V41_BEGIN',width,height);
  const toggle=p.locator('#rhEasyPage .v35-fullscreen');
  assert.equal(await toggle.getAttribute('aria-checked'),'true');
  await p.locator('#rhEasyPage .rh-brand').click();assert(await p.evaluate(()=>RhythmV41.active()));
  await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'false');
  assert.equal(await p.evaluate(()=>localStorage.getItem('rhythm_lab_fullscreen_preference_v41')),'off');
  await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'true');
  assert(await p.evaluate(()=>RhythmV41.active()));
  await p.evaluate(()=>document.exitFullscreen());assert(await p.evaluate(()=>!RhythmV41.active()&&RhythmV41.preferred()));
  await p.locator('#rhPlay').click();
  try{await p.waitForFunction(()=>playing&&!paused&&!audio.paused&&attemptCounted,{},{timeout:15000})}
  catch(e){console.log('V41_START_DIAG',JSON.stringify(await p.evaluate(()=>({playing,paused,track:current?.id,locked:RhythmSongUnlockV38.locked(current?.id),audioPaused:audio?.paused,audioError:audio?.error?.message,overlay:document.getElementById('overlay').hidden,focus:document.activeElement?.id,hidden:document.hidden,lifecycle:RhythmV41.state(),fullscreen:RhythmV41.active(),description:document.getElementById('ovDesc')?.textContent}))),errors);throw e}
  // Focus moving between controls must never count as leaving the app.
  await p.evaluate(()=>document.getElementById('pause').dispatchEvent(new FocusEvent('blur',{bubbles:false})));
  assert(await p.evaluate(()=>playing&&!paused&&!audio.paused));
  assert(await p.evaluate(()=>RhythmV41.active()));
  const layout=await p.evaluate(()=>{let k=document.getElementById('keyboard').getBoundingClientRect(),h=document.getElementById('v41Judgements').getBoundingClientRect(),f=document.getElementById('field').getBoundingClientRect();return {key:k.height,bar:h.height,barTop:h.top,keyBottom:k.bottom,barBottom:h.bottom,field:f.height,view:innerHeight}});
  assert(layout.bar>=20&&layout.bar<=32&&layout.barTop>=layout.keyBottom-1&&layout.barBottom<=layout.view+1&&layout.field>100,JSON.stringify(layout));
  assert.deepEqual(await p.evaluate(()=>RhythmV41.counts()),[0,0,0,0,0]);
  // Wait for the actual initial play promise to settle before pausing.
  // Otherwise a fast viewport can abort startGame's in-flight promise.
  assert(await p.evaluate(()=>attemptCounted&&playing&&audio.currentTime<3));
  await p.evaluate(()=>{paused=true;audio.pause();const wanted=['PERFECT','GREAT','GOOD','BAD'],deltas={};for(let i=0;i<=500;i++){const label=grade(i/1000)[0];if(wanted.includes(label)&&!(label in deltas))deltas[label]=i/1000}for(const label of wanted){if(!(label in deltas))throw Error(label);registerSuccess(notes.find(n=>n.state==='pending'&&n.kind==='tap'&&!n.coin),deltas[label],false)}registerMiss(notes.find(n=>n.state==='pending'));paused=false;return audio.play()});
  assert.deepEqual(await p.evaluate(()=>RhythmV41.counts()),[1,1,1,1,1]);
  const postGrades=await p.evaluate(()=>({playing,paused,attemptCounted,health:document.getElementById('v9HealthMeter')?.getAttribute('aria-valuenow'),time:audio.currentTime,description:document.getElementById('ovDesc')?.textContent}));
  assert(postGrades.playing&&!postGrades.paused&&postGrades.attemptCounted,'V41_GRADES_DIAG '+JSON.stringify(postGrades));
  assert.deepEqual(await p.locator('#v41Judgements b').allTextContents(),['1','1','1','1','1']);
  const blur=await p.evaluate(()=>{window.dispatchEvent(new FocusEvent('blur'));return {playing,paused,audioPaused:audio.paused,state:RhythmV41.state()}});
  assert(blur.playing&&blur.paused&&blur.audioPaused,'V41_BLUR_DIAG '+JSON.stringify(blur)+' errors '+errors.join(';'));
  const frozen=await p.evaluate(()=>({time:audio.currentTime,judged,score}));
  await p.waitForTimeout(400);
  const after=await p.evaluate(()=>({time:audio.currentTime,judged,score}));
  assert.deepEqual(after,frozen);
  await p.evaluate(()=>window.dispatchEvent(new FocusEvent('focus')));
  await p.waitForFunction(()=>RhythmV41.state().resuming&&document.querySelector('.v41-resume-count').textContent==='3');
  await p.waitForTimeout(700);
  assert(await p.evaluate(()=>paused&&audio.paused&&judged===5));
  await p.waitForFunction(()=>!paused&&!audio.paused,{},{timeout:5000});
  // Separate deterministic test of the mobile visibility lifecycle.
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
  const hidden=await p.evaluate(()=>({playing,paused,audioPaused:audio.paused,state:RhythmV41.state()}));
  assert(hidden.playing&&hidden.paused&&hidden.audioPaused,'V41_HIDDEN_DIAG '+JSON.stringify(hidden));
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))});
  await p.waitForFunction(()=>RhythmV41.state().resuming);
  await p.waitForFunction(()=>!paused&&!audio.paused,{},{timeout:5000});
  await p.evaluate(()=>{delete document.hidden;history.back()});
  await p.waitForSelector('.v41-back:not([hidden])');
  const back=await p.evaluate(()=>({playing,paused,audioPaused:audio.paused,state:RhythmV41.state()}));
  assert(back.playing&&back.paused&&back.audioPaused,'V41_BACK_DIAG '+JSON.stringify(back));
  await p.locator('.v41-back [data-exit]').click();
  assert(await p.evaluate(()=>!playing&&audio.paused&&RhythmV41.active()));
  // Exercise an actual start interruption while play() is still pending:
  // delay only the promise, then reject AbortError when the window loses focus.
  await p.evaluate(()=>{const a=current.audio,original=a.play.bind(a);let rejectStart;a.play=()=>new Promise((resolve,reject)=>{rejectStart=reject});window.v41AbortStart=()=>{a.play=original;rejectStart(new DOMException('Interrupted during start','AbortError'))}});
  await p.locator('#rhPlay').click();
  await p.waitForFunction(()=>playing&&!attemptCounted);
  await p.evaluate(()=>{window.dispatchEvent(new FocusEvent('blur'));window.v41AbortStart()});
  await p.waitForFunction(()=>playing&&paused&&audio.paused);
  assert(await p.evaluate(()=>playing&&paused&&!attemptCounted));
  await p.evaluate(()=>window.dispatchEvent(new FocusEvent('focus')));
  await p.waitForFunction(()=>playing&&!paused&&!audio.paused&&attemptCounted,{},{timeout:6000});
  assert.equal(errors.length,0,errors.join(';'));
  console.log('V41_VIEWPORT_PASS',width,height,JSON.stringify(layout));
  await p.close();
 }
 console.log('V41_QA_PASS two mobile sizes, live five-grade counts, fullscreen preference, pause freeze, three-second resume, guarded back');
}finally{await b.close()}
