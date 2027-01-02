# 이야기 장면 그림 → 물·나무 가리개 (mask.py 와 같은 형식, 이름은 ev_*)
import numpy as np, base64, io, os, glob, sys
from PIL import Image, ImageDraw
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
G='/root/work/g/game/assets/'
def poly(sz,pts): M=Image.new('L',sz,0); ImageDraw.Draw(M).polygon([(x*sz[0],y*sz[1]) for x,y in pts],fill=255); return np.asarray(M)>0
def clean(w,a=400,h=50):
    w=nd.binary_opening(nd.binary_closing(w,iterations=2),iterations=1); l,n=nd.label(w); s=nd.sum(w,l,range(1,n+1)); w=w&np.isin(l,[i+1 for i,v in enumerate(s) if v>=a]); l,n=nd.label(~w); s=nd.sum(~w,l,range(1,n+1)); return w|np.isin(l,[i+1 for i,v in enumerate(s) if v<h])
def water(k,im):
    a=np.asarray(im).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]; lum=a.mean(2); sm=np.asarray(im).astype(float); va=nd.uniform_filter(lum**2,9)-nd.uniform_filter(lum,9)**2
    blue=(b-r>22)&(b>g*.82); z=im.size
    if k in('court','prison','uiju','flee'): return np.zeros(lum.shape,bool)
    if k=='base_night': return water('base',Image.open(G+'ev/base.png').convert('RGB'))
    if k=='camp_night': return clean(blue&poly(z,[(0,.80),(.1,.80),(.2,.84),(.5,.86),(.8,.85),(.88,.8),(1,.78),(1,1),(0,1)])&(lum<62)&(b>75),300)
    if k=='after':
        isl=(g>r*1.05)&(g>b*1.05); w=~nd.binary_dilation(isl,iterations=5)&(va<150); w&=~((r>95)&(g>70)&(b<80)&(r<200)&(abs(r-g)<60)&(va>60)); return clean(w,900,260)&~poly(z,[(.0,0),(.0,.02),(1,.02),(1,0)])&~poly(z,[(.155,0),(.19,.09),(.27,.16),(.33,.2),(.45,.22),(.57,.26),(.64,.295),(.70,.26),(.71,.2),(.77,.12),(.81,0)])
    if k=='memorial': 
        w=(va<130)&(lum>50)&poly(z,[(.63,0),(1,0),(1,1),(.30,1),(.34,.94),(.44,.86),(.45,.72),(.60,.67),(.76,.60),(.72,.50),(.60,.43),(.55,.32),(.60,.24),(.83,.19),(.80,.10)]); w&=~((np.arange(z[1])[:,None]>z[1]*.66)&(r>135)&(r-b>45)); return clean(w,900,900)
    if k=='noryang_deck': 
        w=(b>=r-34)&(b>g*.92)&(lum>45); w&=~((abs(r-g)<12)&(abs(g-b)<12)&(lum<110)); w&=~poly(z,[(.12,.66),(.66,.18),(.66,.04),(.9,.04),(.95,.17),(.9,.42),(.62,.84),(.36,1),(.12,.78)]); return clean(w,500,700)
    if k=='byeokpa': return clean((b-r>8)&(b>g*1.02)&(lum<80),2600,80)
    if k=='haengju': return clean(blue&poly(z,[(.40,1),(.45,.84),(.75,.72),(1,.55),(1,.85),(.9,1)]),900,90)
    w=clean(blue,500,60)
    if k=='tongje': w&=~poly(z,[(0,0),(.35,0),(.68,.15),(.5,.5),(0,.4)])
    return w
if __name__=='__main__':
    T=[]
    for p in sorted(glob.glob(G+'ev/*.png')):
        k=os.path.basename(p)[:-4]; im=Image.open(p).convert('RGB'); w=water(k,im); a=np.asarray(im).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
        d=(nd.distance_transform_edt(w)-nd.distance_transform_edt(~w)) if w.any() else np.full(w.shape,-60.)
        t=(g>r*1.18)&(g>b*1.1)&(g<125)&~w
        if k=='base_night': A=np.asarray(Image.open(G+'ev/base.png').convert('RGB')).astype(int); t=(A[...,1]>A[...,0]*1.18)&(A[...,1]>A[...,2]*1.1)&(A[...,1]<125)&~w
        if k=='camp_night': t=(g+b<175)&(r<45)&~w&(poly(im.size,[(0,0),(1,0),(1,.34),(.84,.3),(.76,.12),(.3,.12),(.17,.28),(0,.4)]))
        if k=='road': t|=(r>190)&(r-g>18)&(b>150)
        if k in('uiju',): t|=(r>150)&(r-b>90)&(g<130)
        t=nd.gaussian_filter(nd.binary_opening(t).astype(float),2)*~w
        m=np.dstack([np.clip(128+d*2,0,255),t*255,np.zeros_like(t)]).astype('uint8'); bi=io.BytesIO(); im.save(bi,'WEBP',quality=93,method=6); bm=io.BytesIO(); Image.fromarray(m).save(bm,'WEBP',lossless=True,method=6)
        open(G+'maps/ev_'+k+'.js','w').write('(window.MAPGL=window.MAPGL||{}).ev_%s={img:"data:image/webp;base64,%s",mask:"data:image/webp;base64,%s"};\n'%(k,base64.b64encode(bi.getvalue()).decode(),base64.b64encode(bm.getvalue()).decode()))
        v=a.astype(float); v[w]=v[w]*.35+np.array([255,0,255])*.65; v[...,1]+=t*120
        T.append(Image.fromarray(np.clip(v,0,255).astype('uint8')).resize((480,360)))
    S=Image.new('RGB',(1920,1440)); [S.paste(t,((i%4)*480,(i//4)*360)) for i,t in enumerate(T)]; S.save('/tmp/s/evm.jpg')
