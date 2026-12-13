"""Helpers to draw pixel art at native resolution, then scale with nearest neighbour."""
import math
from PIL import Image


def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.px = self.img.load()

    def put(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h and c is not None:
            self.px[x, y] = c

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[x, y]
        return (0, 0, 0, 0)

    def disc(self, cx, cy, r, c):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    self.put(x, y, c)

    def sprite(self, x0, y0, rows, pal):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in pal:
                    self.put(x0 + i, y0 + j, pal[ch])

    def outline(self, col, keep_gaps=False):
        """Add a 1px outline around opaque pixels. keep_gaps leaves narrow slits (2px or less) open."""
        add = []
        for y in range(self.h):
            for x in range(self.w):
                if self.px[x, y][3] == 0:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        if self.get(x + dx, y + dy)[3] > 0 and self.get(x + dx, y + dy) != col:
                            if keep_gaps and (self.get(x - dx, y - dy)[3] > 0 or self.get(x - 2 * dx, y - 2 * dy)[3] > 0):
                                continue
                            add.append((x, y))
                            break
        for x, y in add:
            self.px[x, y] = col

    def scaled(self, k):
        return self.img.resize((self.w * k, self.h * k), Image.NEAREST)


def bayer(x, y):
    m = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
    return (m[y % 4][x % 4] + 0.5) / 16.0


def quad_bezier(p0, p1, p2, n=60):
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        yield t, x, y


def preview(img, k, bg, path):
    """Paste art on a solid background at k times its size, for looking at it."""
    big = img.resize((img.width * k, img.height * k), Image.NEAREST)
    out = Image.new('RGBA', big.size, bg)
    out.alpha_composite(big)
    out.save(path)
