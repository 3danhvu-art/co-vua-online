import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import campusDayBase from './minimalist/campus-day-base.svg?url';
import campusDayLive from './minimalist/campus-day-live.svg?raw';
import campusNightBase from './minimalist/campus-night-base.svg?url';
import campusNightLive from './minimalist/campus-night-live.svg?raw';
import './minimalist-ambience.css';
import { isBoardPieceDragging } from './boardDrag';

/**
 * Hoạt ảnh nền skin Tối Giản (Minimalist): vector phẳng, chuyển động mượt kiểu giao diện hiện đại. Mỗi lần mở trang
 * chọn ngẫu nhiên một trong hai cảnh (skin.ts, pickScene) rồi giữ tới khi tải lại; cả hai theo nút Ngày/Đêm.
 *
 * - Vịnh băng (fjord): vách băng cắt mặt dựng thành nhiều lớp ảnh SVG xếp chồng (trời, núi xa, vách gần có nhà gỗ,
 *   mỏm đá có hải đăng). Các lớp trượt lệch nhau theo con trỏ (thị sai) nên cảnh có chiều sâu. Ngày: mặt trời đỏ
 *   thở sáng, mây trôi, nắng lấp lánh trên nước, hải âu lượn, thỉnh thoảng một đàn bay ngang. Đêm: cực quang uốn
 *   lượn, sao nhấp nháy, sao băng, đèn hải đăng quét, cửa sổ sáng ấm. Thuyền buồm và băng trôi dập dềnh, khói bếp bay.
 * - Khu Bauhaus (campus): khu kiến trúc dựng trên bàn cờ khổng lồ, nhìn isometric như mô hình kiến trúc. Đây là cảnh
 *   nhiều chuyển động nhất: các quân cờ khổng lồ chơi một ván lặp (trượt ô, đánh dấu nước vừa đi, vòng đáp), đồng hồ
 *   cờ bấm luân phiên theo lượt, người đi bộ dắt chó, người đạp xe, thang máy kính lên xuống, giàn lau kính, người
 *   vẫy tay trên ban công, cờ phướn bay, cây lắc, đài phun nước, khinh khí cầu, chim, mây; Ngày có nắng loé trên
 *   tường kính, Đêm có cửa sổ bật tắt, tầng tháp sáng dần, đèn đường, sao, máy bay chớp đèn, sao băng. Tượng mã đỏ
 *   thỉnh thoảng nhảy khỏi bệ. Ảnh base đứng yên (<img>), lớp live chèn thẳng vào trang để CSS làm hoạt ảnh.
 * - Rê chuột (hoặc chạm trên điện thoại) vào vật trong cảnh để vật phản ứng (HOTSPOTS).
 *
 * Cảnh 1440 x 900 phủ kín khung nhìn, neo đáy; máy tính căn giữa, điện thoại lệch về phía có nhiều chi tiết
 * (pan). Ảnh nền tĩnh cùng toạ độ nằm ở --page-decor (skins/minimalist.css), dùng khi bật giảm chuyển động.
 * SVG vẽ bằng web/scripts/skin-decor/minimalist_fjord.py và minimalist_campus.py.
 */

export type MinimalMode = 'day' | 'night';
export type MinimalScene = 'fjord' | 'campus';
type Random = () => number;

export const SCENE_W = 1440;
export const SCENE_H = 900;
/** Đàn hải âu bay ngang (Ngày, vịnh băng). */
export const FLOCK = { first: 5000, every: [14000, 26000] as const, length: 9000 };
/** Sao băng (Đêm, vịnh băng). */
export const SHOOTING = { first: 3500, every: [8000, 16000] as const, length: 1600 };
/** Một phản ứng khi rê chuột chạy trọn vẹn trong bấy nhiêu ms, rồi mới chạy lại được. */
export const POKE_MS = 2400;

/** Vật rê chuột được, theo toạ độ gốc của cảnh: tâm và bán kính. */
export const HOTSPOTS: Record<MinimalScene, Record<MinimalMode, Record<string, [number, number, number]>>> = {
  fjord: {
    day: { sun: [1185, 150, 80], lighthouse: [262, 560, 56], cabin: [1170, 452, 46], boat: [120, 760, 44], peak: [1390, 250, 90] },
    night: { sky: [720, 200, 170], lighthouse: [262, 560, 56], cabin: [1170, 452, 46], boat: [120, 760, 44], peak: [1390, 250, 90] },
  },
  campus: {
    day: { tower: [94, 514, 80], werk: [227, 557, 70], sun: [190, 170, 120], fountain: [395, 666, 48], clock: [1050, 845, 40], flags: [1110, 523, 60], slab: [1313, 606, 90], knight: [1106, 718, 70] },
    night: { tower: [94, 514, 80], werk: [227, 557, 70], sun: [1240, 150, 96], fountain: [395, 666, 48], clock: [1050, 845, 40], flags: [1110, 523, 60], slab: [1313, 606, 90], knight: [1106, 718, 70] },
  },
};

/** Phần cảnh lệch ra ngoài khung nhìn: máy tính căn giữa; điện thoại lệch về hải đăng (vịnh) hoặc cụm nhà bên trái (khu Bauhaus). */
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
      if (!last || isBoardPieceDragging()) return;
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
      if (isBoardPieceDragging()) return;
      last = e;
      if (!frame) frame = window.requestAnimationFrame(run);
    };
    const leave = () => {
      inside = null;
      if (isBoardPieceDragging()) return;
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

// ------------------------------------------------------------------ Khu Bauhaus

/** Độ dời trên màn hình (đơn vị cảnh) khi sang một cột (+i) hoặc một hàng (+j) của bàn cờ khổng lồ. */
export const COL: readonly [number, number] = [73.612, 42.5];
export const ROW: readonly [number, number] = [-73.612, 42.5];
export type CampusPiece = 'wr' | 'bpl' | 'wp' | 'bpr' | 'br';
type Square = readonly [number, number];
/** Ô xuất phát của các quân khổng lồ, khớp PIECES trong minimalist_campus.py. */
export const PIECE_HOME: Record<CampusPiece, Square> = { wr: [2, 11], bpl: [3, 11], wp: [4, 10], bpr: [11, 3], br: [11, 4] };
/** Ván cờ lặp lại: trắng và đen đi luân phiên, sau 8 nước mọi quân về chỗ cũ. */
export const GAME: readonly (readonly [CampusPiece, number, number])[] = [
  ['wp', 5, 10], ['bpr', 10, 3], ['wr', 2, 10], ['br', 11, 3],
  ['wp', 4, 10], ['br', 11, 4], ['wr', 2, 11], ['bpr', 11, 3],
];
/** Nhịp đi quân: nước đầu sau first ms, rồi cứ mỗi khoảng ngẫu nhiên trong every; một nước trượt trong length ms. */
export const MOVE = { first: 1800, every: [2600, 4200] as const, length: 950 };
/** Tượng mã đỏ nhảy lên rồi đáp xuống bệ. */
export const HOP = { first: 6500, every: [11000, 18000] as const, length: 1600 };
/** Máy bay đêm chớp đèn bay ngang trời. */
export const PLANE = { first: 4500, every: [14000, 24000] as const, length: 14000 };

/** Vị trí mọi quân sau `step` nước của ván lặp. */
export function gameAt(step: number): Record<CampusPiece, Square> {
  const at_ = { ...PIECE_HOME };
  const n = step % GAME.length;
  for (let k = 0; k < n; k += 1) {
    const [pc, i, j] = GAME[k]!;
    at_[pc] = [i, j];
  }
  return at_;
}

/** Ô (i, j) -> độ dời màn hình so với ô (0, 0). */
export const squareShift = (i: number, j: number): [number, number] => [i * COL[0] + j * ROW[0], i * COL[1] + j * ROW[1]];

const restart = (el: Element | null, attr: string) => {
  if (!el) return;
  el.removeAttribute(attr);
  void (el as HTMLElement).getBoundingClientRect();
  el.setAttribute(attr, '');
};

function Campus({ mode, random, pokes }: { mode: MinimalMode; random: Random; pokes: Record<string, number> }) {
  const night = mode === 'night';
  const host = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  const hop = useBurst(HOP.first, HOP.every, HOP.length, random);
  const flock = useBurst(FLOCK.first, FLOCK.every, FLOCK.length, random);
  const plane = useBurst(PLANE.first, PLANE.every, PLANE.length, random);
  const shooting = useBurst(SHOOTING.first, SHOOTING.every, SHOOTING.length, random);
  const [lo, hi] = MOVE.every;

  // Ván cờ của các quân khổng lồ: mỗi nhịp một quân trượt sang ô mới.
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      if (!document.hidden) setStep((s) => s + 1);
      timer = window.setTimeout(tick, lo + random() * (hi - lo));
    };
    timer = window.setTimeout(tick, MOVE.first);
    return () => window.clearTimeout(timer);
  }, [lo, hi, random]);

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    const pos = gameAt(step);
    for (const pc of Object.keys(PIECE_HOME) as CampusPiece[]) {
      const el = root.querySelector<SVGGElement>(`[data-pc="${pc}"]`);
      if (!el) continue;
      const [hx, hy] = squareShift(...PIECE_HOME[pc]);
      const [x, y] = squareShift(...pos[pc]);
      el.style.transform = `translate(${(x - hx).toFixed(1)}px, ${(y - hy).toFixed(1)}px)`;
    }
    if (step === 0) return;
    const [pc, ti, tj] = GAME[(step - 1) % GAME.length]!;
    const from = gameAt(step - 1)[pc];
    const tiles = root.querySelectorAll<SVGPathElement>('.c-last');
    [from, [ti, tj] as const].forEach(([i, j], k) => {
      const [x, y] = squareShift(i, j);
      if (tiles[k]) tiles[k]!.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    restart(root.querySelector(`[data-pc="${pc}"]`), 'data-moving');
    const land = root.querySelector<SVGEllipseElement>('.c-land');
    if (land) {
      const [x, y] = squareShift(ti, tj);
      land.style.setProperty('--lx', `${x.toFixed(1)}px`);
      land.style.setProperty('--ly', `${y.toFixed(1)}px`);
      restart(land, 'data-go');
    }
  }, [step, mode]);

  const last = step === 0 ? null : GAME[(step - 1) % GAME.length]!;
  const turn = last && last[0].startsWith('w') ? 'b' : 'w';
  return (
    <>
      <img className="wcm-campus-base" src={night ? campusNightBase : campusDayBase} alt="" draggable={false} />
      <div
        className="wcm-svg wcm-campus"
        ref={host}
        data-turn={turn}
        data-hop={hop !== null || pokes.knight !== undefined ? '' : undefined}
        dangerouslySetInnerHTML={{ __html: night ? campusNightLive : campusDayLive }}
      />
      {night && shooting !== null && <i key={`s${shooting}`} className="wcm-shooting" style={at(700 + (shooting % 3) * 160, 40 + (shooting % 2) * 60, 90, 2)} />}
      {night && plane !== null && (
        <i key={`p${plane}`} className="wcm-plane" data-dir={plane % 2 ? 'ltr' : 'rtl'} style={at(plane % 2 ? -40 : 1460, 60 + (plane % 3) * 30, 26, 6)}><b /></i>
      )}
      {!night && flock !== null && (
        <div className="wcm-flock" key={`f${flock}`} data-dir={flock % 2 ? 'ltr' : 'rtl'} style={at(flock % 2 ? -60 : 1480, 60 + (flock % 3) * 40)}>
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} className="wcm-gull" style={vars({ '--i': i, '--dx': (i * 23) % 70, '--dy': ((i * 37) % 30) - 15 })}><b /></i>
          ))}
        </div>
      )}
      <Poke id="sun" pokes={pokes}>
        {night
          ? <><i className="wcm-ring wcm-red" style={at(1240 - 62, 150 - 62, 124, 124)} /><i className="wcm-ring wcm-red wcm-late" style={at(1240 - 62, 150 - 62, 124, 124)} /></>
          : <><i className="wcm-ring wcm-red" style={at(190 - 94, 170 - 94, 188, 188)} /><i className="wcm-ring wcm-red wcm-late" style={at(190 - 94, 170 - 94, 188, 188)} /></>}
      </Poke>
      <Poke id="knight" pokes={pokes}>
        <i className="wcm-ring wcm-red wcm-flat" style={at(1106 - 70, 790 - 24, 140, 48)} />
      </Poke>
      <Poke id="fountain" pokes={pokes}>
        <i className="wcm-ring wcm-water wcm-flat" style={at(395 - 40, 690 - 19, 80, 38)} />
        <i className="wcm-ring wcm-water wcm-flat wcm-late" style={at(395 - 40, 690 - 19, 80, 38)} />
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
        {scene === 'campus' ? <Campus mode={mode} random={random} pokes={pokes} /> : <Fjord mode={mode} random={random} pokes={pokes} />}
      </div>
    </div>
  );
}
