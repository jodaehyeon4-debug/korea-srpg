# 이야기 배경에 박혀 있던 작은 사람들을 지움 (위를 걷는 인물과 크기가 달라 어색했음). 같은 그림의 빈 땅을 부드럽게 옮겨 붙임
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
A='/root/work/g/game/assets/ev/'
def patch(im,box,off,f=5):
    x0,y0,x1,y1=box; src=im.crop((x0+off[0],y0+off[1],x1+off[0],y1+off[1]))
    # 밝기 맞춤: 가장자리 평균 차이만큼
    m=Image.new('L',(x1-x0,y1-y0),0); ImageDraw.Draw(m).rounded_rectangle((f,f,x1-x0-f-1,y1-y0-f-1),6,fill=255); m=m.filter(ImageFilter.GaussianBlur(f*.6))
    a=np.asarray(im.crop(box)).astype(float); s=np.asarray(src).astype(float); e=np.ones(a.shape[:2],bool); e[4:-4,4:-4]=False
    d=np.median(a[e],0)-np.median(s[e],0); d=np.clip(d,-14,14); s=np.clip(s+d*.8,0,255).astype('uint8'); im.paste(Image.fromarray(s),(x0,y0),m)
def run(n,ps,q=192):
    im=Image.open(f'ev0/{n}.png').convert('RGB')
    for p in ps: patch(im,*p)
    im.quantize(q,dither=Image.FLOYDSTEINBERG).save(A+n+'.png'); return im
G=(0,195)
base=[((180,434,248,536),(80,0)),((566,434,632,536),(-86,0)),((308,228,508,284),(-60,200)),((210,318,396,416),(30,104)),((428,318,590,416),(-50,104))]
out=[run('base',base),run('base_night',base),
 run('jp_camp',[((398,322,440,394),(62,0))]),
 run('uiju',[((496,262,544,336),(-90,60)),((454,164,504,236),(-58,0))])]
S=Image.new('RGB',(1920,2160))
for i,o in enumerate(out): S.paste(o,(960*(i%2),720*(i//2)))
S.save('/tmp/s/ev5.jpg',quality=85)
