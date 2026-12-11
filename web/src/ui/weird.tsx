import type { MessageKey } from '../i18n/messages/vi';
import { useLocale } from '../i18n/LocaleProvider';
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

export const ABILITY: Record<AbilityCode, { name: string; mark: string; hint: MessageKey }> = {
  shield: { name: 'Shield', mark: 'S', hint: 'abilityHint.shield' },
  break: { name: 'Break', mark: 'Br', hint: 'abilityHint.break' },
  jump: { name: 'Jump', mark: 'J', hint: 'abilityHint.jump' },
  boom: { name: 'Pawn Boom', mark: 'B', hint: 'abilityHint.boom' },
  confident: { name: 'Pushing Confident', mark: 'P', hint: 'abilityHint.confident' },
  zombie: { name: 'Zombie', mark: 'Z', hint: 'abilityHint.zombie' },
  castle: { name: 'Force Castle', mark: 'FC', hint: 'abilityHint.castle' },
  struggle: { name: 'Struggle Round', mark: 'SR', hint: 'abilityHint.struggle' },
  quick: { name: 'Quick Feet', mark: 'Q', hint: 'abilityHint.quick' },
  fear: { name: 'Fear Sacrifice', mark: 'F', hint: 'abilityHint.fear' },
  bash: { name: 'Bash Push', mark: 'BP', hint: 'abilityHint.bash' },
};

export const CARD: Record<CardCode, { name: MessageKey; text: MessageKey }> = {
  teleport: { name: 'teleport', text: 'moveOnePieceToAn' },
  shield: { name: 'shield', text: 'protectOnePieceFromCapture' },
  freeze: { name: 'freeze', text: 'stopOneEnemyPieceFrom' },
  revive: { name: 'revive', text: 'weird.returnACapturedPawnTo' },
};

export const WEATHER: Record<WeatherCode, { name: MessageKey; text: MessageKey }> = {
  ice: { name: 'iceAge', text: 'rooksBishopsAndQueensMove' },
  lava: { name: 'lava', text: 'weird.twoSquaresCrackPiecesStill' },
  portal: { name: 'gameData.portal', text: 'weird.stopOnOnePortalTo' },
};

export const SKILL: Record<SkillCode, { name: MessageKey; kind: MessageKey; text: MessageKey }> = {
  fur: { name: 'furCoat', kind: 'mitigation', text: 'weird.yourSlidingPiecesCanMove' },
  boots: { name: 'fireproofBoots', kind: 'resistance', text: 'yourPiecesAreImmuneTo' },
  blizzard: { name: 'blizzard', kind: 'boost', text: 'opposingSlidingPiecesMoveUp' },
};

const SIDE_NAME: Record<Side, MessageKey> = { w: 'white', b: 'black' };

/** Ability markers on a piece: shape + letter, never colour alone. Max 2 per piece. */
export function AbilityBadges({ abilities, side }: { abilities: readonly AbilityCode[]; side: Side }) {
  const { t } = useLocale();
  if (!abilities.length) return null;
  return (
    <span className={`wc-badges wc-side-${side}`} aria-label={t('abilityList', abilities.map((a) => ABILITY[a].name).join(', '))}>
      {abilities.map((a) => (
        <span key={a} className={`wc-badge wc-ab-${a}`} title={`${ABILITY[a].name}: ${t(ABILITY[a].hint)}`}>
          {ABILITY[a].mark}
        </span>
      ))}
    </span>
  );
}

/** Shared energy: 3 points = 1 card. Pips are 0.5 point each so 1.5-point captures show. */
export function EnergyBar({ points, received, max = 10 }: { points: number; received: number; max?: number }) {
  const { t, locale } = useLocale();
  const full = received >= max;
  const halves = Math.min(6, Math.round((points % 3) * 2));
  return (
    <div className="wc-energy" role="group" aria-label={t('energy')}>
      <span className="wc-energy-label">{t('energy')}</span>
      <span className="wc-energy-bar" role="meter" aria-valuemin={0} aria-valuemax={3} aria-valuenow={points % 3}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < halves ? 'on' : ''} />
        ))}
      </span>
      <span className="wc-energy-num">{full ? t('weird.all10CardsDrawn') : `${new Intl.NumberFormat(locale).format(points % 3)}/3`}</span>
      <span className="wc-energy-total">{t('drawn')} {received}/{max} {t('cards')}</span>
    </div>
  );
}

export type CardArt = Partial<Record<CardCode | 'back', string>>;

function Card({ code, art, selected, disabled, onPick }: { code: CardCode; art: CardArt; selected?: boolean; disabled?: boolean; onPick?: () => void }) {
  const { t } = useLocale();
  return (
    <button
      className={`wc-card${selected ? ' selected' : ''}`}
      disabled={disabled}
      aria-pressed={onPick ? !!selected : undefined}
      onClick={onPick}
      title={t(CARD[code].text)}
    >
      {art[code] ? <img src={art[code]} alt="" /> : <span className="wc-card-blank" />}
      <span className="wc-card-name">{t(CARD[code].name)}</span>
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
  const { t } = useLocale();
  return (
    <div className="wc-hand" aria-label={t('cardsInHand')}>
      {cards.length === 0 && <p className="wc-empty">{t('noCardsYetCapturePieces')}</p>}
      {cards.map((code, i) => (
        <Card key={i} code={code} art={art} selected={selected === i} disabled={disabled} onPick={onPick && (() => onPick(i))} />
      ))}
    </div>
  );
}

/** Opponent side: deck list is public, hand is a count of face-down cards. */
export function OpponentCards({ count, deck, art }: { count: number; deck: readonly CardCode[]; art: CardArt }) {
  const { t } = useLocale();
  const kinds = [...new Set(deck)];
  return (
    <details className="wc-opp-cards">
      <summary>
        <span className="wc-backs" aria-hidden>
          {Array.from({ length: Math.min(count, 5) }, (_, i) => (art.back ? <img key={i} src={art.back} alt="" /> : <i key={i} />))}
        </span>
        {t('opponentHolds')} {count} {t('cards')}
      </summary>
      <ul>
        {kinds.map((k) => (
          <li key={k}>{t(CARD[k].name)} {t('symbol')}{deck.filter((d) => d === k).length}</li>
        ))}
      </ul>
    </details>
  );
}

/** Weather: warn one turn ahead, then count down the active turns. */
export function WeatherAlert({ weather, phase, turns }: { weather: WeatherCode; phase: 'warn' | 'active'; turns: number }) {
  const { t } = useLocale();
  const w = WEATHER[weather];
  return (
    <div className={`wc-weather wc-weather-${weather} ${phase}`} role="status">
      <span className="wc-weather-icon" aria-hidden />
      <span>
        <strong>{phase === 'warn' ? t('comingUp0', t(w.name)) : t(w.name)}</strong>
        <small>{phase === 'warn' ? t('startsIn0Turns1', turns, t(w.text)) : t('turnsLeft01', turns, t(w.text))}</small>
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
  const { t } = useLocale();
  const s = SKILL[skill];
  const label = state === 'ready' ? t('useNow') : state === 'used' ? t('used') : t('requirementsNotMet');
  return (
    <button className={`wc-skill ${state}`} disabled={state !== 'ready'} onClick={onUse} title={t(s.text)}>
      {icon ? <img src={icon} alt="" /> : <span className={`wc-skill-icon wc-sk-${skill}`} aria-hidden />}
      <span>
        <strong>{t(s.name)}</strong>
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
  const { t } = useLocale();
  return (
    <ol className="wc-log" aria-label={t('eventLog')} aria-live="polite">
      {[...events].reverse().map((e, i) => (
        <li key={events.length - i} className={e.kind ? `k-${e.kind}` : ''}>
          <span className="wc-log-mark" aria-hidden>{e.kind ? KIND_MARK[e.kind] : '-'}</span>
          <span className="wc-log-turn">L{e.turn}</span>
          <span><b>{t(SIDE_NAME[e.side])}</b> {e.text}</span>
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
  const { t } = useLocale();
  return (
    <div className="overlay">
      <div className="dialog wc-pick" role="dialog" aria-label={t('chooseABoardSkill')}>
        <p>{t('weatherInThisGame')}</p>
        <div className="wc-pick-weather">
          {weathers.map((w) => (
            <span key={w} className={`wc-weather wc-weather-${w}`}>
              <span className="wc-weather-icon" aria-hidden />
              <strong>{t(WEATHER[w].name)}</strong>
            </span>
          ))}
        </div>
        <div className="wc-timer" role="timer" aria-label={t('timeLeft0Seconds', seconds)}>
          <span style={{ width: `${(seconds / 20) * 100}%` }} />
          <b>{seconds}s</b>
        </div>
        <div className="wc-pick-list">
          {owned.map((s) => (
            <button key={s} aria-pressed={picked === s} onClick={() => onPick(s)}>
              <span className={`wc-skill-icon wc-sk-${s}`} aria-hidden />
              <span>
                <strong>{t(SKILL[s].name)}</strong>
                <small>{t(SKILL[s].kind)}: {t(SKILL[s].text)}</small>
              </span>
            </button>
          ))}
        </div>
        <small className="wc-dim">{t('ifTimeRunsOutYou')}</small>
      </div>
    </div>
  );
}
