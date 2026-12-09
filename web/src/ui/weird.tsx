/**
 * WeirdChess in-match UI pieces. Presentational only: no rules, no state beyond props.
 * Dev wires these to the Weird rules engine. Codes match docs/roles/README.md.
 */
import './weird.css';

export type AbilityCode = 'shield' | 'break' | 'jump' | 'boom' | 'confident' | 'zombie' | 'castle' | 'struggle' | 'quick' | 'fear' | 'bash';
export type CardCode = 'teleport' | 'shield' | 'freeze' | 'revive';
export type WeatherCode = 'ice' | 'lava' | 'portal';
export type SkillCode = 'fur' | 'boots' | 'blizzard';
export type Side = 'w' | 'b';

export const ABILITY: Record<AbilityCode, { name: string; mark: string; hint: string }> = {
  shield: { name: 'Shield', mark: 'S', hint: 'Chặn một lần bị ăn' },
  break: { name: 'Break', mark: 'Br', hint: 'Bỏ qua hiệu ứng của quân bị ăn' },
  jump: { name: 'Jump', mark: 'J', hint: 'Trượt qua 1 quân chắn đường' },
  boom: { name: 'Pawn Boom', mark: 'B', hint: 'Bị ăn thì loại địch chéo phía trước' },
  confident: { name: 'Pushing Confident', mark: 'P', hint: 'Khi ăn: quân mình quanh đó +1 tầm' },
  zombie: { name: 'Zombie', mark: 'Z', hint: 'Bị ăn thì hiện lại thành Zombie' },
  castle: { name: 'Force Castle', mark: 'FC', hint: 'Nhập thành cưỡng chế một lần' },
  struggle: { name: 'Struggle Round', mark: 'SR', hint: 'Lên làm Vua khi Vua bị chiếu hết' },
  quick: { name: 'Quick Feet', mark: 'Q', hint: 'Đi sang 1 trong 8 ô quanh' },
  fear: { name: 'Fear Sacrifice', mark: 'F', hint: 'Bị ăn thì địch quanh giảm tầm' },
  bash: { name: 'Bash Push', mark: 'BP', hint: 'Bước lên và đẩy lùi quân địch' },
};

export const CARD: Record<CardCode, { name: string; text: string }> = {
  teleport: { name: 'Dịch Chuyển', text: 'Đưa 1 quân mình đến ô trống nửa bàn mình' },
  shield: { name: 'Khiên', text: '1 quân mình không bị ăn lượt kế' },
  freeze: { name: 'Đóng Băng', text: '1 quân địch không đi được lượt kế' },
  revive: { name: 'Hồi Sinh', text: 'Đưa 1 tốt đã mất về hàng 2' },
};

export const WEATHER: Record<WeatherCode, { name: string; text: string }> = {
  ice: { name: 'Kỷ Băng Hà', text: 'Xe, Tượng, Hậu đi tối đa 3 ô' },
  lava: { name: 'Dung Nham', text: '2 ô nứt ra; quân còn đứng đó cuối đợt bị thiêu' },
  portal: { name: 'Cổng Không Gian', text: 'Dừng ở cổng này thì hiện ra ở cổng kia' },
};

export const SKILL: Record<SkillCode, { name: string; kind: string; text: string }> = {
  fur: { name: 'Áo Lông', kind: 'Giảm', text: 'Quân trượt của bạn đi được 5 ô khi Băng' },
  boots: { name: 'Giày Chịu Lửa', kind: 'Kháng', text: 'Quân bạn không bị thiêu khi Dung Nham' },
  blizzard: { name: 'Bão Tuyết', kind: 'Tăng cường', text: 'Quân trượt địch đi tối đa 2 ô khi Băng' },
};

const SIDE_NAME: Record<Side, string> = { w: 'Trắng', b: 'Đen' };

/** Ability markers on a piece: shape + letter, never colour alone. Max 2 per piece. */
export function AbilityBadges({ abilities, side }: { abilities: readonly AbilityCode[]; side: Side }) {
  if (!abilities.length) return null;
  return (
    <span className={`wc-badges wc-side-${side}`} aria-label={`Ability: ${abilities.map((a) => ABILITY[a].name).join(', ')}`}>
      {abilities.map((a) => (
        <span key={a} className={`wc-badge wc-ab-${a}`} title={`${ABILITY[a].name}: ${ABILITY[a].hint}`}>
          {ABILITY[a].mark}
        </span>
      ))}
    </span>
  );
}

/** Shared energy: 3 points = 1 card. Pips are 0.5 point each so 1.5-point captures show. */
export function EnergyBar({ points, received, max = 10 }: { points: number; received: number; max?: number }) {
  const full = received >= max;
  const halves = Math.min(6, Math.round((points % 3) * 2));
  return (
    <div className="wc-energy" role="group" aria-label="Năng lượng">
      <span className="wc-energy-label">Năng lượng</span>
      <span className="wc-energy-bar" role="meter" aria-valuemin={0} aria-valuemax={3} aria-valuenow={points % 3}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < halves ? 'on' : ''} />
        ))}
      </span>
      <span className="wc-energy-num">{full ? 'Đủ 10 lá' : `${String(points % 3).replace('.', ',')}/3`}</span>
      <span className="wc-energy-total">Đã nhận {received}/{max} lá</span>
    </div>
  );
}

export type CardArt = Partial<Record<CardCode | 'back', string>>;

function Card({ code, art, selected, disabled, onPick }: { code: CardCode; art: CardArt; selected?: boolean; disabled?: boolean; onPick?: () => void }) {
  return (
    <button
      className={`wc-card${selected ? ' selected' : ''}`}
      disabled={disabled}
      aria-pressed={onPick ? !!selected : undefined}
      onClick={onPick}
      title={CARD[code].text}
    >
      {art[code] ? <img src={art[code]} alt="" /> : <span className="wc-card-blank" />}
      <span className="wc-card-name">{CARD[code].name}</span>
    </button>
  );
}

/** Your hand. Using a card replaces your move, so it is disabled when it is not your turn. */
export function CardHand({ cards, art, selected, disabled, onPick }: {
  cards: readonly CardCode[];
  art: CardArt;
  selected?: number | null;
  disabled?: boolean;
  onPick?: (index: number) => void;
}) {
  return (
    <div className="wc-hand" aria-label="Bài trên tay">
      {cards.length === 0 && <p className="wc-empty">Chưa có lá nào. Ăn quân để tích năng lượng.</p>}
      {cards.map((code, i) => (
        <Card key={i} code={code} art={art} selected={selected === i} disabled={disabled} onPick={onPick && (() => onPick(i))} />
      ))}
    </div>
  );
}

/** Opponent side: deck list is public, hand is a count of face-down cards. */
export function OpponentCards({ count, deck, art }: { count: number; deck: readonly CardCode[]; art: CardArt }) {
  const kinds = [...new Set(deck)];
  return (
    <details className="wc-opp-cards">
      <summary>
        <span className="wc-backs" aria-hidden>
          {Array.from({ length: Math.min(count, 5) }, (_, i) => (art.back ? <img key={i} src={art.back} alt="" /> : <i key={i} />))}
        </span>
        Đối thủ cầm {count} lá
      </summary>
      <ul>
        {kinds.map((k) => (
          <li key={k}>{CARD[k].name} ×{deck.filter((d) => d === k).length}</li>
        ))}
      </ul>
    </details>
  );
}

/** Weather: warn one turn ahead, then count down the active turns. */
export function WeatherAlert({ weather, phase, turns }: { weather: WeatherCode; phase: 'warn' | 'active'; turns: number }) {
  const w = WEATHER[weather];
  return (
    <div className={`wc-weather wc-weather-${weather} ${phase}`} role="status">
      <span className="wc-weather-icon" aria-hidden />
      <span>
        <strong>{phase === 'warn' ? `Sắp đến: ${w.name}` : w.name}</strong>
        <small>{phase === 'warn' ? `Bắt đầu sau ${turns} lượt. ${w.text}` : `Còn ${turns} lượt. ${w.text}`}</small>
      </span>
    </div>
  );
}

/** Board skill: lights up when its condition is met; one use per match; no turn cost. */
export function BoardSkillButton({ skill, state, onUse, icon }: {
  skill: SkillCode;
  state: 'locked' | 'ready' | 'used';
  onUse?: () => void;
  icon?: string;
}) {
  const s = SKILL[skill];
  const label = state === 'ready' ? 'Dùng ngay' : state === 'used' ? 'Đã dùng' : 'Chưa đủ điều kiện';
  return (
    <button className={`wc-skill ${state}`} disabled={state !== 'ready'} onClick={onUse} title={s.text}>
      {icon ? <img src={icon} alt="" /> : <span className={`wc-skill-icon wc-sk-${skill}`} aria-hidden />}
      <span>
        <strong>{s.name}</strong>
        <small>{label}</small>
      </span>
    </button>
  );
}

export type LogEvent = { turn: number; side: Side; text: string; kind?: 'capture' | 'ability' | 'card' | 'weather' | 'skill' };

const KIND_MARK: Record<NonNullable<LogEvent['kind']>, string> = {
  capture: 'x', ability: '*', card: '#', weather: '~', skill: '+',
};

/** Event log: explains every effect so no piece disappears without a reason. Newest first. */
export function EventLog({ events }: { events: readonly LogEvent[] }) {
  return (
    <ol className="wc-log" aria-label="Nhật ký sự kiện" aria-live="polite">
      {[...events].reverse().map((e, i) => (
        <li key={events.length - i} className={e.kind ? `k-${e.kind}` : ''}>
          <span className="wc-log-mark" aria-hidden>{e.kind ? KIND_MARK[e.kind] : '-'}</span>
          <span className="wc-log-turn">L{e.turn}</span>
          <span><b>{SIDE_NAME[e.side]}</b> {e.text}</span>
        </li>
      ))}
    </ol>
  );
}

/** Pre-match: two weathers revealed, 20 s to pick one owned skill. */
export function SkillPick({ weathers, owned, seconds, picked, onPick }: {
  weathers: readonly WeatherCode[];
  owned: readonly SkillCode[];
  seconds: number;
  picked: SkillCode | null;
  onPick: (skill: SkillCode) => void;
}) {
  return (
    <div className="overlay">
      <div className="dialog wc-pick" role="dialog" aria-label="Chọn board skill">
        <p>Thời tiết trận này</p>
        <div className="wc-pick-weather">
          {weathers.map((w) => (
            <span key={w} className={`wc-weather wc-weather-${w}`}>
              <span className="wc-weather-icon" aria-hidden />
              <strong>{WEATHER[w].name}</strong>
            </span>
          ))}
        </div>
        <div className="wc-timer" role="timer" aria-label={`Còn ${seconds} giây`}>
          <span style={{ width: `${(seconds / 20) * 100}%` }} />
          <b>{seconds}s</b>
        </div>
        <div className="wc-pick-list">
          {owned.map((s) => (
            <button key={s} aria-pressed={picked === s} onClick={() => onPick(s)}>
              <span className={`wc-skill-icon wc-sk-${s}`} aria-hidden />
              <span>
                <strong>{SKILL[s].name}</strong>
                <small>{SKILL[s].kind}: {SKILL[s].text}</small>
              </span>
            </button>
          ))}
        </div>
        <small className="wc-dim">Hết giờ mà chưa chọn thì vào trận không có skill.</small>
      </div>
    </div>
  );
}
