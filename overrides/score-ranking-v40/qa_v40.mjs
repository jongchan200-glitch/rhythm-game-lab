import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('moonlight_demo_records_v1',JSON.stringify({legacy:{best:999,count:1}})));
await p.goto('http://127.0.0.1:8780/?v40');
await p.waitForFunction(()=>window.RhythmV40?.tracks().length===12&&document.querySelectorAll('#catalog .songBtn:not([disabled])').length===12);
const results=await p.evaluate(()=>{const r=RhythmV40;return {bounds:[19,20,49,50,79,80,99,100,149,150,199,200].map(r.bonus),grades:Object.keys(r.points).map(k=>r.gain(k,100)),score:r.maxScore(200),tracks:r.tracks().map(x=>[x.id,x.first]),legacy:JSON.parse(localStorage.getItem('moonlight_demo_records_v1')).legacy.best}});
assert.deepEqual(results.bounds,[0,10,10,15,15,20,20,25,25,30,30,40]);assert.deepEqual(results.grades,[125,113,55,2,0]);assert.equal(results.score,26940);assert.equal(results.legacy,999);assert(results.tracks.every(x=>x[1]>=3.3499));
await p.locator('[data-rh-panel="ranking"]:visible').first().click();await p.waitForSelector('.v40-rank-row');
assert.equal(await p.locator('.v40-rank-row').count(),20);assert.equal(await p.locator('.v40-track option').count(),12);assert.match(await p.locator('.v40-me').innerText(),/미집계/);
await p.locator('.v40-next').click();await p.locator('.v40-close').click();
await p.locator('#rhPlay').click();await p.waitForFunction(()=>playing&&!audio.paused,{},{timeout:15000});
assert(await p.evaluate(()=>RhythmV40.gain('PERFECT',20)===110));
await p.evaluate(()=>{paused=true;audio.pause();score=0;combo=19;registerSuccess(notes[0],0,false);});
assert.equal(await p.evaluate(()=>score),110);
assert.equal(await p.evaluate(()=>combo),20);
assert.equal(errors.length,0,errors.join(';'));
console.log('V40_QA_PASS score boundaries, 12 lead-ins, 20-slot ranking, old records preserved, real manual score');
}finally{await b.close()}
