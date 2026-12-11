import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  type AbilityCode, type Color, type Loadout, loadoutErrors, type MoveInput, nameOf, type Played,
  newWeirdGame, PRESETS, playWeird, presetFor, replayWeird, viewMoves, weirdCanPass, weirdStatus, type WeirdStatus,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { outcomeFor } from '../ui/board-fx';
import { chessStatus } from '../i18n/chessStatus';
import type { Status } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { Translate } from '../i18n/locale';
import { PixelDialog } from '../ui/components';
import { ABILITY, type PieceCode } from '../ui/game-data';
import { useSkin } from '../ui/SkinProvider';
import type { LogEntry } from '../ui/match';
import { WeirdTable } from '../ui/weird-play';
import { describe, sideOf } from './events';
import LoadoutEditor, { abilityEntries, abilityNames } from './LoadoutEditor';
import WeatherBox from './WeatherBox';
import WeirdBoard from './WeirdBoard';
import WeirdAnalysisPanel from './WeirdAnalysisPanel';

/** v2: ván cũ không thời tiết; v3: có hạt giống thời tiết. */
type Saved =
  | { v: 2; white: Loadout; black: Loadout; moves: MoveInput[]; reviewUnlocked?: true }
  | { v: 3; white: Loadout; black: Loadout; seed: number; moves: MoveInput[]; reviewUnlocked?: true };
const KEY = 'co-vua:weird-chung-may';

const loadoutsOf = ({ white, black }: Pick<Saved, 'white' | 'black'>): Record<Color, Loadout> => ({ w: white, b: black });
const seedOf = (saved: Saved) => (saved.v === 3 ? saved.seed : undefined);
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Chỉ nhận bản lưu v2/v3 hợp lệ; bản cũ hoặc hỏng thì về màn lắp. */
function load(): Saved | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!data || (data.v !== 2 && data.v !== 3) || !Array.isArray(data.moves) || !data.white || !data.black) return null;
    if (data.v === 3 && !Number.isInteger(data.seed)) return null;
    if (loadoutErrors('w', data.white).length || loadoutErrors('b', data.black).length) return null;
    replayWeird(loadoutsOf(data), data.moves, seedOf(data)); // ném lỗi nếu hỏng
    return data;
  } catch {
    return null;
  }
}

/** Chơi thử chế độ Weird hai người chung máy. */
export default function WeirdLocal() {
  const [saved, setSaved] = useState<Saved | null>(load);

  useEffect(() => {
    try {
      if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
      else localStorage.removeItem(KEY);
    } catch {
      // Trình duyệt chặn lưu: vẫn chơi được.
    }
  }, [saved]);

  if (!saved) {
    return (
      <Setup
        onStart={(white, black) => {
          playSfx('game-start');
          setSaved({ v: 3, white, black, seed: newSeed(), moves: [] });
        }}
      />
    );
  }
  return (
    <Playing
      saved={saved}
      onChange={(moves) => setSaved({ ...saved, moves })}
      onReview={() => setSaved({ ...saved, reviewUnlocked: true })}
      onNew={() => setSaved(null)}
    />
  );
}

type Phase = 'w' | 'pass-b' | 'b' | 'pass-w';

/** Lắp lần lượt hai bên; màn chuyền máy không hiện bàn cờ hay ability. */
function Setup({ onStart }: { onStart: (white: Loadout, black: Loadout) => void }) {
  const { t } = useLocale();
  const [phase, setPhase] = useState<Phase>('w');
  const [white, setWhite] = useState<Loadout>(() => presetFor('w', PRESETS[0]));
  const [black, setBlack] = useState<Loadout>(() => presetFor('b', PRESETS[0]));

  if (phase === 'pass-b' || phase === 'pass-w') {
    const toBlack = phase === 'pass-b';
    return (
      <div className="wc wcw wcw-setup" style={{ textAlign: 'center', padding: 24 }}>
        <h2 className="wcw-title">{t('weirdLocal.passDeviceTo', t(toBlack ? 'black' : 'white'))}</h2>
        <p>{t('weirdLocal.dontLook')}</p>
        <button className="wc-btn primary big" onClick={() => (toBlack ? setPhase('b') : onStart(white, black))}>
          {t(toBlack ? 'weirdLocal.blackReady' : 'weirdLocal.startGame')}
        </button>
      </div>
    );
  }

  const isWhite = phase === 'w';
  const value = isWhite ? white : black;
  const invalid = loadoutErrors(isWhite ? 'w' : 'b', value).length > 0;
  const names = abilityNames(white);
  return (
    <div className="wc wcw wcw-setup">
      <h2 className="wcw-title">{t('setUpAWeirdGame')}</h2>
      <LoadoutEditor
        key={phase}
        side={isWhite ? 'w' : 'b'}
        value={value}
        onChange={isWhite ? setWhite : setBlack}
        opponentNames={isWhite ? undefined : names}
      />
      <button className="wc-btn primary big" disabled={invalid} onClick={() => setPhase(isWhite ? 'pass-b' : 'pass-w')}>
        {t('weirdLocal.doneHide')}
      </button>
    </div>
  );
}

/** Ability đã lộ của mỗi bên, lấy từ sự kiện (quân đã bị ăn không còn trên bàn nhưng ability vẫn đã lộ). */
function revealedOf(played: readonly Played[]): Record<Color, Set<AbilityCode>> {
  const out: Record<Color, Set<AbilityCode>> = { w: new Set(), b: new Set() };
  for (const { events } of played) {
    for (const e of events) {
      if (e.type === 'ability') out[sideOf(e.piece)].add(e.ability);
      if (e.type === 'ignore') e.abilities.forEach((a) => out[sideOf(e.target)].add(a));
    }
  }
  return out;
}

function Playing({ saved, onChange, onReview, onNew }: {
  saved: Saved; onChange: (moves: MoveInput[]) => void; onReview: () => void; onNew: () => void;
}) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [inspect, setInspect] = useState<string | null>(null);
  // Danh sách nước lúc bấm giữ "Bộ đồ của tôi"; nước đi hay Đi lại đều đổi danh sách nên tự hết hiệu lực (người kia sắp cầm máy).
  const [revealMoves, setRevealMoves] = useState<readonly MoveInput[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [hintMoves, setHintMoves] = useState<readonly MoveInput[] | null>(null);
  const [reviewStep, setReviewStep] = useState<number | null>(null);
  const { state, played } = useMemo(() => replayWeird(loadoutsOf(saved), saved.moves, seedOf(saved)), [saved]);
  const seed = seedOf(saved);
  const startingState = useMemo(() => newWeirdGame(loadoutsOf(saved), { seed }), [saved.white, saved.black, seed]);
  const status = weirdStatus(state);
  const step = status.over ? reviewStep : null;
  const boardState = step === null ? state : step === 0 ? startingState : played[step - 1].state;
  const boardStatus = step === null ? status : weirdStatus(boardState);
  const showHint = !status.over && hintMoves === saved.moves;
  const reveal = revealMoves === saved.moves;
  const setReveal = (on: boolean) => setRevealMoves(on ? saved.moves : null);

  // Số nước theo fullmove của thế cờ trước nước đó (nước thêm của Xe không làm lệch).
  const turnOf = (i: number) => (i === 0 ? 1 : played[i - 1].state.fullmove);
  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event) => {
      const line = describe(event, t, p.state.turn, i > 0 && played[i - 1].state.extra !== null);
      return line ? [{ turn: turnOf(i), side: line.side, text: line.text, kind: line.kind ?? 'move' }] : [];
    }),
  );
  // Nước thêm (hoặc bỏ) của Xe sau Force Castle ghi chung với nước nhập thành.
  const moves = played.reduce<string[]>((list, p, i) => {
    const extra = i > 0 && played[i - 1].state.extra !== null;
    return extra && list.length ? [...list.slice(0, -1), `${list.at(-1)} ${p.notation}`] : [...list, p.notation];
  }, []);

  const revealed = revealedOf(played);
  const names = (side: Color) =>
    abilityEntries(side === 'w' ? saved.white : saved.black).map(({ code, name }) =>
      revealed[side].has(code) ? t('weirdLocal.revealedName', name) : name,
    );

  const last = saved.moves.at(-1);
  const lastPlayed = played.at(-1);
  // Shield chặn: không có sự kiện move nên quân ăn đứng yên, cũng không có capture.
  const moved = lastPlayed?.events.some((e) => e.type === 'move') ?? false;
  const shielded = lastPlayed?.events.some((e) => e.type === 'shield') ?? false;
  const fx = last && lastPlayed
    ? {
      id: saved.moves.length,
      from: moved ? last.from : last.to,
      to: last.to,
      capture: lastPlayed.events.some((e) => e.type === 'capture'),
      check: null,
      promote: lastPlayed.events.some((e) => e.type === 'promote'),
    }
    : null;

  // Âm thanh cho nước vừa đi (không kêu khi Đi lại hay tải lại trang).
  const prevLenRef = useRef(saved.moves.length);
  useEffect(() => {
    const steppedOne = saved.moves.length === prevLenRef.current + 1;
    prevLenRef.current = saved.moves.length;
    if (!steppedOne) return;
    if (status.over) {
      playSfx(status.winner ? 'game-win' : 'game-draw');
      return;
    }
    if (status.check) {
      playSfx('check');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'promote')) {
      playSfx('promote');
      return;
    }
    if (lastPlayed?.events.some((e) => e.type === 'capture')) {
      playSfx('capture');
      return;
    }
    playSfx('move');
  }, [saved.moves.length]);

  const piece = inspect ? boardState.board[squareIndex(inspect)] : null;
  const canPass = !status.over && weirdCanPass(state);
  // Hết ván mà bên đi vẫn thấy nước ăn (luật thật cấm hết): giải thích, lúc này lộ cũng không sao.
  const onlyForbidden = status.over && (status.reason === 'checkmate' || status.reason === 'stalemate') && viewMoves(state).length > 0;

  function play(move: MoveInput) {
    const result = playWeird(state, move);
    if (result === 'forbidden') setForbidden(true);
    else if (result) onChange([...saved.moves, move]);
  }

  /** Bỏ lượt: nước thêm của Xe gửi ô Xe; bị thời tiết khống chế gửi ô Vua. */
  function pass() {
    const at = state.extra ?? state.board.findIndex((p) => p?.type === 'k' && p.color === state.turn);
    if (at >= 0) play({ from: nameOf(at), to: nameOf(at) });
  }

  const holdKey = (e: KeyboardEvent, on: boolean) => {
    if (e.key !== ' ') return;
    e.preventDefault();
    setReveal(on);
  };

  return (
    <>
      <WeirdTable
        status={statusText(boardStatus, t)}
        over={boardStatus.over}
        check={!boardStatus.over && boardStatus.check}
        turn={boardState.turn}
        moveNumber={boardState.fullmove}
        names={{ w: names('w'), b: names('b') }}
        board={
          <WeirdBoard
            state={boardState}
            orientation={orientation}
            enabled={!status.over}
            reveal={reveal}
            lastMove={(step === null ? last : saved.moves[step - 1]) ?? null}
            fx={step === null ? fx : null}
            result={boardStatus.over ? outcomeFor(boardStatus, orientation === 'white' ? 'w' : 'b') : undefined}
            onMove={play}
            onSelect={setInspect}
          />
        }
        piece={
          piece && inspect
            ? {
              code: `${piece.color}${piece.type === 'z' ? 'p' : piece.type}` as PieceCode,
              square: inspect,
              abilities: piece.shown,
              status: [
                ...(piece.type === 'z' ? [t('weirdLocal.zombieStatus') + (piece.wait > 0 ? ` ${t('weirdLocal.zombieWaiting')}` : '')] : []),
                ...piece.spent.filter((a) => piece.shown.includes(a)).map((a) => t('weirdLocal.abilityUsed', ABILITY[a].name)),
                ...(piece.boost > 0 ? [t('weirdLocal.boostStatus', piece.boost)] : []),
                ...(piece.fear > 0 ? [t('weirdLocal.fearStatus', piece.fear)] : []),
              ],
            }
            : null
        }
        pieceSrc={pieceSrc}
        log={log}
        blocked={step === null && shielded}
        moves={moves}
        canUndo={saved.moves.length > 0 && !saved.reviewUnlocked}
        onUndo={() => onChange(saved.moves.slice(0, -1))}
        onNew={() => (!saved.moves.length || status.over || window.confirm(t('abandonTheCurrentGame'))) && onNew()}
        onFlip={() => setOrientation(orientation === 'white' ? 'black' : 'white')}
      >
        {boardState.weather && <WeatherBox weather={boardState.weather} />}
        {onlyForbidden && step === null && <p className="wcw-note">{t('weirdLocal.overNote')}</p>}
        {status.over ? (
          step === null ? (
            <>
              {!saved.reviewUnlocked && <p className="wcw-note">{t('weirdEngine.reviewNotice')}</p>}
              <button className="wc-btn" onClick={() => { onReview(); setReviewStep(0); }}>{t('reviewGame')}</button>
            </>
          ) : (
            <>
              <button className="wc-btn" onClick={() => setReviewStep(null)}>{t('backToTheGame')}</button>
              <div className="wcw-analysis-controls">
                <button className="wc-btn" disabled={step === 0} onClick={() => setReviewStep(step - 1)}>{t('previousMove')}</button>
                <span aria-live="polite">{step} / {played.length}</span>
                <button className="wc-btn" disabled={step === played.length} onClick={() => setReviewStep(step + 1)}>{t('nextMove')}</button>
              </div>
              <WeirdAnalysisPanel key={step} state={boardState} mode="review" />
            </>
          )
        ) : <div className="wcw-actions">
          <button
            className="wc-btn"
            aria-pressed={reveal}
            disabled={status.over}
            onPointerDown={() => setReveal(true)}
            onPointerUp={() => setReveal(false)}
            onPointerLeave={() => setReveal(false)}
            onPointerCancel={() => setReveal(false)}
            onKeyDown={(e) => holdKey(e, true)}
            onKeyUp={(e) => holdKey(e, false)}
            onBlur={() => setReveal(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {t('weirdLocal.myLoadout')}
          </button>
          {canPass && (
            <button className="wc-btn" onClick={pass}>
              {t(state.extra === null ? 'weather.passStunned' : 'weirdLocal.skipExtraMove')}
            </button>
          )}
          <button className="wc-btn" aria-expanded={showHint} onClick={() => setHintMoves(showHint ? null : saved.moves)}>
            {t('puzzleGame.hint')}
          </button>
        </div>}
        {showHint && <WeirdAnalysisPanel key={saved.moves.length} state={state} mode="hint" />}
      </WeirdTable>
      <PixelDialog
        open={forbidden}
        tone="danger"
        title={t('weirdLocal.cannotCapture')}
        onClose={() => setForbidden(false)}
        actions={<button className="wc-btn primary" data-autofocus onClick={() => setForbidden(false)}>{t('weirdLocal.understood')}</button>}
      >
        <p>{t('weirdLocal.forbiddenWarning')}</p>
      </PixelDialog>
    </>
  );
}

/** Dòng trạng thái; thua vì thời tiết có chữ riêng. */
function statusText(status: WeirdStatus, t: Translate): string {
  if (status.over && (status.reason === 'burned' || status.reason === 'fell')) {
    const side = (c: Color) => t(c === 'w' ? 'white' : 'black');
    return t(status.reason === 'burned' ? 'weather.kingBurned' : 'weather.kingFell', side(status.winner === 'w' ? 'b' : 'w'), side(status.winner));
  }
  return chessStatus(status as Status, t);
}

const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;
