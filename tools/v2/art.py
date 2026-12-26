import json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
O='/root/work/g/game/assets/'
rng=np.random.default_rng(7)
# ── 1. 남해 지도: 진짜 고도(Terrain Tiles, AWS 공개 자료)로 산줄기 음영 ──
L0,L1,B0,B1=126.05,129.32,34.13,35.52; W=2000;H=round(W*828/1600);z=10;n=2**z
bx,by=870,403; dem=np.zeros((6*256,10*256))
for i in range(10):
    for j in range(6):
        a=np.asarray(Image.open(f'/tmp/dem/d_{bx+i}_{by+j}.png').convert('RGB')).astype(float); dem[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
yy,xx=np.mgrid[0:H,0:W]; lon=L0+(xx+.5)/W*(L1-L0); lat=B1-(yy+.5)/H*(B1-B0)
tx=((lon+180)/360*n-bx)*256; ty=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-by)*256
h=nd.map_coordinates(np.maximum(dem,0),[ty,tx],order=1); np.save('h.npy',h.astype('float32'))
S=2; m=Image.new('L',(W*S,H*S),0); d=ImageDraw.Draw(m); f=lambda p:((p[0]-L0)/(L1-L0)*W*S,(B1-p[1])/(B1-B0)*H*S)
for ft in json.load(open('/root/work/geo/afae38.json'))['features']:
    g=ft['geometry']
    for p in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
        r=p[0]
        if max(x[0] for x in r)<L0 or min(x[0] for x in r)>L1 or max(x[1] for x in r)<B0 or min(x[1] for x in r)>B1: continue
        d.polygon([f(q) for q in r],fill=255)
        for k in p[1:]:
            if len(k)>3: d.polygon([f(q) for q in k],fill=255)
a=np.asarray(m.resize((W,H),Image.LANCZOS)).astype(float)/255; land=a>.5
out=nd.distance_transform_edt(~land); inn=nd.distance_transform_edt(land)
def noise(s,w=W,hh=H,mode='reflect'):
    q=nd.gaussian_filter(rng.standard_normal((hh,w)),s,mode=mode); return q/q.std()
mix=lambda A,B,t:A*(1-t[...,None])+B*t[...,None]
c=lambda *v:np.array(v,float)
# 바다: 짙은 쪽빛에서 해안의 옅은 옥빛으로, 붓결
br=nd.gaussian_filter(rng.standard_normal((H,W)),(1.2,14)); br/=br.std()
sea=mix(np.ones((H,W,3))*c(82,132,138),c(22,50,74),np.clip(out/70,0,1)**.7)+br[...,None]*2.6+noise(40)[...,None]*3
for r,al in ((4,.42),(9,.2)): sea=mix(sea,c(206,222,210),np.exp(-((out-r+noise(9)*.8)/.9)**2)*al)
# 땅: 종이빛 들 → 이끼빛 비탈 → 먹빛 능선
hs=nd.gaussian_filter(h,1.1)*land; gy,gx=np.gradient(hs); res=(L1-L0)*math.cos(math.radians(34.8))*111320/W; k=2.6
gx=gx/res*k;gy=gy/res*k; nz=1/np.sqrt(1+gx**2+gy**2); lx,ly,lz=-.55,-.55,.63; sh=np.clip((-gx*lx-gy*ly+lz)*nz,0,1)/.63
t=np.clip(h/420,0,1); slope=np.clip(np.hypot(gx,gy)/1.1,0,1)
ld=mix(np.ones((H,W,3))*c(214,194,146),c(146,150,98),np.clip(slope*1.5,0,1)*.85); ld=mix(ld,c(118,112,80),t*.7)
ld=ld*np.clip(.42+.6*sh,.3,1.16)[...,None]+noise(1)[...,None]*2+noise(34)[...,None]*3
ld=mix(ld,c(96,70,38),np.clip(1-inn/6,0,1)*.4)
im=mix(sea,ld,np.clip(a,0,1)); e=np.where(land,inn,out)-.4; im=mix(im,c(40,28,16),np.exp(-(e/1.1)**2)*.8)
v=np.clip(((xx/W-.5)**2*1.5+(yy/H-.5)**2*1.7),0,1); im*=1-v[...,None]*.5
Image.fromarray(np.clip(im,0,255).astype('uint8')).save(O+'bg/namhae.jpg',quality=84)
# ── 2. 날씨 그림: 실제 남해 산줄기 옆모습을 겹친 먹그림 띠 ──
w,hh=560,150
def ridge(r0,r1,x0,amp):
    p=h[r0:r1,x0:x0+700].max(0); p=nd.gaussian_filter(p,1.6); p=p/p.max(); return np.interp(np.linspace(0,699,w),np.arange(700),p)*amp
ship=Image.open(O+'units/panok.png').convert('RGBA')
def strip(name,sky,far,near,seaC,disc,glow,stars=0,mist=.5,low=0):
    Y,X=np.mgrid[0:hh,0:w].astype(float); hz=104-low
    im=mix(np.ones((hh,w,3))*c(*sky[0]),c(*sky[1]),np.clip(Y/hz,0,1)**1.3)
    cl=nd.gaussian_filter(rng.standard_normal((hh,w)),(3,26)); cl/=cl.std(); im=mix(im,c(*glow),np.clip(cl*.35-.05,0,.55)*np.clip(1-Y/hz,0,1)**.4)
    dx,dy,r=disc; D=np.hypot(X-dx,Y-dy); im=mix(im,c(*glow),np.exp(-(D/70)**2)*.75); im=mix(im,c(255,247,222),np.clip(r-D+.5,0,1))
    if stars:
        for _ in range(stars): sx,sy=rng.integers(0,w),rng.integers(0,70); im[sy,sx]=im[sy,sx]*.3+c(235,235,225)*.7
    for i,(r0,r1,x0,amp) in enumerate([(60,130,300,46),(230,300,900,40),(420,480,1180,34)]):
        p=hz-4-ridge(r0,r1,x0,amp)+i*5; q=i/2; col=c(*far)*(1-q)+c(*near)*q; al=np.clip(Y-p+.5,0,1)*(Y<hz)
        mi=np.clip((Y-p)/(hz-p+1),0,1)**1.5*mist; body=mix(np.ones((hh,w,3))*col,im[int(hz)-1].mean(0),mi); im=mix(im,body,al)
    s=mix(np.ones((hh,w,3))*im[hz-30:hz-2].mean((0,1))*.55+c(*seaC)*.45,c(*seaC),np.clip((Y-hz)/36,0,1)); wv=nd.gaussian_filter(rng.standard_normal((hh,w)),(.7,7)); wv/=wv.std(); s+=wv[...,None]*7
    s=mix(s,c(*glow),np.exp(-((X-dx)/(16+(Y-hz)*.6).clip(4))**2)*np.clip(wv*.5+.25,0,.8)); im=np.where((Y>=hz)[...,None],s,im)
    if low: # 썰물: 드러난 갯벌
        q=np.clip((Y-(hz+14+6*np.sin(X/60)+nd.gaussian_filter1d(rng.standard_normal(w),18)*30))/5,0,1); mud=np.ones((hh,w,3))*c(122,98,70)+wv[...,None]*8; im=mix(im,mud,q)
    I=Image.fromarray(np.clip(im,0,255).astype('uint8')).convert('RGBA')
    for sx,sc in ((150,.42),(205,.28),(330,.22)):
        q=ship.resize((int(ship.width*sc*.62),int(ship.height*sc*.62)),Image.LANCZOS); A=np.asarray(q).astype(float).copy(); A[...,:3]=A[...,:3]*.3+c(*near)*.55; q=Image.fromarray(A.astype('uint8')); I.alpha_composite(q,(sx,int(hz+4+sc*22-q.height*.72)))
    I.convert('RGB').save(O+f'bg/w_{name}.jpg',quality=88)
strip('clear',((92,138,164),(206,214,196)),(128,150,152),(42,72,70),(38,84,104),(452,34,10),(252,238,200))
strip('dawn',((70,74,108),(226,150,104)),(126,104,120),(38,40,56),(60,64,88),(438,84,12),(255,206,140))
strip('night',((12,18,36),(44,58,86)),(38,50,74),(12,18,30),(16,28,50),(452,34,11),(150,170,200),stars=60,mist=.35)
strip('ebb',((118,142,150),(214,208,184)),(140,150,142),(58,76,66),(70,106,112),(452,30,9),(250,238,206),low=18)
# ── 3. 바탕 재질 (이어 붙는 512 타일) ──
def tile(s): q=nd.gaussian_filter(rng.standard_normal((512,512)),s,mode='wrap'); return q/q.std()
g1=tile((1.0,46));g2=tile((3,90));g3=tile(60)   # 옻칠한 나무: 가로결
wood=c(42,28,21)[None,None]*(1+.09*g1+.13*g2+.10*g3)[...,None]; pore=np.clip(tile((.6,9))-1.7,0,1); wood*=1-pore[...,None]*.5
Image.fromarray(np.clip(wood,0,255).astype('uint8')).save(O+'ui/lacquer.jpg',quality=86)
p=c(236,223,192)[None,None]*(1+.018*tile(1.1)+.022*tile(16)+.02*tile(50))[...,None]
fb=Image.new('L',(1536,1536),0); fd=ImageDraw.Draw(fb)
for _ in range(150):   # 닥나무 섬유
    x,y=rng.uniform(512,1024,2); an=rng.uniform(0,6.28); pts=[(x,y)]
    for _ in range(int(rng.integers(8,26))): an+=rng.normal(0,.28); x+=math.cos(an)*4; y+=math.sin(an)*4; pts.append((x,y))
    for ox in(-512,0,512):
        for oy in(-512,0,512): fd.line([(q[0]+ox,q[1]+oy) for q in pts],fill=int(rng.integers(70,200)),width=1)
fb=np.asarray(fb.filter(ImageFilter.GaussianBlur(.7)).crop((512,512,1024,1024))).astype(float)/255
p=mix(p,c(168,140,92),fb*.5); Image.fromarray(np.clip(p,0,255).astype('uint8')).save(O+'ui/hanji.jpg',quality=86)
# ── 4. 창틀: 검은 옻칠 테 + 놋쇠 귀장식(전통 가구의 장석) ──
S=4;N=96;C=30; fr=Image.new('RGBA',(N*S,N*S),(0,0,0,0)); d=ImageDraw.Draw(fr)
q=lambda *v:[k*S for k in v]
d.rectangle(q(0,0,N,N),outline=(12,7,5,255),width=6*S); d.rectangle(q(1.2,1.2,N-1.2,N-1.2),outline=(92,58,36,255),width=round(1*S)); d.rectangle(q(5,5,N-5,N-5),outline=(150,116,58,255),width=round(.9*S))
co=Image.new('RGBA',(C*S,C*S),(0,0,0,0)); cd=ImageDraw.Draw(co)
shape=[(0,0),(28,0),(28,3),(25,6.5),(21,7),(18.5,10),(14,9.5),(12,12),(9.5,14),(10,18.5),(7,21),(6.5,25),(3,28),(0,28)]
cd.polygon([(x*S,y*S) for x,y in shape],fill=(158,120,56,255)); 
al=np.asarray(co)[...,3]>0; ed=nd.distance_transform_edt(al)/S; yy2,xx2=np.mgrid[0:C*S,0:C*S]/S
lit=np.clip(1.12-(xx2+yy2)/60,.62,1.2); arr=np.zeros((C*S,C*S,4)); base=c(176,136,66)[None,None]*lit[...,None]; base=np.where((ed<.9)[...,None],c(70,46,18),base); hl=np.exp(-((ed-1.7)/.5)**2); base=mix(base,c(238,208,136),hl*.6)
for px,py in((4.2,4.2),(19,3.6),(3.6,19)):   # 못머리
    r=np.hypot(xx2-px,yy2-py); base=np.where((r<1.9)[...,None],c(64,42,18),base); base=np.where((r<1.35)[...,None],c(222,186,108),base); base=np.where((np.hypot(xx2-px+.4,yy2-py+.4)<.5)[...,None],c(255,240,196),base)
arr[...,:3]=base;arr[...,3]=al*255; co=Image.fromarray(np.clip(arr,0,255).astype('uint8'))
for k in range(4): fr.alpha_composite({0:co,1:co.transpose(Image.FLIP_LEFT_RIGHT),2:co.transpose(Image.FLIP_TOP_BOTTOM),3:co.transpose(Image.ROTATE_180)}[k],((0 if k in(0,2) else (N-C)*S),(0 if k<2 else (N-C)*S)))
fr.resize((N*2,N*2),Image.LANCZOS).save(O+'ui/frame.png')
# 종이 가장자리(먹선 한 줄 + 살짝 뜯긴 끝)
Image.new('RGB',(1,1)).load()
