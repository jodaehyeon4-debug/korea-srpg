# 부대 그림 한 장 → 여섯 장면(노 젓기, 깃발 나부낌, 돛 일렁임). 결과: assets/units/<이름>_a.png (가로로 6칸, 사방 여백 P)
import numpy as np, math
from PIL import Image, ImageDraw
U='/root/work/g/game/assets/units/'; P=6; N=6
def arith(a,d): return [(x0+d[0]*i,y0+d[1]*i) for i,(x0,y0) in enumerate([a]) for _ in [0]]
S={
 'panok':dict(oars=[((18,76),(8,84)),((25,79),(15,88)),((31,83),(21,92)),((38,86),(28,96)),((45,90),(35,99)),((52,93),(42,102)),((59,96),(49,105))],line=(18,76,.545),flags=[(18,18,27,28,28),(2,26,11,35,12),(36,0,49,5,50)],sail=[(42,6,60,50),(66,18,84,61)]),
 'turtle':dict(oars=[((22,53),(13,60)),((28,56),(20,63)),((35,60),(26,67)),((41,63),(32,71)),((48,67),(39,74)),((55,71),(47,77))],line=(22,53,.55),flags=[(10,7,17,15,18),(23,0,30,8,31)],cut=[(103,34,108,44)]),
 'scout':dict(oars=[((16,47),(7,55)),((26,52),(17,60)),((36,57),(27,65))],line=None,flags=[(0,2,15,8,16)]),
 'jp_big':dict(oars=[((13,68),(3,76)),((19,71),(9,80)),((26,75),(16,84)),((32,79),(22,88)),((39,82),(29,91)),((46,86),(36,95)),((53,90),(43,98)),((60,93),(50,101))],line=(13,68,.545),flags=[(2,14,8,30,9),(25,4,30,19,31),(91,31,95,47,96)]),
 'jp_mid':dict(oars=[((11+5.75*i,50+2.95*i),(3+5.75*i,57+2.95*i)) for i in range(9)],line=(11,50,.53),flags=[(1,8,5,23,6),(17,1,22,15,23)]),
 'jp_small':dict(oars=[((12,39),(1,46)),((20,44),(9,52))],line=(12,39.5,.6),flags=[(7,1,12,15,13)]),
 'j_foot':dict(flags=[(23,8,54,66,56)],amp=2.2), 'n_foot':dict(flags=[(39,5,63,59,66)],amp=2.2), 'n_gun':dict(flags=[(36,5,57,60,60)],amp=2.2), 'n_horse':dict(flags=[(50,8,72,60,74)],amp=2.2), 'jp_land':dict(flags=[(52,0,58,16,59)]),
 'j_monk':{}, 'j_bow':{}, 'j_cart':{}, 'j_pao':{},
}
def make(k,c):
    im=Image.open(U+k+'.png').convert('RGBA'); w,h=im.size; a=np.zeros((h+2*P,w+2*P,4),'uint8'); a[P:P+h,P:P+w]=np.asarray(im)
    for x0,y0,x1,y1 in c.get('cut',[]): a[y0+P:y1+P,x0+P:x1+P]=0
    if c.get('line'):
        lx,ly,m=c['line']; yy,xx=np.mgrid[0:h+2*P,0:w+2*P]; xmax=c['oars'][-1][0][0]+2; rgb=a.astype(int)
        below=(yy-P)>(ly+(xx-P-lx)*m+1.2); left=((xx-P)<=lx)&((yy-P)>ly-1)&(np.hypot(xx-P-lx,yy-P-ly)>1)
        lum=rgb[...,:3].sum(2); oar=(below&((xx-P)<xmax))|(left&(lum>230)&((xx-P)<lx)); a[oar]=0
    out=Image.new('RGBA',((w+2*P)*N,h+2*P))
    for f in range(N):
        ph=2*math.pi*f/N; b=a.copy()
        for x0,y0,x1,y1,an in c.get('flags',[]):
            src=a[y0+P:y1+P,x0+P:x1+P].copy(); b[y0+P:y1+P,x0+P:x1+P]=0; W=max(1,abs(an-(x0 if an>x0 else x1))); A=c.get('amp',1.3)
            for i in range(x1-x0):
                far=abs(an-(x0+i))/W; dy=int(round(A*far*math.sin(ph+(1-far)*3.2))); col=src[:,i]; 
                if (1-far)<.02 : dy=0
                sh=1+.14*far*math.cos(ph+(1-far)*3.2); cc=col.copy(); cc[:,:3]=np.clip(col[:,:3]*sh,0,255)
                for j in range(y1-y0):
                    y=y0+j+P+dy
                    if col[j,3]>0 and 0<=y<b.shape[0]: b[y,x0+i+P]=cc[j]
        for x0,y0,x1,y1 in c.get('sail',[]):
            r=b[y0+P:y1+P,x0+P:x1+P].astype(float); xx=np.arange(x1-x0)[None,:]; yy=np.arange(y1-y0)[:,None]
            lum=r[...,:3].sum(2)>330; sh=1+.11*np.sin(ph+xx*.28+yy*.05); r[...,:3]=np.where(lum[...,None],np.clip(r[...,:3]*sh[...,None],0,255),r[...,:3]); b[y0+P:y1+P,x0+P:x1+P]=r.astype('uint8')
        fr=Image.fromarray(b); under=Image.new('RGBA',fr.size); d=ImageDraw.Draw(under)
        for i,(r,t) in enumerate(c.get('oars',[])):
            p=ph+i*.22; L=math.hypot(t[0]-r[0],t[1]-r[1]); an=math.atan2(t[1]-r[1],t[0]-r[0])+.34*math.sin(p); lift=max(0,math.cos(p))*3.2; tx=r[0]+math.cos(an)*L; ty=r[1]+math.sin(an)*L-lift
            R=(r[0]+P,r[1]+P); T=(tx+P,ty+P); mx=(R[0]+(T[0]-R[0])*.62,R[1]+(T[1]-R[1])*.62)
            d.line([R,T],fill=(122,78,42,255),width=1); d.line([mx,T],fill=(74,46,24,255),width=3); d.line([mx,T],fill=(176,122,70,255),width=2)
        under.alpha_composite(fr); out.paste(under,(f*(w+2*P),0))
    out.save(U+k+'_a.png',optimize=True); return out
rows=[make(k,c) for k,c in S.items()]
W=1400; T=Image.new('RGB',(W,sum(min(r.height*2,300)+4 for r in rows[:6])),(40,80,140)); y=0
for r in rows[:6]: q=r.resize((r.width*2,r.height*2),0); T.paste(q,(0,y),q); y+=min(r.height*2,300)+4
T.save('/tmp/s/an.png')
