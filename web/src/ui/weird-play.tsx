import type { CardRulesVersion } from 'shared';
import { copyFor } from '../i18n/extended/copy';
/**
 * Weird local (two players, one screen): loadout setup and the play table.
 * Presentational: Dev's web/src/weird/WeirdLocal.tsx owns the state and the rules from shared/.
 */
import { type PointerEvent, type ReactNode, useId, useState, useRef, useEffect } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { QuickHelpButton } from '../guide/QuickHelpModal';
import { Icon, Panel } from './components';
import { ABILITY, type AbilityCode, AbilityBadges, type BadgeState, CATEGORY_NAME, CATEGORY_ORDER, type PieceCode, SIDE_NAME, type Side } from './game-data';
import { type LogEntry, LogPanel, PiecePanel, type PieceInfo } from './match';
import './board-sidebar.css';
import './weird-play.css';
import './weird-card-table.css';

export type PresetView = { id: string; name: string; white: Readonly<Partial<Record<string, readonly AbilityCode[]>>> };
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

const ABILITIES = (Object.keys(ABILITY) as AbilityCode[]).sort(
  (a, b) => CATEGORY_ORDER.indexOf(ABILITY[a].category) - CATEGORY_ORDER.indexOf(ABILITY[b].category),
);
const BACK: readonly PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
const FILES = 'abcdefgh';

/** Structural copy of shared's Weird piece, so the UI does not depend on the engine. */
export type WeirdPieceLike = { color: Side; type: PieceType | 'z'; abilities: readonly AbilityCode[] };

/**
 * Board array (index 0 = a1, 63 = h8) -> PixelBoard props: sprites, ability badges, corner tags.
 * `badges(i)` chooses which abilities to show on square index i (the caller hides what the viewer may not see).
 * A Zombie ('z') is drawn as its colour's pawn with the tag "Z".
 */
export function weirdBoardView(
  board: readonly (WeirdPieceLike | null)[],
  badges: (i: number) => readonly AbilityCode[],
  states?: (i: number) => Partial<Record<AbilityCode, BadgeState>> | undefined,
) {
  const pieces: Record<string, PieceCode> = {};
  const abilities: Record<string, readonly AbilityCode[]> = {};
  const badgeStates: Record<string, Partial<Record<AbilityCode, BadgeState>>> = {};
  const tags: Record<string, { text: string; label: string }> = {};
  board.forEach((p, i) => {
    if (!p) return;
    const sq = FILES[i % 8] + (Math.floor(i / 8) + 1);
    pieces[sq] = `${p.color}${p.type === 'z' ? 'p' : p.type}`;
    const shown = badges(i);
    if (shown.length) abilities[sq] = shown;
    const st = states?.(i);
    if (st && Object.keys(st).length) badgeStates[sq] = st;
    if (p.type === 'z') tags[sq] = { text: 'Z', label: 'Zombie' };
  });
  return { pieces, abilities, badgeStates, tags };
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
  const { t } = useLocale();
  const loadout = forSide(preset, side);
  const ranks = side === 'w' ? ['2', '1'] : ['8', '7'];
  return (
    <div className="wcw-strip" role="img" aria-label={t('preview0For1', preset.name, t(SIDE_NAME[side]))}>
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
  const { t } = useLocale();
  const s = summary(preset);
  return (
    <label className={`wcw-preset${checked ? ' on' : ''}`}>
      <input type="radio" name={name} value={preset.id} checked={checked} onChange={onPick} />
      <span className="wcw-preset-head">
        <strong>{preset.name}</strong>
        <span className="wcw-preset-tick" aria-hidden>{checked ? '✓' : ''}</span>
      </span>
      <span className="wcw-preset-meta">{t('setupSummary', s.pieces, s.pawns)}</span>
      <span className="wcw-preset-count">
        {ABILITIES.filter((a) => s.count[a]).map((a) => (
          <span key={a} title={copyFor(t, ABILITY[a].name)}>
            <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
            <span className="wc-sr">{copyFor(t, ABILITY[a].name)}</span>{t('symbol')}{s.count[a]}
          </span>
        ))}
      </span>
      <span className="wc-sr">{side === 'w' ? t('white') : t('black')}</span>
    </label>
  );
}

/** One side's choice: radio cards + a preview of the home ranks. The fieldset is labelled by the side name. */
export function LoadoutPicker({ side, presets, value, onChange, pieceSrc }: {
  side: Side; presets: readonly PresetView[]; value: string; onChange: (id: string) => void; pieceSrc: (c: PieceCode) => string;
}) {
  const { t } = useLocale();
  const id = useId();
  const current = presets.find((p) => p.id === value) ?? presets[0];
  return (
    <fieldset className={`wc-panel wcw-side wcw-side-${side}`} aria-labelledby={`${id}-l`}>
      <legend className="wc-sr">{t(SIDE_NAME[side])}</legend>
      <div className="wcw-side-head">
        <img className="px" src={pieceSrc(`${side}k`)} alt="" width={40} height={40} />
        <span>
          <span className="wc-kicker">{t('weirdPlay.side')} {side === 'w' ? t('movesFirst') : t('movesSecond')}</span>
          <h2 id={`${id}-l`} className="wcw-side-name">{t(SIDE_NAME[side])}</h2>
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
  const { t } = useLocale();
  return (
    <>
      {CATEGORY_ORDER.map((cat) => (
        <section key={cat}>
          <h3 className="wcw-legend-group">{copyFor(t, CATEGORY_NAME[cat])}</h3>
          <ul className="wcw-legend">
            {ABILITIES.filter((a) => ABILITY[a].category === cat).map((a) => (
              <li key={a}>
                <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
                <span>
                  <strong>{copyFor(t, ABILITY[a].name)}</strong>
                  <span className="wcw-legend-text">{t(`abilityHint.${a}`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** Preset-only setup (both sides pick a sample loadout). The local game uses LoadoutEditor + hand-off instead. */
export function WeirdSetup({ presets, white, black, onPick, errors, onStart, pieceSrc }: {
  presets: readonly PresetView[];
  white: string;
  black: string;
  onPick: (side: Side, id: string) => void;
  errors: readonly string[];
  onStart: () => void;
  pieceSrc: (c: PieceCode) => string;
}) {
  const { t } = useLocale();
  return (
    <div className="wc wcw wcw-setup">
      <header className="wcw-hero">
        <h1 className="wcw-title">{t('setUpAWeirdGame')}</h1>
        <p className="wcw-lead">{t('weirdSetupIntro')}</p>
      </header>

      <div className="wcw-start">
        {errors.map((e) => <p key={e} className="wcw-error" role="alert"><b aria-hidden>!</b> {e}</p>)}
        <button id="weird-start" className="wc-btn primary big" data-sfx="game-start" disabled={errors.length > 0} onClick={onStart}>{t('start')}</button>
        <small>{t('whiteWithColon')} {presets.find((preset) => preset.id === white)?.name} {t('blackWithSeparator')} {presets.find((preset) => preset.id === black)?.name}</small>
      </div>

      <details className="wc-panel wcw-customize">
        <summary className="wc-panel-title">{t('loadoutOptions')}</summary>
        <div className="wcw-sides">
          <LoadoutPicker side="w" presets={presets} value={white} onChange={(id) => onPick('w', id)} pieceSrc={pieceSrc} />
          <span className="wcw-vs" aria-hidden>VS</span>
          <LoadoutPicker side="b" presets={presets} value={black} onChange={(id) => onPick('b', id)} pieceSrc={pieceSrc} />
        </div>
        <a href="#weird-start" className="wcw-back-to-start">{t('goToStart')}</a>
      </details>

      <Panel title={t('abilitySymbols')} aside={t('abilityTypeCount')} className="wcw-legend-panel">
        <AbilityLegend />
      </Panel>
    </div>
  );
}

/** Move list as numbered pairs (SAN from shared). */
function MoveTable({ moves }: { moves: readonly string[] }) {
  const { t } = useLocale();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [moves.length]);
  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <details className="wc-panel wcw-moves" open>
      <summary className="wc-panel-title">{t('moveList')} <small>{t('movesCount', moves.length)}</small></summary>
      {turns.length === 0 ? (
        <p className="wcm-empty">{t('noMovesYet')}</p>
      ) : (
        <ol ref={list} aria-label={t('moveList')}>
          {turns.map(([w, b], i) => (
            <li key={i}><span>{w}</span><span>{b ?? ''}</span></li>
          ))}
        </ol>
      )}
    </details>
  );
}

function SideRow({ side, label, names, active, over, pieceSrc }: {
  side: Side; label?: string; names: readonly string[]; active: boolean; over: boolean; pieceSrc: (c: PieceCode) => string;
}) {
  const { t } = useLocale();
  const [expanded, setExpanded] = useState(false);
  return (
    <li className={`wcw-row${active && !over ? ' active' : ''}`}>
      <img className="px" src={pieceSrc(`${side}k`)} alt="" width={40} height={40} />
      <div className="wcw-roster" data-expanded={expanded}>
        <button className="wcw-player-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <b>{label ?? t(SIDE_NAME[side])}</b>
          {active && !over && <span className="wcw-turn">{t('toMove')}</span>}
          <span aria-hidden>{expanded ? '−' : '+'}</span>
        </button>
        {/* 8 tên ability của bên này, không kèm vị trí; chỗ duy nhất được nêu tên ability chưa lộ. */}
        <ul className="wcw-names" aria-label={t('weirdPlay.abilitiesOf', t(SIDE_NAME[side]))} data-ability-names>
          {names.map((name) => {
            const code = ABILITIES.find((id) => name.startsWith(copyFor(t, ABILITY[id].name)));
            return (
              <li key={name} title={name}>
                {code && <img className="wcw-ability-icon" width={20} height={20} alt="" src={`${import.meta.env.BASE_URL}art/icons/${code}.png`} />}
                <small className={expanded || !code ? undefined : 'wc-sr'}>{name}</small>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

export type WeirdCardSlots = { hand: ReactNode; backs: ReactNode; energy: ReactNode; info: ReactNode };

export function WeirdTable({
  status, over, check, turn, moveNumber, names, board, piece, pieceSrc, log, blocked, moves, canUndo, onUndo, onNew, onFlip, children,
  title, subtitle, undoLabel, sideLabels, facingToggle, squarePick, squareInfo, cards, cardRules, phaseAction,
}: {
  /** Status line from the localized game status, e.g. "Lượt Trắng". Kept alone in the role="status" element. */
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
  /** The last move was stopped by Shield (already revealed by that event). */
  blocked?: boolean;
  moves: readonly string[];
  canUndo: boolean;
  onUndo: () => void;
  onNew: () => void;
  onFlip: () => void;
  /** Extra controls shown at the top of the aside (e.g. hold-to-view, pass). */
  children?: ReactNode;
  /** Match panel heading and its side note; default to the two-players-one-device wording. */
  title?: string;
  subtitle?: string;
  /** Undo button text; defaults to the generic "Undo". */
  undoLabel?: string;
  /** Who plays each side (e.g. "You" / "Computer"); defaults to the colour names. */
  sideLabels?: Record<Side, string>;
  facingToggle?: ReactNode;
  squarePick?: { square: string } | null;
  squareInfo?: ReactNode;
  cards?: WeirdCardSlots;
  cardRules?: CardRulesVersion;
  /** Mandatory-turn action next to the board, never hidden in the mobile record tab. */
  phaseAction?: ReactNode;
}) {
  const { t } = useLocale();
  const [showMatch, setShowMatch] = useState(false);
  function switchOnTouch(event: PointerEvent<HTMLButtonElement>, match: boolean) {
    // A touch drag can suppress the next synthetic click on mobile Chromium.
    if (event.pointerType === 'touch' && event.isPrimary &&
        event.currentTarget.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      setShowMatch(match);
    }
  }

  const intel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (squarePick) {
      setShowMatch(false);
      if (intel.current) intel.current.scrollTop = 0;
    }
  }, [squarePick]);
  const viewport = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const hasCards = !!cards;
  useEffect(() => {
    const area = viewport.current;
    const board = surface.current;
    if (!area || !board) return;
    function fit() {
      if (!area || !board) return;
      const available = Math.floor((window.visualViewport?.height ?? window.innerHeight) -
        Math.max(0, area.getBoundingClientRect().top));
      const height = `${available}px`;
      if (area.style.getPropertyValue('--card-available-height') !== height) {
        area.style.setProperty('--card-available-height', height);
      }
      const styles = getComputedStyle(area);
      const rack = parseFloat(styles.getPropertyValue('--card-size')) + parseFloat(styles.getPropertyValue('--card-edge'));
      const top = parseFloat(styles.getPropertyValue('--card-top'));
      const gaps = 2 * parseFloat(styles.getPropertyValue('--card-gap'));
      const padding = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      area.toggleAttribute('data-full-cards', board.offsetHeight + rack + top + gaps + padding <= available);
    }
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(board);
    observer?.observe(area);
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('resize', fit);
    };
  }, [hasCards]);
  const tone = over ? ' over' : check ? ' check' : ' mine';
  const banner = (
    <div className={`wcm-banner wcw-banner${tone}`} data-side={turn}>
      <span className="wcw-banner-mark" aria-hidden>{cards ? <img className="px" src={pieceSrc(`${turn}k`)} alt="" /> : over ? '★' : check ? '!' : '▶'}</span>
      <span role="status" aria-live="polite">{status}</span>
      <span className="wcw-banner-n">{t('move')} {moveNumber}</span>
      {!cards && <QuickHelpButton initialTab="ability" compact className="wcw-help-btn" showWeirdTourReplay />}
    </div>
  );
  const table = (
    <div className={`wc wcw wcw-table${cards ? ' wcw-card-table' : ''}`}>
      {cards && <div className="wcw-card-top">{cards.backs}</div>}
      <div className="wcw-board">
        {banner}
        {cards
          ? <><div className="wcw-card-surface" ref={surface}>{board}</div>{cards.energy}</>
          : board}
        {phaseAction && <div className="wcw-phase-action">{phaseAction}</div>}
      </div>
      {cards && <div className="wcw-card-bottom">{cards.hand}</div>}
      <div className="wcw-switch wc-board-tabs">
        <button type="button" aria-pressed={!showMatch} onClick={() => setShowMatch(false)} onPointerUp={(event) => switchOnTouch(event, false)}>{t('weather.title')} · {t('abilitySymbols')}</button>
        <button type="button" aria-pressed={showMatch} onClick={() => setShowMatch(true)} onPointerUp={(event) => switchOnTouch(event, true)}>{t('moveList')} · {t('gameLog')}</button>
      </div>
      <div ref={intel} className="wcw-aside wcw-intel" data-current={!showMatch}>
        {squareInfo}
        <div className="wcw-feedback" aria-live="polite">
          {blocked && <p className="wcw-blocked" aria-live="polite"><strong>{t('blockedTurnLost')}</strong> {t('bothPiecesStayWhereThey')}</p>}
          {piece && <PiecePanel piece={piece} pieceSrc={pieceSrc} emptyText={t('weirdPlay.noRevealedAbility')} />}
        </div>
        {children}
        {/* Danh mục 11 ability là thông tin công khai, không nói quân nào mang gì. */}
        <details className="wc-panel wcw-help" data-ability-legend>
          <summary className="wc-panel-title">{t('abilitySymbols')}</summary>
          <AbilityLegend />
        </details>
      </div>
      <div className="wcw-aside wcw-record" data-current={showMatch}>
        <Panel title={title ?? t('localGame')} aside={subtitle ?? t('localWeirdPlayerCount')} className="wcw-match">
          <ul className="wcw-rows" aria-label={t('bothSides')}>
            <SideRow side="b" label={sideLabels?.b} names={names.b} active={turn === 'b'} over={over} pieceSrc={pieceSrc} />
            <SideRow side="w" label={sideLabels?.w} names={names.w} active={turn === 'w'} over={over} pieceSrc={pieceSrc} />
          </ul>
          <div className="wcw-actions">
            <button className="wc-btn" disabled={!canUndo} onClick={onUndo}><Icon name="undo" />{undoLabel ?? t('undo')}</button>
            <button className="wc-btn" onClick={onFlip}><Icon name="flip" />{t('flipBoard')}</button>
            {cards && <a className="wc-btn" href={`${import.meta.env.BASE_URL}menu`}>{t('back')}</a>}
            <button className={`wc-btn${over ? ' primary' : ''}`} onClick={onNew}><Icon name="plus" />{t('newGame')}</button>
          </div>
          {cards && <div className="wcw-card-tools">{facingToggle}<QuickHelpButton initialTab="cards" cardRules={cardRules} compact className="wcw-help-btn" showWeirdTourReplay /></div>}
          {!cards && facingToggle}
          {cards?.info}
        </Panel>
        <MoveTable moves={moves} />
        <LogPanel log={log} />
      </div>
    </div>
  );

  if (!cards) return table;
  return (
    <div className="wcw-card-layout">
      <div className="wcw-card-viewport" ref={viewport} role="region" aria-label={t('weirdChessboard')}>
        {table}
      </div>
    </div>
  );
}
