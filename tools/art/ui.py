"""UI 도트: 장석(놋쇠 모서리 장식) 창틀 9칸 이미지, 명령 아이콘, 숫자 글꼴"""
from PIL import Image
import numpy as np, math
OUT = '/home/claude/work/dev/game/assets/ui/'
def C(h, a=255): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (a,)
BR = [C('fff0b0'), C('e7c25e'), C('c9a24a'), C('8f6a24'), C('5a3e12'), C('2a1c08')]   # 놋쇠 밝음→어두움
LQ = C('1d140e'); LQ2 = C('2a1d14'); RED = C('7a2216')
def frame(size=48, corner=16, name='frame'):
    """border-image용: 가운데는 투명, 테두리 = 검은 선 + 놋쇠 띠 + 모서리 장석(구름무늬 모서리판 + 못)"""
    a = np.zeros((size, size, 4), np.uint8)
    # 바깥 검은 선, 놋쇠 띠 3px, 안쪽 어두운 선
    for t, col in enumerate([C('000000'), BR[3], BR[1], BR[2], BR[4]]):
        a[t, t:size-t] = col; a[size-1-t, t:size-t] = col; a[t:size-t, t] = col; a[t:size-t, size-1-t] = col
    # 모서리 장석: 둥근 사각판 + 테두리 + 못 2개
    def plate(cx, cy, sx, sy):
        for y in range(corner):
            for x in range(corner):
                X = cx + sx * x; Y = cy + sy * y
                r = math.hypot(max(0, x - 9), max(0, y - 9))
                inside = (x < 13 and y < 13 and r < 4.5) and not (x > 9 and y > 9 and r > 3.5)
                if inside:
                    edge = x in (0, 12) or y in (0, 12) or r > 3.0
                    shade = BR[4] if edge else (BR[1] if (x + y) < 9 else BR[2])
                    a[Y, X] = shade
        for (px, py) in ((3, 3), (8, 3), (3, 8)):   # 못
            X = cx + sx * px; Y = cy + sy * py
            a[Y, X] = BR[0]; a[Y + sy, X] = BR[4]; a[Y, X + sx] = BR[3]
    plate(0, 0, 1, 1); plate(size - 1, 0, -1, 1); plate(0, size - 1, 1, -1); plate(size - 1, size - 1, -1, -1)
    Image.fromarray(a).save(OUT + name + '.png')
frame()
# 작은 창틀(메뉴·말풍선용): 모서리판 작게
def frame_s(size=24, name='frame_s'):
    a = np.zeros((size, size, 4), np.uint8)
    for t, col in enumerate([C('000000'), BR[2], BR[4]]):
        a[t, t:size-t] = col; a[size-1-t, t:size-t] = col; a[t:size-t, t] = col; a[t:size-t, size-1-t] = col
    for (X, Y, sx, sy) in ((0, 0, 1, 1), (size-1, 0, -1, 1), (0, size-1, 1, -1), (size-1, size-1, -1, -1)):
        for y in range(6):
            for x in range(6):
                if x + y < 8: a[Y + sy * y, X + sx * x] = BR[1] if x + y < 5 else BR[3]
        a[Y + sy * 2, X + sx * 2] = BR[0]
    Image.fromarray(a).save(OUT + name + '.png')
frame_s()
# 명령 아이콘 (20×20, 2배로 그려 보기 좋게)
def icon(draw, name):
    a = np.zeros((20, 20, 4), np.uint8); draw(a)
    m = a[..., 3] > 0; e = np.zeros_like(m)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): e |= np.roll(np.roll(m, dy, 0), dx, 1)
    a[e & ~m] = C('140c06'); Image.fromarray(a).save(OUT + 'ic_' + name + '.png')
def line(a, x0, y0, x1, y1, col, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for t in np.linspace(0, 1, n):
        x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
        a[int(round(y)) - w // 2:int(round(y)) + (w + 1) // 2, int(round(x)) - w // 2:int(round(x)) + (w + 1) // 2] = col
def ic_attack(a):   # 총통(대포)
    line(a, 3, 13, 14, 6, BR[3], 4); line(a, 3, 13, 14, 6, BR[1], 2); a[5:8, 14:17] = BR[4]
    for x, y in ((5, 15), (11, 15)):
        for yy in range(-2, 3):
            for xx in range(-2, 3):
                if xx * xx + yy * yy <= 5: a[y + yy, x + xx] = C('6a4426')
        a[y, x] = C('2a1a0c')
    a[3:5, 16:18] = C('ffd84a'); a[2, 17] = C('fff6c8')
def ic_strat(a):    # 부채
    for k in range(7):
        ang = math.radians(200 + k * 20)
        line(a, 10, 16, 10 + math.cos(ang) * 9, 16 + math.sin(ang) * 9, C('e9dcc0') if k % 2 else C('c9b48a'), 2)
    line(a, 10, 16, 10, 18, C('5a3a1c'), 2); a[15:17, 9:11] = RED
def ic_item(a):     # 호리병
    for y in range(4, 18):
        r = 2 if y < 9 else (4.5 if y > 10 else 2.5)
        for x in range(20):
            if abs(x - 10 + .5) < r: a[y, x] = C('b07a2a') if x < 10 else C('8a5a1a')
    a[9:11, 7:13] = RED; a[2:4, 9:11] = C('5a3a1c')
def ic_wait(a):     # 닻
    line(a, 10, 3, 10, 16, C('a8a8b0'), 2); line(a, 6, 6, 14, 6, C('a8a8b0'), 2)
    for t in np.linspace(math.radians(20), math.radians(160), 20):
        x = 10 + math.cos(t) * 6; y = 12 + math.sin(t) * 5; a[int(y):int(y) + 2, int(x):int(x) + 2] = C('c8c8d0')
    a[2:4, 9:11] = C('e8e8f0')
def ic_cancel(a):
    line(a, 5, 5, 15, 15, C('d84a3a'), 3); line(a, 15, 5, 5, 15, C('d84a3a'), 3)
for f, n in ((ic_attack, 'attack'), (ic_strat, 'strat'), (ic_item, 'item'), (ic_wait, 'wait'), (ic_cancel, 'cancel')): icon(f, n)
# 숫자 비트맵(피해·회복): 7×10 굵은 숫자, 테두리 포함 9×12 칸 × "0123456789-+"
G = {
 '0': ['01110', '11011', '11011', '11011', '11011', '11011', '01110'], '1': ['00110', '01110', '00110', '00110', '00110', '00110', '01111'],
 '2': ['01110', '11011', '00011', '00110', '01100', '11000', '11111'], '3': ['11110', '00011', '00011', '01110', '00011', '00011', '11110'],
 '4': ['00110', '01110', '11010', '11010', '11111', '00010', '00010'], '5': ['11111', '11000', '11110', '00011', '00011', '11011', '01110'],
 '6': ['01110', '11000', '11110', '11011', '11011', '11011', '01110'], '7': ['11111', '00011', '00110', '00110', '01100', '01100', '01100'],
 '8': ['01110', '11011', '11011', '01110', '11011', '11011', '01110'], '9': ['01110', '11011', '11011', '01111', '00011', '00011', '01110'],
 '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'], '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
}
def digits(fill_top, fill_bot, name):
    chars = '0123456789-+'; cw, ch = 7, 9; s = np.zeros((ch, cw * len(chars), 4), np.uint8)
    for i, c in enumerate(chars):
        g = G[c]
        for y, row in enumerate(g):
            for x, v in enumerate(row):
                if v == '1': s[1 + y, i * cw + 1 + x] = fill_top if y < 3 else fill_bot
    m = s[..., 3] > 0; e = np.zeros_like(m)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1)): e |= np.roll(np.roll(m, dy, 0), dx, 1)
    s[e & ~m] = C('140a04'); Image.fromarray(s).save(OUT + name + '.png')
digits(C('ffffff'), C('ffe08a'), 'num_dmg'); digits(C('fff2a0'), C('ff9a2a'), 'num_crit'); digits(C('e8ffe0'), C('6fe36b'), 'num_heal')
print('ui ok')
