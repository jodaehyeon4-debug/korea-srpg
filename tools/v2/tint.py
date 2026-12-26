# 같은 옷을 입고 서 있던 장수들에게 저마다 다른 옷빛 (초상화의 옷빛을 따름)
from PIL import Image
import numpy as np, colorsys
A='/root/work/g/game/assets/sprites/'
T={'admiral':{'yi_eokgi':(214,.8,1),'won_gyun':(352,.75,.6),'bae_seol':(150,.45,.75)},
 'officer':{'eo_yeongdam':(40,.12,1.25),'jeong_un':(4,.8,.95),'gwon_jun':(222,.5,.55),'yi_eonryang':(18,.65,.75),'song_hurip':(135,.42,.8),'na_daeyong':(36,.6,.95),'yi_unryong':(186,.55,.8),'an_wi':(350,.7,.75),'yi_yeongnam':(30,.35,.7)},
 'samurai':{'wakisaka':(214,.75,.85),'kuki':(30,.1,.7),'kato':(140,.5,.7),'kurushima':(278,.45,.8),'todo':(188,.6,.8),'ukita':(48,.7,.95),'kobayakawa':(165,.5,.75),'kikkawa':(20,.35,.7),'kuroda':(225,.35,.6),'ishida':(24,.8,1),'konishi':(330,.5,.8)},
 'minister':{'jeong_tak':(214,.6,.85)}}
out=[]
for k,v in T.items():
    im=np.asarray(Image.open(A+k+'.png').convert('RGBA')).astype(float); m=im[...,:3]/255; mx=m.max(2);mn=m.min(2);d=mx-mn+1e-9
    hue=np.where(mx==m[...,0],((m[...,1]-m[...,2])/d)%6,np.where(mx==m[...,1],(m[...,2]-m[...,0])/d+2,(m[...,0]-m[...,1])/d+4))*60; sat=d/(mx+1e-9)
    sel=((hue>200)&(hue<235)&(sat>.45)&(mx>.2)) if k=='officer' else (((hue<13)|(hue>340))&(sat>.55)&(mx>.18))
    if k!='officer': sel[:46]=False      # 투구 술은 그대로
    for n,(h,s,val) in v.items():
        o=im.copy()
        for y,x in zip(*np.where(sel)):
            r=colorsys.hsv_to_rgb(h/360,s*min(1,sat[y,x]*1.1),min(1,(mx[y,x])*val*(1.0 if k=='officer' else 1.0))); o[y,x,:3]=np.array(r)*255
        q=Image.fromarray(o.astype('uint8')); q.save(A+n+'.png'); out.append((n,q))
S=Image.new('RGB',(12*180,2*250),(150,130,95))
for i,(n,q) in enumerate(out): q=q.resize((180,240),0); S.paste(q,(i%12*180,i//12*250),q)
S.save('/tmp/s/tint.png'); print([n for n,_ in out])
