# 소리 만들기: 국악기 소리(가야금·거문고·대금·해금·태평소·북·장구·꽹과리·징)와 효과음을 수식으로 만들어 mp3 로 냄. 이 게임을 위해 새로 지은 가락.
import numpy as np, subprocess, os, sys, base64, wave
from scipy.signal import lfilter, butter, sosfilt, fftconvolve, resample_poly
SR=44100; rng=np.random.RandomState(7)
TMP='/tmp/_s%d.wav'%os.getpid()
OUT='/root/work/g/game/assets/snd/'; os.makedirs(OUT,exist_ok=True)
def sos(x,kind,f,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x)
def env(n,a,r,curve=1.): # 올라가고 내려가기
    e=np.ones(n); A=min(n,int(a*SR)); R=min(n,int(r*SR)); e[:A]=np.linspace(0,1,A)**curve; e[-R:]*=np.linspace(1,0,R)**1.5 if R else 1; return e
T=lambda n:np.arange(n)/SR
hz=lambda m:440*2**((m-69)/12)
_ks={}
def string(m,dur,bright=.5,decay=.996,pos=.18,vib=0,bend=0,seed=0):
    key=(m,round(bright,2),decay,pos)
    if key not in _ks:
        f=hz(m); N=int(SR/f-.5); n=int(SR*4.2); ex=rng.randn(N); ex=sos(ex,'low',min(.9*SR/2,800+bright*9000),1); p=max(1,int(N*pos)); ex=ex-np.roll(ex,p); ex/=np.abs(ex).max()
        x=np.zeros(n); x[:N]=ex; a=np.zeros(N+2); a[0]=1; a[N]=-decay*.5; a[N+1]=-decay*.5; y=lfilter([1],a,x); y=y-sos(y,'low',55,1); body=sos(y,'band',[180,420],1)*.5+sos(y,'band',[700,1100],1)*.25; y=y+body; _ks[key]=(y/np.abs(y).max(),(SR/(N+.5))/f)
    y,r=_ks[key]; n=int(SR*min(dur,4.0)); t=T(n); w=1+bend*np.exp(-t*9)*.0578+vib*.0578*np.sin(2*np.pi*5.3*t)*np.clip((t-.22)*3,0,1); idx=np.cumsum(w/r); idx=idx[idx<len(y)-2]; o=np.interp(idx,np.arange(len(y)),y); return o*env(len(o),.001,min(.25,dur*.4))
def additive(f,amps,n): # f: 음높이 곡선
    ph=2*np.pi*np.cumsum(f)/SR; return sum(a*np.sin(ph*(k+1)) for k,a in enumerate(amps) if a)
def pitch(m,n,vib,rate=5.2,dly=.25,scoop=-.9,tail=0):
    t=T(n); L=n/SR; v=vib*np.sin(2*np.pi*rate*t+rng.rand()*.5)*np.clip((t-dly)/.35,0,1); s=scoop*np.exp(-t*22); e=tail*np.clip((t-(L-.16))/.16,0,1)**2; return hz(m+v+s+e)
def daegeum(m,dur,v=1,tail=0):
    n=int(SR*(dur+.10)); f=pitch(m,n,.32,5.0,.22,-1.1,tail); y=additive(f,[1,.42,.30,.10,.07,.03],n); br=sos(rng.randn(n),'band',[hz(m)*.9,min(9000,hz(m)*4)],1)*.16; buzz=np.tanh(y*2.6)*sos(rng.randn(n),'low',60,1)*1.0; y=y+br*(1+2.5*np.exp(-T(n)*14))+sos(buzz,'high',1800,1)*.5; return y*env(n,.06,.12)*(.86+.14*np.sin(2*np.pi*5*T(n)))*v*.33
def haegeum(m,dur,v=1,tail=0):
    n=int(SR*(dur+.12)); f=pitch(m,n,.38,5.6,.18,-1.3,tail); ph=np.cumsum(f)/SR%1; y=2*ph-1+.0; y=y-np.roll(y,1)*.2; y=sos(y,'low',4200,2); y=sos(y,'band',[500,900],1)*1.3+sos(y,'band',[1300,2300],1)*.9+y*.25; y+=sos(rng.randn(n),'band',[1500,5000],1)*.03; return y*env(n,.09,.14)*v*.42
def taepyeongso(m,dur,v=1,tail=0):
    n=int(SR*(dur+.07)); f=pitch(m,n,.45,5.8,.14,-1.5,tail); ph=np.cumsum(f)/SR%1; y=np.where(ph<.28,1.,-.39); y=sos(y,'low',7500,2); y=sos(y,'band',[1100,1900],1)*1.2+sos(y,'band',[2600,3900],1)*.8+y*.18; return y*env(n,.025,.07)*v*.30
def strings(ms,dur,v=1,a=.35,bright=1800,trem=0):
    n=int(SR*(dur+.5)); o=np.zeros((n,2)); t=T(n)
    for m in ms:
        for k in range(5):
            f=hz(m+(rng.rand()-.5)*.16)*(1+.0022*np.sin(2*np.pi*(4.6+rng.rand())*t+rng.rand()*6)); ph=(np.cumsum(f)/SR+rng.rand())%1; s=2*ph-1; p=(k-2)*.22; o[:,0]+=s*(.5-p); o[:,1]+=s*(.5+p)
    o=np.stack([sos(o[:,c],'low',bright,2) for c in (0,1)],1); e=env(n,a,.5,1.3)[:,None]
    if trem: e=e*(.55+.45*np.abs(np.sin(np.pi*trem*t)))[:,None]
    return o*e*v*.045/np.sqrt(len(ms))
def horns(m,dur,v=1):
    n=int(SR*(dur+.2)); f=pitch(m,n,.1,4.8,.4,-.5); t=T(n); y=sum(additive(f*(1+d),[1,.8,.62,.42,.28,.18,.1],n) for d in(-.0016,.0019)); b=np.clip(t/.16,0,1); y=sos(y,'low',900,1)*(1-b*.5)+y*b*.45; return y*env(n,.07,.2)*v*.12
def buk(v=1,f0=66,big=0):
    n=int(SR*(1.5 if big else .8)); t=T(n); f=f0*(1+1.3*np.exp(-t*38)); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*(3.6 if big else 6.5)); y+=.5*np.sin(2*np.pi*np.cumsum(f*1.59)/SR)*np.exp(-t*13); y+=sos(rng.randn(n),'low',1500,1)*np.exp(-t*60)*.9; return np.tanh(y*1.5)*v*.62
def tak(v=1):
    n=int(SR*.14); t=T(n); y=sos(rng.randn(n),'band',[1500,5200],1)*np.exp(-t*55)+np.sin(2*np.pi*640*t)*np.exp(-t*60)*.6; return y*v*.5
def rim(v=1):
    n=int(SR*.1); t=T(n); return (np.sin(2*np.pi*1180*t)+.6*np.sin(2*np.pi*1930*t))*np.exp(-t*75)*v*.28+sos(rng.randn(n),'high',3000,1)*np.exp(-t*160)*v*.25
def metal(f,parts,dec,dur,v=1,nz=0):
    n=int(SR*dur); t=T(n); y=sum(a*np.sin(2*np.pi*f*p*t*(1+.0006*np.sin(7*t))+rng.rand()*6)*np.exp(-t*dec*(.5+.5*p)) for p,a in parts); 
    if nz: y+=sos(rng.randn(n),'high',3500,1)*np.exp(-t*40)*nz
    return y*v
def jing(v=1): 
    y=metal(118,[(1,1),(1.48,.5),(2.02,.6),(2.71,.35),(3.4,.25),(4.3,.18),(5.8,.1)],.62,5,v*.26); n=len(y); return y*np.clip(T(n)/.03,0,1)*(1+.18*np.sin(2*np.pi*3.1*T(n)))
def kkw(v=1,d=14): return metal(960,[(1,1),(1.52,.6),(2.3,.5),(3.1,.5),(4.6,.35),(6.1,.25)],d,.5,v*.14,.6)
_ir={}
def hall(sec=2.4,dark=4200):
    if (sec,dark) in _ir: return _ir[(sec,dark)]
    n=int(SR*sec); t=T(n); h=rng.randn(n,2)*np.exp(-t*6.0/sec)[:,None]; h=np.stack([sos(sos(h[:,c],'low',dark,1),'high',160,1) for c in(0,1)],1); h[:int(.018*SR)]=0; h/=np.sqrt((h**2).sum(0)); _ir[(sec,dark)]=h; return h
class Mix:
    def __init__(s,sec): s.n=int(SR*sec); s.d=np.zeros((s.n+SR*6,2)); s.w=np.zeros_like(s.d)
    def add(s,y,t,g=1,pan=0,wet=.3):
        i=int(t*SR); 
        if y.ndim==1: a=(pan+1)*np.pi/4; y=np.stack([y*np.cos(a),y*np.sin(a)],1)*1.2
        y=y[:max(0,len(s.d)-i)]*g; s.d[i:i+len(y)]+=y; s.w[i:i+len(y)]+=y*wet
    def out(s,sec=2.4,dark=4200,loop=True,peak=.9,drive=1.25):
        h=hall(sec,dark); w=np.stack([fftconvolve(s.w[:,c],h[:,c])[:len(s.d)] for c in(0,1)],1); y=s.d+w
        if loop: y[:len(y)-s.n]+=y[s.n:]; y=y[:s.n]   # 끝 울림을 처음에 이어 붙여 끊김 없이 돎
        y=np.stack([sos(y[:,c],'high',32,1) for c in(0,1)],1); y=y/np.percentile(np.abs(y),99.7)*.62*drive; y=np.tanh(y); return y/np.abs(y).max()*peak
def save(name,y,br='112k'):
    y=np.clip(y,-1,1); y=y if y.ndim==2 else np.stack([y,y],1); w=wave.open(TMP,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',TMP,'-b:a',br,OUT+name+'.mp3'],check=True); print(name,round(len(y)/SR,1),'초',os.path.getsize(OUT+name+'.mp3')//1024,'KB','rms',round(float(np.sqrt((y**2).mean())),3))
PEN=[0,3,5,7,10]
deg=lambda d,base=62: base+12*(d//5)+PEN[d%5]          # 레 계면조
def line(mx,txt,t0,u,inst,g=1,pan=0,wet=.35,tr=0,base=62):
    """ '5:3 7:2 -:1' = 음계 자리:길이(칸). ~ 는 다음 음으로 미끄러짐 """
    t=t0
    for k in txt.replace('|',' ').split():
        d,l=k.split(':'); tl=0
        if l.endswith('~'): l=l[:-1]; tl=-1.2
        l=float(l)
        if d!='-': mx.add(inst(deg(int(d),base)+tr,l*u*.97,1,tl),t,g*(.92+.12*rng.rand()),pan,wet)
        t+=l*u
    return t
def pl(mx,m,t,g,dur=2.2,pan=0,wet=.3,**k): mx.add(string(m,dur,**k),t,g*(.85+.25*rng.rand()),pan,wet)
