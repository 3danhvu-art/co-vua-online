import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import gridDay from './minimalist/grid-day.svg?raw';
import gridNight from './minimalist/grid-night.svg?raw';
import './minimalist-ambience.css';

/**
 * Hoạt ảnh nền skin Tối Giản (Minimalist): vector phẳng, chuyển động mượt kiểu giao diện hiện đại. Mỗi lần mở trang
 * chọn ngẫu nhiên một trong hai cảnh (skin.ts, pickScene) rồi giữ tới khi tải lại; cả hai theo nút Ngày/Đêm.
 *
 * - Vịnh băng (fjord): vách băng cắt mặt dựng thành nhiều lớp ảnh SVG xếp chồng (trời, núi xa, vách gần có nhà gỗ,
 *   mỏm đá có hải đăng). Các lớp trượt lệch nhau theo con trỏ (thị sai) nên cảnh có chiều sâu. Ngày: mặt trời đỏ
 *   thở sáng, mây trôi, nắng lấp lánh trên nước, hải âu lượn, thỉnh thoảng một đàn bay ngang. Đêm: cực quang uốn
 *   lượn, sao nhấp nháy, sao băng, đèn hải đăng quét, cửa sổ sáng ấm. Thuyền buồm và băng trôi dập dềnh, khói bếp bay.
 * - Lưới Bauhaus (grid): các hình trượt vào theo lưới khi mở trang, rồi kim đồng hồ quay quanh mặt trời, vạch đỏ chạy
 *   trên thanh mực, sọc đổi màu lần lượt, hạt thoi nhịp theo biểu tượng nước đi; thỉnh thoảng một quân mã đỏ nhảy
 *   chữ L trên lưới. Các hình cũng lệch theo con trỏ.
 * - Rê chuột (hoặc chạm trên điện thoại) vào vật trong cảnh để vật phản ứng (HOTSPOTS).
 *
 * Cảnh 1440 x 900 phủ kín khung nhìn, neo đáy; máy tính căn giữa, điện thoại lệch về phía có nhiều chi tiết
 * (pan). Ảnh nền tĩnh cùng toạ độ nằm ở --page-decor (skins/minimalist.css), dùng khi bật giảm chuyển động.
 * SVG vẽ bằng web/scripts/skin-decor/minimalist_fjord.py và minimalist_grid.py.
 */

export type MinimalMode = 'day' | 'night';
export type MinimalScene = 'fjord' | 'grid';
type Random = () => number;

export const SCENE_W = 1440;
export const SCENE_H = 900;
/** Đàn hải âu bay ngang (Ngày, vịnh băng). */
export const FLOCK = { first: 5000, every: [14000, 26000] as const, length: 9000 };
/** Sao băng (Đêm, vịnh băng). */
export const SHOOTING = { first: 3500, every: [8000, 16000] as const, length: 1600 };
/** Quân mã đỏ nhảy chữ L trên lưới (lưới Bauhaus). */
export const KNIGHT = { first: 4000, every: [9000, 17000] as const, length: 2400 };
/** Một phản ứng khi rê chuột chạy trọn vẹn trong bấy nhiêu ms, rồi mới chạy lại được. */
export const POKE_MS = 2400;

/** Vật rê chuột được, theo toạ độ gốc của cảnh: tâm và bán kính. */
export const HOTSPOTS: Record<MinimalScene, Record<MinimalMode, Record<string, [number, number, number]>>> = {
  fjord: {
    day: { sun: [1185, 150, 80], lighthouse: [262, 560, 56], cabin: [1170, 452, 46], boat: [120, 760, 44], peak: [1390, 250, 90] },
    night: { sky: [720, 200, 170], lighthouse: [262, 560, 56], cabin: [1170, 452, 46], boat: [120, 760, 44], peak: [1390, 250, 90] },
  },
  grid: {
    day: { sun: [260, 250, 130], diamond: [1215, 620, 80], dot: [1328, 428, 40], half: [1360, 290, 100], checker: [100, 700, 70], ring: [380, 710, 44] },
    night: { sun: [260, 250, 130], diamond: [1215, 620, 80], dot: [1328, 428, 40], half: [1360, 290, 100], checker: [100, 700, 70], ring: [380, 710, 44] },
  },
};

/** Phần cảnh lệch ra ngoài khung nhìn: máy tính căn giữa; điện thoại lệch về hải đăng (vịnh) hoặc mép trái (lưới). */
export const pan = (scene: MinimalScene, w: number) => (w <= 767 ? (scene === 'fjord' ? 0.12 : 0) : 0.5);

/** Toạ độ con trỏ trên khung nhìn -> toạ độ gốc của cảnh (cùng công thức cover/neo đáy với CSS). */
export function toScene(scene: MinimalScene, clientX: number, clientY: number, w: number, h: number): [number, number] {
  const s = Math.max(w / SCENE_W, h / SCENE_H);
  const ox = (w - SCENE_W * s) * pan(scene, w);
  return [(clientX - ox) / s, SCENE_H - (h - clientY) / s];
}

export function hotspotAt(scene: MinimalScene, mode: MinimalMode, x: number, y: number): string | null {
  for (const [id, [cx, cy, r]] of Object.entries(HOTSPOTS[scene][mode])) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) return id;
  }
  return null;
}

const vars = (v: Record<string, string | number>) => v as unknown as CSSProperties;
const at = (x: number, y: number, w = 1, h = 1, extra: Record<string, string | number> = {}) =>
  vars({ '--x': x, '--y': y, '--w': w, '--h': h, ...extra });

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

/**
 * Theo dõi con trỏ trên cả trang: dời cảnh theo thị sai (--mx, --my từ -1 tới 1 so với giữa màn hình), vào vùng một
 * vật thì "chọc" vật đó (chạy trọn POKE_MS).
 */
function usePointer(scene: MinimalScene, mode: MinimalMode, stage: React.RefObject<HTMLElement | null>) {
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
      if (!last) return;
      const { clientX, clientY } = last;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const el = stage.current;
      if (el && last.pointerType !== 'touch') {
        el.style.setProperty('--mx', ((clientX / w) * 2 - 1).toFixed(3));
        el.style.setProperty('--my', ((clientY / h) * 2 - 1).toFixed(3));
      }
      const [x, y] = toScene(scene, clientX, clientY, w, h);
      const id = hotspotAt(scene, mode, x, y);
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
      last = e;
      if (!frame) frame = window.requestAnimationFrame(run);
    };
    const leave = () => {
      inside = null;
      stage.current?.style.setProperty('--mx', '0');
      stage.current?.style.setProperty('--my', '0');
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
  }, [scene, mode, stage]);
  return pokes;
}

function Poke({ id, pokes, children }: { id: string; pokes: Record<string, number>; children: ReactNode }) {
  const n = pokes[id];
  if (n === undefined) return null;
  return <div className={`wcm-poke wcm-poke-${id}`} key={n}>{children}</div>;
}

const glow = (x: number, y: number, r: number, cls: string, extra: Record<string, string | number> = {}) => (
  <i key={`${cls}-${x}-${y}`} className={`wcm-glow ${cls}`} style={at(x - r, y - r, r * 2, r * 2, extra)} />
);

// ------------------------------------------------------------------ Vịnh băng

const ART = '/art/skins/minimalist/scene/';
/** Lớp ảnh và độ sâu thị sai (đơn vị cảnh khi con trỏ ở mép màn hình). */
const LAYERS: [string, number][] = [['sky', 2], ['far', 5], ['near', 14], ['head', 20]];
/** Mây (Ngày): tâm đáy và bề rộng, khớp minimalist_fjord.py. */
const CLOUDS: [number, number, number][] = [[160, 95, 90], [360, 165, 60], [930, 110, 70], [1300, 300, 55]];
/** Băng trôi: mép nước (x, y) và nửa bề rộng. */
const FLOES: [number, number, number][] = [[340, 840, 30], [1075, 820, 26], [1335, 865, 38], [1180, 760, 16]];
/** Sao lớn nhấp nháy (Đêm), dồn về hai bên và phía trên. */
const STARS: [number, number][] = [[60, 40], [210, 92], [330, 30], [470, 70], [560, 24], [880, 48], [1000, 96], [1090, 30],
  [1240, 60], [1330, 120], [1420, 40], [420, 300], [980, 330], [640, 360], [1060, 380], [150, 520]];
/** Cửa sổ nhà gỗ và nhà người gác hải đăng. */
const WINDOWS: [number, number][] = [[1178, 459], [1191, 459], [314, 606]];
const LAMP: [number, number] = [262, 497];
const CHIMNEY: [number, number] = [1163, 418];
/** Điểm tuyết loé trên vách băng bên phải khi rê chuột. */
const GLINTS: [number, number][] = [[1372, 210], [1404, 236], [1350, 290], [1418, 300], [1330, 350], [1392, 330], [1300, 420]];

function Fjord({ mode, random, pokes }: { mode: MinimalMode; random: Random; pokes: Record<string, number> }) {
  const night = mode === 'night';
  const flock = useBurst(FLOCK.first, FLOCK.every, FLOCK.length, random);
  const shooting = useBurst(SHOOTING.first, SHOOTING.every, SHOOTING.length, random);
  const layer = (name: string, d: number, children?: ReactNode) => (
    <div key={name} className={`wcm-layer wcm-${name}`} style={vars({ '--d': d })}>
      <img className="wcm-art" src={`${ART}fjord-${mode}-${name}.svg`} alt="" draggable={false} />
      {children}
    </div>
  );
  const sky = night ? (
    <>
      <i className="wcm-aurora" style={at(0, 40, 1440, 420)} />
      <i className="wcm-aurora wcm-aurora-b" style={at(0, 40, 1440, 420)} />
      {STARS.map(([x, y], i) => <i key={i} className="wcm-star" style={at(x - 3, y - 3, 6, 6, { '--i': i })} />)}
      {shooting !== null && <i key={`s${shooting}`} className="wcm-shooting" style={at(1000 + (shooting % 3) * 120, 60 + (shooting % 2) * 50, 90, 2)} />}
      <Poke id="sky" pokes={pokes}>
        <i className="wcm-aurora wcm-aurora-flare" style={at(0, 40, 1440, 420)} />
        <i className="wcm-shooting" style={at(700, 90, 90, 2)} />
      </Poke>
    </>
  ) : (
    <>
      {glow(1185, 150, 120, 'wcm-sun-halo')}
      {CLOUDS.map(([x, y, w], i) => {
        const s = w / 96;
        return <i key={i} className="wcm-cloud" style={at(x - 100 * s, y - 32 * s, 200 * s, 40 * s, { '--i': i })} />;
      })}
      <Poke id="sun" pokes={pokes}>
        <i className="wcm-ring wcm-red" style={at(1185 - 60, 150 - 60, 120, 120)} />
        <i className="wcm-ring wcm-red wcm-late" style={at(1185 - 60, 150 - 60, 120, 120)} />
      </Poke>
    </>
  );
  const near = (
    <>
      {[0, 1, 2, 3].map((i) => <i key={i} className="wcm-puff" style={at(CHIMNEY[0] - 4, CHIMNEY[1] - 4, 8, 8, { '--i': i })} />)}
      {night && WINDOWS.slice(0, 2).map(([x, y], i) => glow(x, y, 14, 'wcm-window', { '--i': i }))}
      <Poke id="cabin" pokes={pokes}>
        {WINDOWS.slice(0, 2).map(([x, y]) => glow(x, y, 22, 'wcm-flare wcm-warm'))}
        {[0, 1, 2].map((i) => <i key={i} className="wcm-puff wcm-puff-big" style={at(CHIMNEY[0] - 4, CHIMNEY[1] - 4, 8, 8, { '--i': i })} />)}
      </Poke>
      <Poke id="peak" pokes={pokes}>
        {GLINTS.map(([x, y], i) => <i key={i} className="wcm-glint" style={at(x - 6, y - 6, 12, 12, { '--i': i })} />)}
      </Poke>
    </>
  );
  const head = (
    <>
      {glow(LAMP[0], LAMP[1], night ? 34 : 18, night ? 'wcm-lamp wcm-red' : 'wcm-lamp wcm-warm')}
      {night && glow(WINDOWS[2]![0], WINDOWS[2]![1], 12, 'wcm-window', { '--i': 2 })}
      {night && <i className="wcm-beam" style={at(LAMP[0], LAMP[1] - 70, 640, 140)} />}
      <Poke id="lighthouse" pokes={pokes}>
        {glow(LAMP[0], LAMP[1], 60, `wcm-flare ${night ? 'wcm-red' : 'wcm-warm'}`)}
        <i className="wcm-beam wcm-beam-flash" style={at(LAMP[0], LAMP[1] - 70, 640, 140)} />
      </Poke>
    </>
  );
  return (
    <>
      {layer('sky', 2, sky)}
      {layer('far', 5)}
      {layer('near', 14, near)}
      {layer('head', 20, head)}
      <div className="wcm-layer wcm-water" style={vars({ '--d': 0 })}>
        <i className="wcm-shimmer" style={at(0, 705, 1440, 200)} />
        <i className="wcm-shimmer wcm-shimmer-b" style={at(0, 712, 1440, 200)} />
        {!night && <i className="wcm-glitter" style={at(1150, 715, 70, 170)} />}
        {!night && <Poke id="sun" pokes={pokes}><i className="wcm-glitter wcm-glitter-flash" style={at(1150, 715, 70, 170)} /></Poke>}
      </div>
      <div className="wcm-layer wcm-front" style={vars({ '--d': 26 })}>
        <div className="wcm-sail" style={at(90, 728, 60, 70)}>
          <i className="wcm-boat" style={vars({ backgroundImage: `url('${ART}fjord-${mode}-boat.svg')` })} data-rock={pokes.boat !== undefined ? '' : undefined} />
          {night && glow(11, 54, 10, 'wcm-lantern')}
        </div>
        {FLOES.map(([x, y, w], i) => {
          const s = w / 52;
          return (
            <i key={i} className="wcm-floe" style={at(x - 50 * s, y - 46 * s, 100 * s, 50 * s,
              { '--i': i, backgroundImage: `url('${ART}fjord-${mode}-floe.svg')` })} />
          );
        })}
        {!night && [[250, 250], [280, 232], [302, 262]].map(([x, y], i) => (
          <i key={i} className="wcm-gull wcm-gull-loop" style={at(x! - 12, y! - 6, 24, 12, { '--i': i })}><b /></i>
        ))}
        {!night && flock !== null && (
          <div className="wcm-flock" key={`f${flock}`} data-dir={flock % 2 ? 'ltr' : 'rtl'} style={at(flock % 2 ? -60 : 1480, 200 + (flock % 3) * 40)}>
            {Array.from({ length: 6 }, (_, i) => (
              <i key={i} className="wcm-gull" style={vars({ '--i': i, '--dx': (i * 23) % 70, '--dy': ((i * 37) % 30) - 15 })}><b /></i>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ------------------------------------------------------------------ Lưới Bauhaus

/** Ô xuất phát và hai bước chữ L của quân mã (toạ độ ô lưới 40 px), luân phiên mỗi lần nhảy. */
const KNIGHT_PATHS: [number, number, number, number][] = [[480, 200, 80, 40], [920, 640, -80, -40], [520, 560, 40, -80], [880, 320, -40, 80]];

function Grid({ mode, random, pokes }: { mode: MinimalMode; random: Random; pokes: Record<string, number> }) {
  const knight = useBurst(KNIGHT.first, KNIGHT.every, KNIGHT.length, random);
  const path = knight === null ? null : KNIGHT_PATHS[(knight - 1) % KNIGHT_PATHS.length]!;
  return (
    <>
      <div className="wcm-svg" dangerouslySetInnerHTML={{ __html: mode === 'night' ? gridNight : gridDay }} />
      {path && (
        <i key={`k${knight}`} className="wcm-knight" style={at(path[0] - 10, path[1] - 10, 20, 20, { '--kx': path[2], '--ky': path[3] })} />
      )}
      <Poke id="sun" pokes={pokes}>
        <i className="wcm-ring wcm-red" style={at(260 - 118, 250 - 118, 236, 236)} />
        <i className="wcm-ring wcm-red wcm-late" style={at(260 - 118, 250 - 118, 236, 236)} />
      </Poke>
      <Poke id="ring" pokes={pokes}>
        <i className="wcm-ring wcm-red" style={at(380 - 34, 710 - 34, 68, 68)} />
      </Poke>
      <Poke id="dot" pokes={pokes}>
        <i className="wcm-ring wcm-red" style={at(1328 - 28, 428 - 28, 56, 56)} />
      </Poke>
    </>
  );
}

export default function MinimalistAmbience({ scene, mode, random }: { scene: MinimalScene; mode: MinimalMode; random: Random }) {
  const stage = useRef<HTMLDivElement | null>(null);
  const pokes = usePointer(scene, mode, stage);
  const hot = Object.keys(pokes);
  return (
    <div className="wca wca-min" data-scene={scene} data-mode={mode} aria-hidden="true">
      <div className="wcm-stage" ref={stage} data-hot={hot.length ? hot.join(' ') : undefined}>
        {scene === 'grid' ? <Grid mode={mode} random={random} pokes={pokes} /> : <Fjord mode={mode} random={random} pokes={pokes} />}
      </div>
    </div>
  );
}
