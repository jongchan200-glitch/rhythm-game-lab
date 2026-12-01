"""V42: one free 3-star Lazy Morning test chart; keep V41c intact."""
from pathlib import Path
import json, hashlib, re, shutil, math, subprocess
from collections import Counter
s=Path('_site'); o=Path('overrides/lazy-morning-v42'); sid='lazy_morning_v42'
p=s/'assets/manifest.json'; m=json.loads(p.read_text('utf8')); old=list(m['tracks'])
assert len([x for x in old if x.get('status')=='ready'])==12 and not any(x['id']==sid for x in old)
protected={str(f):hashlib.sha256(f.read_bytes()).hexdigest() for f in (s/'assets').rglob('*') if f.is_file() and f!=p}
audio=o/(sid+'.mp3'); chart=o/(sid+'.json')
assert hashlib.sha256(audio.read_bytes()).hexdigest()=='9ee8dab4dd725a5c75726472c83607d6156c6a4a6d43f670e80f2931c92720b8'
assert hashlib.sha256(chart.read_bytes()).hexdigest()=='4d5f4e1233f1acf8a22621989d803ad55cdfa68a39881ffb4519efb8eff25b58'
j=json.loads(chart.read_text('utf8')); ns=j['notes']; counts=Counter(n['kind'] for n in ns)
assert counts==dict(tap=183,flick=24,hold=22,release=22) and len(ns)==251 and ns[0]['t']==3.35
assert all(0<=n['lane']<=3 for n in ns)
held=[None,None]; last=[-100.,-100.]
for n in ns:
    hand=n['lane']//2
    assert n['t']-last[hand]>=.22
    if held[hand]:assert n['kind']=='release' and n['lane']==held[hand]['lane']
    if n['kind']=='hold':
        held[hand]=n
        assert .45<=n['duration']<=3.5
    elif n['kind']=='release':
        assert held[hand] and abs(held[hand]['t']-n['startT'])<.001 and abs(held[hand]['t']+held[hand]['duration']-n['t'])<.001
        held[hand]=None
    last[hand]=n['t']
assert held==[None,None] and max(b['t']-a['t'] for a,b in zip(ns,ns[1:]))<.7
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,bit_rate','-of','json',str(audio)],text=True))['format']
duration=float(info['duration']); assert 87<=duration<=87.1 and 255000<=int(info['bit_rate'])<=257000
shutil.copy2(audio,s/'assets/audio'/audio.name);shutil.copy2(chart,s/'assets/charts'/chart.name)
m['tracks'].append(dict(id=sid,title='Lazy Morning',subtitle='원음 · ★★★ 시험곡 · 1분 24초',composer='Charles',difficulty=3,ruleDifficulty=3,bpm=100,base=15000,preRoll=3,duration=duration,audio='assets/audio/'+audio.name,chart='assets/charts/'+chart.name,color='#e9bd86',status='ready',inputActions=8,soundBank='original-mix-quiet-hit',origin='원곡 28.59~112.59초; 256kbps; 22홀드와 22릴리즈; V42 테스트',licenseNote='사용자 제공 음원; 출시 전 상업적 권리 확인'))
m['version']=str(m.get('version',''))+'-v42';p.write_text(json.dumps(m,ensure_ascii=False,indent=2),'utf8')
assert m['tracks'][:-1]==old
sig='|'.join(sorted(':'.join([str(math.floor(float(n['t'])*10000+.5)),str(int(n['lane'])),n.get('kind') or 'tap']) for n in ns))
meta=dict(id=sid,title='Lazy Morning',difficulty=3,chartVersion=hashlib.sha256(chart.read_bytes()).hexdigest()[:16],signature=sig,first=3.35,notes=len(ns),pad=3)
p=s/'scripts/score-v40.js';p.write_text(p.read_text('utf8')+'\nwindow.RhythmV40.configure([...window.RhythmV40.tracks(),'+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+']);\n','utf8')
# Apply the agreed 1-in-20 experiment only to this new chart; old rewards are untouched.
p=s/'scripts/coin-v18.js';a=p.read_text('utf8');needle='const count=current.id==="well_lived_hard_repeat_v21"?20:'
assert a.count(needle)==1
p.write_text(a.replace(needle,'const count=current.id==="lazy_morning_v42"?Math.floor(notes.length/20):current.id==="well_lived_hard_repeat_v21"?20:',1),'utf8')
p=s/'scripts/home-v14.js';a=p.read_text('utf8');needle=' const creditsBySong={'
assert a.count(needle)==1
p.write_text(a.replace(needle,needle+"\n  lazy_morning_v42:{original:'Charles',producer:'한울'},",1),'utf8')
p=s/'index.html';a=p.read_text('utf8')
for file in ('score-v40','coin-v18','home-v14'):
    a,n=re.subn(r'(scripts/'+file+r'\.js)(?:\?v\d+[a-z]?)?',r'\1?v42',a);assert n==1,(file,n)
p.write_text(a,'utf8')
assert all(hashlib.sha256(Path(k).read_bytes()).hexdigest()==v for k,v in protected.items())
print('V42_LAZY_READY',len(ns),dict(counts),'first',ns[0]['t'],'256kbps',duration,'existing 12 assets preserved')
