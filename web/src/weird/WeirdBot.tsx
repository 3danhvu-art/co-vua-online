import { useLavaWarning } from './lavaWarning';
import { type ReactNode, useId, useMemo, useState } from 'react';
import {
  type BotLevel, type Color, type Deck, CARD_RULES_VERSION, type CardRulesVersion, isGhostActive, DECK_PRESETS, isCardAction, isMoveAction, isSwapAction, LEVELS, type Loadout, loadoutErrors, mirrorLoadout, newWeirdGame,
  type Played, playAction, PRESETS, presetFor, viewMoves, type WeirdAction, weirdCanPass, weirdForbiddenReason, type WeirdState, weirdStatus,
} from 'shared';
import { playSfx } from '../audio/soundManager';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { outcomeFor } from '../ui/board-fx';
import { useSkin } from '../ui/SkinProvider';
import { WeirdTable } from '../ui/weird-play';
import { QuickHelpButton } from '../guide/QuickHelpModal';
import WeirdTour from '../guide/WeirdTour';
import {
  ForbiddenDialog, isPlayable, loadoutsOf, newSeed, ownRemovedCardIndex, passMove, pieceInfo, seenBoard, squareIndex, statusText, useStoredGame, useWeirdGame,
} from './gameView';
import DeckEditor, { DeckList, loadDeck } from './DeckEditor';
import LoadoutEditor from './LoadoutEditor';
import { type BotWorker, useWeirdBot } from './useWeirdBot';
import WeatherBox, { WeatherSquareInfo, useSquareInspection } from './WeatherBox';
import WeirdBoard from './WeirdBoard';
import WeirdAnalysisPanel, { WeirdReviewControls } from './WeirdAnalysisPanel';
import { publicEstimate } from './weirdJudging';
import CardPanel, { useCardPlay } from './CardPanel';
import { CARD, PIECE_KIND } from '../ui/game-data';
import { loadSavedLoadout } from '../ui/setupStorage';
import { useConfirmedCast } from './useConfirmedCast';
import { cardLoopsOf } from './cardPresentation';
import { LegacyStorageNotice } from './legacyStorage';

/** `moves`: danh sách hành động (bản cũ chỉ có nước đi); `decks` có thì ván có bài. */
type Saved = {
  v: 1; level: BotLevel; human: Color; white: Loadout; black: Loadout; seed: number; decks?: Record<Color, Deck>; cardRules?: CardRulesVersion; ruleset?: 4; moves: WeirdAction[]; reviewUnlocked?: true;
};
const KEY = 'co-vua:weird-may';

const LEVEL_NAME: Record<BotLevel, MessageKey> = { easy: 'weirdBot.easy', medium: 'weirdBot.medium', hard: 'weirdBot.hard' };
const BOT_LEVELS = Object.keys(LEVEL_NAME) as BotLevel[];
const opponent = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/** Chỉ nhận bản lưu v1 hợp lệ; hỏng thì về màn cài đặt. */
function load(raw: string | null): Saved | null {
  try {
    const data = JSON.parse(raw ?? 'null') as Saved | null;
    if (!data || data.v !== 1 || !Object.hasOwn(LEVELS, data.level) || (data.human !== 'w' && data.human !== 'b')) return null;
    if (!Number.isInteger(data.seed)) return null;
    return isPlayable(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Chỉ số cắt khi Đi lại: đầu lượt người gần nhất có ít nhất một hành động của người sau nó.
 * Đầu lượt người = trạng thái trước hành động của người, không đứng giữa Force Castle hoặc Phục Sinh.
 * Không suy từ việc `turn` đổi: Force Castle và Struggle Round có thể giữ nguyên lượt. null nếu chưa có gì để lùi.
 * Đổi bài và lá không kết thúc lượt (lá không tính nước, Lượt Ma) đứng trước đó trong cùng lượt cũng được hoàn.
 */
function undoPoint(start: WeirdState, played: readonly Played[], actions: readonly WeirdAction[], human: Color): number | null {
  const before = (i: number) => (i === 0 ? start : played[i - 1].state);
  for (let i = played.length - 1; i >= 0; i--) {
    const previous = before(i);
    if (previous.turn !== human || previous.extra !== null || previous.cards?.pendingRevive) continue;
    while (i > 0 && (isSwapAction(actions[i - 1]) || isCardAction(actions[i - 1])) && before(i).turn === human && before(i - 1).turn === human) i--;
    return i;
  }
  return null;
}

type Props = {
  /** Tạo Worker cho máy (test thay bằng worker giả). */
  createWorker?: () => BotWorker;
  /** Nguồn ngẫu nhiên cho màu "Ngẫu nhiên" và bộ đồ của máy. */
  random?: () => number;
  /** Thanh chọn chế độ (Cổ điển / Weird / HLV) hiện ở đầu màn cài đặt. */
  header?: ReactNode;
};

/** Weird đấu với máy: người lắp bộ đồ, máy lấy ngẫu nhiên một bộ mẫu. */
export default function WeirdBot({ createWorker, random = Math.random, header }: Props) {
  const [saved, setSaved, blocked] = useStoredGame(KEY, load);

  if (!saved) {
    return (
      <>
        <LegacyStorageNotice storageKey={KEY} kind="match" blocked={blocked} />
        <Setup
          header={header}
          onStart={(level, color, loadout, deck, seed) => {
            const human = color === 'random' ? (random() < 0.5 ? 'w' : 'b') : color;
            const bot = presetFor(opponent(human), PRESETS[Math.floor(random() * PRESETS.length)]);
            const mine = human === 'w' ? loadout : mirrorLoadout(loadout);
            const botDeck = botDeckOf(seed);
            const decks = human === 'w' ? { w: deck, b: botDeck } : { w: botDeck, b: deck };
            playSfx('game-start');
            setSaved({
              v: 1, cardRules: CARD_RULES_VERSION, level, human, white: human === 'w' ? mine : bot, black: human === 'b' ? mine : bot, seed, decks, moves: [],
            });
          }}
        />
      </>
    );
  }
  return (
    <Playing
      saved={saved}
      onMoves={(update) => setSaved((current) => current && { ...current, moves: update(current.moves) })}
      onReview={() => setSaved({ ...saved, reviewUnlocked: true })}
      onNew={() => setSaved(null)}
      createWorker={createWorker}
    />
  );
}

/** Nhóm nút chọn một trong vài giá trị. */
function Choice<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly { value: T; text: string }[]; value: T; onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="wc-panel wcw-choice-box">
      <h3 id={id}>{label}</h3>
      <div role="group" aria-labelledby={id} className="wcw-choice">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`wc-btn${option.value === value ? ' primary' : ''}`}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Máy dùng một bộ mẫu chọn theo hạt giống ván (spec thẻ bài mục 5). */
const botDeckOf = (seed: number): Deck => DECK_PRESETS[seed % DECK_PRESETS.length].deck;

/**
 * Màn cài đặt: mức, màu, bộ đồ của người, rồi bộ bài của người. Bộ đồ giữ theo phía Trắng, đổi màu thì lật cho khớp.
 */
function Setup({ header, onStart }: { header?: ReactNode; onStart: (level: BotLevel, color: Color | 'random', loadout: Loadout, deck: Deck, seed: number) => void }) {
  const { t } = useLocale();
  const [level, setLevel] = useState<BotLevel>('medium');
  const [color, setColor] = useState<Color | 'random'>('w');
  const [loadout, setLoadout] = useState<Loadout>(() => loadSavedLoadout('w'));
  const [deck, setDeck] = useState<Deck>(loadDeck);
  const [choosingDeck, setChoosingDeck] = useState(false);
  // Hạt giống chọn trước để người thấy bộ bài của máy lúc chọn bộ (spec 2.1).
  const [seed] = useState(newSeed);
  const side: Color = color === 'b' ? 'b' : 'w';
  const flip = (value: Loadout) => (side === 'w' ? value : mirrorLoadout(value));
  if (choosingDeck) {
    return (
      <div className="wc wcw wcw-setup">
        <div className="wc-panel wcw-hero-bar">
          <h2 className="wcw-title">{t('weirdBot.title')}</h2>
          <QuickHelpButton initialTab="cards" showWeirdTourReplay />
        </div>
        <WeirdTour phase="weird-deck" />
        <DeckEditor deck={deck} onChange={setDeck} onDone={() => onStart(level, color, loadout, deck, seed)} doneLabel={t('weirdBot.start')} />
        <DeckList deck={botDeckOf(seed)} />
      </div>
    );
  }
  return (
    <div className="wc wcw wcw-setup">
      {header}
      <div className="wc-panel wcw-hero-bar">
        <h2 className="wcw-title">{t('weirdBot.title')}</h2>
        <QuickHelpButton initialTab="ability" showWeirdTourReplay />
      </div>
      <WeirdTour phase="weird-ability" />
      <Choice
        label={t('weirdBot.level')}
        options={BOT_LEVELS.map((value) => ({ value, text: t(LEVEL_NAME[value]) }))}
        value={level}
        onChange={setLevel}
      />
      <Choice<Color | 'random'>
        label={t('weirdBot.color')}
        options={[{ value: 'w', text: t('white') }, { value: 'b', text: t('black') }, { value: 'random', text: t('weirdBot.random') }]}
        value={color}
        onChange={setColor}
      />
      <LoadoutEditor key={side} side={side} value={flip(loadout)} onChange={(value) => setLoadout(flip(value))} />
      <button className="wc-btn primary big" disabled={loadoutErrors('w', loadout).length > 0} onClick={() => setChoosingDeck(true)}>
        {t('deck.next')}
      </button>
    </div>
  );
}

function Playing({ saved, onMoves, onReview, onNew, createWorker }: {
  saved: Saved;
  onMoves: (update: (moves: WeirdAction[]) => WeirdAction[]) => void;
  onReview: () => void;
  onNew: () => void;
  createWorker?: () => BotWorker;
}) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const { human, level } = saved;
  const [orientation, setOrientation] = useState<'white' | 'black'>(human === 'w' ? 'white' : 'black');
  const [inspect, setInspect] = useState<string | null>(null);
  const { picked, square, inspectSquare, previewSquare } = useSquareInspection();
  const [forbidden, setForbidden] = useState<'controlled' | 'effect' | null>(null);
  const castPresentation = useConfirmedCast(saved.moves);
  const { state, played, status, log, notation, names, last, fx, vfx, cardLoops, shielded } = useWeirdGame(saved, human, castPresentation.clock);
  const startingState = useMemo(
    () => newWeirdGame(loadoutsOf(saved), { seed: saved.seed, decks: saved.decks, cardRules: saved.cardRules, ruleset: saved.ruleset }),
    [saved.white, saved.black, saved.seed, saved.decks, saved.cardRules, saved.ruleset],
  );
  const [hintMoves, setHintMoves] = useState<readonly WeirdAction[] | null>(null);
  const [reviewStep, setReviewStep] = useState<number | null>(null);
  const staged=castPresentation.stagedBoard;
  const step = status.over && !staged ? reviewStep : null;
  const boardState = step === null ? staged ?? state : step === 0 ? startingState : played[step - 1].state;
  const boardStatus = step === null && !staged ? status : weirdStatus(boardState);
  const lavaWarning = useLavaWarning(`WeirdBot:${saved.seed}`, saved.moves.length, boardState.weather,
    step === null && !saved.reviewUnlocked && !status.over, !staged && vfx?.shots.some(shot => shot.name === 'weather.rock') ? vfx.id : null);
  const stagedLoops=useMemo(()=>staged?cardLoopsOf(startingState,played.slice(0,-1),human):null,[staged,startingState,played,human]);
  const stepAction = step === null ? undefined : saved.moves[step - 1];
  const { thinking } = useWeirdBot({
    state:staged??state,
    botSide: opponent(human),
    level,
    // Lưu đủ hành động của máy (nước đi, bài, đổi bài, nước giả) để dựng lại đúng ván.
    onPlayed: ({ actions }) => onMoves((moves) => [...moves, ...actions]),
    createWorker,
  });

  const undoAt = undoPoint(startingState, played, saved.moves, human);
  // Đi lại được cả khi máy đang nghĩ: thế đổi thì yêu cầu cũ bị bỏ (useWeirdBot).
  const canUndo = undoAt !== null && !saved.reviewUnlocked;
  // Chỉ người đi quân của mình; lượt máy (kể cả khi máy hỏng, thôi nghĩ) thì bàn khoá.
  const myTurn = !status.over && !thinking && !castPresentation.holding && state.turn === human;
  const piece = inspect ? seenBoard(boardState, human, boardStatus.over)[squareIndex(inspect)] : null;
  const ghostTurn = myTurn && !state.cards?.pendingRevive && isGhostActive(state);
  const ghostPaused = myTurn && state.cards?.ghost?.color === human && Boolean(state.cards.ghost.paused);
  const reviveTurn = myTurn && state.cards?.pendingRevive?.color === human ? state.cards.pendingRevive : null;
  const showHint = myTurn && !ghostTurn && !reviveTurn && hintMoves === saved.moves;
  const estimate = useMemo(() => status.over ? null : publicEstimate(state), [state, status.over]);
  const canPass = !status.over && !ghostTurn && !reviveTurn && state.turn === human && weirdCanPass(state);
  // Hết ván mà bên đi vẫn thấy nước ăn (luật thật cấm hết): giải thích.
  const onlyForbidden = status.over && (status.reason === 'checkmate' || status.reason === 'stalemate') && viewMoves(state).length > 0;

  function play(action: WeirdAction) {
    if (!myTurn) return;
    const result = playAction(state, action);
    if (result === 'forbidden') setForbidden(weirdForbiddenReason(state, action));
    else if (result) castPresentation.commit(state,action,result,human,false,()=>onMoves((moves) => [...moves, action]));
  }
  const cardPlay = useCardPlay(state, play);

  function pass() {
    const move = passMove(state);
    if (move) play(move);
  }

  const lastHandAction=step===null ? ownRemovedCardIndex(saved.moves.at(-1),played.at(-2)?.state??startingState,human) : undefined;
  return (
    <>
      <WeirdTour phase="weird-match" enabled={!status.over} />
      <CardPanel
        state={step===null?state:boardState}
        side={human}
        selected={cardPlay.selected}
        onSelect={cardPlay.select}
        onSwap={play}
        disabled={!myTurn || !!reviveTurn}
        cardMode={myTurn && !reviveTurn ? cardPlay.mode : null}
        onCastOn={cardPlay.castOn}
        onDragPreview={cardPlay.previewDrag}
        onCancel={cardPlay.cancel}
        liveStep={step === null && !saved.reviewUnlocked ? saved.moves.length : null}
        handRemovedIndex={lastHandAction}
      >
        {(slots) => (
          <WeirdTable
            cards={slots}
            cardRules={saved.cardRules}
            phaseAction={ghostPaused
              ? <p className="wcw-note">{t(saved.cardRules === 2 ? 'cards.ghostPaused' : 'cards.ghostPausedV3')}</p>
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
                horrorficMatch={{ key: `WeirdBot:${saved.seed}`, winner: status.over ? status.winner : undefined,
                  review: !!saved.reviewUnlocked || step !== null, historical: step !== null && step !== saved.moves.length }}
                state={boardState}
                orientation={orientation}
                enabled={myTurn}
                // Không ai khác nhìn màn hình: luôn hiện bộ đồ của người, không bao giờ của máy.
                ownSide={human}
                lastMove={step === null ? staged?null:last : stepAction && isMoveAction(stepAction) ? stepAction : null}
                fx={step === null && !staged && !saved.reviewUnlocked ? fx : null}
                vfx={step === null && !staged && !saved.reviewUnlocked ? vfx : null}
                lavaWarning={lavaWarning}
                cardLoops={step === null && !boardStatus.over ? stagedLoops??cardLoops : []}
                result={boardStatus.over ? outcomeFor(boardStatus, human) : undefined}
                resultSide={human}
                onMove={play}
                onSelect={setInspect}
                cardMode={myTurn && !reviveTurn ? cardPlay.mode : null}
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
            piece={piece && inspect ? pieceInfo(piece, inspect, t, status.over ? null : human) : null}
            squarePick={picked}
            squareInfo={square && <WeatherSquareInfo state={boardState} square={square} announce={picked?.square === square} />}
            pieceSrc={pieceSrc}
            log={log}
            blocked={step === null && shielded}
            moves={notation}
            canUndo={canUndo}
            onUndo={() => canUndo && onMoves((moves) => moves.slice(0, undoAt))}
            onNew={() => (!saved.moves.length || status.over || window.confirm(t('abandonTheCurrentGame'))) && onNew()}
            onFlip={() => !staged && setOrientation(orientation === 'white' ? 'black' : 'white')}
            title={t('weirdBot.title')}
            subtitle={`${t('weirdBot.level')}: ${t(LEVEL_NAME[level])}`}
            undoLabel={t('weirdBot.undo')}
            sideLabels={human === 'w'
              ? { w: t('weirdBot.you'), b: t('weirdBot.computer') }
              : { w: t('weirdBot.computer'), b: t('weirdBot.you') }}
          >
            {boardState.weather && <WeatherBox weather={boardState.weather} />}
            {estimate !== null && (
              <label className="wcw-note">
                {t('positionEvaluation')} · {t('white')} ≈ {(estimate / 100).toFixed(2)}{' '}
                <meter min={-1000} max={1000} value={Math.max(-1000, Math.min(1000, estimate))} />
              </label>
            )}
            {status.over && <WeirdReviewControls step={step} onStep={setReviewStep} start={startingState} state={boardState}
              actions={saved.moves} onReview={onReview} unlocked={saved.reviewUnlocked} />}
            {myTurn && !ghostTurn && !reviveTurn && (
              <button className="wc-btn" aria-expanded={showHint} onClick={() => setHintMoves(showHint ? null : saved.moves)}>
                {t('puzzleGame.hint')}
              </button>
            )}
            {showHint && <WeirdAnalysisPanel state={state} mode="hint" />}
            {cardPlay.mode && <p className="wc-sr" aria-live="polite">{t('cards.pickTarget', t(CARD[cardPlay.mode.card].name))}</p>}
            {ghostTurn && <p className="wcw-note">{t(saved.cardRules === 2 ? 'cards.ghostTurn' : 'cards.ghostTurnV3')}</p>}
            {reviveTurn && (
              <>
                <p className="wcw-note">{t('cards.reviveTurn', t(PIECE_KIND[reviveTurn.type as keyof typeof PIECE_KIND]))}</p>
                <div className="wcw-actions">
                  <button className="wc-btn" onClick={() => play({ revive: null })}>{t('cards.skipRevive')}</button>
                </div>
              </>
            )}
            {thinking && <p className="wcw-note" aria-live="polite">{t('weirdBot.thinking')}</p>}
            {onlyForbidden && step === null && <p className="wcw-note">{t('weirdLocal.overNote')}</p>}
            {!status.over && <p className="wcw-note">{t('weirdBoard.altHint')}</p>}
            {canPass && (
              <div className="wcw-actions">
                <button className="wc-btn" disabled={thinking} data-sfx onClick={pass}>
                  {t(state.extra === null ? 'weather.passStunned' : 'weirdLocal.skipExtraMove')}
                </button>
              </div>
            )}
          </WeirdTable>
        )}
      </CardPanel>
      <ForbiddenDialog reason={forbidden} onClose={() => setForbidden(null)} />
    </>
  );
}
