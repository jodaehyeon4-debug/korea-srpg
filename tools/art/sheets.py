"""원본 시트(1024px, 4×4칸 256px) → 게임 시트(256px, 4×4칸 64px). 한 시트는 팔레트를 공유해 프레임마다 색이 튀지 않게 함."""
from PIL import Image, ImageEnhance
import numpy as np, sys, os
RAW='/mnt/user-data/uploads/srpg-isunsin/art/ships/sheets_raw/'
OUT='/home/claude/work/dev/game/assets/units/'
def sheet(name, cell=64, colors=32, outline=(22,14,9)):
    im = Image.open(RAW+name+'.png').convert('RGBA')
    rgb = ImageEnhance.Color(ImageEnhance.Contrast(im.convert('RGB')).enhance(1.12)).enhance(1.12)
    im = Image.merge('RGBA', (*rgb.split(), im.split()[3]))
    sm = im.resize((cell*4, cell*4), Image.BOX)
    arr = np.array(sm); mask = arr[...,3] > 110
    q = np.array(Image.fromarray(arr[...,:3]).quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB'))
    out = np.zeros_like(arr); out[mask,:3] = q[mask]; out[mask,3] = 255
    # 칸마다 외곽선 (칸 경계를 넘지 않게)
    edge = np.zeros_like(mask)
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): edge |= np.roll(np.roll(mask,dy,0),dx,1)
    edge &= ~mask
    yy, xx = np.indices(mask.shape)
    border = (xx % cell == 0) | (xx % cell == cell-1) | (yy % cell == 0) | (yy % cell == cell-1)
    edge &= ~border
    out[edge,:3] = outline; out[edge,3] = 255
    Image.fromarray(out).save(OUT+f'ship_{name}.png', optimize=True)
    return Image.fromarray(out)
if __name__ == '__main__':
    names = [f[:-4] for f in sorted(os.listdir(RAW)) if f.endswith('.png')]
    ims = [sheet(n) for n in names]
    print(names)
    # 미리보기: 시트들을 바다 위에 3배로
    W = 256*len(ims)//3 if False else 256*3
    prev = Image.new('RGBA', (256*3+32, 256*3+32), (31,79,140,255))
    for i, s in enumerate(ims): prev.alpha_composite(s, (8+(i%3)*264, 8+(i//3)*264))
    prev.resize((prev.width*2, prev.height*2), Image.NEAREST).save('prev_sheets.png')
