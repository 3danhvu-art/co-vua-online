import { type KeyboardEvent, useMemo, useState } from 'react';
import {
  type Loadout, loadoutErrors, type MoveInput, newWeirdGame, PRESETS, playWeird, presetFor, viewMoves, weirdCanPass, weirdStatus,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { outcomeFor } from '../ui/board-fx';
import { useLocale } from '../i18n/LocaleProvider';
import { useSkin } from '../ui/SkinProvider';
import { WeirdTable } from '../ui/weird-play';
import {
  ForbiddenDialog, isPlayable, loadoutsOf, newSeed, passMove, pieceInfo, squareIndex, statusText, useStoredGame, useWeirdGame,
} from './gameView';
import LoadoutEditor, { abilityNames } from './LoadoutEditor';
import WeatherBox from './WeatherBox';
import WeirdBoard from './WeirdBoard';
import WeirdAnalysisPanel from './WeirdAnalysisPanel';

/** v2: ván cũ không thời tiết; v3: có hạt giống thời tiết. */
type Saved =
  | { v: 2; white: Loadout; black: Loadout; moves: MoveInput[]; reviewUnlocked?: true }
  | { v: 3; white: Loadout; black: Loadout; seed: number; moves: MoveInput[]; reviewUnlocked?: true };
const KEY = 'co-vua:weird-chung-may';

const seedOf = (saved: Saved) => (saved.v === 3 ? saved.seed : undefined);

/** Chỉ nhận bản lưu v2/v3 hợp lệ; bản cũ hoặc hỏng thì về màn lắp. */
function load(): Saved | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!data || (data.v !== 2 && data.v !== 3)) return null;
    if (data.v === 3 && !Number.isInteger(data.seed)) return null;
    return isPlayable({ ...data, seed: seedOf(data) }) ? data : null;
  } catch {
    return null;
  }
}

/** Chơi thử chế độ Weird hai người chung máy. */
export default function WeirdLocal() {
  const [saved, setSaved] = useStoredGame(KEY, load);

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
  const seed = seedOf(saved);
  const { state, played, status, log, notation, names, last, fx, vfx, shielded } = useWeirdGame({ ...saved, seed });
  const startingState = useMemo(() => newWeirdGame(loadoutsOf(saved), { seed }), [saved.white, saved.black, seed]);
  const step = status.over ? reviewStep : null;
  const boardState = step === null ? state : step === 0 ? startingState : played[step - 1].state;
  const boardStatus = step === null ? status : weirdStatus(boardState);
  const showHint = !status.over && hintMoves === saved.moves;
  const reveal = revealMoves === saved.moves;
  const setReveal = (on: boolean) => setRevealMoves(on ? saved.moves : null);

  const piece = inspect ? boardState.board[squareIndex(inspect)] : null;
  const canPass = !status.over && weirdCanPass(state);
  // Hết ván mà bên đi vẫn thấy nước ăn (luật thật cấm hết): giải thích, lúc này lộ cũng không sao.
  const onlyForbidden = status.over && (status.reason === 'checkmate' || status.reason === 'stalemate') && viewMoves(state).length > 0;

  function play(move: MoveInput) {
    const result = playWeird(state, move);
    if (result === 'forbidden') setForbidden(true);
    else if (result) onChange([...saved.moves, move]);
  }

  function pass() {
    const move = passMove(state);
    if (move) play(move);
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
        names={names}
        board={
          <WeirdBoard
            state={boardState}
            orientation={orientation}
            enabled={!status.over}
            reveal={reveal}
            lastMove={(step === null ? last : saved.moves[step - 1]) ?? null}
            fx={step === null ? fx : null}
            vfx={step === null ? vfx : null}
            result={boardStatus.over ? outcomeFor(boardStatus, orientation === 'white' ? 'w' : 'b') : undefined}
            onMove={play}
            onSelect={setInspect}
          />
        }
        piece={
          piece && inspect ? pieceInfo(piece, inspect, t) : null
        }
        pieceSrc={pieceSrc}
        log={log}
        blocked={step === null && shielded}
        moves={notation}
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
      <ForbiddenDialog open={forbidden} onClose={() => setForbidden(false)} />
    </>
  );
}
