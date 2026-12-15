import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import './sun-moon-ambience.css';
import { isBoardPieceDragging } from './boardDrag';

/**
 * Hoạt ảnh nền Sun & Moon Goddess. Ảnh nền là một cảnh pixel 640x360 phủ kín khung nhìn (cover, neo đáy; máy tính
 * căn giữa, điện thoại: Ngày lệch trái 12%, Đêm lệch phải 88%), nên mọi hiệu ứng đặt theo toạ độ gốc của cảnh
 * (x, y trong 640x360) và CSS quy đổi sang khung nhìn (xem sun-moon-ambience.css). Toạ độ đo trên
 * web/scripts/skin-decor/sun_moon_page.py và sun_moon_figures.py; sprite vẽ bằng sun_moon_fx.py.
 *
 * - Ngày (Nhật Điện trên biển mây, tấp nập): tia thần quang quanh mặt trời sáng tối luân phiên, cờ đuôi nheo bay trên
 *   trán tường điện thờ và đỉnh tháp, lửa bốn lò cháy bập bùng và bắn tàn, vòng kinh tuyến của nghi thiên cầu quay,
 *   biển mây trôi, phướn đỏ ánh lụa, bụi vàng lấp lánh. Thỉnh thoảng đàn bồ câu bay ngang, đoàn người hành hương đi qua
 *   sân, và hoa giấy rơi từ dây cờ.
 * - Đêm (nhà trăng khuyết của Nguyệt thần, yên tĩnh): sao nhấp nháy, sao băng, đom đóm, hoa tím rơi từ cây trăng,
 *   cửa sổ và đèn nhà ấm lên, đèn đá ven đường, gợn nước trên hồ, cột sáng rọi tượng lung linh, hào quang nữ thần quỳ
 *   lơ lửng trong lòng trăng thở chậm, khói nhang bay lên từ bàn thờ dưới chân tượng, nến lập loè, đèn làng xa,
 *   sương mỏng sát đất. Cá thỉnh thoảng nhảy khỏi mặt hồ rồi rơi xuống, toé nước nhẹ và gợn sóng ở hai đầu.
 *   Thỉnh thoảng người giữ đền mở cửa bước ra, cầm đèn đi theo đường đá tới chân tượng, quỳ cầu nguyện (nữ thần và
 *   bàn thờ sáng lên, đốm sáng bay lên trăng), cúi lạy rồi đi về nhà.
 * - Rê chuột (hoặc chạm trên điện thoại) vào vật trong cảnh: mặt trời, tượng Nhật thần, bốn lò lửa, nghi thiên cầu,
 *   điện thờ (bồ câu bay khỏi mái); trăng (sao băng), tượng Nguyệt thần, bàn thờ (nến bùng, khói nhang cuộn), ngôi
 *   nhà, cây trăng (mưa hoa), hai mép hồ (cá nhảy), hai đèn đá. Một quầng sáng nhẹ đi theo con trỏ trên nền.
 */

export type SunMoonMode = 'day' | 'night';
type Random = () => number;

export const DOVES = { first: 3000, every: [9000, 16000] as const, length: 9000 };
export const PROCESSION = { first: 6000, every: [10000, 20000] as const, length: 26000 };
export const CONFETTI = { first: 12000, every: [16000, 28000] as const, length: 7000 };
export const SHOOTING = { first: 4000, every: [9000, 18000] as const, length: 2000 };
/** Người giữ đền: một vòng đi ra, cầu nguyện, đi về mất 43 giây (khớp keyframes wcs-keeper-* trong CSS). */
export const KEEPER = { first: 5000, every: [12000, 26000] as const, length: 43000 };
/** Cá nhảy khỏi mặt hồ: một cú nhảy 1.6 giây (khớp keyframes wcs-leap), lượt chẵn có thêm một con nhảy theo. */
export const FISH = { first: 2500, every: [2500, 6000] as const, length: 2600 };
/** Một phản ứng khi rê chuột chạy trọn vẹn trong bấy nhiêu ms, rồi mới chạy lại được. */
export const POKE_MS = 2600;

/** Vật rê chuột được, theo toạ độ gốc của cảnh: tâm và bán kính. */
export const HOTSPOTS: Record<SunMoonMode, Record<string, [number, number, number]>> = {
  day: {
    sun: [330, 46, 30],
    statue: [150, 190, 40],
    temple: [50, 110, 36],
    'fire-a': [474, 222, 18],
    'fire-b': [600, 232, 14],
    'fire-c': [86, 278, 12],
    'fire-d': [214, 278, 12],
    armillary: [545, 208, 36],
  },
  night: {
    moon: [438, 52, 26],
    statue: [560, 150, 46],
    altar: [574, 302, 18],
    house: [62, 210, 56],
    tree: [140, 84, 52],
    'pond-l': [214, 322, 20],
    'pond-r': [446, 322, 20],
    'lamp-l': [168, 314, 10],
    'lamp-r': [486, 314, 10],
  },
};

/** Phần cảnh lệch ra ngoài khung nhìn: máy tính căn giữa; điện thoại Ngày lệch trái 12%, Đêm lệch phải 88%. */
export const pan = (mode: SunMoonMode, w: number) => (w <= 767 ? (mode === 'day' ? 0.12 : 0.88) : 0.5);

const vars = (v: Record<string, string | number>) => v as unknown as CSSProperties;
const at = (x: number, y: number, extra: Record<string, string | number> = {}) => vars({ '--x': x, '--y': y, ...extra });

/** Toạ độ con trỏ trên khung nhìn -> toạ độ gốc của cảnh (cùng công thức cover/neo đáy với CSS). */
export function toScene(mode: SunMoonMode, clientX: number, clientY: number, w: number, h: number): [number, number] {
  const s = Math.max(w / 640, h / 360);
  const ox = (w - 640 * s) * pan(mode, w);
  return [(clientX - ox) / s, 360 - (h - clientY) / s];
}

export function hotspotAt(mode: SunMoonMode, x: number, y: number): string | null {
  for (const [id, [cx, cy, r]] of Object.entries(HOTSPOTS[mode])) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) return id;
  }
  return null;
}

/** Mở một màn sau first ms, kéo dài length ms, rồi nghỉ một khoảng ngẫu nhiên trong every. */
function useBurst(first: number, every: readonly [number, number], length: number, random: Random): number | null {
  const [n, setN] = useState<number | null>(null);
  const [lo, hi] = every;
  useEffect(() => {
    let count = 0;
    let timer = 0;
    const next = () => { timer = window.setTimeout(start, lo + random() * (hi - lo)); };
    const end = () => { setN(null); next(); };
    const start = () => {
      if (document.hidden) { next(); return; }
      count += 1;
      setN(count);
      timer = window.setTimeout(end, length);
    };
    timer = window.setTimeout(start, first);
    return () => window.clearTimeout(timer);
  }, [first, lo, hi, length, random]);
  return n;
}

/** Theo dõi con trỏ trên cả trang: vào vùng một vật thì "chọc" vật đó (chạy trọn POKE_MS), và dời quầng sáng theo. */
function usePokes(mode: SunMoonMode, light: React.RefObject<HTMLElement | null>) {
  const [pokes, setPokes] = useState<Record<string, number>>({});
  useEffect(() => {
    let frame = 0;
    let last: PointerEvent | null = null;
    let inside: string | null = null;
    let count = 0;
    const busy: Record<string, number> = {};
    const timers: number[] = [];
    const run = () => {
      frame = 0;
      if (!last || isBoardPieceDragging()) return;
      const { clientX, clientY } = last;
      if (light.current) {
        light.current.style.transform = `translate(${clientX}px, ${clientY}px)`;
        light.current.dataset.on = '';
      }
      const [x, y] = toScene(mode, clientX, clientY, window.innerWidth, window.innerHeight);
      const id = hotspotAt(mode, x, y);
      if (id === inside) return;
      inside = id;
      if (!id || busy[id]) return;
      count += 1;
      busy[id] = count;
      setPokes((p) => ({ ...p, [id]: count }));
      timers.push(window.setTimeout(() => {
        delete busy[id];
        setPokes((p) => { const { [id]: _, ...rest } = p; return rest; });
      }, POKE_MS));
    };
    const move = (e: PointerEvent) => {
      if (isBoardPieceDragging()) return;
      last = e;
      if (!frame) frame = window.requestAnimationFrame(run);
    };
    const leave = () => {
      inside = null;
      if (!isBoardPieceDragging() && light.current) delete light.current.dataset.on;
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      if (frame) window.cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [mode, light]);
  return pokes;
}

function Poke({ id, pokes, children }: { id: string; pokes: Record<string, number>; children: ReactNode }) {
  const n = pokes[id];
  if (n === undefined) return null;
  return <div className={`wcs-poke wcs-poke-${id}`} key={n}>{children}</div>;
}

const glow = (x: number, y: number, r: number, cls: string, extra: Record<string, string | number> = {}) => (
  <i key={`${cls}-${x}-${y}`} className={`wcs-glow ${cls}`} style={at(x, y, { '--r': r, ...extra })} />
);

/** Tàn lửa bay lên từ một điểm: n hạt, mỗi hạt một nhịp. */
const sparks = (x: number, y: number, n: number, cls = 'wcs-spark', spread = 3) =>
  Array.from({ length: n }, (_, i) => (
    <i key={`${cls}-${x}-${i}`} className={cls} style={at(x + ((i * 5) % (spread * 2 + 1)) - spread, y, { '--i': i, '--w': 1, '--h': 1 })} />
  ));

// ------------------------------------------------------------------ Ngày

/** Lò lửa: (tâm x, đáy ngọn lửa y, cỡ sprite, rộng, cao) như brazier() trong sun_moon_page.py. */
const BRAZIERS: [number, number, string, number, number][] = [
  [474, 236, '125', 35, 52], [600, 244, '90', 27, 39], [214, 289, '80', 25, 35], [86, 289, '80', 25, 35],
];
/** Cột cờ đuôi nheo: chân cột cắm ở đỉnh trán tường điện thờ và đỉnh tháp tiêm bia. */
const PENNANTS: [number, number][] = [[50, 54], [620, 52]];
/** Bụi vàng lấp lánh, dồn về hai bên (giữa trang đã có bàn cờ che). */
const GLITTER: [number, number][] = [[118, 40], [176, 96], [240, 60], [30, 214], [112, 250], [254, 196], [400, 70],
  [470, 150], [520, 96], [580, 182], [636, 230], [410, 250], [16, 140], [300, 252]];
/** Điểm trên hai dây cờ (dây trên và dây dưới), nơi hoa giấy rơi xuống, gần hai đầu. */
const bunting = (x0: number, y0: number, x1: number, y1: number, sag: number, u: number): [number, number] =>
  [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
const CONFETTI_FROM: [number, number][] = [0.06, 0.12, 0.18, 0.24, 0.8, 0.86, 0.92].flatMap((u) => [
  bunting(50, 55, 620, 62, 62, u), bunting(104, 87, 614, 120, 46, u),
]);

function Day({ random, pokes }: { random: Random; pokes: Record<string, number> }) {
  const doves = useBurst(DOVES.first, DOVES.every, DOVES.length, random);
  const parade = useBurst(PROCESSION.first, PROCESSION.every, PROCESSION.length, random);
  const confetti = useBurst(CONFETTI.first, CONFETTI.every, CONFETTI.length, random);
  const flock = (key: string | number, x: number, y: number, dir: 'ltr' | 'rtl' | 'up', n = 7) => (
    <div className="wcs-doves" data-dir={dir} key={key} style={at(x, y)}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={vars({ '--i': i, '--dy': ((i * 37) % 19) - 9, '--dx': (i * 13) % 23 })}><b /></i>
      ))}
    </div>
  );
  return (
    <>
      {glow(330, 46, 92, 'wcs-sun-halo')}
      <i className="wcs-rays wcs-rays-a" style={at(220, -64, { '--w': 220, '--h': 220 })} />
      <i className="wcs-rays wcs-rays-b" style={at(220, -64, { '--w': 220, '--h': 220 })} />
      {PENNANTS.map(([x, y], i) => <i key={i} className="wcs-pennant" style={at(x - 32, y - 23, { '--w': 34, '--h': 24, '--i': i })} />)}
      <i className="wcs-sheen" style={at(22, 101, { '--w': 14, '--h': 82 })} />
      <i className="wcs-sheen" style={at(58, 101, { '--w': 14, '--h': 82, '--i': 1 })} />
      <div className="wcs-fog wcs-haze" style={at(0, 228, { '--h': 30 })} />
      <div className="wcs-fog wcs-haze wcs-haze-low" style={at(0, 252, { '--h': 30 })} />
      {glow(150, 147, 30, 'wcs-disc')}
      <i className="wcs-beam" style={at(140, 0, { '--w': 20, '--h': 140 })} />
      <i className="wcs-meridian" style={at(509, 172, { '--w': 72, '--h': 72 })} />
      {glow(545, 208, 22, 'wcs-orb')}
      {BRAZIERS.map(([x, y, size, w, h], i) => (
        <span key={i}>
          {glow(x, y - h * 0.35, w * 1.3, 'wcs-fire-glow', { '--i': i })}
          <i className={`wcs-flame wcs-flame-${size}`} style={at(x - w / 2, y - h + 1, { '--w': w, '--h': h, '--i': i })} />
          {sparks(x, y - h * 0.6, 4, 'wcs-ember')}
        </span>
      ))}
      {GLITTER.map(([x, y], i) => <i key={i} className="wcs-glint wcs-gold" style={at(x - 3, y - 3, { '--i': i, '--w': 7, '--h': 7 })} />)}
      {doves !== null && flock(`d${doves}`, doves % 2 ? -20 : 660, 70 + (doves % 3) * 22, doves % 2 ? 'ltr' : 'rtl')}
      {parade !== null && (
        <div className="wcs-parade" data-dir={parade % 2 ? 'ltr' : 'rtl'} key={`p${parade}`} style={at(parade % 2 ? -24 : 650, 331)}>
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className="wcs-pilgrim" style={vars({ '--i': i, '--row': i % 3 })} />
          ))}
        </div>
      )}
      {confetti !== null && (
        <div className="wcs-confetti" key={`c${confetti}`}>
          {CONFETTI_FROM.map(([x, y], i) => <i key={i} className={`wcs-c${i % 3}`} style={at(x, y + 6, { '--i': i, '--w': 2, '--h': 2 })} />)}
        </div>
      )}

      <Poke id="sun" pokes={pokes}>
        {glow(330, 46, 120, 'wcs-flare wcs-sun')}
        <i className="wcs-rays wcs-rays-flash" style={at(220, -64, { '--w': 220, '--h': 220 })} />
      </Poke>
      <Poke id="statue" pokes={pokes}>
        {glow(150, 147, 46, 'wcs-flare wcs-sun')}
        <i className="wcs-beam wcs-beam-flash" style={at(138, 0, { '--w': 24, '--h': 140 })} />
        {sparks(150, 160, 10, 'wcs-mote wcs-gold', 18)}
      </Poke>
      <Poke id="temple" pokes={pokes}>
        {flock('t', 30, 70, 'up', 6)}
        {glow(50, 75, 24, 'wcs-flare wcs-sun')}
      </Poke>
      {BRAZIERS.map(([x, y, , w, h], i) => (
        <Poke key={i} id={`fire-${'abcd'[i]}`} pokes={pokes}>
          {glow(x, y - h * 0.4, w * 2, 'wcs-flare wcs-fire')}
          {sparks(x, y - h * 0.5, 10, 'wcs-spark wcs-gold', 6)}
        </Poke>
      ))}
      <Poke id="armillary" pokes={pokes}>
        <i className="wcs-meridian wcs-spin" style={at(509, 172, { '--w': 72, '--h': 72 })} />
        {glow(545, 208, 40, 'wcs-flare wcs-sun')}
      </Poke>
    </>
  );
}

// ------------------------------------------------------------------ Đêm

/** Sao lớn nhấp nháy, dồn về hai bên và phía trên. */
const STARS: [number, number][] = [[20, 12], [212, 20], [254, 120], [300, 18], [356, 92], [520, 20], [610, 40], [624, 120],
  [470, 120], [250, 170], [390, 160], [600, 210]];
/** Đom đóm: nhiều ở chân nhà, bờ hồ hai bên và quanh tượng. */
const FIREFLIES: [number, number][] = [[130, 270], [160, 300], [20, 316], [60, 334], [200, 288], [236, 332], [440, 300],
  [470, 330], [500, 290], [610, 300], [630, 332], [590, 250], [520, 230], [250, 250], [120, 236], [40, 270]];
/** Hoa tím rơi từ cây trăng. */
/** Đèn chùa tháp và cửa sổ làng xa (far_village trong sun_moon_page.py), lập loè chậm. */
const VILLAGE: [number, number][] = [[302, 203], [302, 235], [381, 257], [411, 259], [437, 257], [469, 258], [604, 257], [636, 259]];
const BLOOMS: [number, number][] = [[18, 96], [44, 110], [70, 92], [96, 118], [122, 104], [150, 122], [176, 98], [204, 116],
  [228, 128], [60, 130]];
/** Ánh đèn của nhà: bốn cửa sổ tròn và hai đèn treo (moon_house trong sun_moon_figures.py). */
const WINDOWS: [number, number][] = [[22, 150], [6, 204], [40, 240], [66, 104], [137, 127], [116, 261]];
const LAMPS: [number, number][] = [[168, 318], [486, 318]];
const RIPPLES: [number, number][] = [[206, 318], [452, 324], [238, 330]];
/** Chỗ cá nhảy trên hai phần hồ không bị bàn cờ che: (x, y mặt nước lúc nhảy lên, hướng 1 phải -1 trái, loại 0 bạc 1 chép). */
export const JUMPS: [number, number, 1 | -1, 0 | 1][] = [
  [208, 320, 1, 0], [452, 324, -1, 1], [236, 330, 1, 1], [430, 316, -1, 0], [196, 326, 1, 1], [470, 320, -1, 0],
];
/** Cá bay một quãng 30 điểm ảnh theo hướng của nó trước khi rơi lại xuống nước. */
const LEAP = 30;
/** Bàn thờ dưới chân tượng (moon_offerings trong sun_moon_figures.py): ba đầu nhang và hai ngọn nến. */
const INCENSE: [number, number][] = [[571, 283], [574, 281], [578, 284]];
const CANDLES: [number, number][] = [[552, 294], [596, 294]];
/** Tâm hào quang nữ thần quỳ trong lòng trăng (goddess trong sun_moon_figures.py). */
const GODDESS: [number, number] = [572, 134];

/** Một con cá nhảy: toé nước và gợn sóng chỗ nhảy lên, cá bay theo đường cong, rồi toé nước chỗ rơi xuống. */
function Leap({ x, y, d, kind, t = 0 }: { x: number; y: number; d: 1 | -1; kind: 0 | 1; t?: number }) {
  const end = x + d * LEAP;
  return (
    <>
      <i className="wcs-splash" style={at(x - 9, y - 9, { '--w': 18, '--h': 10, '--t': `${t}s` })} />
      <i className="wcs-ripple wcs-leap-ripple" style={at(x - 20, y - 5, { '--w': 40, '--h': 10, '--t': `${t}s` })} />
      <i className="wcs-fish" style={at(x - 7, y - 6, { '--w': 14, '--h': 8, '--d': d, '--k': kind, '--t': `${t}s` })} />
      <i className="wcs-splash" style={at(end - 9, y - 9, { '--w': 18, '--h': 10, '--t': `${t + 1.25}s` })} />
      <i className="wcs-ripple wcs-leap-ripple" style={at(end - 20, y - 5, { '--w': 40, '--h': 10, '--t': `${t + 1.3}s` })} />
    </>
  );
}

/** Người giữ đền: khung 20x28, chân ở điểm (10, 27); toạ độ đường đi nằm trong keyframes wcs-keeper-path. */
function Keeper() {
  return (
    <div className="wcs-keeping">
      {glow(88, 276, 30, 'wcs-door')}
      <div className="wcs-keeper" style={at(-10, -27, { '--w': 20, '--h': 28 })}>
        <div className="wcs-face">
          <i className="wcs-lantern-glow" />
          <i className="wcs-keeper-walk" />
          <i className="wcs-keeper-pose" />
        </div>
      </div>
      {glow(564, 136, 72, 'wcs-pray-glow')}
      {glow(GODDESS[0], GODDESS[1], 30, 'wcs-pray-glow wcs-pray-goddess')}
      {glow(574, 298, 22, 'wcs-pray-glow wcs-pray-altar')}
      <i className="wcs-pray-ring" style={at(528, 321, { '--w': 20, '--h': 6 })} />
      {sparks(543, 309, 6, 'wcs-pray-mote', 4)}
    </div>
  );
}

function Night({ random, pokes }: { random: Random; pokes: Record<string, number> }) {
  const shooting = useBurst(SHOOTING.first, SHOOTING.every, SHOOTING.length, random);
  const keeper = useBurst(KEEPER.first, KEEPER.every, KEEPER.length, random);
  const fish = useBurst(FISH.first, FISH.every, FISH.length, random);
  const jump = (n: number, t = 0) => {
    const [x, y, d, kind] = JUMPS[(n - 1) % JUMPS.length];
    return <Leap key={`f${n}-${t}`} x={x} y={y} d={d} kind={kind} t={t} />;
  };
  const star = (key: string | number, x: number, y: number) => (
    <i key={key} className="wcs-shooting" style={at(x, y, { '--w': 48, '--h': 16 })} />
  );
  const SKY = [[300, 30], [560, 14], [200, 54], [420, 120]];
  return (
    <>
      {glow(438, 52, 56, 'wcs-moon-halo')}
      {STARS.map(([x, y], i) => <i key={i} className="wcs-star" style={at(x - 3, y - 3, { '--i': i, '--w': 7, '--h': 7 })} />)}
      <i className="wcs-pillar" style={at(540, 0, { '--w': 44, '--h': 300 })} />
      {sparks(562, 280, 6, 'wcs-beam-mote', 16)}
      {glow(564, 136, 60, 'wcs-crescent')}
      {glow(GODDESS[0], GODDESS[1], 30, 'wcs-aura')}
      {sparks(GODDESS[0], 156, 5, 'wcs-aura-mote', 10)}
      {INCENSE.map(([x, y], i) => <i key={i} className="wcs-incense" style={at(x - 6, y - 25, { '--i': i, '--w': 12, '--h': 26 })} />)}
      {INCENSE.map(([x, y], i) => glow(x, y + 1, 3, 'wcs-ember-tip', { '--i': i }))}
      {CANDLES.map(([x, y], i) => glow(x, y, 9, 'wcs-candle', { '--i': i }))}
      {VILLAGE.map(([x, y], i) => glow(x, y, 4, 'wcs-far-light', { '--i': i }))}
      {glow(88, 276, 22, 'wcs-doorway')}
      {WINDOWS.map(([x, y], i) => glow(x, y, 16, 'wcs-window', { '--i': i }))}
      {LAMPS.map(([x, y], i) => glow(x, y, 16, 'wcs-lamp', { '--i': i }))}
      {BLOOMS.map(([x, y], i) => <i key={i} className="wcs-bloom" style={at(x, y, { '--i': i, '--w': 2, '--h': 2 })} />)}
      {RIPPLES.map(([x, y], i) => <i key={i} className="wcs-ripple" style={at(x - 20, y - 5, { '--i': i, '--w': 40, '--h': 10 })} />)}
      {FIREFLIES.map(([x, y], i) => (
        <span key={i}>
          {glow(x, y, 5, `wcs-firefly${i % 3 === 0 ? ' wcs-warm' : ''}`, { '--i': i })}
        </span>
      ))}
      <div className="wcs-fog wcs-mist" style={at(0, 318, { '--h': 28 })} />
      {fish !== null && jump(fish)}
      {fish !== null && fish % 2 === 0 && jump(fish + 2, 0.55)}
      {keeper !== null && <Keeper key={`k${keeper}`} />}
      {shooting !== null && star(`s${shooting}`, ...(SKY[(shooting - 1) % SKY.length] as [number, number]))}

      <Poke id="moon" pokes={pokes}>
        {glow(438, 52, 80, 'wcs-flare wcs-silver')}
        {star('m', 470, 30)}
      </Poke>
      <Poke id="statue" pokes={pokes}>
        {glow(564, 136, 80, 'wcs-flare wcs-silver')}
        {glow(GODDESS[0], GODDESS[1], 34, 'wcs-flare wcs-moonfire')}
        {sparks(GODDESS[0], 160, 10, 'wcs-mote wcs-silver', 14)}
      </Poke>
      <Poke id="altar" pokes={pokes}>
        {CANDLES.map(([x, y]) => glow(x, y, 16, 'wcs-flare wcs-warm'))}
        {INCENSE.map(([x, y], i) => <i key={i} className="wcs-incense wcs-puff" style={at(x - 6, y - 25, { '--i': i, '--w': 12, '--h': 26 })} />)}
        {sparks(574, 300, 8, 'wcs-mote wcs-warm', 20)}
      </Poke>
      <Poke id="house" pokes={pokes}>
        {WINDOWS.map(([x, y]) => glow(x, y, 24, 'wcs-flare wcs-warm'))}
        {glow(88, 276, 36, 'wcs-flare wcs-warm')}
      </Poke>
      <Poke id="tree" pokes={pokes}>
        {BLOOMS.concat(BLOOMS.map(([x, y]) => [x + 9, y - 14] as [number, number])).map(([x, y], i) => (
          <i key={i} className="wcs-bloom wcs-shower" style={at(x, y, { '--i': i, '--w': 2, '--h': 2 })} />
        ))}
      </Poke>
      {(['pond-l', 'pond-r'] as const).map((id) => {
        const [x, y] = HOTSPOTS.night[id];
        return (
          <Poke key={id} id={id} pokes={pokes}>
            <i className="wcs-ripple wcs-once" style={at(x - 20, y - 5, { '--w': 40, '--h': 10 })} />
            {glow(x, y, 16, 'wcs-flare wcs-silver')}
            <Leap x={x - (id === 'pond-l' ? 8 : -8)} y={y} d={id === 'pond-l' ? 1 : -1} kind={id === 'pond-l' ? 1 : 0} />
          </Poke>
        );
      })}
      {LAMPS.map(([x, y], i) => (
        <Poke key={i} id={`lamp-${'lr'[i]}`} pokes={pokes}>
          {glow(x, y, 26, 'wcs-flare wcs-moonfire')}
          {sparks(x, y - 2, 6, 'wcs-spark wcs-silver', 3)}
        </Poke>
      ))}
    </>
  );
}

export default function SunMoonAmbience({ mode, random }: { mode: SunMoonMode; random: Random }) {
  const light = useRef<HTMLElement | null>(null);
  const pokes = usePokes(mode, light);
  const hot = Object.keys(pokes);
  return (
    <div className="wca wca-sunmoon" data-mode={mode} data-hot={hot.length ? hot.join(' ') : undefined} aria-hidden="true">
      <div className="wcs-scene">
        {mode === 'night' ? <Night random={random} pokes={pokes} /> : <Day random={random} pokes={pokes} />}
      </div>
      <i className="wcs-cursor" ref={light} />
    </div>
  );
}
