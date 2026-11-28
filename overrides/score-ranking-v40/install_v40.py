"""V40: restore pre-V39 audio, add only required lead-in, common score & ranking."""
from pathlib import Path
import json,re,shutil,hashlib,subprocess,math
s=Path('_site');o=Path('overrides/score-ranking-v40');pre=Path('/tmp/v40-pre-assets')
# Restore original assets before V39's unconditional 2.8 seconds.
for folder in ['audio','charts']:
    shutil.copytree(pre/folder,s/'assets'/folder,dirs_exist_ok=True)
shutil.copy2(pre/'manifest.json',s/'assets/manifest.json')
p=s/'assets/manifest.json';m=json.loads(p.read_text('utf8'))
tracks=[t for t in m['tracks'] if t.get('status')=='ready']
assert tracks
charts={};pad={}
for t in tracks:
    old=t['chart'];a=json.loads((s/old).read_text('utf8'));ns=a['notes'] if isinstance(a,dict) else a
    assert ns and all('t' in n for n in ns)
    charts[old]=a
    # Use the original musical introduction where possible. Only pad insufficient lead-ins.
    first=min(float(n['t']) for n in ns)
    pad[t['audio']]=max(pad.get(t['audio'],0),round(max(0,3.35-first),4))
meta=[];audioout={};chartout={}
for t in tracks:
    old=t['audio'];amount=pad[old]
    if old not in audioout:
        src=s/old;out=src.with_name(src.stem+'-v40'+src.suffix)
        if amount:
            subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-i',str(src),'-af',f'adelay={round(amount*1000)}:all=1','-c:a','libmp3lame','-q:a','2',str(out)],check=True)
        else:shutil.copy2(src,out)
        audioout[old]=str(out.relative_to(s))
    t['audio']=audioout[old]
    old=t['chart'];key=(old,amount)
    if key not in chartout:
        a=json.loads(json.dumps(charts[old]));ns=a['notes'] if isinstance(a,dict) else a
        for n in ns:
            n['t']=round(float(n['t'])+amount,4)
            if n.get('startT') is not None:n['startT']=round(float(n['startT'])+amount,4)
        if isinstance(a,dict) and isinstance(a.get('duration'),(int,float)):a['duration']=round(a['duration']+amount,4)
        src=s/old;out=src.with_name(src.stem+'-v40-'+str(round(amount*10000))+src.suffix)
        out.write_text(json.dumps(a,ensure_ascii=False,separators=(',',':')),'utf8');chartout[key]=(str(out.relative_to(s)),ns,hashlib.sha256(out.read_bytes()).hexdigest()[:16])
    t['chart'],ns,version=chartout[key]
    t['duration']=round(float(t['duration'])+amount,4)
    t['preRoll']=round(float(t.get('preRoll') or 0)+amount,4)
    first=min(float(n['t']) for n in ns)
    assert first>=3.3499,(t['id'],first)
    sig='|'.join(sorted(':'.join([str(math.floor(float(n['t'])*10000+.5)),str(int(n['lane'])),n.get('kind') or 'tap']) for n in ns))
    meta.append(dict(id=t['id'],title=t['title'],difficulty=t['difficulty'],chartVersion=version,signature=sig,first=first,notes=len(ns),pad=amount))
    print('V40_LEAD',t['id'],first,amount)
m['version']=str(m.get('version',''))+'-v40'
p.write_text(json.dumps(m,ensure_ascii=False,indent=2),'utf8')
# Exact anchors fail the build rather than silently dropping a feature.
def rep(src,old,new):
    assert src.count(old)==1,(old[:140],src.count(old))
    return src.replace(old,new,1)
p=s/'scripts/main.js';a=p.read_text('utf8')
a=rep(a,"function selectedStorage(){try{return JSON.parse(localStorage.getItem('moonlight_demo_records_v1')||'{}')}catch(_){return {}}}","function selectedStorage(){return window.RhythmV40.read()}")
a=rep(a,"function saveStorage(o){try{localStorage.setItem('moonlight_demo_records_v1',JSON.stringify(o))}catch(_){}}","function saveStorage(o){window.RhythmV40.write(o)}")
a=rep(a,'score+=judgementPool/notes.length*ratio;score+=comboPool/comboDenom*comboWeight(combo);','score+=window.RhythmV40.gain(label,combo);')
a,n=re.subn(r'function prepareScoring\(\)\{[^}]*\}',r'function prepareScoring(){window.RhythmV40.reset()}',a,count=1);assert n==1
a=rep(a,'Math.min(current.base,Math.round(score))+(allPerfect?3000:0)','window.RhythmV40.total(score,allPerfect)')
a=rep(a,'if(!autoplay){const r=rec();writeRec({best:', 'if(window.RhythmV40.eligible()){window.RhythmV40.capture(total,allPerfect);const r=rec();writeRec({best:')
a=rep(a,' / 기본 만점 ${current.base.toLocaleString(\'ko-KR\')}','')
# The common countdown ends 0.35s before the first actual note. Existing intro is used.
a=rep(a,"if(t<PRE_ROLL-.2){ct.textContent=Math.ceil((PRE_ROLL-t)/.8);ct.classList.add('on')}else if(t<PRE_ROLL+.25){ct.textContent='GO!';ct.classList.add('on')}else ct.classList.remove('on')","const go=Math.max(3,notes[0].t-.35),left=go-(audio.currentTime||0);if(left>0&&left<=3.02){ct.textContent=Math.min(3,Math.ceil(left));ct.classList.add('on')}else if(left<=0&&left>-.55){ct.textContent='GO!';ct.classList.add('on')}else ct.classList.remove('on')")
a=rep(a,"if(playing)audio.playbackRate=Number($('rateSelect').value)||1","if(playing){audio.playbackRate=Number($('rateSelect').value)||1;if(audio.playbackRate!==1)window.RhythmV40.markPractice()}")
# Initial non-1x playback also disqualifies even if the rate is later reset.
a=rep(a,"initGame();overlay.hidden=true;","initGame();if(audio.playbackRate!==1)window.RhythmV40.markPractice();overlay.hidden=true;")
p.write_text(a,'utf8')
p=s/'scripts/easy-v7-addon.js';a=p.read_text('utf8')
a=rep(a,"bads++;combo=0;","bads++;combo=0;score+=window.RhythmV40.gain('BAD',0);")
a=rep(a,"seekPractice=!autoplay;","seekPractice=!autoplay;if(seekPractice)window.RhythmV40.markPractice();")
p.write_text(a,'utf8')
# V39 celebration shares the actual uncapped score and excludes practice/incomplete.
p=s/'scripts/v39.js';a=p.read_text('utf8')
a=rep(a,"const records=()=>{try{return JSON.parse(localStorage.getItem('moonlight_demo_records_v1')||'{}')}catch{return {}}};","const records=()=>window.RhythmV40.read();")
a=rep(a,'if(!playing||autoplay||!current||!baseline||baseline.id!==current.id)','if(!playing||!window.RhythmV40.eligible()||!current||!baseline||baseline.id!==current.id)')
a=rep(a,'Math.min(current.base,Math.round(score))+(master?3000:0)','window.RhythmV40.total(score,master)')
p.write_text(a,'utf8')
# All home panels must read the same versioned record store.
for name in ['home-v14.js','tonight-home-v16.js']:
    p=s/'scripts'/name;a=p.read_text('utf8')
    a,n=re.subn(r"JSON\.parse\(localStorage\.getItem\('moonlight_demo_records_v1'\)\|\|'\{\}'\)",'window.RhythmV40.read()',a);assert n>=1,(name,n)
    p.write_text(a,'utf8')
for name in ['score-v40.js','ranking-v40.js','v40.css']:
    shutil.copy2(o/name,s/'scripts'/name)
p=s/'scripts/score-v40.js';p.write_text(p.read_text('utf8')+'\nwindow.RhythmV40.configure('+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+');\n','utf8')
p=s/'index.html';h=p.read_text('utf8')
# Engine must load before main.js; deferred scripts run in document order.
h,n=re.subn(r'(<script[^>]*src="scripts/main\.js(?:\?v\d+)?"[^>]*>)',r'<script defer src="scripts/score-v40.js?v40"></script>\1',h,count=1);assert n==1
h=re.sub(r'(scripts/(?:main|easy-v7-addon|v39|home-v14|tonight-home-v16)\.js)(?:\?v\d+)?',r'\1?v40',h)
h=h.replace('</head>','<link rel="stylesheet" href="scripts/v40.css?v40"/></head>',1)
h=h.replace('</body>','<script defer src="scripts/ranking-v40.js?v40"></script></body>',1)
p.write_text(h,'utf8')
print('V40_READY',len(meta),'tracks',[(t['id'],t['notes']) for t in meta])
