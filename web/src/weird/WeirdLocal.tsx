import { useLavaWarning } from './lavaWarning';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type Color, type Deck, CARD_RULES_VERSION, type CardRulesVersion, isGhostAction, isGhostActive, isMoveAction, type Loadout, loadoutErrors, newWeirdGame, playAction, PRESETS, presetFor, viewMoves,
  type WeirdAction, weirdCanPass, weirdForbiddenReason, weirdStatus,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { outcomeFor } from '../ui/board-fx';
import { useLocale } from '../i18n/LocaleProvider';
import { useSkin } from '../ui/SkinProvider';
import { CARD, PIECE_KIND } from '../ui/game-data';
import { QuickHelpButton } from '../guide/QuickHelpModal';
import WeirdTour from '../guide/WeirdTour';
import FacingToggle, { useLocalFacing } from '../ui/FacingToggle';
import { TURN_FLIP_DELAY_MS, useTurnOrientation } from '../game/useTurnOrientation';
import { WeirdTable } from '../ui/weird-play';
import {
  ForbiddenDialog, isPlayable, loadoutsOf, newSeed, ownRemovedCardIndex, passMove, pieceInfo, seenBoard, squareIndex, statusText, useStoredGame, useWeirdGame,
} from './gameView';
import LoadoutEditor, { abilityNames } from './LoadoutEditor';
import WeatherBox, { WeatherSquareInfo, useSquareInspection } from './WeatherBox';
import WeirdBoard from './WeirdBoard';
import WeirdAnalysisPanel, { WeirdLiveBadge, WeirdReviewControls } from './WeirdAnalysisPanel';
import CardPanel, { useCardPlay } from './CardPanel';
import DeckEditor, { DeckList, loadDeck } from './DeckEditor';
import HandOff from './HandOff';
import { loadSavedLoadout } from '../ui/setupStorage';
import { useConfirmedCast } from './useConfirmedCast';
import { cardLoopsOf, cardStep } from './cardPresentation';
import { isReducedMotion } from './cardMotion';
import { LegacyStorageNotice } from './legacyStorage';

/**
 * v2: ván cũ không thời tiết; v3: có hạt giống thời tiết.
 * `moves` là danh sách hành động (bản cũ chỉ có nước đi); `decks` có thì ván có bài.
 */
type Saved =
  | { v: 2; white: Loadout; black: Loadout; moves: WeirdAction[]; reviewUnlocked?: true }
  | { v: 3; white: Loadout; black: Loadout; seed: number; decks?: Record<Color, Deck>; cardRules?: CardRulesVersion; ruleset?: 4; moves: WeirdAction[]; reviewUnlocked?: true };
const KEY = 'co-vua:weird-chung-may';

const seedOf = (saved: Saved) => (saved.v === 3 ? saved.seed : undefined);

/** Chỉ nhận bản lưu v2/v3 hợp lệ; bản cũ hoặc hỏng thì về màn lắp. */
function load(raw: string | null): Saved | null {
  try {
    const data = JSON.parse(raw ?? 'null') as Saved | null;
    if (!data || (data.v !== 2 && data.v !== 3)) return null;
    if (data.v === 3 && !Number.isInteger(data.seed)) return null;
    return isPlayable({ ...data, seed: seedOf(data) }) ? data : null;
  } catch {
    return null;
  }
}

/** Chơi thử chế độ Weird hai người chung máy. */
export default function WeirdLocal() {
  const [saved, setSaved, blocked] = useStoredGame(KEY, load);

  if (!saved) {
    return (
      <>
        <LegacyStorageNotice storageKey={KEY} kind="match" blocked={blocked} />
        <Setup
          onStart={(white, black, decks) => {
            playSfx('game-start');
            setSaved({ v: 3, cardRules: CARD_RULES_VERSION, white, black, seed: newSeed(), decks, moves: [] });
          }}
        />
      </>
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

type Phase = 'w' | 'w-deck' | 'pass-b' | 'b' | 'b-deck' | 'pass-w';

/** Lắp lần lượt hai bên (ability rồi bộ bài); màn chuyền máy không hiện bàn cờ, ability hay bài. */
function Setup({ onStart }: { onStart: (white: Loadout, black: Loadout, decks: Record<Color, Deck>) => void }) {
  const { t } = useLocale();
  const [phase, setPhase] = useState<Phase>('w');
  const [white, setWhite] = useState<Loadout>(() => loadSavedLoadout('w'));
  const [black, setBlack] = useState<Loadout>(() => presetFor('b', PRESETS[0]));
  const [whiteDeck, setWhiteDeck] = useState<Deck>(() => loadDeck('w'));
  const [blackDeck, setBlackDeck] = useState<Deck>(() => loadDeck('b'));

  if (phase === 'pass-b' || phase === 'pass-w') {
    const toBlack = phase === 'pass-b';
    return (
      <div className="wc wcw wcw-setup">
        <div className="wc-panel wcw-handoff">
          <h2 className="wcw-title">{t('weirdLocal.passDeviceTo', t(toBlack ? 'black' : 'white'))}</h2>
          <p>{t('weirdLocal.dontLook')}</p>
          <button
            className="wc-btn primary big"
            onClick={() => (toBlack ? setPhase('b') : onStart(white, black, { w: whiteDeck, b: blackDeck }))}
          >
            {t(toBlack ? 'weirdLocal.blackReady' : 'weirdLocal.startGame')}
          </button>
        </div>
        {/* Trắng thấy danh sách 20 lá của Đen trước khi vào ván (spec 2.1). */}
        {!toBlack && <DeckList deck={blackDeck} />}
      </div>
    );
  }

  if (phase === 'w-deck' || phase === 'b-deck') {
    const isWhite = phase === 'w-deck';
    return (
      <div className="wc wcw wcw-setup">
        <div className="wc-panel wcw-hero-bar">
          <h2 className="wcw-title">{t('deck.title', t(isWhite ? 'white' : 'black'))}</h2>
          <QuickHelpButton initialTab="cards" showWeirdTourReplay />
        </div>
        <WeirdTour phase="weird-deck" />
        <DeckEditor
          key={phase}
          deck={isWhite ? whiteDeck : blackDeck}
          onChange={isWhite ? setWhiteDeck : setBlackDeck}
          onDone={() => setPhase(isWhite ? 'pass-b' : 'pass-w')}
          doneLabel={t('weirdLocal.doneHide')}
          side={isWhite ? 'w' : 'b'}
        />
        {!isWhite && <DeckList deck={whiteDeck} />}
      </div>
    );
  }

  const isWhite = phase === 'w';
  const value = isWhite ? white : black;
  const invalid = loadoutErrors(isWhite ? 'w' : 'b', value).length > 0;
  const names = abilityNames(white);
  return (
    <div className="wc wcw wcw-setup">
      <div className="wc-panel wcw-hero-bar">
        <h2 className="wcw-title">{t('setUpAWeirdGame')}</h2>
        <QuickHelpButton initialTab="ability" showWeirdTourReplay />
      </div>
      <WeirdTour phase="weird-ability" />
      <LoadoutEditor
        key={phase}
        side={isWhite ? 'w' : 'b'}
        value={value}
        onChange={isWhite ? setWhite : setBlack}
        opponentNames={isWhite ? undefined : names}
      />
      <button className="wc-btn primary big" disabled={invalid} onClick={() => setPhase(isWhite ? 'w-deck' : 'b-deck')}>
        {t('deck.next')}
      </button>
    </div>
  );
}

function Playing({ saved, onChange, onReview, onNew }: {
  saved: Saved; onChange: (moves: WeirdAction[]) => void; onReview: () => void; onNew: () => void;
}) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [inspect, setInspect] = useState<string | null>(null);
  const { picked, square, inspectSquare, previewSquare } = useSquareInspection();
  const [forbidden, setForbidden] = useState<'controlled' | 'effect' | null>(null);
  const [hintMoves, setHintMoves] = useState<readonly WeirdAction[] | null>(null);
  const [reviewStep, setReviewStep] = useState<number | null>(null);
  const castPresentation = useConfirmedCast(saved.moves);
  const [privateCue, setPrivateCue] = useState<{ side: Color; step: number } | null>(null);
  const cueTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => { if (cueTimer.current !== undefined) window.clearTimeout(cueTimer.current); }, []);
  // The result is already saved. Keep only the departing player's visual projection
  // for the private V5 shot, then restore the usual handoff/privacy screen.
  const privateSide = castPresentation.privateViewer ?? (privateCue?.step === saved.moves.length ? privateCue.side : undefined);
  const locked = castPresentation.holding || privateSide !== undefined;
  const seed = seedOf(saved);
  const decks = saved.v === 3 ? saved.decks : undefined;
  const cardRules = saved.v === 3 ? saved.cardRules : undefined;
  const ruleset = saved.v === 3 ? saved.ruleset : undefined;
  // Nhật ký, danh sách nước theo góc nhìn bên đến lượt (hết ván thì hiện thật).
  const { state, played, status, log, notation, names, last, fx, vfx, cardLoops, shielded } = useWeirdGame({ ...saved, seed, decks }, 'turn', castPresentation.clock, privateSide);
  const startingState = useMemo(() => newWeirdGame(loadoutsOf(saved), { seed, decks, cardRules, ruleset }), [saved.white, saved.black, seed, decks, cardRules, ruleset]);
  const facing = useLocalFacing();
  // Bàn và tay bài quay về bên tới lượt. Ván có bài luôn theo bên đi vì tay bài nằm dưới bàn;
  // ván không bài thì "Ngồi đối diện" giữ bàn đứng yên. Hết ván thì giữ góc đang xem.
  // Trong nhịp riêng sau nước giả, bàn vẫn nhìn từ phía người vừa đi.
  const [orientation, flipBoard] = useTurnOrientation(privateSide ?? state.turn, !status.over && (!!state.cards || !facing),
    state.cards ? 0 : TURN_FLIP_DELAY_MS);
  const staged = castPresentation.stagedBoard;
  const step = status.over && !staged ? reviewStep : null;
  const boardState = step === null ? staged ?? state : step === 0 ? startingState : played[step - 1].state;
  const boardStatus = step === null && !staged ? status : weirdStatus(boardState);
  const lavaWarning = useLavaWarning(`WeirdLocal:${seed}`, saved.moves.length, boardState.weather,
    step === null && !saved.reviewUnlocked && !status.over, !staged && vfx?.shots.some(shot => shot.name === 'weather.rock') ? vfx.id : null);
  const ghostTurn = !locked && !status.over && !state.cards?.pendingRevive && isGhostActive(state);
  const ghostPaused = !locked && !status.over && state.cards?.ghost?.color === state.turn && Boolean(state.cards.ghost.paused);
  const reviveTurn = !locked && !status.over && state.cards?.pendingRevive?.color === state.turn ? state.cards.pendingRevive : null;
  // Gợi ý tìm nước thật: không dùng được trong pha đi giả hoặc khi đang chọn ô Phục Sinh.
  const showHint = !locked && !status.over && !ghostTurn && !reviveTurn && hintMoves === saved.moves;

  // Ô đang xem theo góc nhìn bên đang đi (ván có bài: không lộ quân ẩn, loại thật của quân Trợ Quân đối thủ).
  const displaySide = privateSide ?? boardState.turn;
  const stagedLoops = useMemo(() => staged ? cardLoopsOf(startingState, played.slice(0,-1), displaySide) : null, [staged,startingState,played,displaySide]);
  const piece = inspect ? seenBoard(boardState, displaySide, boardStatus.over)[squareIndex(inspect)] : null;
  const canPass = !locked && !status.over && !ghostTurn && !reviveTurn && weirdCanPass(state);
  // Hết ván mà bên đi vẫn thấy nước ăn (luật thật cấm hết): giải thích, lúc này lộ cũng không sao.
  const onlyForbidden = status.over && (status.reason === 'checkmate' || status.reason === 'stalemate') && viewMoves(state).length > 0;

  function play(action: WeirdAction) {
    if (locked || cueTimer.current !== undefined) return;
    const result = playAction(state, action);
    if (result === 'forbidden') setForbidden(weirdForbiddenReason(state, action));
    else if (result) {
      if (isGhostAction(action) && action.ghost && result.state.turn!==state.turn && !isReducedMotion() &&
          cardStep(state,result,action,state.turn).shots.some(s => s.name==='card.ghostMove'||s.name==='card.ghostEnd')) {
        setPrivateCue({side:state.turn,step:saved.moves.length+1});
        cueTimer.current=window.setTimeout(()=>{cueTimer.current=undefined;setPrivateCue(null);},440);
      }
      castPresentation.commit(state,action,result,state.turn,true,()=>onChange([...saved.moves, action]));
    }
  }
  const cardPlay = useCardPlay(state, play);
  const stepAction = step === null ? undefined : saved.moves[step - 1];

  function pass() {
    const move = passMove(state);
    if (move) play(move);
  }

  // Ván có bài: đổi lượt thì che bàn và bài tới khi người kế bấm sẵn sàng (tay bài, sương, bóng giả, Trợ Quân là bí mật).
  // Tải lại trang hay vừa vào ván thì không che (màn chuẩn bị đã chuyền máy).
  const [readySide, setReadySide] = useState<Color>(state.turn);
  const [handoffStep, setHandoffStep] = useState<number>();
  if (state.cards && !status.over && state.turn !== readySide && privateSide===undefined) {
    return <HandOff next={state.turn} onReady={() => {
      setHandoffStep(castPresentation.handoffSeen.current===vfx?.id?undefined:vfx?.id);
      setReadySide(state.turn);
    }} />;
  }

  const lastHandAction=step===null ? ownRemovedCardIndex(saved.moves.at(-1),played.at(-2)?.state??startingState,displaySide) : undefined;
  return (
    <>
      <WeirdTour phase="weird-match" enabled={!status.over} />
      <CardPanel
        state={step===null?state:boardState}
        side={displaySide}
        selected={step === null ? cardPlay.selected : null}
        onSelect={cardPlay.select}
        onSwap={play}
        disabled={status.over || step !== null || !!reviveTurn || locked}
        cardMode={!status.over && step === null && !reviveTurn && !locked ? cardPlay.mode : null}
        onCastOn={cardPlay.castOn}
        onDragPreview={cardPlay.previewDrag}
        onCancel={cardPlay.cancel}
        liveStep={step === null && !saved.reviewUnlocked ? saved.moves.length : null}
        handRemovedIndex={lastHandAction}
      >
        {(slots) => (
          <WeirdTable
            cards={slots}
            cardRules={cardRules}
            phaseAction={ghostPaused
              ? <p className="wcw-note">{t(cardRules === 2 ? 'cards.ghostPaused' : 'cards.ghostPausedV3')}</p>
              : ghostTurn && (
                <button className="wc-btn" type="button" onClick={() => play({ ghost: null })}>{t('cards.skipGhost')}</button>
              )}
            status={statusText(boardStatus, t)}
            over={boardStatus.over}
            check={!boardStatus.over && boardStatus.check}
            turn={boardState.turn}
            moveNumber={boardState.fullmove}
            names={names}
            board={
              <WeirdBoard
                reveal={status.over&&!staged}
                horrorficMatch={{ key: `WeirdLocal:${seed}`, winner: status.over ? status.winner : undefined,
                  review: !!saved.reviewUnlocked || step !== null, historical: step !== null && step !== saved.moves.length }}
                state={boardState}
                orientation={orientation}
                enabled={!status.over && !locked}
                ownSide={privateSide}
                lastMove={step === null ? staged?null:last : stepAction && isMoveAction(stepAction) ? stepAction : null}
                fx={step === null && !staged && !saved.reviewUnlocked ? fx : null}
                vfx={step === null && !staged && !saved.reviewUnlocked ? vfx : null}
                lavaWarning={lavaWarning}
                cardLoops={step === null && !boardStatus.over ? stagedLoops??cardLoops : []}
                playVfxOnMount={handoffStep !== undefined && handoffStep === vfx?.id}
                result={boardStatus.over ? outcomeFor(boardStatus, orientation === 'white' ? 'w' : 'b') : undefined}
                onMove={play}
                onSelect={setInspect}
                cardMode={!status.over && step === null && !reviveTurn && !locked ? cardPlay.mode : null}
                onCardPick={cardPlay.pick}
                onCardCancel={cardPlay.cancel}
                onGhost={play}
                onRevive={play}
                onBless={play}
                onReturn={play}
                onSquareInspect={inspectSquare}
                onSquarePreview={previewSquare}
              />
            }
            piece={
              piece && inspect ? pieceInfo(piece, inspect, t, status.over ? null : displaySide) : null
            }
            squarePick={picked}
            squareInfo={square && <WeatherSquareInfo state={boardState} square={square} announce={picked?.square === square} />}
            pieceSrc={pieceSrc}
            log={log}
            blocked={step === null && shielded}
            moves={notation}
            canUndo={saved.moves.length > 0 && !saved.reviewUnlocked && !locked}
            onUndo={() => !locked && onChange(saved.moves.slice(0, -1))}
            onNew={() => (!saved.moves.length || status.over || window.confirm(t('abandonTheCurrentGame'))) && onNew()}
            facingToggle={<FacingToggle />}
            onFlip={() => !locked && flipBoard()}
          >
            {boardState.weather && <WeatherBox weather={boardState.weather} />}
            {cardPlay.mode && <p className="wc-sr" aria-live="polite">{t('cards.pickTarget', t(CARD[cardPlay.mode.card].name))}</p>}
            {onlyForbidden && step === null && <p className="wcw-note">{t('weirdLocal.overNote')}</p>}
            {ghostTurn && <p className="wcw-note">{t(cardRules === 2 ? 'cards.ghostTurn' : 'cards.ghostTurnV3')}</p>}
            {reviveTurn && <p className="wcw-note">{t('cards.reviveTurn', t(PIECE_KIND[reviveTurn.type as keyof typeof PIECE_KIND]))}</p>}
            {status.over ? (
              <WeirdReviewControls step={step} onStep={setReviewStep} start={startingState} state={boardState}
                actions={saved.moves} onReview={onReview} unlocked={saved.reviewUnlocked} />
            ) : <div className="wcw-actions">
              {reviveTurn && <button className="wc-btn" onClick={() => play({ revive: null })}>{t('cards.skipRevive')}</button>}
              {canPass && (
                <button className="wc-btn" data-sfx onClick={pass}>
                  {t(state.extra === null ? 'weather.passStunned' : 'weirdLocal.skipExtraMove')}
                </button>
              )}
              {!ghostTurn && !reviveTurn && (
                <button className="wc-btn" aria-expanded={showHint} onClick={() => setHintMoves(showHint ? null : saved.moves)}>
                  {t('puzzleGame.hint')}
                </button>
              )}
            </div>}
            {!status.over && <p className="wcw-note">{t('weirdBoard.altHint')}</p>}
            {!status.over && !showHint && saved.moves.length > 0 && (
              <WeirdLiveBadge start={startingState} history={played} action={saved.moves.at(-1)!} />
            )}
            {showHint && <WeirdAnalysisPanel key={saved.moves.length} state={state} mode="hint" />}
          </WeirdTable>
        )}
      </CardPanel>
      <ForbiddenDialog reason={forbidden} onClose={() => setForbidden(null)} />
    </>
  );
}
