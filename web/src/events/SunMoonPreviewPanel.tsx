import { useReducer, useRef, useState } from 'react';
import PixelBoard from '../ui/board';
import { pieceSrcFor } from '../ui/game-data';
import { getSkin } from '../ui/skin';
import { useLocale } from '../i18n/LocaleProvider';
import { applyChallengeAction, initialChallengeState, normalTargets } from './eventChallengeRules';
import { SUN_MOON_PUZZLES } from './sunMoonPuzzles';
import {
  LOGIN_REWARDS, nextOdds, PREVIEW_WPOINT_PRIZE, MARKS_PER_STAR,
  WPOINT_PER_STAR, WPOINT_STAR_CAP, DAILY_RANK_CAP, DAILY_BOT_CAP, SEASON_DAYS, PUZZLE_MARKS,
  BOT_WIN_MARKS, RANK_MIN_MARKS, RANK_MAX_MARKS, type Banner, type Reward, type PreviewState,
} from './sunMoonPreview';
import { EventActivityArt, type EventActivityId } from './EventActivityArt';
import { EventSeal } from './EventSeal';
import { useCopy } from '../i18n/extended/useCopy';
import copies from './sunMoonPreviewCopy';
import { sessionReducer, startSession } from './sunMoonPreviewSession';
import SunMoonReveal from './SunMoonReveal';
import './sun-moon-preview.css';

const skin = 'sun-moon-goddess';
const pieces = pieceSrcFor(getSkin(skin));
const banners = ['sun', 'moon'] as const;
const eventId = 'sun-moon-launch';
const art = import.meta.env.BASE_URL + 'art/skins/' + skin + '/';
const sections = ['puzzles', 'daily', 'shop', 'draw', 'arena'] as const;
type Section = (typeof sections)[number];
const activity: Record<Section, EventActivityId> = {
  puzzles: 'solo', daily: 'daily', shop: 'exchange', draw: 'draw', arena: 'online',
};
type Copy = (typeof copies)[keyof typeof copies];
type Puzzle = (typeof SUN_MOON_PUZZLES)[number];

export function PuzzleRun({ puzzle, t, onSolve, next }: {
  puzzle: Puzzle; t: Copy; onSolve: (actions: readonly string[]) => void; next?: () => void;
}) {
  const [state, setState] = useState(() => initialChallengeState(puzzle));
  const [selected, select] = useState<string>();
  const [wrong, setWrong] = useState(false);
  const orientation = puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const done = state.actions.length === puzzle.solution.length;
  const targets = !done && selected ? normalTargets(puzzle, state, selected) : [];
  function play(square: string) {
    if (done) return;
    if (selected === square) { select(undefined); return; }
    if (selected && targets.includes(square)) {
      let updated = applyChallengeAction(puzzle, state, `move:${selected}:${square}`);
      if (!updated) { setWrong(true); return; }
      if (updated.actions.length < puzzle.solution.length) {
        updated = applyChallengeAction(puzzle, updated, puzzle.solution[updated.actions.length]);
        if (!updated) { setWrong(true); return; }
      }
      setState(updated);
      select(undefined);
      setWrong(false);
      if (updated.actions.length === puzzle.solution.length) onSolve(updated.actions);
      return;
    }
    if (state.pieces[square]?.[0] === orientation) { select(square); setWrong(false); }
  }
  return <div className="wcsm-puzzle event-challenge">
    <div className="wcsm-row wcsm-objective">
      <strong>{t.puzzle} {puzzle.number}</strong>
      <span>{puzzle.side === 'sun' ? t.sunGoal : t.moonGoal}</span>
    </div>
    <div className="wcsm-board event-challenge-board" data-skin={skin} data-theme={puzzle.side === 'sun' ? 'light' : 'dark'}>
      <PixelBoard pieces={state.pieces} pieceSrc={pieces} showcaseSkin={skin} orientation={orientation}
        selected={selected} targets={targets} lastMove={state.lastMove} label={t.board} onSquare={done ? undefined : play} />
    </div>
    <div className="wcsm-row">
      <span>{t.moves}: <b>{Math.ceil(state.actions.length / 2)}/{puzzle.tier}</b></span>
      {done && <a href={puzzle.source} target="_blank" rel="noreferrer">{t.source}: Lichess</a>}
    </div>
    <p className="event-challenge-feedback" role="status" data-result={done ? 'won' : wrong ? 'wrong' : undefined}>
      {done && <EventSeal eventId={eventId} cue="solved" />}
      {done ? t.won : wrong ? t.wrong : ''}
    </p>
    <div className="wcsm-actions">
      <button className="wc-btn" type="button" onClick={() => { setState(initialChallengeState(puzzle)); select(undefined); setWrong(false); }}>{t.retry}</button>
      {done && next && <button className="wc-btn primary" type="button" onClick={next}>{t.next}</button>}
    </div>
  </div>;
}

function starAmount(value: number, t: Copy) {
  return value + ' ' + (value === 1 ? t.star : t.stars);
}

export function PathIcon({side}: {side: Banner}) {
  return <img src={art + 'target-' + side + '.png'} width="24" height="24" alt="" />;
}

export function PuzzleMap({list, selected, solved, onSelect, t}: {
  list: readonly Puzzle[]; selected: number; solved: string[]; onSelect: (n: number) => void; t: Copy;
}) {
  const count = list.filter(p => solved.includes(p.id)).length;
  return <>
    <h2 className="wc-panel-title">{t.map}</h2>
    <div className="wcsm-row"><b>{t.solved}</b><strong>{count}/{list.length}</strong></div>
    <progress max={list.length} value={count} aria-label={t.solved} />
    <div className="wcsm-grid" role="group" aria-label={t.pickPuzzle}>
      {list.map(p => {
        const cleared = solved.includes(p.id);
        return <button type="button" key={p.id} aria-pressed={p.number === selected} data-solved={cleared}
          aria-label={`${t[p.side]} ${p.number}${cleared ? ' · ' + t.solved : ''}`}
          aria-description={t.steps + ': ' + p.tier} onClick={() => onSelect(p.number)}>
          {p.number}{cleared && <span aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>
    <div className="wcsm-row wcsm-earn"><span>{t.firstClear}</span><strong>+{PUZZLE_MARKS} {t.marks}</strong></div>
  </>;
}

function Calendar({state, n, t}: {state: PreviewState; n: Intl.NumberFormat; t: Copy}) {
  return <ol className="wcsm-calendar" aria-label={t.daily}>
    {LOGIN_REWARDS.map((reward, i) => {
      const claimed = i < state.loginDays.length;
      const available = i === state.loginDays.length && !state.loginDays.includes(state.day);
      return <li key={i} data-claimed={claimed} aria-current={available ? 'step' : undefined}>
        <strong>{t.milestone} {i + 1}</strong>
        <div>
          {banners.map(side => {
            const marks = reward[side === 'sun' ? 'sunMarks' : 'moonMarks'];
            const stars = reward[side === 'sun' ? 'sunStars' : 'moonStars'];
            if (!marks && !stars) return null;
            return <span key={side}><PathIcon side={side} />{t[side]} · {[
              marks && n.format(marks) + ' ' + t.marks, stars && starAmount(stars, t),
            ].filter(Boolean).join(' · ')}</span>;
          })}
          {reward.wpoint > 0 && <span>{n.format(reward.wpoint)} {t.points}</span>}
        </div>
        {claimed && <b aria-label={t.claimed}>✓</b>}
      </li>;
    })}
  </ol>;
}

export function SkinStage({banner}: {banner: Banner}) {
  const color = banner === 'sun' ? 'w' : 'b';
  return <div className="wcsm-stage" aria-hidden="true">
    <img className="wcsm-scene" src={art + (banner === 'sun' ? 'bg-scene-day.png' : 'bg-scene-night.png')} alt="" />
    <div key={banner} className="wcsm-pieces">
      {['p', 'n', 'q', 'k', 'b', 'r'].map(piece =>
        <img key={piece} src={art + 'pieces/' + color + piece + '.png'} alt="" />)}
    </div>
  </div>;
}

type Rehearsal = Readonly<{initialState: PreviewState; initialSection: Section; openInventory: boolean}>;

export default function SunMoonPreview({rehearsal}: {rehearsal?: Rehearsal} = {}) {
  const { locale } = useLocale();
  const tr = useCopy();
  const t = copies[locale];
  const n = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:2});
  const [{ state, reveal }, dispatch] = useReducer(sessionReducer, rehearsal?.initialState, startSession);
  const [section, show] = useState<Section>(rehearsal?.initialSection ?? 'puzzles');
  const [banner, choose] = useState<Banner>('sun');
  const [puzzleNumber, choosePuzzle] = useState(1);
  const current = useRef<HTMLElement>(null);
  const drawActions = useRef<HTMLDivElement>(null);
  function dismissDraw() {
    dispatch({ type: 'dismiss' });
    // If that was the last Star, the trigger is disabled: focus the exchange shortcut.
    requestAnimationFrame(() => drawActions.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus());
  }
  const list = SUN_MOON_PUZZLES.filter(entry => entry.side === banner);
  const puzzle = list.find(entry => entry.number === puzzleNumber);
  const fullSkin = (s: Banner) => s === 'sun' ? t.skinSun : t.skinMoon;
  const rewards: Record<Reward, string> = {
    avatarFrame:t.frames, avatar:t.avatar, keepsake:t.keepsake, commonChest:t.common,
    rareChest:t.rare, wpoint:`${n.format(PREVIEW_WPOINT_PRIZE)} ${t.points}`, epicChest:t.epic, fullSkin:fullSkin(banner),
  };
  const drawLabel = (draw: NonNullable<PreviewState['lastDraw']>) =>
    draw.reward === 'fullSkin' ? fullSkin(draw.banner) : rewards[draw.reward];
  const nextPull = Math.min(state.pity[banner] + 1, 70);
  const todayClaimed = state.loginDays.includes(state.day);
  const day = <span>{t.day} <b>{state.day}/{SEASON_DAYS}</b></span>;
  const balance = (side: Banner) => `${n.format(state.marks[side])} ${t.marks} · ${starAmount(state.stars[side], t)}`;
  function exchange(source: 'free'|'marks'|'wpoint') {
    dispatch({type:'exchange', banner, source});
  }
  function matchPayout(bot: boolean) {
    const remaining = bot ? DAILY_BOT_CAP - state.todayBotMarks : DAILY_RANK_CAP - state.todayRankMarks;
    const min = Math.min(remaining, bot ? BOT_WIN_MARKS : RANK_MIN_MARKS);
    const max = Math.min(remaining, bot ? BOT_WIN_MARKS : RANK_MAX_MARKS);
    return min === max ? min : `${min}–${max}`;
  }
  function selectPuzzle(number: number) {
    choosePuzzle(number);
    // The map stacks below the board on phones; bring the selected challenge back into view.
    if (current.current && current.current.getBoundingClientRect().top < 0) {
      current.current.scrollIntoView({ block: 'start' });
    }
  }

  return <section id="nhat-nguyet-preview" className="wcsm wcex" data-path={banner} data-section={section}
    data-event-style={eventId} aria-label={t.title}>
    <nav className="wcex-tabs wcsm-sections" aria-label={tr('Hoạt động sự kiện')}>
      {sections.map(tab => <button className="wcex-tab" key={tab} type="button"
        aria-pressed={tab === section} onClick={() => show(tab)}>
        <EventActivityArt eventId={eventId} activity={activity[tab]} />
        <span className="wcex-tab-label">{t[tab]}</span>
      </button>)}
    </nav>
    <div className="wcex-mobile-phase wcsm-row">
      <strong>{t.preview}</strong>{day}
    </div>
    <div className="wcex-grid">
      <section className="wcex-main wc-panel" ref={current} aria-labelledby="wcsm-title">
        <h2 id="wcsm-title" className="wc-panel-title wcex-activity-title">
          <span>{t[section]}</span><EventSeal key={section} eventId={eventId} cue="tab" />
        </h2>
        {section !== 'daily' && <div className="wcsm-paths wcex-select" role="group" aria-label={t.route}>
          {banners.map(s => <button type="button" key={s} data-side={s} aria-pressed={s === banner}
            onClick={() => { if (s !== banner) { choose(s); choosePuzzle(1); } }}>
            <PathIcon side={s} />{t[s]}
          </button>)}
        </div>}
        {section === 'puzzles' && puzzle && <PuzzleRun key={puzzle.id} puzzle={puzzle} t={t}
          onSolve={() => dispatch({type:'solve', banner, number:puzzle.number})}
          next={puzzle.number < list.length ? () => selectPuzzle(puzzle.number + 1) : undefined} />}
        {section === 'daily' && <>
          <div className="wcsm-row"><span>{t.claimed}</span><b>{state.loginDays.length}/{LOGIN_REWARDS.length}</b></div>
          <Calendar t={t} n={n} state={state} />
          <div className="wcsm-actions">
            <button type="button" className="wc-btn primary" disabled={todayClaimed || state.loginDays.length >= LOGIN_REWARDS.length}
              onClick={() => dispatch({type:'login',day:state.day})}>{t.claim}</button>
            <button type="button" className="wc-btn" disabled={state.day >= SEASON_DAYS}
              onClick={() => dispatch({type:'advance'})}>{t.advance}</button>
          </div>
        </>}
        {section === 'shop' && <>
          <p>{t.shopIntro}</p>
          <div className="wcsm-offers">
            <div>
              <strong>{t.both} · {state.freeClaimed ? '1' : '0'}/1</strong>
              <button type="button" className="wc-btn primary" disabled={state.freeClaimed} onClick={() => exchange('free')}>{t.free}</button>
            </div>
            <div>
              <strong>{n.format(state.marks[banner])} {t.marks} · {t[banner]}</strong>
              <button type="button" className="wc-btn" disabled={state.marks[banner] < MARKS_PER_STAR}
                onClick={() => exchange('marks')}>{t.exchangeMarks}</button>
            </div>
            <div>
              <strong>{n.format(state.wpoint)} {t.points} · {state.wpointExchanges}/{WPOINT_STAR_CAP}</strong>
              <button type="button" className="wc-btn" disabled={state.wpoint < WPOINT_PER_STAR || state.wpointExchanges >= WPOINT_STAR_CAP}
                onClick={() => exchange('wpoint')}>{t.exchangePoints}</button>
            </div>
          </div>
          <p>{t.shopNote}</p>
        </>}
        {section === 'draw' && <>
          <div className="wcsm-row"><h3>{fullSkin(banner)}</h3><strong>{starAmount(state.stars[banner], t)}</strong></div>
          <SkinStage banner={banner} />
          <div className="wcsm-row">
            <span>{t.pull}: <b>{nextPull}/70</b></span><span>{t.draws}: <b>{state.pulls[banner]}</b></span>
          </div>
          <progress max="70" value={nextPull} aria-label={t.pull} />
          <div className="wcsm-actions" ref={drawActions}>
            <button type="button" className="wc-btn primary" disabled={state.stars[banner] < 1}
              onClick={() => dispatch({type:'draw',banner,roll:Math.random()})}>{t.roll}</button>
            {!state.stars[banner] && <button type="button" className="wc-btn" onClick={() => show('shop')}>{t.shop} →</button>}
          </div>
          <p className="wcsm-feedback" role="status">{state.lastDraw
            ? `${t.lastDraw}: ${t[state.lastDraw.banner]} · ${drawLabel(state.lastDraw)}${state.lastDraw.duplicate ? ' · ' + t.duplicate : ''}`
            : t.noResult}</p>
          <p>{t.noChest}</p>
        </>}
        {section === 'arena' && <>
          <p>{t.scope}</p>
          <div className="wcsm-offers">
            {(['basic','weird','bot'] as const).map(mode => <div key={mode}>
              <strong>
                <img width="38" height="38" alt="" src={art + 'pieces/' + (banner === 'sun' ? 'w' : 'b') +
                  ({basic:'n', weird:'q', bot:'p'} as const)[mode] + '.png'} />
                {mode === 'bot' ? 'Bot' : 'Rank'} · +{matchPayout(mode === 'bot')} {t.marks}
              </strong>
              <button type="button" className="wc-btn" disabled={mode === 'bot' ? state.todayBotMarks >= DAILY_BOT_CAP : state.todayRankMarks >= DAILY_RANK_CAP}
                onClick={() => dispatch({type:'match',mode,banner,roll:Math.random()})}>{t[mode]}</button>
            </div>)}
          </div>
          <p className="wcsm-feedback" role="status">{state.lastMatch
            ? `${t[state.lastMatch.banner]} · +${state.lastMatch.marks} ${t.marks}` : ''}</p>
        </>}
      </section>

      <aside className="wcex-side">
        <section className="wc-panel wcex-progress">
          <h2 className="wc-panel-title">{t.wallet}</h2>
          <div className="wcsm-row wcex-desktop-phase"><strong>{t.preview}</strong>{day}</div>
          <div className="wcsm-wallet" aria-live="polite">
            {banners.map(s => <div key={s} data-balance={s} aria-current={section !== 'daily' && s === banner}>
              <strong><PathIcon side={s} />{t[s]}</strong><span>{balance(s)}</span>
            </div>)}
            <div><strong>{t.points}</strong><span>{n.format(state.wpoint)}</span></div>
          </div>
          {rehearsal && <details className="lab-inventory" open={rehearsal.openInventory}>
            <summary>Túi đồ thử · {state.owned.length} vật phẩm · {Object.values(state.chests).reduce((a,b)=>a+b,0)} hòm</summary>
            {banners.map(s => <p key={s}>
              <strong>{t[s]}: </strong>
              {state.owned.filter(item=>item.startsWith(s+':')).map(item=>{
                const key = item.split(':')[1] as Reward;
                return key==='fullSkin' ? fullSkin(s) : rewards[key];
              }).join(', ') || 'Chưa có vật phẩm'}
            </p>)}
            <p>Hòm thường: {state.chests.commonChest} · Hiếm: {state.chests.rareChest} · Sử thi: {state.chests.epicChest}</p>
          </details>}
          <p>{rehearsal ? 'Đổi mẫu hoặc tải lại trang sẽ đặt lại tiến độ thử. Không ảnh hưởng đến tài khoản thật.' : t.resetHint}</p>
        </section>
        <section className="wc-panel wcex-info">
          {section === 'puzzles' && <PuzzleMap list={list} selected={puzzleNumber} solved={state.solved}
            onSelect={selectPuzzle} t={t} />}
          {section === 'daily' && <>
            <h2 className="wc-panel-title">{t.calendar}</h2>
            <ol className="wcsm-days" aria-label={t.day}>
              {Array.from({length: SEASON_DAYS}, (_, i) => i + 1).map(d => {
                const claimed = state.loginDays.includes(d);
                return <li key={d} aria-current={state.day === d ? 'date' : undefined}
                  aria-label={`${t.date} ${d}${claimed ? ' · ' + t.claimed : ''}`} data-claimed={claimed}>
                  {d}{claimed && <span aria-hidden="true">✓</span>}
                </li>;
              })}
            </ol>
            <p>{t.calendarNote}</p>
          </>}
          {section === 'shop' && <>
            <h2 className="wc-panel-title">{t[banner]} · {starAmount(state.stars[banner], t)}</h2>
            <strong className="wcsm-rate">{MARKS_PER_STAR} {t.marks} → 1 {t.star}</strong>
            <p>{t.separate}</p>
            <button className="wc-btn primary" type="button" onClick={() => show('draw')}>{t.draw} →</button>
          </>}
          {section === 'draw' && <>
            <h2 className="wc-panel-title">{t.odds}</h2>
            <dl className="wcsm-odds">
              {(Object.entries(nextOdds(state.pity[banner])) as [Reward, number][]).map(([reward, odds]) =>
                <div key={reward}><dt>{rewards[reward]}</dt><dd>{percent.format(odds / 100)}</dd></div>)}
            </dl>
            <p>{t.drawNote}</p>
          </>}
          {section === 'arena' && <>
            <h2 className="wc-panel-title">{t.limits}</h2>
            <div className="wcsm-row"><b>Rank</b>{state.todayRankMarks}/{DAILY_RANK_CAP} {t.marks}</div>
            <progress max={DAILY_RANK_CAP} value={state.todayRankMarks} aria-label="Rank" />
            <div className="wcsm-row"><b>Bot</b>{state.todayBotMarks}/{DAILY_BOT_CAP} {t.marks}</div>
            <progress max={DAILY_BOT_CAP} value={state.todayBotMarks} aria-label="Bot" />
            <p>{t.shared}</p>
          </>}
        </section>
      </aside>
    </div>
    {reveal && <SunMoonReveal draw={reveal} label={drawLabel(reveal)} t={t} onDismiss={dismissDraw} />}
  </section>;
}
