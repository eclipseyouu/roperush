from PIL import Image, ImageDraw
import math
import numpy as np

tileW, tileH = 512, 270

def h(n):
    return (math.sin(n*127.1)*43758.5453) % 1

# --- Voronoi seeds for irregular stones (seamless OX) — палитра как на Gemini референсе ---
N = 44
palette = [
    (48, 44, 38),    # dark warm
    (72, 66, 58),    # mid gray-brown
    (118, 92, 62),   # warm brown/orange base
    (88, 96, 78),    # greenish gray
    (74, 82, 92),    # blue-gray
    (62, 52, 42),    # dark brown
    (132, 118, 86),  # light warm sand
    (52, 58, 54),    # dark greenish
    (96, 84, 68),    # mid warm
    (42, 42, 42),    # neutral gray
]
points = []
pt_cols = []
for i in range(N):
    px = (h(i*1.31)*tileW + h(i*0.73)*22 - 11) % tileW
    py = h(i*2.17)*tileH + (h(i*1.73)-0.5)*18
    py = max(6, min(tileH-6, py))
    points.append((px, py))
    pt_cols.append(palette[int(h(i*0.91)*len(palette)) % len(palette)])

X = np.tile(np.arange(tileW, dtype=np.float32), (tileH, 1))
Y = np.tile(np.arange(tileH, dtype=np.float32)[:, None], (1, tileW))

dist1 = np.full((tileH, tileW), 1e9, dtype=np.float32)
dist2 = np.full((tileH, tileW), 1e9, dtype=np.float32)
idx = np.full((tileH, tileW), -1, dtype=np.int32)

for i, (px, py) in enumerate(points):
    dx = np.abs(X - px)
    dx = np.minimum(dx, tileW - dx)
    dy = Y - py
    d = np.hypot(dx, dy)
    mask = d < dist1
    dist2[mask] = dist1[mask]
    dist1[mask] = d[mask]
    idx[mask] = i
    mask2 = (~mask) & (d < dist2)
    dist2[mask2] = d[mask2]

img_arr = np.zeros((tileH, tileW, 3), dtype=np.uint8)
for i, col in enumerate(pt_cols):
    m = idx == i
    img_arr[m] = col

# subtle per-stone noise
for y in range(tileH):
    for x in range(tileW):
        if dist2[y, x] - dist1[y, x] < 2.8:
            continue
        hv = h(x*0.21 + y*0.33)
        if hv > 0.60:
            v = int((hv - 0.60)*22) - 5  # -5..6
            c = img_arr[y, x].astype(int)
            c = np.clip(c + v, 0, 255)
            img_arr[y, x] = c.astype(np.uint8)

edge = dist2 - dist1
crack = edge < 2.7
img_arr[crack] = np.array([9, 9, 11], dtype=np.uint8)

# top highlight — тёплый оранжевый отсвет как на референсе
highlight = np.zeros((tileH, tileW), dtype=bool)
highlight[1:, :] = (~crack[1:, :]) & crack[:-1, :]
for y in range(tileH):
    for x in range(tileW):
        if highlight[y, x]:
            c = img_arr[y, x].astype(int)
            # теплый highlight
            add = np.array([18, 14, 8]) if h(x*0.7+y) > 0.45 else np.array([14, 10, 6])
            c = np.clip(c + add, 0, 255)
            img_arr[y, x] = c.astype(np.uint8)

img = Image.fromarray(img_arr, mode="RGB")
draw = ImageDraw.Draw(img, "RGBA")

# inner fissures тонкие внутри камней
for y in range(18, tileH-12, 52):
    for x in range(0, tileW, 76):
        if h(x*0.31 + y*0.47) < 0.56:
            continue
        length = 10 + int(h(x*1.9+y)*11)
        x1 = x + int((h(x*2.1)-0.5)*7)
        y1 = y + int(length*0.5)
        x2 = x1 + int((h(x*2.7)-0.5)*7)
        y2 = y + length
        for shift in (-tileW, 0, tileW):
            sx = x + shift
            sx1 = x1 + shift
            sx2 = x2 + shift
            if -20 < sx < tileW+20:
                draw.line([(sx, y), (sx1, y1)], fill=(8,8,9, int(42*h(x))), width=1)
                draw.line([(sx1, y1), (sx2, y2)], fill=(8,8,9, int(42*h(y))), width=1)

# cyan crystals — яркие кучки, больше в центре как на референсе
for x in range(0, tileW, 42):
    for y in range(18, tileH-18, 46):
        # центральная зона чуть чаще
        centerBias = 0.04 if 70 < y < 190 else 0
        thr = 0.86 - centerBias
        if h(x*1.9 + y*1.3) < thr:
            continue
        is_teal = h(x*2.1+y) > 0.48
        # ярче чем раньше — как на Gemini
        col = (62, 255, 210) if is_teal else (78, 220, 200)
        a = 0.28 + h(x*2.1)*0.22
        # иногда кластер из 3-4 точек рядом
        cluster = 1 + int(h(x*1.3+y)*2)  # 1-3 extra
        for shift in (-tileW, 0, tileW):
            sx = x + shift
            if -8 < sx < tileW+8 and 0 <= y < tileH:
                # glow
                draw.rectangle([sx-1, y-1, sx+3, y+3], fill=(col[0], col[1], col[2], int(a*0.14*255)))
                draw.rectangle([sx, y, sx+2, y+2], fill=(col[0], col[1], col[2], int(a*255)))
                draw.rectangle([sx+1, y, sx+2, y+1], fill=(col[0], col[1], col[2], int(a*0.65*255)))
                # extra dots рядом
                for k in range(cluster):
                    ox = int((h(sx*1.7+k)-0.5)*10)
                    oy = int((h(y*1.3+k)-0.5)*8)
                    if h(sx+k+y) > 0.55:
                        draw.rectangle([sx+ox, y+oy, sx+ox+1, y+oy+1], fill=(col[0], col[1], col[2], int(a*0.85*255)))

# vertical wooden supports — как на референсе: две балки ~25% и 75% + края
for beam_x in [38, 128, 384, 472]:
    beam_w = 7
    # тень
    draw.rectangle([beam_x-1, 0, beam_x+beam_w+1, tileH], fill=(13, 11, 9, 255))
    draw.rectangle([beam_x, 0, beam_x+beam_w, tileH], fill=(72, 48, 32, 255))
    draw.rectangle([beam_x, 0, beam_x+1, tileH], fill=(102, 72, 46, 255))
    draw.rectangle([beam_x+beam_w-1, 0, beam_x+beam_w, tileH], fill=(42, 28, 18, 255))
    for y in range(10, tileH, 16):
        if h(beam_x*0.4 + y*0.7) > 0.64:
            draw.rectangle([beam_x+1, y, beam_x+2, y+3], fill=(42,28,18,255))

# horizontal broken planks — посередине как на референсе ~65%
by = int(tileH*0.66)
# тень под настилом
draw.rectangle([0, by-2, tileW, by+10], fill=(18, 16, 14, 180))
# доски фрагментированные
for x in range(-12, tileW+12, 28):
    if h(x*0.31+by) < 0.18:
        continue  # пропуск — щель
    pw = 18 + int(h(x*0.9)*14)  # 18-32
    # wrap
    for shift in (-tileW, 0, tileW):
        sx = x + shift
        if -30 < sx < tileW+30:
            # тень доски
            draw.rectangle([sx-1, by-1, sx+pw+1, by+6], fill=(14,12,10,255))
            draw.rectangle([sx, by, sx+pw, by+5], fill=(124, 84, 42, 255))
            draw.rectangle([sx, by, sx+pw, by+1], fill=(162, 118, 62, 255))
            draw.rectangle([sx, by+4, sx+pw, by+5], fill=(72, 48, 28, 255))
            # гвоздь
            if h(sx) > 0.55:
                draw.rectangle([sx+4, by+2, sx+5, by+3], fill=(52, 42, 32,255))

# rope coil bottom right
for shift in (-tileW, 0, tileW):
    rx = 410 + shift
    ry = tileH - 38
    if -20 < rx < tileW+20:
        draw.ellipse([rx, ry, rx+16, ry+11], fill=(18,16,14, 160))
        draw.ellipse([rx+4, ry-3, rx+13, ry+6], fill=(36,28,22, 140))
        draw.ellipse([rx+6, ry+3, rx+10, ry+7], fill=(10,10,11, 100))
        # блик
        draw.ellipse([rx+7, ry+4, rx+9, ry+6], fill=(62,48,32, 90))

# faint dust
for x in range(0, tileW, 36):
    for y in range(0, tileH, 40):
        if h(x*0.7 + y*0.9) > 0.72:
            for shift in (-tileW, 0, tileW):
                sx = x + shift
                if -2 < sx < tileW+2:
                    draw.point((sx, y), fill=(110, 98, 84, 16))

img = img.convert("RGB")
img.save("public/background/mine_tile.png", "PNG")
print("saved", img.size)
