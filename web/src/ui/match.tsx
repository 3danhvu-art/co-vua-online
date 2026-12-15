import { copyFor } from '../i18n/extended/copy';
import { useLocale } from '../i18n/LocaleProvider';
/**
 * Match screen (Weird mode). Presentational: every value comes from props.
 * Desktop: opponent / you on the left, board in the middle, cards and log on the right.
 * Phone: opponent above the board, you, cards and log below.
 */
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import PixelBoard from './board';
import { Icon, Panel, PixelAvatar, ThemeToggle, TopBar } from './components';
import {
  ABILITY, type AbilityCode, artIcon, CARD, type CardCode, type PieceCode, pieceKind, SIDE_NAME, type Side, SKILL, type SkillCode,
  WEATHER, type WeatherCode,
} from './game-data';
import type { Theme } from './theme';
import './match.css';

export type PlayerInfo = { name: string; rating: number; clock: string; active: boolean; lowTime?: boolean };
export type HandCard = { code: CardCode; playable: boolean };
export type WeatherSlot = { code: WeatherCode; warn: number; from: number; to: number };
export type LogEntry = { turn: number; side: Side; text: ReactNode; kind: 'move' | 'capture' | 'ability' | 'card' | 'weather' | 'skill' };

type Props = {
  theme: Theme;
  onToggleTheme: () => void;
  mode: string;
  moveNumber: number;
  turn: Side;
  you: Side;
  check: boolean;
  opponent: PlayerInfo & { hand: number; deck: readonly CardCode[] };
  player: PlayerInfo;
  energy: { points: number; received: number };
  hand: readonly HandCard[];
  selectedCard: number | null;
  onCard: (index: number) => void;
  cardArt?: Partial<Record<CardCode | 'back', string>>;
  skill: { code: SkillCode; state: 'locked' | 'ready' | 'used' } | null;
  onSkill: () => void;
  weather: { slots: readonly WeatherSlot[]; turn: number };
  piece: { code: PieceCode; square: string; abilities: readonly AbilityCode[]; shown?: readonly AbilityCode[]; own?: boolean; status?: string[] } | null;
  pieceSrc: (code: PieceCode) => string;
  log: readonly LogEntry[];
  board: ComponentProps<typeof PixelBoard>;
  onDraw: () => void;
  onResign: () => void;
};

export default function MatchScreen(p: Props) {
  const { t } = useLocale();
  const yourTurn = p.turn === p.you;
  const banner = p.check && yourTurn ? t('youAreInCheck') : yourTurn ? t('match.yourTurn') : t('opponentIsThinking');

  return (
    <div className="wc-shell wcm">
      <TopBar
        chip
        middle={p.mode}
        actions={
          <>
            <button className="wc-btn wcm-hide-s" onClick={p.onDraw}><Icon name="hand" />{t('match.offerDraw')}</button>
            <button className="wc-btn danger wcm-hide-s" onClick={p.onResign}><Icon name="flag" />{t('resign')}</button>
            <a className="wc-btn icon" href="#/settings" aria-label={t('settings')}><Icon name="gear" /></a>
            <ThemeToggle theme={p.theme} onToggle={p.onToggleTheme} />
          </>
        }
      />

      <main className="wcm-grid">
        <div className="wcm-left">
          <PlayerCard info={p.opponent} side={p.you === 'w' ? 'b' : 'w'} role={t('opponent')} tone="var(--opp)">
            <OpponentHand count={p.opponent.hand} deck={p.opponent.deck} back={p.cardArt?.back} />
          </PlayerCard>
          <WeatherPanel {...p.weather} />
          <PlayerCard info={p.player} side={p.you} role={t('you')} tone="var(--accent)" className="wcm-you">
            <EnergyBar {...p.energy} />
          </PlayerCard>
        </div>

        <div className="wcm-center">
          <p key={banner} className={`wcm-banner${yourTurn ? ' mine' : ''}${p.check && yourTurn ? ' check' : ''}`} role="status" aria-live="polite">
            {banner}
            <span>{t('move')} {p.moveNumber}</span>
          </p>
          <PixelBoard {...p.board} />
        </div>

        <div className="wcm-right">
          <Panel title={t('spellCards')} aside={t('cardsInHand0', p.hand.length)} className="wcm-cards">
            <CardRow hand={p.hand} selected={p.selectedCard} onCard={p.onCard} art={p.cardArt} yourTurn={yourTurn} check={p.check} />
            {p.skill && <SkillButton {...p.skill} onUse={p.onSkill} />}
          </Panel>
          <PiecePanel piece={p.piece} pieceSrc={p.pieceSrc} />
          <LogPanel log={p.log} />
          <div className="wcm-mobile-actions">
            <button className="wc-btn" onClick={p.onDraw}><Icon name="hand" />{t('match.offerDraw')}</button>
            <button className="wc-btn danger" onClick={p.onResign}><Icon name="flag" />{t('resign')}</button>
          </div>
        </div>
      </main>
    </div>
  );
}

function PlayerCard({ info, side, role, tone, children, className = '' }: {
  info: PlayerInfo; side: Side; role: string; tone: string; children?: ReactNode; className?: string;
}) {
  const { t } = useLocale();
  return (
    <section className={`wc-panel wcm-player${info.active ? ' active' : ''} ${className}`} aria-label={`${role}: ${info.name}`}>
      <div className="wcm-player-row">
        <PixelAvatar name={info.name} size={40} tone={tone} />
        <div className="wcm-player-name">
          <strong>{info.name}</strong>
          <small>{role} · {t(SIDE_NAME[side])} · Elo {info.rating}</small>
        </div>
        <time className={`wcm-clock${info.lowTime ? ' low' : ''}`} aria-label={t('clock0', info.clock)}>
          {info.active && <span className="wcm-turn-mark" aria-hidden>▶</span>}
          {info.clock}
        </time>
      </div>
      {children}
    </section>
  );
}

function OpponentHand({ count, deck, back }: { count: number; deck: readonly CardCode[]; back?: string }) {
  const { t } = useLocale();
  const kinds = [...new Set(deck)];
  return (
    <details className="wcm-opp-hand">
      <summary>
        <span className="wcm-backs" aria-hidden>
          {Array.from({ length: count }, (_, i) => (back ? <img key={i} className="px" src={back} alt="" /> : <i key={i} />))}
        </span>
        {t('cardsHeld', count)}
        <span className="wcm-more">{t('viewDeck')}</span>
      </summary>
      <ul>
        {kinds.map((k) => <li key={k}>{t(CARD[k].name)} <b>{t('symbol')}{deck.filter((d) => d === k).length}</b></li>)}
      </ul>
    </details>
  );
}

function EnergyBar({ points, received }: { points: number; received: number }) {
  const { t } = useLocale();
  const left = points % 3;
  const full = received >= 10;
  // Replay a short "gain" animation whenever points go up (and say so when a card was earned).
  const prev = useRef({ points, received });
  const [gain, setGain] = useState<{ id: number; amount: number; card: boolean } | null>(null);
  useEffect(() => {
    const before = prev.current;
    if (points > before.points) setGain((g) => ({ id: (g?.id ?? 0) + 1, amount: points - before.points, card: received > before.received }));
    prev.current = { points, received };
  }, [points, received]);
  const { locale } = useLocale();
  const num = new Intl.NumberFormat(locale).format;
  return (
    <div className="wcm-energy">
      <div className="wcm-energy-head">
        <span>{t('energy')}</span>
        {gain && (
          <span key={gain.id} className={`wcm-energy-gain${gain.card ? ' card' : ''}`} aria-hidden>
            +{num(gain.amount)}{gain.card && t('drewACard')}
          </span>
        )}
        <b>{full ? t('all10CardsDrawn') : `${num(left)} / 3`}</b>
      </div>
      <div
        key={gain?.id ?? 0}
        className={`wcm-energy-bar${gain ? ' gain' : ''}${gain?.card ? ' card' : ''}`}
        role="meter"
        aria-label={t('energyUntilTheNextCard')}
        aria-valuemin={0}
        aria-valuemax={3}
        aria-valuenow={left}
      >
        {Array.from({ length: 6 }, (_, i) => <i key={i} className={i < Math.round(left * 2) ? 'on' : ''} />)}
      </div>
      <small>{t('energyInstructions', received)}</small>
    </div>
  );
}

function WeatherPanel({ slots, turn }: { slots: readonly WeatherSlot[]; turn: number }) {
  const { t } = useLocale();
  return (
    <Panel title={t('gameWeather')} aside={t('turn0', turn)} className="wcm-weather">
      <ol>
        {slots.map((s) => {
          const state = turn >= s.from && turn <= s.to ? 'now' : turn >= s.warn && turn < s.from ? 'soon' : turn > s.to ? 'done' : 'later';
          const note = { now: t('activeTurnsLeft0', s.to - turn + 1), soon: t('startsOnTurn0', s.from), done: t('ended'), later: t('turns01', s.from, s.to) }[state];
          return (
            <li key={s.code} className={`w-${s.code} ${state}`}>
              <span className="wcm-w-icon" aria-hidden />
              <span>
                <strong>{t(WEATHER[s.code].name)}</strong>
                <small>{note}</small>
                {(state === 'now' || state === 'soon') && <small className="wcm-w-rule">{t(WEATHER[s.code].text)}</small>}
              </span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function CardRow({ hand, selected, onCard, art, yourTurn, check }: {
  hand: readonly HandCard[]; selected: number | null; onCard: (i: number) => void;
  art?: Partial<Record<CardCode | 'back', string>>; yourTurn: boolean; check: boolean;
}) {
  const { t } = useLocale();
  if (!hand.length) return <p className="wcm-empty">{t('noCardsYetCapturePieces')}</p>;
  return (
    <div className="wcm-hand">
      {hand.map((c, i) => {
        const why = !yourTurn ? t('waitForYourTurn') : !c.playable ? (check ? t('doesNotResolveCheck') : t('unavailable')) : t('useInsteadOfMoving');
        return (
          <button
            key={i}
            className={`wcm-card${selected === i ? ' picked' : ''}`}
            disabled={!yourTurn || !c.playable}
            aria-pressed={selected === i}
            onClick={() => onCard(i)}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="wcm-card-art">
              {art?.[c.code] ? <img className="px" src={art[c.code]} alt="" /> : <span className="wcm-card-glyph" aria-hidden>{CARD[c.code].glyph}</span>}
            </span>
            <strong>{t(CARD[c.code].name)}</strong>
            <small>{why}</small>
          </button>
        );
      })}
    </div>
  );
}

function SkillButton({ code, state, onUse }: { code: SkillCode; state: 'locked' | 'ready' | 'used'; onUse: () => void }) {
  const { t } = useLocale();
  const s = SKILL[code];
  return (
    <button className={`wcm-skill ${state}`} disabled={state !== 'ready'} onClick={onUse}>
      <img className="px wcm-skill-icon" src={artIcon(code)} alt="" width={48} height={48} />
      <span className="wcm-skill-tag">{t('boardSkill')}</span>
      <strong>{t(s.name)}</strong>
      <small>{state === 'ready' ? t('useNowWithoutSpendingA', t(s.text)) : state === 'used' ? t('alreadyUsedThisGame') : t('unlocksWhen0', t(s.when))}</small>
    </button>
  );
}

export type PieceInfo = NonNullable<Props['piece']>;

/** Quân đối phương chỉ công bố số kỹ năng đã lộ. */
export function PiecePanel({ piece, pieceSrc, emptyText }: {
  piece: Props['piece']; pieceSrc: (c: PieceCode) => string; emptyText?: string;
}) {
  const { t } = useLocale();
  if (!piece) {
    return (
      <Panel title={t('selectedPiece')} className="wcm-piece">
        <p className="wcm-empty">{t('selectAPieceToSee')}</p>
      </Panel>
    );
  }
  const countKey = piece.own === undefined ? 'abilityCount' : piece.own ? 'skill.total' : 'skill.publicCount';
  const summary = piece.abilities.length
    ? t(countKey, piece.abilities.length)
    : piece.own ? t('noAbilities') : (emptyText ?? t('noAbilities'));
  return (
    <Panel className="wcm-piece" aria-label={t('selectedPiece')}>
      <div className="wcm-piece-head">
        <img className="px wcm-piece-sprite" src={pieceSrc(piece.code)} alt="" width={80} height={80} />
        <div>
          <h2 className="wcm-piece-name">{pieceKind(piece.code, t)} {piece.square}</h2>
          <small>{t(SIDE_NAME[piece.code[0] as Side])} · {summary}</small>
        </div>
      </div>
      {piece.status?.map((s) => <p key={s} className="wcm-status">{s}</p>)}
      <ul className="wcm-abilities">
        {piece.abilities.map((a) => (
          <li key={a}>
            <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
            <span>
              <strong>{copyFor(t, ABILITY[a].name)}</strong>{' '}
              {piece.shown
                ? <em className="wcw-disclosure" data-revealed={piece.shown.includes(a)}>
                    {t(piece.shown.includes(a) ? 'skill.revealed' : 'skill.hidden')}
                  </em>
                : <em>{ABILITY[a].group}</em>}
              <br />{t(`abilityHint.${a}`)}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const MARK: Record<LogEntry['kind'], string> = { move: '·', capture: '×', ability: '✦', card: '◆', weather: '≈', skill: '+' };

export function LogPanel({ log }: { log: readonly LogEntry[] }) {
  const { t } = useLocale();
  // Collapsed by default on phones.
  const [open, setOpen] = useState(() => !window.matchMedia?.('(max-width: 767px)').matches);
  return (
    <details className="wc-panel wcm-log" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="wc-panel-title">{t('gameLog')} <small>{t('eventsCount', log.length)}</small></summary>
      <ol aria-live="polite">
        {[...log].reverse().map((e, i) => (
          <li key={log.length - i} className={`k-${e.kind}`}>
            <span className="wcm-log-mark" aria-hidden>{MARK[e.kind]}</span>
            <span className="wcm-log-turn">{e.turn}</span>
            <span><b>{t(SIDE_NAME[e.side])}</b> {e.text}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
