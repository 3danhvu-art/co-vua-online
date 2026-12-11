/** mulberry32: trả về số thực [0,1) và trạng thái mới. */
function step(rng: number): [value: number, rng: number] {
  const next = (rng + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

/** Số nguyên trong [lo, hi], gồm cả hai đầu. */
export function nextInt(rng: number, lo: number, hi: number): [value: number, rng: number] {
  const [v, next] = step(rng);
  return [lo + Math.floor(v * (hi - lo + 1)), next];
}

/** Bốc `count` ô khác nhau, không thuộc `exclude`, theo thứ tự bốc. */
export function pickSquares(rng: number, count: number, exclude: ReadonlySet<number>): [squares: number[], rng: number] {
  const pool: number[] = [];
  for (let s = 0; s < 64; s++) if (!exclude.has(s)) pool.push(s);
  const out: number[] = [];
  for (let i = 0; i < count && pool.length; i++) {
    const [idx, next] = nextInt(rng, 0, pool.length - 1);
    rng = next;
    out.push(pool.splice(idx, 1)[0]);
  }
  return [out, rng];
}
