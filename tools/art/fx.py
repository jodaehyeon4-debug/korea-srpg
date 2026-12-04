"""전투 효과 도트 (코드로 그림). 각 효과는 가로로 프레임이 이어진 시트 PNG."""
from PIL import Image
import numpy as np, math, random
OUT = '/home/claude/work/dev/game/assets/fx/'
random.seed(7); np.random.seed(7)
def C(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)
FIRE = [C('fff6c8'), C('ffd84a'), C('ff9a2a'), C('e04a18'), C('8a2410')]
SMOKE = [C('f2f0ea'), C('cfcac0'), C('a39e96'), C('726e6a'), C('4a4746')]
WATER = [C('ffffff'), C('d8f4ff'), C('8fd6f4'), C('4aa6d8'), C('1f6fae')]
def blank(w, h): return np.zeros((h, w, 4), np.uint8)
def disc(a, cx, cy, r, col):
    h, w = a.shape[:2]; yy, xx = np.ogrid[:h, :w]
    m = (xx - cx + .5) ** 2 + (yy - cy + .5) ** 2 <= r * r; a[m] = col; return a
def blob(a, cx, cy, r, pal, jag=0.25, seed=0):
    """울퉁불퉁한 덩어리를 바깥→안쪽 색으로 겹쳐 그림 (연기·불꽃용)"""
    rnd = random.Random(seed); h, w = a.shape[:2]; yy, xx = np.mgrid[:h, :w]
    ang = np.arctan2(yy - cy, xx - cx); d = np.hypot(xx - cx + .5, yy - cy + .5)
    k = [rnd.uniform(-jag, jag) for _ in range(6)]
    wob = 1 + sum(k[i] * np.sin((i + 2) * ang + k[(i + 3) % 6] * 6) for i in range(3))
    for i, col in enumerate(reversed(pal)):
        rr = r * (1 - i / len(pal) * 0.85)
        if rr <= 0.4: break
        a[d <= rr * wob] = col
    return a
def sheet(frames, name):
    h = max(f.shape[0] for f in frames); w = sum(f.shape[1] for f in frames)
    s = np.zeros((h, w, 4), np.uint8); x = 0
    for f in frames: s[:f.shape[0], x:x + f.shape[1]] = f; x += f.shape[1]
    Image.fromarray(s).save(OUT + name + '.png', optimize=True); return s
def outline(a, col=(20, 12, 8, 255)):
    m = a[..., 3] > 0; e = np.zeros_like(m)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): e |= np.roll(np.roll(m, dy, 0), dx, 1)
    a[e & ~m] = col; return a

# 포구 불꽃 (32, 4프레임): 별꼴 섬광 → 작아짐
fr = []
for i, r in enumerate([13, 11, 7, 4]):
    a = blank(32, 32)
    for k in range(7):
        ang = k / 7 * 2 * math.pi + i * 0.4; L = r * (1.3 if k % 2 == 0 else 0.8)
        for t in np.linspace(0, 1, 30):
            x = 16 + math.cos(ang) * L * t; y = 16 + math.sin(ang) * L * t
            disc(a, x, y, max(0.6, (1 - t) * r * 0.28), FIRE[min(4, int(t * 3) + (1 if i > 1 else 0))])
    blob(a, 16, 16, r * 0.6, FIRE[:3], 0.15, i)
    fr.append(a)
sheet(fr, 'muzzle')
# 연기 (32, 6프레임): 커지며 옅어짐
fr = []
for i in range(6):
    a = blank(32, 32); r = 5 + i * 2.0; pal = SMOKE[min(2, i // 2):] if i < 5 else SMOKE[3:]
    for j in range(3): blob(a, 16 + (j - 1) * (2 + i), 18 - i - (j % 2) * 3, r * (0.8 if j != 1 else 1), pal, 0.2, i * 3 + j)
    if i >= 3:  # 구멍 나며 흩어짐
        m = np.random.rand(32, 32) < (i - 2) * 0.18; a[m] = 0
    fr.append(a)
sheet(fr, 'smoke')
# 포탄 (8×8) · 화살 (16×6) · 불화살
a = blank(8, 8); disc(a, 4, 4, 3.2, C('1a1a1e')); disc(a, 3, 3, 1.2, C('8a8a90')); sheet([a], 'ball')
a = blank(16, 6)
a[3, 1:13] = C('6a4426'); a[2:5, 12:15] = C('cfcfd4'); a[3, 15] = C('cfcfd4'); a[1:3, 1:3] = C('e8e2d0'); a[4:6, 1:3] = C('e8e2d0'); sheet([outline(a)], 'arrow')
fa = []
for i in range(3):
    a = blank(20, 10); a[5, 5:16] = C('6a4426'); a[4:7, 15:18] = C('cfcfd4')
    blob(a, 5, 5, 3.5 + i * 0.5, FIRE[1:4], 0.3, i); fa.append(a)
sheet(fa, 'firearrow')
# 물보라 (32×40, 6프레임): 솟았다가 떨어짐
fr = []
for i, (hgt, wid) in enumerate([(8, 6), (20, 9), (28, 11), (24, 13), (14, 14), (6, 15)]):
    a = blank(32, 40); base = 34
    for x in range(32):
        dx = abs(x - 16)
        if dx > wid: continue
        top = base - hgt * (1 - (dx / max(1, wid)) ** 2) * (0.8 + 0.2 * math.sin(x * 1.7 + i))
        for y in range(int(top), base + 2):
            t = (y - top) / max(1, base - top); a[y, x] = WATER[min(4, int(t * 4) + (1 if i > 3 else 0))]
    for k in range(6 + i * 2):  # 물방울
        ang = random.uniform(-2.6, -0.5); d = random.uniform(4, 6 + i * 3)
        disc(a, 16 + math.cos(ang) * d * 1.3, base - hgt * 0.6 + math.sin(ang) * d, random.uniform(0.6, 1.4), WATER[random.randint(0, 2)])
    if i > 2:   # 물에 퍼지는 거품 고리(납작한 타원)
        for t in np.linspace(0, 2 * math.pi, 80):
            x = 16 + math.cos(t) * (wid + 1); y = base + 1 + math.sin(t) * 2.2
            if 0 <= int(y) < 40 and 0 <= int(x) < 32: a[int(y), int(x)] = WATER[1]
    fr.append(a)
sheet(fr, 'splash')
# 명중 폭발 (48, 7프레임)
fr = []
for i in range(7):
    a = blank(48, 48); r = [6, 11, 15, 17, 16, 13, 9][i]
    pal = FIRE if i < 3 else (FIRE[2:] + SMOKE[2:4] if i < 5 else SMOKE[1:])
    blob(a, 24, 24, r, pal, 0.3, i)
    for k in range(5 + i):  # 나무 파편
        ang = random.uniform(0, 2 * math.pi); d = r * random.uniform(0.9, 1.6)
        x, y = 24 + math.cos(ang) * d, 24 + math.sin(ang) * d
        if 1 < x < 46 and 1 < y < 46: a[int(y), int(x)] = C('5a3a1c'); a[int(y), min(47, int(x) + 1)] = C('3a2410')
    fr.append(a)
sheet(fr, 'boom')
# 불타는 배 (32×40, 4프레임 반복)
fr = []
for i in range(4):
    a = blank(32, 40)
    for j in range(4):
        cx = 8 + j * 5.5 + math.sin(i + j) * 1.5; h = 12 + ((i + j) % 3) * 4
        for t in np.linspace(0, 1, 14):
            disc(a, cx + math.sin(t * 6 + i + j) * 1.5, 36 - t * h, (1 - t) * 4.5 + 0.6, FIRE[min(4, int((1 - t) * 3.5))])
    fr.append(a)
sheet(fr, 'fire')
# 회복 반짝임 (32, 6프레임)
fr = []
for i in range(6):
    a = blank(32, 32)
    for k in range(5):
        x = 6 + k * 5 + (k % 2) * 2; y = 26 - i * 4 - (k % 3) * 3
        if 0 < y < 31:
            s = 2 if (i + k) % 2 else 1
            col = C('fffbd0') if (i + k) % 3 else C('9dffb4')
            a[y, max(0, x - s):x + s + 1] = col; a[max(0, y - s):y + s + 1, x] = col
    fr.append(a)
sheet(fr, 'heal')
# 혼란 안개 (40×32, 4프레임 반복)
fr = []
for i in range(4):
    a = blank(40, 32)
    for j in range(4): blob(a, 8 + j * 8 + math.sin(i + j) * 2, 18 + math.cos(i * 1.3 + j) * 3, 7, [C('e8eef4'), C('c4ccd8'), C('9aa4b4')], 0.25, i * 4 + j)
    m = np.random.RandomState(i).rand(32, 40) < 0.18; a[m & (a[..., 3] > 0)] = (0, 0, 0, 0)
    fr.append(a)
sheet(fr, 'fog')
# 커서 (48, 2프레임): 금색 모서리 괄호
fr = []
for i in range(2):
    a = blank(48, 48); o = i; L = 12; col = C('ffe58a'); dk = C('7a4a10')
    for (x0, y0, sx, sy) in ((1, 1, 1, 1), (46, 1, -1, 1), (1, 46, 1, -1), (46, 46, -1, -1)):
        for t in range(L):
            for w in range(3):
                for (x, y) in ((x0 + sx * (t + o), y0 + sy * (w + o)), (x0 + sx * (w + o), y0 + sy * (t + o))):
                    if 0 <= x < 48 and 0 <= y < 48: a[y, x] = dk if w == 2 else col
    fr.append(a)
sheet(fr, 'cursor')
# 범위 칸 (48): 이동(파랑)·공격(빨강)·위험(주황 빗금)
def tile(fill, edge, name, hatch=False):
    a = blank(48, 48); a[:, :] = fill
    a[0, :] = a[-1, :] = a[:, 0] = a[:, -1] = edge; a[1, 1:-1] = a[1:-1, 1] = edge
    if hatch:
        for y in range(48):
            for x in range(48):
                if (x + y) % 8 == 0: a[y, x] = edge
    Image.fromarray(a).save(OUT + name + '.png')
tile((70, 140, 255, 86), (150, 200, 255, 200), 'tile_move')
tile((255, 70, 50, 92), (255, 160, 140, 210), 'tile_atk')
tile((255, 110, 40, 40), (255, 140, 60, 120), 'tile_danger', hatch=True)
tile((255, 230, 120, 70), (255, 240, 170, 210), 'tile_sel')
# 침몰 거품 (32, 5프레임)
fr = []
for i in range(5):
    a = blank(32, 32)
    for k in range(6):
        x = 6 + (k * 7) % 22; y = 26 - ((i * 5 + k * 3) % 20)
        r = 1 + (k % 3) * 0.7
        disc(a, x, y, r + 0.8, WATER[2]); disc(a, x, y, r, (0, 0, 0, 0)); a[int(y - r), int(x)] = WATER[0]
    fr.append(a)
sheet(fr, 'bubbles')
print('fx ok')
