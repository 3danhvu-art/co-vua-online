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
  piece: { code: PieceCode; square: string; abilities: readonly AbilityCode[]; status?: string[] } | null;
  pieceSrc: (code: PieceCode) => string;
  log: readonly LogEntry[];
  board: ComponentProps<typeof PixelBoard>;
  onDraw: () => void;
  onResign: () => void;
};

export default function MatchScreen(p: Props) {
  const yourTurn = p.turn === p.you;
  const banner = p.check && yourTurn ? 'Bạn đang bị chiếu' : yourTurn ? 'Lượt của bạn' : 'Đối thủ đang nghĩ';

  return (
    <div className="wc-shell wcm">
      <TopBar
        chip
        middle={p.mode}
        actions={
          <>
            <button className="wc-btn wcm-hide-s" onClick={p.onDraw}><Icon name="hand" />Cầu hoà</button>
            <button className="wc-btn danger wcm-hide-s" onClick={p.onResign}><Icon name="flag" />Đầu hàng</button>
            <a className="wc-btn icon" href="#/settings" aria-label="Cài đặt"><Icon name="gear" /></a>
            <ThemeToggle theme={p.theme} onToggle={p.onToggleTheme} />
          </>
        }
      />

      <main className="wcm-grid">
        <div className="wcm-left">
          <PlayerCard info={p.opponent} side={p.you === 'w' ? 'b' : 'w'} role="Đối thủ" tone="var(--opp)">
            <OpponentHand count={p.opponent.hand} deck={p.opponent.deck} back={p.cardArt?.back} />
          </PlayerCard>
          <WeatherPanel {...p.weather} />
          <PlayerCard info={p.player} side={p.you} role="Bạn" tone="var(--accent)" className="wcm-you">
            <EnergyBar {...p.energy} />
          </PlayerCard>
        </div>

        <div className="wcm-center">
          <p key={banner} className={`wcm-banner${yourTurn ? ' mine' : ''}${p.check && yourTurn ? ' check' : ''}`} role="status" aria-live="polite">
            {banner}
            <span>Nước {p.moveNumber}</span>
          </p>
          <PixelBoard {...p.board} />
        </div>

        <div className="wcm-right">
          <Panel title="Thẻ phép" aside={`${p.hand.length} lá trên tay`} className="wcm-cards">
            <CardRow hand={p.hand} selected={p.selectedCard} onCard={p.onCard} art={p.cardArt} yourTurn={yourTurn} check={p.check} />
            {p.skill && <SkillButton {...p.skill} onUse={p.onSkill} />}
          </Panel>
          <PiecePanel piece={p.piece} pieceSrc={p.pieceSrc} />
          <LogPanel log={p.log} />
          <div className="wcm-mobile-actions">
            <button className="wc-btn" onClick={p.onDraw}><Icon name="hand" />Cầu hoà</button>
            <button className="wc-btn danger" onClick={p.onResign}><Icon name="flag" />Đầu hàng</button>
          </div>
        </div>
      </main>
    </div>
  );
}

function PlayerCard({ info, side, role, tone, children, className = '' }: {
  info: PlayerInfo; side: Side; role: string; tone: string; children?: ReactNode; className?: string;
}) {
  return (
    <section className={`wc-panel wcm-player${info.active ? ' active' : ''} ${className}`} aria-label={`${role}: ${info.name}`}>
      <div className="wcm-player-row">
        <PixelAvatar name={info.name} size={40} tone={tone} />
        <div className="wcm-player-name">
          <strong>{info.name}</strong>
          <small>{role} · {SIDE_NAME[side]} · Elo {info.rating}</small>
        </div>
        <time className={`wcm-clock${info.lowTime ? ' low' : ''}`} aria-label={`Đồng hồ ${info.clock}`}>
          {info.active && <span className="wcm-turn-mark" aria-hidden>▶</span>}
          {info.clock}
        </time>
      </div>
      {children}
    </section>
  );
}

function OpponentHand({ count, deck, back }: { count: number; deck: readonly CardCode[]; back?: string }) {
  const kinds = [...new Set(deck)];
  return (
    <details className="wcm-opp-hand">
      <summary>
        <span className="wcm-backs" aria-hidden>
          {Array.from({ length: count }, (_, i) => (back ? <img key={i} className="px" src={back} alt="" /> : <i key={i} />))}
        </span>
        Đang cầm {count} lá
        <span className="wcm-more">Xem bộ bài</span>
      </summary>
      <ul>
        {kinds.map((k) => <li key={k}>{CARD[k].name} <b>×{deck.filter((d) => d === k).length}</b></li>)}
      </ul>
    </details>
  );
}

function EnergyBar({ points, received }: { points: number; received: number }) {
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
  const num = (n: number) => String(n).replace('.', ',');
  return (
    <div className="wcm-energy">
      <div className="wcm-energy-head">
        <span>Năng lượng</span>
        {gain && (
          <span key={gain.id} className={`wcm-energy-gain${gain.card ? ' card' : ''}`} aria-hidden>
            +{num(gain.amount)}{gain.card && ' · Nhận 1 lá!'}
          </span>
        )}
        <b>{full ? 'Đã đủ 10 lá' : `${num(left)} / 3`}</b>
      </div>
      <div
        key={gain?.id ?? 0}
        className={`wcm-energy-bar${gain ? ' gain' : ''}${gain?.card ? ' card' : ''}`}
        role="meter"
        aria-label="Năng lượng đến lá bài tiếp theo"
        aria-valuemin={0}
        aria-valuemax={3}
        aria-valuenow={left}
      >
        {Array.from({ length: 6 }, (_, i) => <i key={i} className={i < Math.round(left * 2) ? 'on' : ''} />)}
      </div>
      <small>Ăn quân để tích năng lượng. 3 điểm đổi 1 lá. Đã nhận {received}/10 lá.</small>
    </div>
  );
}

function WeatherPanel({ slots, turn }: { slots: readonly WeatherSlot[]; turn: number }) {
  return (
    <Panel title="Thời tiết trận" aside={`Lượt ${turn}`} className="wcm-weather">
      <ol>
        {slots.map((s) => {
          const state = turn >= s.from && turn <= s.to ? 'now' : turn >= s.warn && turn < s.from ? 'soon' : turn > s.to ? 'done' : 'later';
          const note = { now: `Đang diễn ra, còn ${s.to - turn + 1} lượt`, soon: `Bắt đầu lượt ${s.from}`, done: 'Đã qua đợt này', later: `Lượt ${s.from}–${s.to}` }[state];
          return (
            <li key={s.code} className={`w-${s.code} ${state}`}>
              <span className="wcm-w-icon" aria-hidden />
              <span>
                <strong>{WEATHER[s.code].name}</strong>
                <small>{note}</small>
                {(state === 'now' || state === 'soon') && <small className="wcm-w-rule">{WEATHER[s.code].text}</small>}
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
  if (!hand.length) return <p className="wcm-empty">Chưa có lá nào. Ăn quân để tích năng lượng.</p>;
  return (
    <div className="wcm-hand">
      {hand.map((c, i) => {
        const why = !yourTurn ? 'Chờ đến lượt bạn' : !c.playable ? (check ? 'Không giải được chiếu' : 'Chưa dùng được') : 'Dùng thay nước đi';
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
            <strong>{CARD[c.code].name}</strong>
            <small>{why}</small>
          </button>
        );
      })}
    </div>
  );
}

function SkillButton({ code, state, onUse }: { code: SkillCode; state: 'locked' | 'ready' | 'used'; onUse: () => void }) {
  const s = SKILL[code];
  return (
    <button className={`wcm-skill ${state}`} disabled={state !== 'ready'} onClick={onUse}>
      <img className="px wcm-skill-icon" src={artIcon(code)} alt="" width={48} height={48} />
      <span className="wcm-skill-tag">Board skill</span>
      <strong>{s.name}</strong>
      <small>{state === 'ready' ? `Dùng ngay, không mất lượt. ${s.text}` : state === 'used' ? 'Đã dùng trong trận này' : `Mở khi: ${s.when.toLowerCase()}`}</small>
    </button>
  );
}

export type PieceInfo = NonNullable<Props['piece']>;

/** `emptyText`: chữ khi quân không có ability để liệt kê (Weird: "Chưa lộ ability", vì ability ẩn không được hiện). */
export function PiecePanel({ piece, pieceSrc, emptyText = 'Không có ability' }: {
  piece: Props['piece']; pieceSrc: (c: PieceCode) => string; emptyText?: string;
}) {
  if (!piece) {
    return (
      <Panel title="Quân đang chọn" className="wcm-piece">
        <p className="wcm-empty">Chọn một quân để xem ability của nó.</p>
      </Panel>
    );
  }
  return (
    <Panel className="wcm-piece" aria-label="Quân đang chọn">
      <div className="wcm-piece-head">
        <img className="px wcm-piece-sprite" src={pieceSrc(piece.code)} alt="" width={80} height={80} />
        <div>
          <h2 className="wcm-piece-name">{pieceKind(piece.code)} {piece.square}</h2>
          <small>{SIDE_NAME[piece.code[0] as Side]} · {piece.abilities.length ? `${piece.abilities.length}/2 ability` : emptyText}</small>
        </div>
      </div>
      {piece.status?.map((s) => <p key={s} className="wcm-status">{s}</p>)}
      <ul className="wcm-abilities">
        {piece.abilities.map((a) => (
          <li key={a}>
            <span className={`wc-badge wc-ab-${a}`} aria-hidden>{ABILITY[a].mark}</span>
            <span><strong>{ABILITY[a].name}</strong> <em>{ABILITY[a].group}</em><br />{ABILITY[a].text}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const MARK: Record<LogEntry['kind'], string> = { move: '·', capture: '×', ability: '✦', card: '◆', weather: '≈', skill: '+' };

export function LogPanel({ log }: { log: readonly LogEntry[] }) {
  // Collapsed by default on phones.
  const [open, setOpen] = useState(() => !window.matchMedia?.('(max-width: 767px)').matches);
  return (
    <details className="wc-panel wcm-log" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="wc-panel-title">Nhật ký trận <small>{log.length} sự kiện</small></summary>
      <ol aria-live="polite">
        {[...log].reverse().map((e, i) => (
          <li key={log.length - i} className={`k-${e.kind}`}>
            <span className="wcm-log-mark" aria-hidden>{MARK[e.kind]}</span>
            <span className="wcm-log-turn">{e.turn}</span>
            <span><b>{SIDE_NAME[e.side]}</b> {e.text}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
