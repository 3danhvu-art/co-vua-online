"""Procedural five-petal sakura sprite: notched petals that meet at a gold centre."""
import math

def blossom_rows(size, rot=0.0):
    c = size / 2
    R = size / 2 - 0.3
    rows = []
    for y in range(size):
        row = ''
        for x in range(size):
            dx, dy = x + 0.5 - c, y + 0.5 - c
            r = math.hypot(dx, dy)
            th = math.degrees(math.atan2(dy, dx)) - rot
            d = min(abs(((th - (-90 + 72 * k)) + 180) % 360 - 180) for k in range(5))
            prof = math.cos(math.radians(min(d * 2.5, 90))) ** 0.55 * R
            notch = d < 7 and r > 0.78 * R
            ch = '.'
            if r < 0.2 * R:
                ch = 'Y'
            elif r < 0.36 * R:
                ch = 'c'
            elif r <= prof and not notch:
                ch = 'D' if (dx * 0.7 + dy * 0.7) > 0.25 * R and r > 0.55 * R else 'P'
            row += ch
        rows.append(row)
    return rows

if __name__ == '__main__':
    for s in (7, 9, 11, 13):
        print(s); print('\n'.join(blossom_rows(s))); print()
