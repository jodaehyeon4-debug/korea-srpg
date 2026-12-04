"""AI 그림 → 1990년대 PC 전략게임 초상 느낌 도트로.
1) 3:4로 자르고 96×128로 줄임  2) 대비·채도 살짝 낮춰 흙빛으로  3) 색 N개 팔레트 + 4×4 베이어 디더
4) 정수배(×2)로 키워 저장"""
import sys, numpy as np
from PIL import Image, ImageEnhance, ImageFilter
B4 = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0 - .5
def retro(src, w=96, h=128, colors=32, dither=.09, scale=2, sat=.88, contrast=1.08, warm=True, gamma=1.0, crop=True):
    im = Image.open(src).convert('RGB')
    W,H = im.size; tw = min(W, int(H*w/h)); th = int(tw*h/w)
    x0 = (W-tw)//2; y0 = max(0,(H-th)//2 - int(H*.0))
    im = im.crop((x0,y0,x0+tw,y0+th))
    im = im.resize((w*4,h*4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2)).resize((w,h), Image.BOX)
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(contrast)
    a = np.asarray(im).astype(float)/255
    a = a**gamma
    if warm: a = a*np.array([1.02,1.0,.94])
    yy,xx = np.mgrid[0:h,0:w]; a = np.clip(a + B4[yy%4,xx%4][...,None]*dither, 0, 1)
    im = Image.fromarray((a*255).astype('uint8'))
    pal = im.quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE)
    im = pal.convert('RGB')
    return im.resize((w*scale,h*scale), Image.NEAREST)
if __name__ == '__main__':
    retro(sys.argv[1]).save(sys.argv[2])
