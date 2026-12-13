"""Helpers for painting one coherent pixel scene in layers, back to front (dithered gradients, fog, glow, dead trees)."""
import math
import random
from PIL import Image, ImageDraw

BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def bay(x, y):
    return (BAYER[y % 4][x % 4] + 0.5) / 16.0


def hx(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def mix(c1, c2, t):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3)) + (255,)


class Layer:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
        self.px = self.img.load()

    def put(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[x, y] = c

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def a(self, x, y):
        return self.get(x, y)[3] > 0

    def poly(self, pts, c):
        self.d.polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=c)

    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle((int(x0), int(y0), int(x1) - 1, int(y1) - 1), fill=c)

    def line(self, x0, y0, x1, y1, c, w=1):
        self.d.line((int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))), fill=c, width=w)

    def disc(self, cx, cy, r, c):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if (x - cx + 0.5) ** 2 + (y - cy + 0.5) ** 2 <= r * r:
                    self.put(x, y, c)

    def rim(self, c, light_x=None, up=True, side=True):
        """Light the edges that face the sky / the light source."""
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if not self.a(x, y):
                    continue
                lit = False
                if up and not self.a(x, y - 1):
                    lit = True
                if side and light_x is not None:
                    dx = 1 if light_x > x else -1
                    if not self.a(x + dx, y) and bay(x, y) < 0.75:
                        lit = True
                if lit:
                    add.append((x, y))
        for x, y in add:
            self.px[x, y] = c

    def shade_bottom(self, c, depth, ground_y):
        """Darken (dithered) toward the ground line so things sit in the earth."""
        for y in range(max(0, ground_y - depth), min(self.h, ground_y + 1)):
            t = 1 - (ground_y - y) / depth
            for x in range(self.w):
                p = self.px[x, y]
                if p[3] and bay(x, y) < t * 0.8:
                    self.px[x, y] = c


def gradient(img, stops, y0, y1, x0=0, x1=None):
    """Dithered vertical gradient through colour stops."""
    px = img.load()
    x1 = img.width if x1 is None else x1
    n = len(stops) - 1
    for y in range(y0, y1):
        t = (y - y0) / max(1, (y1 - y0 - 1)) * n
        i = min(int(t), n - 1)
        f = t - i
        for x in range(x0, x1):
            px[x, y] = stops[i + 1] if bay(x, y) < f else stops[i]


def fog(img, color, yc, half, strength, seed=0, wave=0.0):
    """Dithered fog band blended over what is there."""
    px = img.load()
    rnd = random.Random(seed)
    ph = [rnd.random() * 6.28 for _ in range(3)]
    for x in range(img.width):
        off = wave * (math.sin(x / 37 + ph[0]) * 0.6 + math.sin(x / 13 + ph[1]) * 0.4)
        for y in range(max(0, int(yc - half - 8)), min(img.height, int(yc + half + 8))):
            d = abs(y - (yc + off)) / half
            dens = max(0.0, 1 - d * d) * strength
            if dens <= 0:
                continue
            if bay(x, y) < dens:
                p = px[x, y]
                px[x, y] = mix(p, color, 0.45)


def glow(img, cx, cy, r, color, strength, over=None):
    px = img.load()
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if not (0 <= x < img.width and 0 <= y < img.height):
                continue
            d = math.hypot(x - cx, y - cy) / r
            if d >= 1:
                continue
            dens = (1 - d) ** 1.6 * strength
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], color, 0.5)


def tree(L, x, y, length, angle, width, c, rnd, depth=0, maxd=6):
    """Twisted dead tree, recursive."""
    if depth > maxd or length < 2:
        return
    segs = 3
    cx, cy = x, y
    ang = angle
    for s in range(segs):
        ang += rnd.uniform(-0.28, 0.28)
        nx = cx + math.cos(ang) * length / segs
        ny = cy - math.sin(ang) * length / segs
        w = max(1, int(round(width * (1 - s / (segs * 2.2)))))
        L.line(cx, cy, nx, ny, c, w)
        cx, cy = nx, ny
    n = 2 if depth < 2 else rnd.choice((1, 2, 2, 3))
    for i in range(n):
        spread = rnd.uniform(0.35, 0.8) * (1 if i % 2 == 0 else -1)
        tree(L, cx, cy, length * rnd.uniform(0.55, 0.78), ang + spread, max(1, width * 0.62), c, rnd, depth + 1, maxd)


def hills(L, base, amp, freqs, c, seed, x0=0, x1=None):
    rnd = random.Random(seed)
    ph = [rnd.random() * 6.28 for _ in freqs]
    x1 = L.w if x1 is None else x1
    tops = {}
    for x in range(x0, x1):
        y = base + sum(a * math.sin(x / f + p) for (f, a), p in zip(zip(freqs, amp), ph))
        y = int(round(y))
        tops[x] = y
        L.d.line((x, y, x, L.h), fill=c)
    return tops
