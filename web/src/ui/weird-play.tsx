/**
 * Weird local (two players, one screen): loadout setup and the play table.
 * Presentational: Dev's web/src/weird/WeirdLocal.tsx owns the state and the rules from shared/.
 */
import { type ReactNode, useId } from 'react';
import { Icon, Panel, PixelDialog } from './components';
import { ABILITY, type AbilityCode, AbilityBadges, CATEGORY_NAME, CATEGORY_ORDER, type PieceCode, SIDE_NAME, type Side } from './game-data';
import { type LogEntry, LogPanel, PiecePanel, type PieceInfo } from './match';
import './weird-play.css';

export type PresetView = { id: string; name: string; white: Readonly<Partial<Record<string, readonly AbilityCode[]>>> };
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

const ABILITIES = (Object.keys(ABILITY) as AbilityCode[]).sort(
  (a, b) => CATEGORY_ORDER.indexOf(ABILITY[a].category) - CATEGORY_ORDER.indexOf(ABILITY[b].category),
);
const BACK: readonly PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
const FILES = 'abcdefgh';
const KIND: Record<PieceType, string> = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };

/** Structural copy of shared's Weird piece, so the UI does not depend on the engine. */
export type WeirdPieceLike = { color: Side; type: PieceType | 'z'; abilities: readonly AbilityCode[] };

/**
 * Board array (index 0 = a1, 63 = h8) -> PixelBoard props: sprites, ability badges, corner tags.
 * `badges(i)` chooses which abilities to show on square index i (the caller hides what the viewer may not see).
 * A Zombie ('z') is drawn as its colour's pawn with the tag "Z".
 */
export function weirdBoardView(board: readonly (WeirdPieceLike | null)[], badges: (i: number) => readonly AbilityCode[]) {
  const pieces: Record<string, PieceCode> = {};
  const abilities: Record<string, readonly AbilityCode[]> = {};
  const tags: Record<string, { text: string; label: string }> = {};
  board.forEach((p, i) => {
    if (!p) return;
    const sq = FILES[i % 8] + (Math.floor(i / 8) + 1);
    pieces[sq] = `${p.color}${p.type === 'z' ? 'p' : p.type}`;
    const shown = badges(i);
    if (shown.length) abilities[sq] = shown;
    if (p.type === 'z') tags[sq] = { text: 'Z', label: 'Zombie' };
  });
  return { pieces, abilities, tags };
}

/** White's loadout as the given side sees it (rank 1 -> 8, 2 -> 7). */
function forSide(preset: PresetView, side: Side) {
  const flip: Record<string, string> = { '1': '8', '2': '7' };
  return side === 'w'
    ? preset.white
    : Object.fromEntries(Object.entries(preset.white).map(([sq, codes]) => [sq[0] + flip[sq[1]], codes]));
}

function summary(preset: PresetView) {
  const entries = Object.entries(preset.white).filter(([, codes]) => codes?.length);
  const count = Object.fromEntries(ABILITIES.map((a) => [a, entries.filter(([, c]) => c!.includes(a)).length])) as Record<AbilityCode, number>;
  return { pieces: entries.length, pawns: entries.filter(([sq]) => sq[1] === '2').length, count };
}

/** Two home ranks of one side with the preset's abilities, laid out as on the board (White at the bottom). */
function LoadoutStrip({ preset, side, pieceSrc }: { preset: PresetView; side: Side; pieceSrc: (c: PieceCode) => string }) {
  const loadout = forSide(preset, side);
  const ranks = side === 'w' ? ['2', '1'] : ['8', '7'];
  return (
    <div className="wcw-strip" role="img" aria-label={`Xem trước bộ ${preset.name} của bên ${SIDE_NAME[side]}`}>
      {ranks.map((rank, r) =>
        [...FILES].map((file, f) => {
          const sq = file + rank;
          const type: PieceType = rank === '2' || rank === '7' ? 'p' : BACK[f];
          const codes = loadout[sq] ?? [];
          return (
            <span key={sq} className={`wcw-strip-sq ${(f + r + (side === 'w' ? 0 : 1)) % 2 ? 'd' : 'l'}${codes.length ? ' on' : ''}`}>
              <img className="px" src={pieceSrc(`${side}${type}`)} alt="" width={40} height={40} />
              {codes.length > 0 && <AbilityBadges abilities={codes} side={side} />}
            </span>
          );
        }),
      )}
    </div>
  );
}

function PresetCard({ preset, side, name, checked, onPick }: {
  preset: PresetView; side: Side; name: string; checked: boolean; onPick: () => void;
}) {
  const s = summary(preset);
  return (
    <label className={`wcw-preset${checked ? ' on' : ''}`}>
      <input type="radio" name={name} value={preset.id} checked={checked} onChange={onPick} />
      <span className="wcw-preset-head">
        <strong>{preset.name}</strong>
        <span className="wcw-preset-tick" aria-hidden>{checked ? '✓' : ''}</span>
      </span>
      <span className="wcw-preset-meta">{s.pieces} quân có ability · {s.pawns} tốt</span>
      <span className="wcw-preset-count">
        {ABILITIES.filter((a) => s.count[a]).map((a) => (
          <span key={a} title={ABILITY[a].name}>
            <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
            <span className="wc-sr">{ABILITY[a].name}</span>×{s.count[a]}
          </span>
        ))}
      </span>
      <span className="wc-sr">{side === 'w' ? 'Trắng' : 'Đen'}</span>
    </label>
  );
}

/** One side's choice: radio cards + a preview of the home ranks. The fieldset is labelled by the side name. */
export function LoadoutPicker({ side, presets, value, onChange, pieceSrc }: {
  side: Side; presets: readonly PresetView[]; value: string; onChange: (id: string) => void; pieceSrc: (c: PieceCode) => string;
}) {
  const id = useId();
  const current = presets.find((p) => p.id === value) ?? presets[0];
  return (
    <fieldset className={`wc-panel wcw-side wcw-side-${side}`} aria-labelledby={`${id}-l`}>
      <legend className="wc-sr">{SIDE_NAME[side]}</legend>
      <div className="wcw-side-head">
        <img className="px" src={pieceSrc(`${side}k`)} alt="" width={40} height={40} />
        <span>
          <span className="wc-kicker">Bên {side === 'w' ? 'đi trước' : 'đi sau'}</span>
          <h2 id={`${id}-l`} className="wcw-side-name">{SIDE_NAME[side]}</h2>
        </span>
      </div>
      <div className="wcw-presets" role="radiogroup" aria-labelledby={`${id}-l`}>
        {presets.map((p) => (
          <PresetCard key={p.id} preset={p} side={side} name={`${id}-preset`} checked={p.id === current.id} onPick={() => onChange(p.id)} />
        ))}
      </div>
      <LoadoutStrip preset={current} side={side} pieceSrc={pieceSrc} />
    </fieldset>
  );
}

/** Ability legend: the 11 abilities grouped by category. */
export function AbilityLegend() {
  return (
    <>
      {CATEGORY_ORDER.map((cat) => (
        <section key={cat}>
          <h3 className="wcw-legend-group">{CATEGORY_NAME[cat]}</h3>
          <ul className="wcw-legend">
            {ABILITIES.filter((a) => ABILITY[a].category === cat).map((a) => (
              <li key={a}>
                <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
                <span>
                  <strong>{ABILITY[a].name}</strong>
                  <span className="wcw-legend-text">{ABILITY[a].text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export function WeirdSetup({ presets, white, black, onPick, errors, onStart, pieceSrc }: {
  presets: readonly PresetView[];
  white: string;
  black: string;
  onPick: (side: Side, id: string) => void;
  errors: readonly string[];
  onStart: () => void;
  pieceSrc: (c: PieceCode) => string;
}) {
  return (
    <div className="wc wcw wcw-setup">
      <header className="wcw-hero">
        <span className="wc-chip">♟ chơi thử · hai người chung máy</span>
        <h2 className="wcw-title">Chuẩn bị ván Weird</h2>
        <p className="wcw-lead">Mỗi bên chọn một bộ ability mẫu. Grimoire để tự lắp sẽ có sau.</p>
      </header>

      <div className="wcw-sides">
        <LoadoutPicker side="w" presets={presets} value={white} onChange={(id) => onPick('w', id)} pieceSrc={pieceSrc} />
        <span className="wcw-vs" aria-hidden>VS</span>
        <LoadoutPicker side="b" presets={presets} value={black} onChange={(id) => onPick('b', id)} pieceSrc={pieceSrc} />
      </div>

      <div className="wcw-start">
        {errors.map((e) => <p key={e} className="wcw-error" role="alert"><b aria-hidden>!</b> {e}</p>)}
        <button className="wc-btn primary big" disabled={errors.length > 0} onClick={onStart}>Bắt đầu</button>
        <small>Ván được lưu trên máy này, tải lại trang vẫn chơi tiếp.</small>
      </div>

      <Panel title="Ký hiệu ability" aside="11 loại" className="wcw-legend-panel">
        <AbilityLegend />
      </Panel>
    </div>
  );
}

/** Move list as numbered pairs (SAN from shared). */
function MoveTable({ moves }: { moves: readonly string[] }) {
  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <details className="wc-panel wcw-moves" open>
      <summary className="wc-panel-title">Các nước đã đi <small>{moves.length} nước</small></summary>
      {turns.length === 0 ? (
        <p className="wcm-empty">Chưa có nước nào.</p>
      ) : (
        <ol aria-label="Các nước đã đi">
          {turns.map(([w, b], i) => (
            <li key={i}><span>{w}</span><span>{b ?? ''}</span></li>
          ))}
        </ol>
      )}
    </details>
  );
}

function SideRow({ side, names, active, over, pieceSrc }: {
  side: Side; names: readonly string[]; active: boolean; over: boolean; pieceSrc: (c: PieceCode) => string;
}) {
  return (
    <li className={`wcw-row${active && !over ? ' active' : ''}`}>
      <img className="px" src={pieceSrc(`${side}k`)} alt="" width={40} height={40} />
      <span>
        <b>{SIDE_NAME[side]}</b>
        {/* 8 tên ability của bên này, không kèm vị trí; chỗ duy nhất được nêu tên ability chưa lộ. */}
        <ul className="wcw-names" aria-label={`Ability của ${SIDE_NAME[side]}`} data-ability-names>
          {names.map((n) => <li key={n}><small>{n}</small></li>)}
        </ul>
      </span>
      {active && !over && <span className="wcw-turn">▶ Đang đi</span>}
    </li>
  );
}

export function WeirdTable({
  status, over, check, turn, moveNumber, names, board, piece, pieceSrc, log, moves, canUndo, onUndo, onNew, onFlip, children,
}: {
  /** Status line from shared statusText(), e.g. "Lượt Trắng". Kept alone in the role="status" element. */
  status: string;
  over: boolean;
  check?: boolean;
  turn: Side;
  moveNumber: number;
  /** Each side's 8 ability names (no positions), revealed ones already marked by the caller. */
  names: Record<Side, readonly string[]>;
  /** The board, usually <PixelBoard> wired by the parent. */
  board: ReactNode;
  piece: PieceInfo | null;
  pieceSrc: (c: PieceCode) => string;
  log: readonly LogEntry[];
  moves: readonly string[];
  canUndo: boolean;
  onUndo: () => void;
  onNew: () => void;
  onFlip: () => void;
  /** Extra controls shown at the top of the aside (e.g. hold-to-view, pass). */
  children?: ReactNode;
}) {
  const tone = over ? ' over' : check ? ' check' : ' mine';
  return (
    <div className="wc wcw wcw-table">
      <div className="wcw-board">
        <div className={`wcm-banner wcw-banner${tone}`}>
          <span className="wcw-banner-mark" aria-hidden>{over ? '★' : check ? '!' : '▶'}</span>
          <span role="status" aria-live="polite">{status}</span>
          <span className="wcw-banner-n">Nước {moveNumber}</span>
        </div>
        {board}
      </div>

      <div className="wcw-aside">
        {children}
        <Panel title="Ván chung máy" aside="2 người · 1 máy" className="wcw-match">
          <ul className="wcw-rows" aria-label="Hai bên">
            <SideRow side="b" names={names.b} active={turn === 'b'} over={over} pieceSrc={pieceSrc} />
            <SideRow side="w" names={names.w} active={turn === 'w'} over={over} pieceSrc={pieceSrc} />
          </ul>
          <div className="wcw-actions">
            <button className="wc-btn" disabled={!canUndo} onClick={onUndo}><Icon name="undo" />Đi lại</button>
            <button className="wc-btn" onClick={onFlip}><Icon name="flip" />Xoay bàn</button>
            <button className={`wc-btn${over ? ' primary' : ''}`} onClick={onNew}><Icon name="plus" />Ván mới</button>
          </div>
        </Panel>
        <PiecePanel piece={piece} pieceSrc={pieceSrc} emptyText="Chưa lộ ability" />
        <LogPanel log={log} />
        <MoveTable moves={moves} />
        {/* Danh mục 11 ability là thông tin công khai, không nói quân nào mang gì. */}
        <details className="wc-panel wcw-help" data-ability-legend>
          <summary className="wc-panel-title">Ký hiệu ability</summary>
          <AbilityLegend />
        </details>
      </div>
    </div>
  );
}

const PROMO: readonly ('q' | 'r' | 'b' | 'n')[] = ['q', 'r', 'b', 'n'];

/** Promotion choice on the pixel dialog. Esc or the backdrop cancels. */
export function PromotionDialog({ open, side, pieceSrc, onPick, onCancel }: {
  open: boolean; side: Side; pieceSrc: (c: PieceCode) => string; onPick: (p: 'q' | 'r' | 'b' | 'n') => void; onCancel: () => void;
}) {
  return (
    <PixelDialog
      open={open}
      kicker="Tốt về đích"
      title="Phong cấp thành"
      onClose={onCancel}
      actions={<button className="wc-btn ghost" onClick={onCancel}>Huỷ</button>}
    >
      <div className="wcw-promo">
        {PROMO.map((t, i) => (
          <button key={t} className="wc-btn" onClick={() => onPick(t)} {...(i === 0 ? { 'data-autofocus': true } : {})}>
            <img className="px" src={pieceSrc(`${side}${t}`)} alt="" width={80} height={80} />
            {KIND[t]}
          </button>
        ))}
      </div>
    </PixelDialog>
  );
}
