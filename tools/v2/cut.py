from PIL import Image
import numpy as np
A='/root/work/g/game/assets/'
m=Image.open('raw/map.png').convert('RGB').resize((1008,672),Image.LANCZOS)
m.quantize(96,method=Image.MEDIANCUT,dither=Image.FLOYDSTEINBERG).save(A+'maps/haengju.png')
e=Image.open('raw/ev.png').convert('RGB').resize((960,720),Image.LANCZOS)
e.quantize(160,dither=Image.FLOYDSTEINBERG).save(A+'ev/haengju.png')
def trim(im):
    a=np.array(im)[...,3]>40; ys,xs=np.where(a); return im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
u=Image.open('raw/units.png'); W,H=u.size
names=[['j_foot','j_monk','j_bow','j_cart'],['j_pao','n_foot','n_gun','n_horse']]
for r in range(2):
    for c in range(4):
        i=trim(u.crop((c*W//4,r*H//2,(c+1)*W//4,(r+1)*H//2)));
        k=190/max(i.size); i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); i.save(A+f'units/{names[r][c]}.png'); print(names[r][c],i.size)
p=Image.open('raw/port.png').convert('RGB'); 
def port(im,name,anchor=0):
    # 3:4 자르기
    w,h=im.size; tw=int(h*.75)
    if tw<=w: x=(w-tw)//2; im=im.crop((x,0,x+tw,h))
    else: th=int(w/.75); y=int((h-th)*anchor); im=im.crop((0,y,w,y+th))
    im.resize((144,192),Image.LANCZOS).save(A+f'portraits/p_{name}.png')
W,H=p.size
for i,n in enumerate(['gwon_yul','jo_gyeong','cheoyeong','jeong_geol','ukita','kobayakawa','kuroda','haengju_woman']):
    c,r=i%4,i//4; x0=int(W*(c*227/900)); x1=int(x0+W*219/900); y0=int(H*(0 if r==0 else 303/600)); y1=int(H*(295/600 if r==0 else 1)); port(p.crop((x0,y0,x1,y1)),n)
p=Image.open('raw/port2.png').convert('RGB');W,H=p.size
for i,n in enumerate(['konishi','ishida','kikkawa','motoyasu']):
    x0=int(W*i*227/900); port(p.crop((x0,int(H*10/506),x0+int(W*220/900),int(H*497/506))),n,.0 if n!='x' else 0)
s=Image.open('raw/spr.png');W,H=s.size
for i,n in enumerate(['general','monk','woman','oldadmiral']):
    t=trim(s.crop((i*W//4,0,(i+1)*W//4,H))); k=min(86/t.width,(112 if n in('general','oldadmiral') else 98)/t.height); t=t.resize((round(t.width*k),round(t.height*k)),Image.LANCZOS)
    o=Image.new('RGBA',(90,120));o.paste(t,((90-t.width)//2,117-t.height));o.save(A+f'sprites/{n}.png')
S=Image.new('RGB',(144*12,192+130),(90,110,90))
for i,n in enumerate(['gwon_yul','jo_gyeong','cheoyeong','jeong_geol','ukita','kobayakawa','kuroda','haengju_woman','konishi','ishida','kikkawa','motoyasu']): S.paste(Image.open(A+f'portraits/p_{n}.png'),(144*i,0))
for i,n in enumerate(['general','monk','woman','oldadmiral','officer','soldier']): q=Image.open(A+f'sprites/{n}.png').convert('RGBA');S.paste(q,(100*i,195),q)
S.save('/tmp/s/v_cut.png')
