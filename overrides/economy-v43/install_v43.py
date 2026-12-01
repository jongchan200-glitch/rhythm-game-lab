"""V43: apply economy after all V42 regression tests; fail on missing anchors."""
from pathlib import Path
import re,shutil,hashlib
s=Path('_site'); o=Path('overrides/economy-v43')
protected={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for f in ['audio','charts'] for p in (s/'assets'/f).rglob('*') if p.is_file()}
def rep(a,old,new):
    assert a.count(old)==1,(old[:120],a.count(old))
    return a.replace(old,new,1)
p=s/'scripts/coin-v18.js';a=p.read_text('utf8')
a,n=re.subn(r'const count=current\.id==.*?;', 'const count=Math.floor(notes.length/20);',a,count=1);assert n==1
a=rep(a,'function credit(){','function credit(value=1){')
a=rep(a,'amount++;try{localStorage.setItem(KEY,String(amount))}catch(_){/* private browsing: session only */}', 'if(!transact(value,()=>{}))return;')
a=rep(a,"plus.textContent='+1';","plus.textContent='+'+value;")
a=rep(a,"node.textContent='+1';","node.textContent='+'+value;")
a=rep(a,'function emitCoin(lane){','function emitCoin(lane,value){')
a=rep(a,'el.remove();credit()','el.remove();credit(value)')
a=rep(a,"&&!auto&&grade(delta)[0]==='PERFECT'","&&!auto&&window.RhythmV43?.earningAllowed?.()===true&&grade(delta)[0]==='PERFECT'")
a=rep(a,'emitCoin(n.lane)','emitCoin(n.lane,window.RhythmV43.coinMultiplier())')
start=a.index('function purchase(cost,commit){');end=a.index('  sync();',start)
a=a[:start]+'''function transact(delta,commit){
    if(!Number.isSafeInteger(delta)||typeof commit!=='function')return false;
    const old=balance(),next=old+delta;if(next<0||!Number.isSafeInteger(next))return false;
    try{localStorage.setItem(KEY,String(next));commit();amount=next;sync();return true}
    catch(e){try{localStorage.setItem(KEY,String(old))}catch(_){}amount=old;sync();return false}
  }
  function purchase(cost,commit){return Number.isSafeInteger(cost)&&cost>0&&transact(-cost,commit)}
  window.RhythmCoinV18={balance:()=>amount,selected:()=>notes.filter(n=>n.coin).length,purchase,transact};
'''+a[end:]
p.write_text(a,'utf8')
p=s/'scripts/main.js';a=p.read_text('utf8')
a=rep(a,'initGame();if(audio.playbackRate!==1)window.RhythmV40.markPractice();overlay.hidden=true;',"""if(!window.RhythmV43.begin()){playing=false;paused=false;audio?.pause();overlay.hidden=false;document.getElementById('ovDesc').textContent='엽전이 부족합니다. 보물상자 또는 엽전 메뉴를 확인하세요.';return}
initGame();if(audio.playbackRate!==1)window.RhythmV40.markPractice();overlay.hidden=true;""")
a=rep(a,'if(serial!==v41StartSerial||!playing)return;if(!autoplay&&!attemptCounted)', 'if(serial!==v41StartSerial||!playing)return;window.RhythmV43.started();if(!autoplay&&!attemptCounted)')
a=rep(a,"if(paused&&e?.name==='AbortError')return;playing=false;overlay.hidden=false;", "if(paused&&e?.name==='AbortError')return;window.RhythmV43.abortStart();playing=false;overlay.hidden=false;")
p.write_text(a,'utf8')
p=s/'scripts/easy-v7-addon.js';a=p.read_text('utf8')
a=rep(a,'health=Math.max(0,Math.min(100,health+delta));','health=window.RhythmV43.healthAfter(health,delta,label);')
a=rep(a,"bads++;combo=0;score+=window.RhythmV40.gain('BAD',0);","bads++;combo=window.RhythmV43.protectCombo(combo);score+=window.RhythmV40.gain('BAD',0);")
a=rep(a,'    origSuccess(n,delta,auto);','    const priorCombo=combo;origSuccess(n,delta,auto);if(!auto&&priorCombo>0&&combo===0){combo=window.RhythmV43.protectCombo(priorCombo);updateHud()}')
a=rep(a,'origMiss(n);changeHealth(getRules().miss,','const priorCombo=combo;origMiss(n);if(priorCombo>0&&combo===0){combo=window.RhythmV43.protectCombo(priorCombo);updateHud()}changeHealth(getRules().miss,')
p.write_text(a,'utf8')
p=s/'scripts/score-v40.js';a=p.read_text('utf8')
a=rep(a,' if(!eligible())return;',' if(!eligible())return;window.RhythmV43?.complete?.();')
a=rep(a,'equipment:window.RhythmJudgementV39?.multiplier?.()||1,','equipment:window.RhythmJudgementV39?.multiplier?.()||1,equipmentItems:window.RhythmV43?.equipment?.()||[],')
a=rep(a,'configure,read,write,reset,markPractice,validChart','configure,read,write,reset,markPractice,isPractice:()=>practice,validChart')
p.write_text(a,'utf8')
p=s/'scripts/mobile-v41.js';a=p.read_text('utf8')
a=rep(a,'if(!autoplay&&!attemptCounted){const r=rec();','window.RhythmV43?.started?.();if(!autoplay&&!attemptCounted){const r=rec();')
p.write_text(a,'utf8')
shutil.copy2(o/'shop-v43.js',s/'scripts/shop-v33.js')
for f in ['economy-v43.js','economy-v43.css']:shutil.copy2(o/f,s/'scripts'/f)
for f in ['coin3.svg','chest-closed.svg','chest-open.svg']:shutil.copy2(o/f,s/'assets/items-v33'/f)
p=s/'index.html';a=p.read_text('utf8')
for f in ['main','easy-v7-addon','coin-v18','shop-v33','score-v40','mobile-v41']:
    a,n=re.subn(r'(scripts/'+f+r'\.js)(?:\?v\d+[a-z]?)?',r'\1?v43',a);assert n==1,(f,n)
a=rep(a,'</head>','<link rel="stylesheet" href="scripts/economy-v43.css?v43"/></head>')
a=rep(a,'</body>','<script defer src="scripts/economy-v43.js?v43"></script></body>')
p.write_text(a,'utf8')
assert protected=={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for f in ['audio','charts'] for p in (s/'assets'/f).rglob('*') if p.is_file()}
print('V43_READY existing music/charts preserved, actual wallet, consumables and chests connected')
