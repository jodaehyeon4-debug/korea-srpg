"""Blender 렌더(256px, 투명 배경) → 게임용 도트(64px) : 축소·색 줄이기·외곽선"""
from PIL import Image, ImageEnhance, ImageFilter
import numpy as np
def pixelize(src, out_size=64, colors=28, outline=(24,16,10), contrast=1.18, sat=1.15):
    im = Image.open(src).convert('RGBA')
    im = ImageEnhance.Contrast(im).enhance(contrast) if False else im
    rgb = im.convert('RGB'); a = im.split()[3]
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast); rgb = ImageEnhance.Color(rgb).enhance(sat)
    im = Image.merge('RGBA', (*rgb.split(), a))
    sm = im.resize((out_size, out_size), Image.BOX)
    arr = np.array(sm).astype(np.float32)
    al = arr[...,3]
    mask = al > 110
    # 미리 곱한 알파 풀기
    rgbv = arr[...,:3].copy()
    # 색 줄이기 (적응 팔레트)
    q = Image.fromarray(np.uint8(np.clip(rgbv,0,255))).quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    qa = np.array(q)
    out = np.zeros((out_size, out_size, 4), np.uint8)
    out[mask, :3] = qa[mask]; out[mask, 3] = 255
    if outline:
        m = mask
        edge = np.zeros_like(m)
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            edge |= np.roll(np.roll(m, dy, 0), dx, 1)
        edge &= ~m
        out[edge, :3] = outline; out[edge, 3] = 255
    return Image.fromarray(out)
def preview(sprites, bg_path, scale=4, out='preview.png'):
    bg = Image.open(bg_path).convert('RGBA')
    tile = bg.crop((480, 600, 480+64*len(sprites)+16, 600+80)).resize(((64*len(sprites)+16), 80))
    for i, s in enumerate(sprites): tile.alpha_composite(s, (8+i*64, 8))
    tile = tile.resize((tile.width*scale, tile.height*scale), Image.NEAREST); tile.save(out); return out
