"""Sprites for the Sun & Moon page ambience (web/src/ui/ambience/SunMoonAmbience.tsx), at the scene's native pixel scale.

Day (Nhật Điện on the cloud sea)
fx-rays-a.png / fx-rays-b.png   two dithered sets of god rays around the sun, offset by half a ray, cross-faded
fx-flame-{125,90,80}.png         4 flame frames per brazier size (same shape rules as the baked flame), base at the bottom middle
fx-pennant.png                   swallowtail pennant on a short pole, 3 frames of 34x24, flying left (pole on the right)
fx-dove.png                      white dove, 2 frames of 7x5 (wings up, wings down)
fx-pilgrim.png                   pilgrim walking right, 4 frames of 14x22, 3 rows of robes (banner, plain, basket)
fx-meridian.png                  one gold meridian ring of the armillary, 72x72, spun with scaleX
fx-haze-day.png                  tileable cloud haze strip that drifts along the cloud sea

Night (the Moon goddess's crescent house)
fx-maiden.png                    the goddess's keeper, 8 frames of 20x28 facing right: walk x4, stand, kneel, pray, bow
fx-fish.png                      fish leaping from the pond, 2 frames of 14x8 (tail up, tail down), 2 rows (silver, gold koi), head right
fx-splash.png                    light splash where a fish leaves or enters the water, 5 frames of 18x10
fx-incense.png                   incense smoke curling up from the altar burner, 4 frames of 12x26
fx-ripple.png                    pond ripple, 5 frames of 40x10
fx-shooting.png                  shooting star with its trail, 48x16
fx-star.png                      4-point star glint, 7x7
fx-fog-moon.png                  tileable ground mist strip
"""
import math
import random
from pathlib import Path
from PIL import Image
from scene_px import Layer, bay, hx, mix
from sun_moon_figures import outline, ellipse
from sun_moon_page import SUN, MOON, RED, RED_D, VIOLET, VIOLET_L

OUT = Path(__file__).resolve().parents[2] / 'public' / 'art' / 'skins' / 'sun-moon-goddess'


def sheet(frames):
    w, h = frames[0].size
    out = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames):
        out.paste(f, (i * w, 0))
    return out


def stack(rows):
    w, h = rows[0].size
    out = Image.new('RGBA', (w, h * len(rows)))
    for i, r in enumerate(rows):
        out.paste(r, (0, i * h))
    return out


def inked(L, ink):
    out = Image.new('RGBA', (L.w, L.h))
    out.alpha_composite(outline(L, ink).img)
    out.alpha_composite(L.img)
    return out


# ------------------------------------------------------------------ Day

def rays(offset):
    """God rays around the sun: thin dithered wedges from r 30 to 110, centre at (110, 110)."""
    S = 220
    L = Layer(S, S)
    c = SUN['g3']
    for y in range(S):
        for x in range(S):
            dx, dy = x - S / 2, y - S / 2
            d = math.hypot(dx, dy)
            if d < 28 or d > 108:
                continue
            a = math.atan2(dy, dx)
            band = max(0.0, math.cos(a * 12 + offset)) ** 6
            fade = min(1, (d - 28) / 14) * (1 - (d - 28) / 80) ** 1.2
            if bay(x, y) < band * fade * 0.9:
                L.put(x, y, c if band > 0.6 else SUN['m2'])
    return L.img


def flame_frame(size, seed, grow):
    w, h = 11 * size, 30 * size * grow
    fw, fh = int(2 * w + 8), int(30 * size * 1.3 + 4)
    L = Layer(fw, fh)
    cx, base = fw / 2, fh - 1
    rnd = random.Random(seed)
    for _ in range(int(h * w * 1.7)):
        u = rnd.random()
        y = base - u * h
        half = w * (1 - u) ** 0.8 * (0.6 + 0.4 * math.sin(u * 7 + seed))
        x = cx + rnd.uniform(-half, half) + math.sin(u * 5 + seed) * 2.4 * u
        col = SUN['g3'] if abs(x - cx) < half * 0.35 and u < 0.6 else SUN['g2'] if abs(x - cx) < half * 0.7 else SUN['g1'] if u < 0.85 else RED
        L.put(x, y, col)
    # one or two loose tongues above the tip
    for k in range(2):
        tx = cx + rnd.uniform(-w * 0.5, w * 0.5)
        ty = base - h - rnd.uniform(1, 5) * size
        L.put(tx, ty, SUN['g1'])
        L.put(tx, ty - 1, RED)
    return L.img


def flames(size):
    return sheet([flame_frame(size, s, g) for s, g in ((21, 1.08), (34, 1.2), (47, 1.0), (58, 1.15))])


def pennant():
    frames = []
    for f in range(3):
        L = Layer(34, 24)
        L.line(32, 2, 32, 23, SUN['sh0'])
        L.put(32, 1, SUN['g2'])
        for x in range(31, 3, -1):
            u = (31 - x) / 28
            wave = math.sin(u * 5.2 + f * 2.1) * (1 + 2.2 * u)
            top = 3 + wave + u * 1.5
            bot = 10 - u * 2.5 + wave
            if u > 0.82:  # swallowtail notch
                mid = (top + bot) / 2
                notch = (u - 0.82) / 0.18 * (bot - top) * 0.5
                for y in range(int(round(top)), int(round(bot)) + 1):
                    if abs(y - mid) < notch:
                        continue
                    L.put(x, y, RED)
                continue
            for y in range(int(round(top)), int(round(bot)) + 1):
                col = RED if y > top + 1 else mix(RED, SUN['g2'], 0.45)
                if u < 0.18:
                    col = SUN['g1']
                L.put(x, y, col)
            if 0.3 < u < 0.42:
                L.put(x, int(round((top + bot) / 2)), SUN['g2'])
        frames.append(inked(L, SUN['ink']))
    return sheet(frames)


def dove():
    white, shade = hx('#ffffff'), hx('#e3d4b6')
    up = [(0, 3), (1, 2), (2, 1), (3, 2), (4, 2), (5, 1), (6, 0), (2, 3), (3, 3), (4, 3), (5, 3)]
    down = [(0, 1), (1, 2), (2, 3), (3, 2), (4, 2), (5, 3), (6, 4), (2, 2), (3, 3), (4, 3), (5, 2)]
    frames = []
    for pts in (up, down):
        L = Layer(7, 5)
        for (x, y) in pts:
            L.put(x, y, white)
        L.put(3, 3, shade)
        L.put(6 if pts is up else 6, 2, SUN['g1'])  # beak
        frames.append(L.img)
    return sheet(frames)


def pilgrim_frame(robe, trim, carry, f):
    L = Layer(14, 22)
    skin, hair, ink = hx('#c7995e'), SUN['sh0'], SUN['ink']
    x, y = 6, 21
    bob = 1 if f in (1, 3) else 0
    sway = (0, 1, 0, -1)[f]
    P = Layer(14, 22)
    P.poly([(x - 2, y - 9 - bob), (x + 2, y - 9 - bob), (x + 3 + sway, y - 1), (x - 3 + sway, y - 1)], robe)
    P.rect(x - 2, y - 6 - bob, x + 3, y - 5 - bob, trim)
    P.line(x - 3 + sway, y - 1, x + 3 + sway, y - 1, trim)
    feet = ((-2, 2), (-1, 1), (-3, 3), (-1, 1))[f]
    P.put(x + feet[0], y, ink)
    P.put(x + feet[1], y, ink)
    P.disc(x + 0.5, y - 11 - bob, 2, skin)
    P.rect(x - 1, y - 13 - bob, x + 2, y - 11 - bob, hair)
    P.put(x - 1, y - 11 - bob, hair)
    P.put(x + 3, y - 7 - bob + (f % 2), skin)
    if carry == 'banner':
        P.line(x + 3, y - 20 - bob, x + 3, y - 2 - bob, ink)
        P.rect(x + 4, y - 20 - bob, x + 8, y - 14 - bob + (f % 2), trim)
        P.put(x + 6, y - 17 - bob, hx('#fff9cc'))
    if carry == 'basket':
        P.rect(x + 1, y - 9 - bob, x + 5, y - 6 - bob, SUN['g0'])
        P.put(x + 2, y - 10 - bob, SUN['g2'])
    L.img.alpha_composite(outline(P, ink).img)
    L.img.alpha_composite(P.img)
    return L.img


def pilgrims():
    rows = [((SUN['m2'], SUN['g1'], 'banner')), ((RED, SUN['g2'], None)), ((SUN['g1'], SUN['m2'], 'basket'))]
    return stack([sheet([pilgrim_frame(r, t, c, f) for f in range(4)]) for (r, t, c) in rows])


def meridian():
    L = Layer(72, 72)
    for k in range(720):
        a = math.radians(k / 2)
        for t in (0, 1):
            x = 36 + math.cos(a) * (34 - t)
            y = 36 + math.sin(a) * (34 - t)
            L.put(x, y, SUN['g2'] if t == 0 else SUN['g1'])
    for k in range(0, 360, 30):  # degree ticks
        a = math.radians(k)
        L.put(36 + math.cos(a) * 32, 36 + math.sin(a) * 32, SUN['g3'])
    return L.img


def strip(w, h, cols, dens, seed):
    L = Layer(w, h)
    for y in range(h):
        t = y / (h - 1)
        prof = math.sin(math.pi * t) ** 1.4
        for x in range(w):
            a = 2 * math.pi * x / w
            n = (math.sin(a * 2 + seed) + 0.6 * math.sin(a * 5 + seed * 2) + 0.35 * math.sin(a * 11 + seed * 3)) / 1.95
            d = prof * dens * (0.55 + 0.45 * n)
            if bay(x, y) < d:
                L.put(x, y, cols[0] if bay(x + 1, y + 2) < d * 0.5 else cols[1])
    return L.img


# ------------------------------------------------------------------ Night

HAIR, HAIR_D = hx('#e8f9ff'), hx('#9fc2e6')
ROBE, ROBE_L, ROBE_D = MOON['o0'], MOON['o1'], MOON['sh1']
TRIM, GOLD = MOON['o2'], MOON['gold']
SKIN_M = hx('#f2dcc8')
LAMP, LAMP_L = MOON['l2'], MOON['l3']


def maiden(pose, f=0):
    """Keeper of the moon house, facing right, feet on row 27. pose: walk, stand, kneel, pray, bow."""
    P = Layer(20, 28)
    g = 27
    if pose in ('walk', 'stand'):
        bob = 1 if pose == 'walk' and f in (1, 3) else 0
        hem = (0, 1, 0, -1)[f] if pose == 'walk' else 0
        top = g - 14 - bob
        # robe: narrow at the waist, wide at the hem, back edge trails
        P.poly([(8, top), (12, top), (14 + hem, g - 1), (5 + hem, g - 1)], ROBE)
        P.poly([(8, top), (9, top), (6 + hem, g - 1), (5 + hem, g - 1)], ROBE_D)
        P.line(5 + hem, g - 1, 14 + hem, g - 1, TRIM)
        P.line(10, top + 1, 12 + hem, g - 2, ROBE_L)
        P.rect(8, top + 3, 13, top + 4, GOLD)  # sash
        feet = ((6, 13), (9, 11), (7, 12), (9, 11))[f] if pose == 'walk' else (9, 11)
        P.put(feet[0], g, ROBE_D)
        P.put(feet[1], g, ROBE_D)
        # torso and head
        P.rect(8, top - 4, 12, top, ROBE)
        P.rect(8, top - 4, 9, top, ROBE_D)
        hy = top - 8
        P.disc(11, hy, 3, SKIN_M)
        P.disc(9, hy - 1, 3, HAIR)
        P.rect(10, hy - 4, 13, hy - 2, HAIR)  # fringe
        P.rect(8, hy - 1, 10, hy + 3, HAIR)
        P.put(13, hy, SKIN_M)
        P.put(12, hy + 1, SKIN_M)
        P.put(13, hy - 1, SKIN_M)
        P.put(12, hy, MOON['ink'])  # eye
        # long hair down the back, swaying
        sway = (0, 1, 1, 0)[f] if pose == 'walk' else 0
        for k, yy in enumerate(range(hy, top + 7)):
            xx = 7 - k // 3 - (sway if k > 4 else 0)
            P.put(xx, yy, HAIR if k % 4 else HAIR_D)
            P.put(xx + 1, yy, HAIR_D)
        # crescent hairpin
        P.put(9, hy - 4, GOLD)
        P.put(8, hy - 3, GOLD)
        # arm forward holding a little lantern on a cord
        swing = (0, 1, 0, -1)[f] if pose == 'walk' else 0
        P.line(11, top - 3, 14, top + 1, ROBE_L)
        P.put(14, top + 2, SKIN_M)
        lx = 15 + swing
        P.put(lx, top + 3, MOON['o2'])
        P.rect(lx - 1, top + 4, lx + 2, top + 8, LAMP)
        P.put(lx, top + 5, LAMP_L)
        P.put(lx, top + 6, LAMP_L)
    else:
        # kneeling: lower body folded, lantern set on the ground in front
        top = g - 9
        P.poly([(6, top), (12, top), (15, g - 1), (4, g - 1)], ROBE)
        P.poly([(6, top), (7, top), (5, g - 1), (4, g - 1)], ROBE_D)
        P.line(4, g - 1, 15, g - 1, TRIM)
        P.put(3, g, ROBE_D)
        P.rect(7, top + 1, 12, top + 2, GOLD)
        P.rect(16, g - 3, 19, g, LAMP)
        P.put(17, g - 2, LAMP_L)
        P.put(17, g - 4, MOON['o2'])
        lean = 2 if pose == 'bow' else 0
        P.rect(7 + lean // 2, top - 5, 11 + lean // 2, top, ROBE)
        P.rect(7 + lean // 2, top - 5, 8 + lean // 2, top, ROBE_D)
        hy = top - 8 + (3 if pose == 'bow' else 0)
        hx0 = 10 + lean
        P.disc(hx0 + 1, hy, 3, SKIN_M)
        P.disc(hx0 - 1, hy - 1, 3, HAIR)
        P.rect(hx0, hy - 4, hx0 + 3, hy - 2, HAIR)
        P.rect(hx0 - 2, hy - 1, hx0, hy + 3, HAIR)
        if pose != 'bow':
            P.put(hx0 + 3, hy, SKIN_M)
            P.put(hx0 + 2, hy + 1, SKIN_M)
            P.put(hx0 + 2, hy, MOON['ink'])
        for k, yy in enumerate(range(hy, top + 6)):
            xx = hx0 - 3 - k // 3
            P.put(xx, yy, HAIR if k % 4 else HAIR_D)
            P.put(xx + 1, yy, HAIR_D)
        P.put(hx0 - 1, hy - 4, GOLD)
        P.put(hx0 - 2, hy - 3, GOLD)
        if pose == 'pray':
            # hands raised together above the head toward the statue
            P.line(10, top - 4, 13, hy - 4, ROBE_L)
            P.line(11, top - 4, 14, hy - 4, ROBE_L)
            P.rect(13, hy - 6, 15, hy - 3, SKIN_M)
        elif pose == 'bow':
            P.rect(hx0 + 3, top - 1, hx0 + 5, top + 1, SKIN_M)
        else:
            P.line(10, top - 3, 13, top - 2, ROBE_L)
            P.put(13, top - 3, SKIN_M)
            P.put(13, top - 2, SKIN_M)
    return inked(P, MOON['ink'])


def maidens():
    return sheet([maiden('walk', f) for f in range(4)] + [maiden('stand'), maiden('kneel'), maiden('pray'), maiden('bow')])


def fish_frame(body, belly, fin, f):
    """Cá nhìn ngang, đầu bên phải, 14x8; khung f uốn đuôi lên (0) hoặc xuống (1)."""
    L = Layer(14, 8)
    ellipse(L, 7.5, 4, 4.2, 2.1, body)
    L.rect(5, 5, 11, 6, belly)
    L.put(12, 4, body)
    L.put(12, 5, belly)
    L.put(10, 3, hx('#0b1838'))  # mắt
    ty = -1 if f == 0 else 1
    L.poly([(4, 4), (1, 2 + ty), (1, 6 + ty)], fin)
    L.put(7, 1, fin)
    L.put(8, 1, fin)
    L.put(8, 7, fin)
    L.put(9, 2, MOON['l3'])  # ánh trăng trên lưng
    return inked(L, hx('#0b1838'))


def fish():
    rows = [(hx('#9cc4ee'), hx('#e6f3ff'), hx('#5d8fd0')),   # cá bạc
            (hx('#f2a65a'), hx('#fff0d8'), hx('#e86a3a'))]   # cá chép vàng cam
    return stack([sheet([fish_frame(b, be, fi, f) for f in range(2)]) for (b, be, fi) in rows])


def splash():
    """Toé nước nhẹ: 5 khung 18x10, giọt bắn lên thành hình quạt rồi rơi."""
    frames = []
    drops = [(-6, 2.2), (-3, 3.2), (0, 3.8), (3, 3.2), (6, 2.2), (-8, 1.2), (8, 1.2)]
    for k in range(5):
        L = Layer(18, 10)
        t = (k + 0.8) / 5.2
        for (vx, vy) in drops:
            x = 9 + vx * t
            y = 9 - vy * 8 * t * (1 - t) * 1.0 - (0 if k < 4 else -1)
            if y < 10:
                L.put(x, y, MOON['l3'] if k < 3 else MOON['l2'])
                if k < 2:
                    L.put(x, y + 1, MOON['l2'])
        if k < 3:
            L.rect(9 - 2 - k, 9, 9 + 3 + k, 10, MOON['l2'])
        frames.append(L.img)
    return sheet(frames)


def incense():
    """Khói nhang mảnh, 4 khung 12x26, cuộn lượn dần lên và tan; đáy là đầu nhang."""
    frames = []
    for k in range(4):
        L = Layer(12, 26)
        for i in range(26):
            y = 25 - i
            u = i / 25
            x = 6 + math.sin(i * 0.38 + k * 1.57) * (0.6 + u * 3.2)
            if bay(int(x), y) < 0.95 - u * 0.75:
                L.put(x, y, mix(MOON['l3'], MOON['l1'], u))
        frames.append(L.img)
    return sheet(frames)


def ripple():
    frames = []
    for k in range(5):
        L = Layer(40, 10)
        rx, ry = 4 + k * 3.8, 1.2 + k * 0.8
        c = mix(MOON['l2'], MOON['o1'], k / 5)
        for d in range(360):
            a = math.radians(d)
            if (k >= 3) and (d // 20) % 2:
                continue
            L.put(20 + math.cos(a) * rx, 5 + math.sin(a) * ry, c)
        frames.append(L.img)
    return sheet(frames)


def shooting():
    L = Layer(48, 16)
    for i in range(40):
        x, y = 44 - i, 2 + i * 0.3
        a = 1 - i / 40
        c = mix(MOON['l1'], MOON['l3'], a)
        if bay(x, int(y)) < a + 0.2:
            L.put(x, y, c)
        if i < 10:
            L.put(x, y + 1, mix(MOON['l2'], MOON['l3'], a))
    L.disc(45, 2.5, 1.5, MOON['l3'])
    return L.img


def star():
    L = Layer(7, 7)
    for d in (1, 2, 3):
        c = MOON['l3'] if d == 1 else MOON['l2'] if d == 2 else MOON['l1']
        for (dx, dy) in ((d, 0), (-d, 0), (0, d), (0, -d)):
            L.put(3 + dx, 3 + dy, c)
    L.put(3, 3, hx('#ffffff'))
    return L.img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rays(0).save(OUT / 'fx-rays-a.png', optimize=True)
    rays(math.pi).save(OUT / 'fx-rays-b.png', optimize=True)
    for size, name in ((1.25, '125'), (0.9, '90'), (0.8, '80')):
        flames(size).save(OUT / f'fx-flame-{name}.png', optimize=True)
    pennant().save(OUT / 'fx-pennant.png', optimize=True)
    dove().save(OUT / 'fx-dove.png', optimize=True)
    pilgrims().save(OUT / 'fx-pilgrim.png', optimize=True)
    meridian().save(OUT / 'fx-meridian.png', optimize=True)
    strip(320, 30, (hx('#ffffff'), hx('#fbefd6')), 0.55, 1.3).save(OUT / 'fx-haze-day.png', optimize=True)
    maidens().save(OUT / 'fx-maiden.png', optimize=True)
    fish().save(OUT / 'fx-fish.png', optimize=True)
    splash().save(OUT / 'fx-splash.png', optimize=True)
    incense().save(OUT / 'fx-incense.png', optimize=True)
    ripple().save(OUT / 'fx-ripple.png', optimize=True)
    shooting().save(OUT / 'fx-shooting.png', optimize=True)
    star().save(OUT / 'fx-star.png', optimize=True)
    strip(320, 28, (MOON['o1'], MOON['o0']), 0.5, 2.1).save(OUT / 'fx-fog-moon.png', optimize=True)


if __name__ == '__main__':
    main()
