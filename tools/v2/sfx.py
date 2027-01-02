from snd import *
N=lambda s:int(SR*s); nz=lambda n:rng.randn(n); ex=lambda n,k:np.exp(-T(n)*k)
def sw(n,f0,f1,k): f=f1+(f0-f1)*np.exp(-T(n)*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
def layer(*L): # (소리, 시작, 크기)
    n=max(len(y)+N(t) for y,t,g in L); o=np.zeros(n)
    for y,t,g in L: o[N(t):N(t)+len(y)]+=y*g
    return o
def room(y,sec=1.2,wet=.25,dark=3000):
    h=hall(sec,dark)[:,0]; y=np.concatenate([y,np.zeros(N(sec*.8))]); return y+fftconvolve(y,h)[:len(y)]*wet
def norm(y,p=.9,drive=1.): y=np.tanh(y/np.abs(y).max()*drive); return y/np.abs(y).max()*p
def fin(y,f=.03): n=min(len(y),N(f)); y=y.copy(); y[-n:]*=np.linspace(1,0,n); return y
def crack(n,dens,lo,hi): # 나무 쪼개지는 소리
    o=np.zeros(n)
    for _ in range(dens): 
        i=int(n*rng.rand()**2.2*.8); m=N(.012+.05*rng.rand()); y=sos(nz(m),'band',[lo*(.7+.6*rng.rand()),hi*(.6+.5*rng.rand())],1)*ex(m,70+90*rng.rand()); y=y[:n-i]; o[i:i+len(y)]+=y*(.4+.6*rng.rand())
    return o
def water(d,lo=300,hi=3200,a=.05): n=N(d); y=sos(nz(n),'band',[lo,hi],1)*env(n,a,d-a-.01); m=1+.5*sos(nz(n),'low',14,1)/.02*.02; return y*m
def cannon(i):
    n=N(1.9); b=sw(n,150-i*12,34,16)*ex(n,3.6)*1.1; blast=sos(nz(n),'low',1900+i*300,1)*ex(n,11)*2.6; cr=sos(nz(n),'high',2600,1)*ex(n,75)*.8; roll=sos(nz(n),'low',210,2)*ex(n,2.3)*5*np.clip(T(n)*9,0,1); return norm(room(b+blast+cr+roll,2.4,.32,1400),.95,2.2)
def gun(i): n=N(.5); return norm(room(sos(nz(n),'high',900,1)*ex(n,60)*1.2+sos(nz(n),'low',1500,1)*ex(n,26)*2+sw(n,420,90,45)*ex(n,30)*.6,.9,.3,3600),.8,1.6)
def hit(i): n=N(.9); return norm(room(layer((sw(n,120,44,20)*ex(n,10),0,1),(sos(nz(n),'low',900,1)*ex(n,20),0,2.2),(crack(n,26,700,5200),.01,1.6)),.8,.18),.9,1.7)
def splash(i): return norm(fin(layer((water(.25,200,1600,.01),0,1),(water(1.1,700,5200,.16),.04,.9),(sw(N(.25),240,80,12)*ex(N(.25),12),0,.5)),.2),.7)
def blade(i): n=N(.42); f=2350+i*380; return norm(room(sum(a*np.sin(2*np.pi*f*p*T(n))*ex(n,10+5*p) for p,a in((1,.5),(1.37,.4),(1.83,.4),(2.6,.3)))+sos(nz(n),'high',3600,1)*ex(n,55),.7,.2,5200),.5)
def whoosh(d=.3,lo=500,hi=3000): n=N(d); t=T(n)/d; y=sos(nz(n),'band',[lo,hi],1)*np.sin(np.pi*t)**2; return y
def wood(f,k=60): n=N(.16); return np.sin(2*np.pi*f*T(n))*ex(n,k)+.5*np.sin(2*np.pi*f*2.63*T(n))*ex(n,k*1.5)+sos(nz(n),'band',[1200,5000],1)*ex(n,190)*.5
def gloss(ms,st,dur=1.4,v=1): return layer(*[(string(m,dur,bright=.6),i*st,v) for i,m in enumerate(ms)])
def creak(d): n=N(d); f=95+55*np.sin(2*np.pi*.9*T(n))+20*rng.rand(); ph=np.cumsum(f)/SR%1; y=(ph<.12)*1.; return sos(y-.12,'band',[380,1500],2)*np.sin(np.pi*T(n)/d)
def steps(k,gap,v=1): return layer(*[(sos(nz(N(.09)),'low',700,1)*ex(N(.09),50)+sos(nz(N(.09)),'high',2500,1)*ex(N(.09),80)*.15,i*gap+rng.rand()*.02,v*(.7+.3*rng.rand())) for i in range(k)])
S={}
S['cursor']=norm(wood(1250,95),.22); S['select']=norm(layer((wood(880,70),0,1),(wood(1320,70),.055,.8)),.4); S['cancel']=norm(layer((wood(660,60),0,1),(wood(470,55),.06,.9)),.36)
S['move']=norm(fin(layer(*[(water(.34,350,2600,.09),i*.24,.9) for i in range(3)],*[(wood(190,40),i*.24+.02,.5) for i in range(3)]),.2),.34); S['march']=norm(steps(7,.105),.4)
for i in range(3): S['cannon%d'%i]=cannon(i); S['gun%d'%i]=gun(i); S['hit%d'%i]=hit(i); S['blade%d'%i]=blade(i)
for i in range(2): S['splash%d'%i]=splash(i)
S['rocket']=norm(layer((whoosh(.55,900,6000),0,1),(sos(nz(N(.4)),'low',1300,1)*ex(N(.4),14),0,1.1)),.5,1.3)
S['bow']=norm(layer(*[(string(50+i%3*4,.3,bright=.9,decay=.97),i*.045,.7) for i in range(7)],*[(whoosh(.3,1200,5200),i*.05,.3) for i in range(6)]),.5)
S['arrow']=norm(layer(*[(whoosh(.28,1500+i*150,6000),i*.035,.6) for i in range(7)]),.4); S['thud']=norm(layer(*[(wood(260+i*23,46),i*.045+rng.rand()*.02,.7) for i in range(8)]),.6)
S['rush']=norm(fin(water(1.0,160,2200,.55),.25)+np.pad(steps(1,.1)*0,(0,0))[:1].sum()*0,.6); S['charge']=norm(layer((steps(14,.055),0,1),(sos(nz(N(.8)),'band',[500,1300],2)*np.sin(np.pi*T(N(.8))/.8)*.25,0,1)),.6)
n=N(1.6); S['ram']=norm(room(layer((sw(n,130,30,11)*ex(n,4.5),0,1.4),(sos(nz(n),'low',1100,1)*ex(n,13),0,3),(crack(n,70,500,5200),.01,2),(water(1.2,500,4200,.12),.12,.7)),1.5,.25),.95,2.)
S['miss']=norm(whoosh(.3,700,3600),.3); S['crit']=norm(room(layer((jing(1)[:N(2.2)]*np.linspace(1,0,N(2.2)),0,1.6),(kkw(1,9),0,2.4),(buk(1,60,1),0,1)),1.8,.3),.75,1.4)
n=N(1.5); S['fire']=norm(fin(layer((sos(nz(n),'band',[200,1500],1)*np.sin(np.pi*T(n)/1.5)**.7,0,1),(crack(n,60,1800,7500),0,.9),(whoosh(.5,200,1400),0,1.2)),.3),.6)
S['heal']=norm(room(gloss([62,65,69,72,74],.07),1.6,.3),.42); S['buff']=norm(room(layer(*[(buk(.5+i*.06,66),i*.085,.7) for i in range(7)],(taepyeongso(74,.5),.55,1.2),(taepyeongso(81,.7),.95,1.2)),1.8,.3),.6)
S['levelup']=norm(room(layer((gloss([62,65,67,69,72,74,77,81],.055),0,1),(kkw(.8,10),.45,1),(buk(.8,70,1),.45,.7)),1.7,.3),.6)
n=N(2.4); S['sink']=norm(fin(layer((creak(1.5),.05,1.6),(crack(n,34,400,3600),0,1.3),(water(2.1,140,1300,.7),.2,.9),(sos(nz(n),'low',260,2)*np.sin(np.pi*T(n)/2.4),0,3)),.4),.65,1.2)
S['phase']=norm(room(layer((buk(1,58,1),0,1),(buk(.8,58),.17,.9),(tak(1),.17,.5),(buk(1.1,54,1),.34,1.2)),1.6,.25),.62); S['enemy']=norm(room(layer((buk(1,46,1),0,1.1),(buk(1,46,1),.26,1),(jing(.7)[:N(2)]*np.linspace(1,0,N(2)),.0,1)),1.8,.3),.62)
S['treasure']=norm(room(gloss([74,77,81,84,86],.06),1.6,.35),.5); S['page']=norm(fin(layer((whoosh(.17,1800,7000),0,1),(whoosh(.12,2500,9000),.11,.6)),.05),.16); S['card']=norm(room(layer((whoosh(.6,400,3200),0,.5),(buk(.7,60,1),.25,1),(string(50,2.5,bright=.5),.25,1.),(string(57,2.5,bright=.5),.33,.8)),1.9,.35),.5)
S['seal']=norm(layer((wood(150,30),0,1),(sos(nz(N(.2)),'low',500,1)*ex(N(.2),28),0,2)),.6); S['medal']=norm(room(layer((kkw(1,7),0,1),(gloss([69,74,77,81,86],.05),.04,1)),1.8,.35),.5)
out=[]; tot=0
for k,y in S.items():
    p='/tmp/_x.wav'; w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(fin(y,.01),-1,1)*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-b:a','72k','/tmp/_x.mp3'],check=True); b=open('/tmp/_x.mp3','rb').read(); tot+=len(b); out.append('%s:"%s"'%(k,base64.b64encode(b).decode()))
open(OUT+'sfx.js','w').write('window.SFXPACK={'+',\n'.join(out)+'};\n'); print(len(S),'개',tot//1024,'KB',{k:round(len(y)/SR,2) for k,y in S.items()})
# 둘레 소리: 끝과 처음이 이어지는 반복
def loopfix(y,f=2.): k=N(f); a=y[:-k].copy(); r=np.linspace(0,1,k)[:,None]; a[:k]=a[:k]*np.sqrt(r)+y[-k:]*np.sqrt(1-r); return a
def st(fn): return np.stack([fn(),fn()],1)
def sea(d,cliff=1): 
    n=N(d); t=T(n); o=np.zeros((n,2))
    for k in range(int(d/2.6)):
        L=3.6+rng.rand()*2.6; m=N(L); tt=T(m)/L; e=np.sin(np.pi*tt**.7)**2; y=sos(nz(m),'band',[260,1500+1500*rng.rand()],1)*e+sos(nz(m),'high',2400,1)*np.clip(e-.45,0,1)*.55; i=int(rng.rand()*(n-m)); p=rng.rand(); o[i:i+m,0]+=y*(1-p*.7); o[i:i+m,1]+=y*(.3+p*.7)
    return o*cliff+st(lambda:sos(nz(n),'low',240,2)*1.6)
def gull(o,k):
    for _ in range(k):
        t0=rng.rand()*(len(o)/SR-4); p=rng.rand()
        for j in range(rng.randint(2,5)): m=N(.28); f=1500+700*np.sin(np.pi*T(m)/.28)-200*rng.rand(); y=additive(f,[1,.5,.25],m)*np.sin(np.pi*T(m)/.28)*.10; i=N(t0+j*.36); o[i:i+m,0]+=y*(1-p); o[i:i+m,1]+=y*p
    return o
def amb(name,y,v): y=loopfix(y); save(name,y/np.percentile(np.abs(y),99.9)*v,'72k')
y=gull(sea(30),5); amb('a_sea',y,.7); n=N(28)
y=sea(28)*.8; 
for _ in range(5): m=N(1.6); i=int(rng.rand()*(n-m)); q=creak(1.6)*.5; y[i:i+m]+=q[:,None]*[.6,.4]
amb('a_night',y,.6)
y=st(lambda:sos(nz(n),'band',[180,900],1)*(1+.7*np.interp(T(n),np.arange(0,29,1.7),rng.rand(18)))); amb('a_wind',y,.5)
y=st(lambda:sos(nz(n),'low',500,1)*.6)+np.stack([crack(n,420,1500,7000)]*2,1)*1.2; i=0
for k in range(60): m=N(.05); j=int(rng.rand()*(n-m)); y[j:j+m]+=(sos(nz(m),'band',[900,6000],1)*ex(m,90)*(1+2*rng.rand()))[:,None]*[rng.rand(),rng.rand()]
amb('a_fire',y,.5)
y=st(lambda:sos(nz(n),'high',1800,1)*.5+sos(nz(n),'low',300,1)*.5); amb('a_rain',y,.45)
y=sea(28)*.25+st(lambda:sos(nz(n),'band',[300,800],1)*.5*(1+.6*np.interp(T(n),np.arange(0,29,2.1),rng.rand(14)))); amb('a_field',y,.45)
