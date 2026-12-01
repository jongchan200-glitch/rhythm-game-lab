import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>localStorage.setItem('rhythm_lab_fullscreen_preference_v41','off'));
 await p.goto('http://127.0.0.1:8782/?v42');
 await p.waitForFunction(()=>window.RhythmV40?.tracks().length===13&&document.querySelectorAll('#catalog .songBtn:not([disabled])').length===13,{},{timeout:30000});
 await p.evaluate(async()=>{await RhythmSongUnlockV38.ready;document.querySelector('#catalog .songBtn[data-song="lazy_morning_v42"]').click()});
 await p.waitForFunction(()=>current?.id==='lazy_morning_v42');
 const chart=await p.evaluate(()=>({n:current.chart.length,valid:RhythmV40.validChart(current),first:current.chart[0].t,hold:current.chart.filter(n=>n.kind==='hold').length,release:current.chart.filter(n=>n.kind==='release').length,flick:current.chart.filter(n=>n.kind==='flick').length,locked:RhythmSongUnlockV38.locked(current.id),difficulty:current.difficulty}));
 assert.deepEqual(chart,{n:251,valid:true,first:3.35,hold:22,release:22,flick:24,locked:false,difficulty:3});
 await p.locator('#rhPlay').click();
 await p.waitForFunction(()=>playing&&!paused&&!audio.paused&&attemptCounted,{},{timeout:20000});
 assert.equal(await p.evaluate(()=>current.id),'lazy_morning_v42');
 assert.equal(await p.evaluate(()=>RhythmCoinV18.selected()),12);
 assert(await p.evaluate(()=>audio.src.includes('lazy_morning_v42.mp3')&&buttons[1].classList.contains('flickAllowed')));
 await p.waitForFunction(()=>document.getElementById('count').classList.contains('on')&&document.getElementById('count').textContent==='3',{},{timeout:10000});
 await p.evaluate(()=>{audio.currentTime=3.02});
 await p.waitForFunction(()=>document.getElementById('count').textContent==='GO!',{},{timeout:5000});
 assert(await p.evaluate(()=>Math.abs(notes[0].t-3.35)<.001));
 assert.equal(errors.length,0,errors.join(';'));
 console.log('V42_QA_PASS 13-track catalog, new free track, exact 3.35 first note, 22 paired holds, 24 flicks, 12 coin opportunities, real playback');
}finally{await b.close()}
