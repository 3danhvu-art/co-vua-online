import { useRef, useState } from 'react';
import PixelBoard, { type Effect } from '../ui/board';
import { EventSeal } from './EventSeal';
import { useSkin } from '../ui/SkinProvider';
import { pieceSrcFor } from '../ui/game-data';
import { getSkin, HORRORFIC } from '../ui/skin';
import { useLocale } from '../i18n/LocaleProvider';
import { translateCopy } from '../i18n/extended/copy';
import { translator, type Locale } from '../i18n/locale';
import { getChallenges, type EventChallengeData, type EventPiece } from './gameContent';
import { applyChallengeAction, initialChallengeState, normalTargets, shiftTargets } from './eventChallengeRules';
import './eventChallenge.css';

export type EventChallengeProps = {
  eventId: string;
  locale?: Locale;
  challengeIndex?: number;
  /** A canonical authored solution, never client-supplied reward amounts. */
  onComplete?: (id: string, actions: string[]) => void | Promise<void>;
  /** Practice remains interactive but never submits a reward claim. */
  practiceMode?: boolean;
  /** Local, reward-free notice of a solve with the number of wrong tries since the last reset. */
  onSolved?: (id: string, wrongTries: number) => void;
};

type RunProps = Pick<EventChallengeProps, 'eventId' | 'onComplete' | 'onSolved'> & {
  locale: Locale;
  challenge: EventChallengeData;
  practiceMode: boolean;
};
type Tool = 'move' | 'card' | EventPiece;
type Feedback = 'invalid' | 'wrong' | 'step' | 'won' | 'submitError';

const fallback: Readonly<Record<string, string>> = {
  'Luyện tập · Không cấp thưởng': 'Practice · No rewards',
  'Bài học và gợi ý': 'Lesson and hint',
  'Chơi lại': 'Play again',
  'Đi Vua': 'Move king',
  'Dời Ô': 'Shift Tile',
  'Rút Ngắn': 'Shorten',
  'Công cụ thử thách': 'Challenge actions',
  'Bàn cờ thử thách': 'Challenge board',
  'Cháy của Vua: 4/5 trước nhịp lửa kế tiếp.': 'King burn: 4/5 before the next fire tick.',
  'Lửa còn {0} nước': 'Fire, {0} moves left',
  'Đã dập lửa. Vẫn lượt Trắng, hãy di chuyển Vua.': 'Fire cleared. It is still White’s turn; move the king.',
  'Thao tác không hợp lệ. Thử ô khác.': 'Not a valid action. Try another square.',
  'Chưa đạt mục tiêu của thử thách. Bạn có thể thử lại.': 'That does not meet the challenge objective. You can try again.',
  'Hoàn thành thế cờ, nhưng chưa ghi nhận được phần thưởng.': 'Puzzle solved, but the reward could not be recorded.',
  'Nghi thức Tử Địa trong thử thách này khác với cơ chế của lá Phục Sinh trong trận Weird.': 'The Horrorfic revival ritual in this challenge works differently from the Revive card in a Weird match.',
  'Thế cờ dàn sẵn, chỉ mô phỏng các luật thời tiết và lá bài cần dùng.': 'A fixed scenario that models only the weather and cards needed here.',
};

function ChallengeRun({ challenge, eventId, practiceMode, onComplete, onSolved, locale }: RunProps) {
  const { pieceSrc: currentPieces } = useSkin();
  const t = translator(locale);
  const tr = (source: string, ...values: readonly (string | number)[]) => {
    const localized = translateCopy(locale, source, ...values);
    return locale === 'vi' || localized !== translateCopy('vi', source, ...values)
      ? localized
      : (fallback[source] ?? localized).replace(/\{(\d+)\}/g, (whole, index: string) => String(values[Number(index)] ?? whole));
  };
  const [state, setState] = useState(() => initialChallengeState(challenge));
  const [tool, setTool] = useState<Tool>('move');
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>();
  const submission = useRef(0);
  const locked = useRef(false);
  const wrongTries = useRef(0);
  const orientation = challenge.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const done = state.actions.length === challenge.solution.length;
  const usesWeather = ['weather', 'shift', 'shorten'].includes(challenge.mode);
  const hasCard = challenge.mode === 'shift' || challenge.mode === 'shorten';
  const reserve = challenge.reserve;
  const showcaseSkin = eventId === 'sun-moon-launch' ? 'sun-moon-goddess' : eventId === 'horrorfic-night' ? HORRORFIC : undefined;
  const showcaseTheme = eventId === 'horrorfic-night' || orientation === 'b' ? 'dark' : 'light';
  const targets = done ? [] : tool === 'card' && challenge.mode === 'shift'
    ? selected ? shiftTargets(state, selected) : Object.keys(state.tiles)
    : tool === 'card' && challenge.mode === 'shorten'
      ? Object.keys(state.tiles)
      : tool !== 'move' && reserve
        ? [...(challenge.wards ?? [])]
        : selected ? normalTargets(challenge, state, selected) : [];
  const effects: Partial<Record<string, Effect>> = Object.fromEntries(Object.keys(state.tiles).map((sq) => [sq, 'carpet']));
  const tags = Object.fromEntries(Object.entries(state.tiles).map(([sq, duration]) =>
    [sq, { text: String(duration), label: tr('Lửa còn {0} nước', duration) }]));

  function setMode(next: Tool) {
    setSelected(null);
    setFeedback(undefined);
    setTool(next);
  }

  function reset() {
    submission.current++;
    locked.current = false;
    wrongTries.current = 0;
    setState(initialChallengeState(challenge));
    setMode('move');
  }

  function attempt(token: string) {
    if (done || locked.current) return;
    const next = applyChallengeAction(challenge, state, token);
    if (!next) {
      wrongTries.current++;
      setFeedback('wrong');
      return;
    }
    setState(next);
    setSelected(null);
    if (next.actions.length !== challenge.solution.length) {
      setTool('move');
      setFeedback('step');
      return;
    }
    locked.current = true;
    setFeedback('won');
    onSolved?.(challenge.id, wrongTries.current);
    if (!practiceMode && onComplete) {
      const attemptId = ++submission.current;
      Promise.resolve().then(() => onComplete(challenge.id, [...next.actions])).catch(() => {
        if (submission.current === attemptId) setFeedback('submitError');
      });
    }
  }

  function handleSquare(square: string) {
    if (done || locked.current) return;
    if (tool === 'card' && challenge.mode === 'shift') {
      if (state.tiles[square]) {
        setSelected(square === selected ? null : square);
        setFeedback(undefined);
      } else if (selected && targets.includes(square)) {
        attempt(`shift:${selected}:${square}`);
      } else setFeedback('invalid');
      return;
    }
    if (tool === 'card' && challenge.mode === 'shorten') {
      if (targets.includes(square)) attempt(`shorten:${square}`);
      else setFeedback('invalid');
      return;
    }
    if (reserve) {
      if (tool !== 'move' && tool !== 'card' && targets.includes(square)) attempt(`revive:${tool}:${square}`);
      else setFeedback('invalid');
      return;
    }
    if (selected === square) {
      setSelected(null);
      return;
    }
    if (selected && targets.includes(square)) {
      attempt(`move:${selected}:${square}`);
      return;
    }
    if (state.pieces[square]?.[0] === orientation && (challenge.mode === 'standard' || state.pieces[square] === 'wk')) {
      setSelected(square);
      setFeedback(undefined);
    } else setFeedback('invalid');
  }

  const message = feedback === 'won' ? challenge.feedback
    : feedback === 'step' ? tr('Đã dập lửa. Vẫn lượt Trắng, hãy di chuyển Vua.')
      : feedback === 'wrong' ? tr('Chưa đạt mục tiêu của thử thách. Bạn có thể thử lại.')
        : feedback === 'invalid' ? tr('Thao tác không hợp lệ. Thử ô khác.')
          : feedback === 'submitError' ? tr('Hoàn thành thế cờ, nhưng chưa ghi nhận được phần thưởng.') : '';

  return (
    <section className="event-challenge" aria-label={challenge.title}>
      <div className="event-challenge-intro">
        <h3>{challenge.title}</h3>
        <p>{challenge.description}</p>
        {practiceMode && <span className="event-challenge-practice">{tr('Luyện tập · Không cấp thưởng')}</span>}
      </div>
      {(hasCard || reserve) && <div className="event-challenge-tools" role="group" aria-label={tr('Công cụ thử thách')}>
        {hasCard && <>
          <button type="button" aria-pressed={tool === 'move'} disabled={done} onClick={() => setMode('move')}>{tr('Đi Vua')}</button>
          <button type="button" aria-pressed={tool === 'card'} disabled={done || state.actions.length > 0} onClick={() => setMode('card')}>
            {challenge.mode === 'shift' ? tr('Dời Ô') : tr('Rút Ngắn')}
          </button>
        </>}
        {reserve?.map((piece) => <button type="button" key={piece} aria-pressed={tool === piece} disabled={done} onClick={() => setMode(piece)}>
          {t(piece === 'r' ? 'rook' : piece === 'b' ? 'bishop' : 'knight')}
        </button>)}
      </div>}
      {usesWeather && !done && <p className="event-challenge-weather">{tr('Cháy của Vua: 4/5 trước nhịp lửa kế tiếp.')}</p>}
      <div className="event-challenge-board" data-skin={showcaseSkin} data-theme={showcaseSkin ? showcaseTheme : undefined}>
        <PixelBoard
          pieces={state.pieces}
          pieceSrc={showcaseSkin ? pieceSrcFor(getSkin(showcaseSkin)) : currentPieces}
          showcaseSkin={showcaseSkin}
          orientation={orientation}
          selected={selected}
          targets={targets}
          effects={effects}
          tags={tags}
          lastMove={state.lastMove}
          abilityTargets={reserve && !done ? challenge.wards : undefined}
          label={tr('Bàn cờ thử thách')}
          onSquare={done ? undefined : handleSquare}
        />
      </div>
      <p className="event-challenge-feedback" role="status" data-result={feedback}>
        {feedback === 'won' && <EventSeal eventId={eventId} cue="solved" />}
        {message}
      </p>
      <details className="event-challenge-lesson">
        <summary>{tr('Bài học và gợi ý')}</summary>
        <p>{challenge.lesson}</p>
      </details>
      {(usesWeather || reserve) && <p className="event-challenge-note">
        {reserve ? tr('Nghi thức Tử Địa trong thử thách này khác với cơ chế của lá Phục Sinh trong trận Weird.')
          : tr('Thế cờ dàn sẵn, chỉ mô phỏng các luật thời tiết và lá bài cần dùng.')}
      </p>}
      <button className="event-challenge-retry" type="button" onClick={reset}>{tr('Chơi lại')}</button>
    </section>
  );
}

export function EventChallenge({ eventId, locale, challengeIndex = 0, onComplete, onSolved, practiceMode = !onComplete }: EventChallengeProps) {
  const appLocale = useLocale().locale;
  const chosenLocale = locale ?? appLocale;
  const challenge = getChallenges(eventId, chosenLocale)[challengeIndex];
  if (!challenge) return null;
  return <ChallengeRun key={eventId + ':' + challenge.id} eventId={eventId} challenge={challenge}
    locale={chosenLocale} onComplete={onComplete} onSolved={onSolved} practiceMode={practiceMode} />;
}
export default EventChallenge;
