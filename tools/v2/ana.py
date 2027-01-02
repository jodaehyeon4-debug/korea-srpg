from snd import *
# 악기 음정 확인: 내야 할 음(레4=62 등)과 실제 으뜸 진동수의 차이(센트)
def f0(y,m):
    y=y[int(.35*SR):int(.35*SR)+32768]; Y=np.abs(np.fft.rfft(y*np.hanning(len(y)),262144)); f=np.fft.rfftfreq(262144,1/SR); s=(f>hz(m)*.94)&(f<hz(m)*1.06); return 1200*np.log2(f[s][Y[s].argmax()]/hz(m))
for nm,fn in dict(string=lambda m:string(m,2.5),daegeum=lambda m:daegeum(m,1.5),haegeum=lambda m:haegeum(m,1.5),taep=lambda m:taepyeongso(m,1.5),horn=lambda m:horns(m,1.5)).items(): print(nm,[round(f0(fn(m),m)) for m in(50,57,62,69,74,79)], 'rms',round(float(np.sqrt((fn(69)[:SR]**2).mean())),3))
import glob
from PIL import Image
ims=[]
for n in ['battle','boss','title','story','sad','tense','land','ending']:
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',OUT+n+'.mp3','-f','s16le','-ac','1','-'],capture_output=True).stdout; y=np.frombuffer(r,'<i2')/32768
    b=[np.sqrt((sos(y,'band',[a,c],2)**2).mean()) for a,c in((30,120),(120,400),(400,1200),(1200,4000),(4000,12000))]; seg=[round(float(np.sqrt((y[i:i+SR*5]**2).mean())),2) for i in range(0,len(y)-SR*5,SR*8)]; print(n,'저→고',np.round(np.array(b)/sum(b),2),'크기',seg,'이음',round(float(abs(y[0]-y[-1])),3))
