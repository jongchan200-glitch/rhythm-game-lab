"""V41 after successful V40 QA: UI and lifecycle only, preserve every asset."""
from pathlib import Path
import re,hashlib,shutil
s=Path('_site');o=Path('overrides/mobile-comfort-v41')
before={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in (s/'assets').rglob('*') if p.is_file()}
def rep(a,old,new):
    assert a.count(old)==1,(old[:100],a.count(old))
    return a.replace(old,new,1)
p=s/'scripts/common-v35.js';a=p.read_text('utf8')
# Preserve audio/haptic implementation and existing switch markup; delegate preference and user gesture handling to V41.
a=rep(a,"b.addEventListener('click',toggle);","/* V41 owns the fullscreen switch. */")
a=rep(a,"for(const event of ['fullscreenchange','webkitfullscreenchange','fullscreenerror'])document.addEventListener(event,sync);","/* V41 owns fullscreen events. */")
p.write_text(a,'utf8')
# Expose held tails across a pause without double-scoring the hold head.
p=s/'scripts/hold-v15.js';a=p.read_text('utf8')
a=rep(a,'const holdPointers=new Map(),holdKeys=new Map();','const holdPointers=new Map(),holdKeys=new Map(),resumeTails=new Set();\n  window.RhythmV41Hold={suspend(){for(const v of [...holdPointers.values(),...holdKeys.values()])if(v?.end?.state==="pending")resumeTails.add(v.end)},clear(){resumeTails.clear()}};\n  function resumeTail(lane){if(!playing||paused||autoplay)return null;for(const end of resumeTails){if(end.state!=="pending"||!notes.includes(end)||end.t<tNow()){resumeTails.delete(end);continue}if(end.lane===lane){resumeTails.delete(end);pressed(lane,true);return {lane,end}}}return null}')
a=rep(a,"const n=findHead(lane);\n      if(!n)return;","const n=findHead(lane),resumeData=n?null:resumeTail(lane);\n      if(!n&&!resumeData)return;")
a=rep(a,"const data=startHold(n,lane);\n      if(data)holdPointers.set(e.pointerId,data);","const data=resumeData||startHold(n,lane);\n      if(data)holdPointers.set(e.pointerId,data);")
a=rep(a,"const lane=keymap[e.code],n=findHead(lane);\n    if(!n)return;","const lane=keymap[e.code],n=findHead(lane),resumeData=n?null:resumeTail(lane);\n    if(!n&&!resumeData)return;")
a=rep(a,"const data=startHold(n,lane);\n    if(data)holdKeys.set(e.code,data);","const data=resumeData||startHold(n,lane);\n    if(data)holdKeys.set(e.code,data);")
p.write_text(a,'utf8')
# V31's early input-only reset must not erase holds before V41 can suspend them.
p=s/'scripts/main.js';a=p.read_text('utf8')
# Audio.play() may set paused=false before its promise settles. A lifecycle
# pause aborts that pending promise; this is not a playback failure.
a=rep(a,'async function startGame(){','let v41StartSerial=0;\nasync function startGame(){const serial=++v41StartSerial;')
a=rep(a,"try{await audio.play();if(!autoplay){const r=rec();writeRec({count:r.count+1});attemptCounted=true}}catch(e){playing=false;overlay.hidden=false;","try{await audio.play();if(serial!==v41StartSerial||!playing)return;if(!autoplay&&!attemptCounted){const r=rec();writeRec({count:r.count+1});attemptCounted=true}}catch(e){if(serial!==v41StartSerial||!playing)return;if(paused&&e?.name==='AbortError')return;playing=false;overlay.hidden=false;")

a=rep(a,"window.addEventListener('blur',()=>{if(playing)resetControls()});","window.addEventListener('blur',()=>{if(playing&&!window.RhythmV41)resetControls()});")
a=rep(a,"document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)resetControls()});","document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!window.RhythmV41)resetControls()});")
p.write_text(a,'utf8')
p=s/'scripts/score-v40.js';a=p.read_text('utf8')
# Keep local best records. Flag interruptions in future upload payload; no online ranking yet.
a=rep(a,"source:'local-unverified'","interruptions:window.RhythmV41?.interruptions?.()||0,source:'local-unverified'")
p.write_text(a,'utf8')
for name in ['mobile-v41.js','mobile-v41.css']:
    shutil.copy2(o/name,s/'scripts'/name)
p=s/'index.html';h=p.read_text('utf8')
h=re.sub(r'(scripts/(?:main|common-v35|hold-v15|score-v40)\.js)(?:\?v\d+)?',r'\1?v41c',h)
h=rep(h,'</head>','<link rel="stylesheet" href="scripts/mobile-v41.css?v41c"/></head>')
h=rep(h,'</body>','<script defer src="scripts/mobile-v41.js?v41c"></script></body>')
p.write_text(h,'utf8')
assert before=={str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in (s/'assets').rglob('*') if p.is_file()}
print('V41_UI_LIFECYCLE_ONLY_ALL_V40_ASSETS_UNCHANGED')
