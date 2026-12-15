import { useReducer, useState } from 'react';
import PixelBoard from '../ui/board';
import { pieceSrcFor } from '../ui/game-data';
import { getSkin } from '../ui/skin';
import { useLocale } from '../i18n/LocaleProvider';
import { applyChallengeAction, initialChallengeState, normalTargets } from './eventChallengeRules';
import { SUN_MOON_PUZZLES } from './sunMoonPuzzles';
import { createPreview, LOGIN_REWARDS, nextOdds, previewReducer, PREVIEW_WPOINT_PRIZE, MARKS_PER_STAR, WPOINT_PER_STAR, WPOINT_STAR_CAP, DAILY_RANK_CAP, DAILY_BOT_CAP, SEASON_DAYS, type Banner, type Reward } from './sunMoonPreview';
import copies from './sunMoonPreviewCopy';
import './sun-moon-preview.css';

const skin = 'sun-moon-goddess';
const pieces = pieceSrcFor(getSkin(skin));
const banners = ['sun', 'moon'] as const;
const sections = ['puzzles', 'daily', 'shop', 'draw', 'arena'] as const;
type Copy = (typeof copies)[keyof typeof copies];
type Puzzle = (typeof SUN_MOON_PUZZLES)[number];

function PuzzleRun({ puzzle, t, onSolve, next }: {
  puzzle: Puzzle; t: Copy; onSolve: () => void; next?: () => void;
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
      if (updated.actions.length === puzzle.solution.length) onSolve();
      return;
    }
    if (state.pieces[square]?.[0] === orientation) { select(square); setWrong(false); }
  }
  return <div className="wcsm-puzzle">
    <div className="wcsm-board event-challenge-board" data-skin={skin} data-theme={puzzle.side === 'sun' ? 'light' : 'dark'}>
      <PixelBoard pieces={state.pieces} pieceSrc={pieces} showcaseSkin={skin} orientation={orientation}
        selected={selected} targets={targets} lastMove={state.lastMove} label={t.board} onSquare={done ? undefined : play} />
    </div>
    <div className="wcsm-puzzle-info">
      <h3>{puzzle.side === 'sun' ? t.attack : t.defend}</h3>
      <p>{t.moves}: <strong>{Math.ceil(state.actions.length / 2)}/{puzzle.tier}</strong></p>
      <p className="wcsm-feedback" role="status">{done ? t.won : wrong ? t.wrong : ''}</p>
      <div className="wcsm-actions">
        {done && next && <button className="wcsm-primary" type="button" onClick={next}>{t.next}</button>}
        <button type="button" onClick={() => { setState(initialChallengeState(puzzle)); select(undefined); setWrong(false); }}>{t.retry}</button>
      </div>
      {done && <p><a href={puzzle.source} target="_blank" rel="noreferrer">{t.source}: Lichess</a></p>}
    </div>
  </div>;
}

export default function SunMoonPreview() {
  const { locale } = useLocale();
  const t = copies[locale];
  const n = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:2});
  const [state, dispatch] = useReducer(previewReducer, undefined, createPreview);
  const [section, show] = useState<(typeof sections)[number]>('puzzles');
  const [banner, choose] = useState<Banner>('sun');
  const [puzzleNumber, choosePuzzle] = useState(1);
  const list = SUN_MOON_PUZZLES.filter(entry => entry.side === banner);
  const puzzle = list.find(entry => entry.number === puzzleNumber);
  const fullSkin = (s: Banner) => s === 'sun' ? t.skinSun : t.skinMoon;
  const rewards: Record<Reward, string> = {
    avatarFrame:t.frames, avatar:t.avatar, keepsake:t.keepsake, commonChest:t.common,
    rareChest:t.rare, wpoint:`${n.format(PREVIEW_WPOINT_PRIZE)} ${t.points}`, epicChest:t.epic, fullSkin:fullSkin(banner),
  };
  function exchange(source: 'free'|'marks'|'wpoint') {
    dispatch({type:'exchange', banner, source});
  }

  return <section id="nhat-nguyet-preview" className="wcsm wc-panel" data-path={banner} aria-labelledby="wcsm-title">
    <header className="wcsm-header">
      <div><span className="wcsm-tag">{t.preview}</span><h2 id="wcsm-title">{t.title}</h2><p>{t.note}</p></div>
      <div className="wcsm-wallet" aria-live="polite">
        {banners.map(s => <div key={s} data-balance={s}><b>{t[s]}</b><span>{n.format(state.marks[s])} {t.marks} · {n.format(state.stars[s])} {t.stars}</span></div>)}
        <div><b>{t.points}</b><span>{n.format(state.wpoint)}</span></div>
      </div>
    </header>
    <div className="wcsm-sections" role="group" aria-label={t.preview}>
      {sections.map(tab => <button key={tab} type="button" aria-pressed={tab === section} onClick={() => show(tab)}>{t[tab]}</button>)}
    </div>
    {section !== 'daily' && <div className="wcsm-paths" role="group" aria-label={t.route}>
      {banners.map(s => <button type="button" key={s} aria-pressed={s === banner} onClick={() => { choose(s); choosePuzzle(1); }}>
        <span aria-hidden="true">{s === 'sun' ? '☀' : '☾'}</span> {t[s]}
      </button>)}
    </div>}
    {section === 'puzzles' && puzzle && <>
      <div className="wcsm-grid">
        {list.map(p => <button type="button" key={p.id} aria-pressed={p.number === puzzleNumber}
          aria-label={`${t[p.side]} ${p.number}${state.solved.includes(p.id) ? ' · ' + t.solved : ''}`}
          onClick={() => choosePuzzle(p.number)}>{p.number}{state.solved.includes(p.id) ? ' ✓' : ''}</button>)}
      </div>
      <PuzzleRun key={puzzle.id} puzzle={puzzle} t={t}
        onSolve={() => dispatch({type:'solve', banner, number:puzzle.number})}
        next={puzzle.number < list.length ? () => choosePuzzle(puzzle.number + 1) : undefined}/>
    </>}
    {section === 'daily' && <div className="wcsm-body">
      <h3>{t.day} {state.day}/{SEASON_DAYS}</h3>
      <p>{t.calendarNote}</p>
      <ol className="wcsm-calendar">
        {LOGIN_REWARDS.map((reward, i) => <li key={i} data-claimed={i < state.loginDays.length}>
          <strong>{i + 1}{i < state.loginDays.length ? ' ✓' : ''}</strong>
          <span>{[
            reward.sunMarks && `${reward.sunMarks} ${t.sun} ${t.marks}`,
            reward.moonMarks && `${reward.moonMarks} ${t.moon} ${t.marks}`,
            reward.sunStars && `${reward.sunStars} ${t.sun} ${t.stars}`,
            reward.moonStars && `${reward.moonStars} ${t.moon} ${t.stars}`,
            reward.wpoint && `${n.format(reward.wpoint)} ${t.points}`,
          ].filter(Boolean).join(' · ')}</span>
        </li>)}
      </ol>
      <div className="wcsm-actions">
        <button type="button" className="wcsm-primary" disabled={state.loginDays.includes(state.day) || state.loginDays.length >= 7}
          onClick={() => dispatch({type:'login',day:state.day})}>{t.claim}</button>
        <button type="button" disabled={state.day >= SEASON_DAYS} onClick={() => dispatch({type:'advance'})}>{t.advance}</button>
      </div>
    </div>}
    {section === 'shop' && <div className="wcsm-body">
      <h3>{t.shop} · {t[banner]}</h3><p>{t.shopNote}</p>
      <div className="wcsm-actions">
        <button type="button" disabled={state.freeClaimed} onClick={() => exchange('free')}>{t.free} ({state.freeClaimed ? '1' : '0'}/1)</button>
        <button type="button" disabled={state.marks[banner] < MARKS_PER_STAR} onClick={() => exchange('marks')}>{t.exchangeMarks}</button>
        <button type="button" disabled={state.wpoint < WPOINT_PER_STAR || state.wpointExchanges >= WPOINT_STAR_CAP} onClick={() => exchange('wpoint')}>{t.exchangePoints} ({state.wpointExchanges}/{WPOINT_STAR_CAP})</button>
      </div>
    </div>}
    {section === 'draw' && <div className="wcsm-body">
      <h3>{fullSkin(banner)}</h3><p>{t.drawNote}</p>
      <p>{t.pull}: <b>{Math.min(state.pity[banner] + 1, 70)}/70</b> · {t.draws}: {state.pulls[banner]}</p>
      <dl className="wcsm-odds">
        {(Object.entries(nextOdds(state.pity[banner])) as [Reward, number][]).map(([reward, odds]) =>
          <div key={reward}><dt>{rewards[reward]}</dt><dd>{percent.format(odds / 100)}</dd></div>)}
      </dl>
      <div className="wcsm-actions">
        <button type="button" className="wcsm-primary" disabled={state.stars[banner] < 1} onClick={() => dispatch({type:'draw',banner,roll:Math.random()})}>{t.roll}</button>
      </div>
      <p className="wcsm-feedback" role="status">{state.lastDraw
        ? `${t[state.lastDraw.banner]} · ${state.lastDraw.reward === 'fullSkin' ? fullSkin(state.lastDraw.banner) : rewards[state.lastDraw.reward]}${state.lastDraw.duplicate ? ' · ' + t.duplicate : ''}`
        : t.noResult}</p>
      <p>{t.noChest}</p>
    </div>}
    {section === 'arena' && <div className="wcsm-body">
      <h3>{t.arena} · {t[banner]}</h3><p>{t.scope}</p><p>Rank {state.todayRankMarks}/{DAILY_RANK_CAP} {t.marks} · Bot {state.todayBotMarks}/{DAILY_BOT_CAP} {t.marks}</p>
      <div className="wcsm-actions">
        {(['basic','weird','bot'] as const).map(mode => <button type="button" key={mode}
          disabled={mode === 'bot' ? state.todayBotMarks >= DAILY_BOT_CAP : state.todayRankMarks >= DAILY_RANK_CAP}
          onClick={() => dispatch({type:'match',mode,banner,roll:Math.random()})}>{t[mode]}</button>)}
      </div>
      <p className="wcsm-feedback" role="status">{state.lastMatch ? `${t[state.lastMatch.banner]} · +${state.lastMatch.marks} ${t.marks}` : ''}</p>
    </div>}
    <footer>{t.resetHint}</footer>
  </section>;
}
