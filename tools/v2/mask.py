# 지도 그림 → 물·나무 가리개(R 물가까지 거리, G 나무, B 물결 세기) + file:// 에서도 셰이더가 읽도록 글로 담은 js
import numpy as np, base64, io, sys, glob, os
from PIL import Image
from scipy import ndimage as nd
G='/root/work/g/game/assets/maps/'
def mask(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
    w=(b-r>22)&(b>g*0.82)
    foam=(abs(r-b)<45)&(g>150)&(b>140)&(b>=r-8)
    near=nd.binary_dilation(w,iterations=7)
    # 물길로 이어진 흰 물거품을 물로
    w=w|(foam&near&(nd.uniform_filter(w.astype(float),15)>.35))
    w=nd.binary_closing(w,iterations=2); w=nd.binary_opening(w,iterations=1)
    lab,n=nd.label(w); s=nd.sum(w,lab,range(1,n+1)); 
    for i,v in enumerate(s):
        if v<500: w[lab==i+1]=False
    lab,n=nd.label(~w); s=nd.sum(~w,lab,range(1,n+1))
    for i,v in enumerate(s):
        if v<60: w[lab==i+1]=True
    if 'noryang' in p:   # 노을이 비친 물: 물로 치고 둘레 물빛으로 메움
        from PIL import ImageDraw
        M=Image.new('L',im.size,0); ImageDraw.Draw(M).polygon([(640,318),(700,300),(780,300),(812,285),(838,262),(868,245),(905,228),(935,232),(938,262),(915,300),(893,325),(862,345),(830,356),(760,356),(640,350)],fill=255)
        pm=np.asarray(M)>0; pm=pm&~w&~((g>r*1.3)&(g<80)); hole=nd.binary_dilation(pm,iterations=3)&(pm|w)
        good=(w&~hole).astype(float); k=nd.gaussian_filter(good,26)+1e-6; f=np.dstack([nd.gaussian_filter(a[...,c]*good,26)/k for c in range(3)]); rs=np.random.RandomState(1); f+=nd.gaussian_filter(rs.randn(*w.shape),1)[...,None]*9
        al=nd.gaussian_filter(hole.astype(float),2)[...,None]; a=np.where(hole[...,None],f,a); im=Image.fromarray(np.clip(a,0,255).astype('uint8')); w=w|hole
    e=7; ww=np.pad(w[e:-e,e:-e],e,mode='edge'); w=ww   # 그림 가장자리 테두리는 안쪽 값을 이어 씀
    d=nd.distance_transform_edt(w)-nd.distance_transform_edt(~w)
    R=np.clip(128+d*2,0,255)
    tree=(g>r*1.18)&(g>b*1.15)&(g<135)&~w; T=nd.gaussian_filter(tree.astype(float),2)*(~w)
    turb=nd.gaussian_filter((foam&w).astype(float),9); turb=np.clip(turb*2.2,0,1)
    return im,np.dstack([R,T*255,turb*255]).astype('uint8'),w
if __name__=='__main__':
    tiles=[]
    for p in sorted(glob.glob(G+'*.png')):
        k=os.path.basename(p)[:-4]; im,m,w=mask(p)
        bio=io.BytesIO(); im.save(bio,'WEBP',quality=93,method=6); bm=io.BytesIO(); Image.fromarray(m).save(bm,'WEBP',lossless=True,method=6)
        s='(window.MAPGL=window.MAPGL||{}).%s={img:"data:image/webp;base64,%s",mask:"data:image/webp;base64,%s"};\n'%(k,base64.b64encode(bio.getvalue()).decode(),base64.b64encode(bm.getvalue()).decode())
        open(G+k+'.js','w').write(s); print(k,os.path.getsize(p)//1024,len(bio.getvalue())//1024,len(bm.getvalue())//1024, round(w.mean(),2))
        v=np.asarray(im).copy(); v[w]=(v[w]*.4+np.array([255,0,255])*.6).astype('uint8'); tiles.append(Image.fromarray(v).resize((500,int(500*im.height/im.width))))
    H=max(t.height for t in tiles); S=Image.new('RGB',(2000,H*3))
    for i,t in enumerate(tiles): S.paste(t,((i%4)*500,(i//4)*H))
    S.save('/tmp/s/masks.jpg')
