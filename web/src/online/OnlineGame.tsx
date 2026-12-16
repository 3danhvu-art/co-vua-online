import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Color, type RatingChange, replay } from 'shared';
import { useClockLowSfx, useMoveSfx, useOutcomeSfx } from '../audio/chessSfx';
import { playSfx, soundManager } from '../audio/soundManager';
import GameBoard from '../game/GameBoard';
import { couldBeLiveBrilliant } from '../game/liveBrilliant';
import Review from '../analysis/Review';
import { useAnalysis } from '../analysis/useAnalysis';
import ClassicMatch from '../ui/ClassicMatch';
import PlayerResultIcons from '../ui/PlayerResultIcons';
import { outcomeFor } from '../ui/board-fx';
import { PixelDialog, ProfileAvatar } from '../ui/components';
import { asAvatar, asFrame } from '../app/profileLook';
import type { GameWpoint } from '../shop/wpoint';
import '../shop/shop.css';
import { formatClock, type OnlineState, resultText } from './state';
import { timeControlText } from '../ui/LobbyParts';
import type { useOnline } from './useOnline';

type Props = {
  game: NonNullable<OnlineState['game']>;
  connected: boolean;
  onReconnect?: () => void;
  onRetrySync?: () => void;
  /** Có sau khi server lưu xong ván này. */
  ratingChange: RatingChange | null;
  /** Wpoint điểm kết quả của ván này, đọc từ sổ sau khi có ratingChange. */
  wpoint?: GameWpoint;
  actions: Pick<ReturnType<typeof useOnline>, 'move' | 'resign' | 'offerDraw' | 'declineDraw' | 'leaveGame' | 'search'>;
  /** Bật thì hỏi lại trước khi đầu hàng. */
  confirmResign: boolean;
  moveEffects?: boolean;
};

export default function OnlineGame({ game: { snapshot, you, at, optimistic, pending, issue }, connected, onReconnect, onRetrySync, ratingChange, wpoint = null, actions, confirmResign, moveEffects = false }: Props) {
  const { t } = useLocale();
  const [now, setNow] = useState(Date.now);
  const [asking, setAsking] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const moves = optimistic ?? snapshot.moves;
  const confirmed = useMemo(() => replay(snapshot.moves), [snapshot.moves]);
  const turn = confirmed.turn();
  const { result, drawOffer } = snapshot;
  const horrorficMatch = { key: snapshot.id, winner: result?.reason === 'aborted' ? undefined : result?.winner };
  const opponentOfferedDraw = drawOffer !== null && drawOffer !== you;
  const previousAlerts = useRef({ connected, opponentOfferedDraw });
  // Only grade the last acknowledged move by this player; never expose evals, lines or other grades in PvP.
  const liveRating = useMemo(() => moveEffects && !optimistic && !pending && !reviewing && turn !== you &&
    couldBeLiveBrilliant(confirmed.history({ verbose: true }).at(-1)), [moveEffects, optimistic, pending, reviewing, turn, you, confirmed]);
  const analysis = useAnalysis(snapshot.moves, liveRating, { range: 'lastMove' });
  const brilliant = liveRating && analysis.reviewed.at(-1)?.kind === 'brilliant';
  const running = !result && snapshot.moves.length >= 2;
  const myTurn = !result && !optimistic && !pending && turn === you;
  const canAct = connected && !pending;
  const myClockMs = snapshot.clock[you] - (running && turn === you ? Math.max(0, now - at) : 0);
  const startedRef = useRef(false);

  useEffect(() => {
    // Nạp trước để tiếng mất kết nối vẫn phát khi mạng đã rớt.
    void soundManager.preloadOnlineSfx();
  }, []);

  useEffect(() => {
    const previous = previousAlerts.current;
    previousAlerts.current = { connected, opponentOfferedDraw };
    if (result) return;

    if (connected !== previous.connected) {
      playSfx(connected ? 'online-reconnected' : 'online-disconnected');
    }
    if (opponentOfferedDraw && !previous.opponentOfferedDraw) {
      playSfx('online-draw-offered');
    }
  }, [connected, opponentOfferedDraw, result]);

  useEffect(() => {
    if (!startedRef.current && !result && snapshot.moves.length === 0) {
      startedRef.current = true;
      playSfx('game-start');
    }
  }, [result, snapshot.moves.length]);

  useMoveSfx(moves, { perspectiveColor: you, skipOutcome: true, enabled: !result });
  useOutcomeSfx(result, you, result?.reason === 'aborted' ? 'online-game-canceled' : undefined);
  useClockLowSfx(myClockMs, running && turn === you);

  const player = (color: Color) => {
    const info = color === 'w' ? snapshot.white : snapshot.black;
    const left = snapshot.clock[color] - (running && turn === color ? Math.max(0, now - at) : 0);
    return (
      <div className={`wcc-player${!result && turn === color ? ' active' : ''}`}>
        <span>
          <ProfileAvatar name={info.name} avatar={asAvatar(info.avatar)} frame={asFrame(info.frame)} size={32} />
          <img className="px wcc-side-king" src={`/art/pieces/${color}k.png`} alt="" width={20} height={20} />
          <b>{info.name}</b> ({info.rating})
          <PlayerResultIcons color={color} result={result} />
        </span>
        <strong>{formatClock(left)}</strong>
      </div>
    );
  };

  const orientation = you === 'w' ? 'white' : 'black';
  const status = result ? resultText(result, you, t)
    : !connected ? (onReconnect ? t('disconnected') : t('disconnectedReconnecting'))
      : pending?.phase === 'retry' ? t('online.syncFailed')
        : pending?.phase === 'syncing' ? t('online.syncing')
          : optimistic || pending ? t('sendingMove')
            : turn === you ? t('yourTurn') : t('waitingForOpponent');

  if (result && reviewing) {
    return (
      <Review horrorficMatch={horrorficMatch} moves={snapshot.moves} orientation={orientation} onBack={() => setReviewing(false)} />
    );
  }

  return (
    <>
      <ClassicMatch
        title={[
          t('classicOnline'),
          snapshot.mode === 'casual' ? t('online.casualTag') : null,
          snapshot.timeControl ? timeControlText(snapshot.timeControl) : null,
          snapshot.room ? t('online.roomTag', snapshot.room) : null,
        ].filter(Boolean).join(' · ')}
        status={status}
        tone={result ? 'over' : !connected || !myTurn ? 'waiting' : undefined}
        moves={moves}
        opponent={player(you === 'w' ? 'b' : 'w')}
        player={player(you)}
        board={
          <GameBoard
            moves={result ? snapshot.moves : moves}
            horrorficMatch={horrorficMatch}
            orientation={orientation}
            enabled={myTurn && connected}
            onMove={actions.move}
            result={outcomeFor(result, you)}
            lastMoveKind={brilliant ? 'brilliant' : undefined}
            celebrateLastMove={brilliant}
          />
        }
        controls={
          <>
            {!connected && onReconnect && <button className="wc-btn" onClick={onReconnect}>{t('reconnect')}</button>}
            {connected && pending?.phase === 'retry' && onRetrySync && (
              <button className="wc-btn" onClick={onRetrySync}>{t('online.retrySync')}</button>
            )}
            {issue && !result && <p className="notice" role="status">{t(issue)}</p>}
            {result ? (
              <>
                {ratingChange && snapshot.mode !== 'casual' && <p>{t('yourRating')} {ratingChange.before} → <strong>{ratingChange.after}</strong></p>}
                {wpoint && (
                  <p className="wcc-wpoint" data-kind={wpoint.kind}>
                    {wpoint.kind === 'award' ? t('wpoint.gameAward', wpoint.amount) : t('wpoint.dailyCap', wpoint.games)}
                  </p>
                )}
                {snapshot.moves.length > 0 && (
                  <button className="wc-btn primary" onClick={() => setReviewing(true)}>{t('reviewGame')}</button>
                )}
                <div className="wcc-actions">
                  <button className="wc-btn" disabled={!connected} onClick={() => actions.search(snapshot.mode === 'casual' ? 'casual' : 'ranked')}>{t('findANewMatch')}</button>
                  <button className="wc-btn" onClick={actions.leaveGame}>{t('backToMenu')}</button>
                </div>
              </>
            ) : drawOffer && drawOffer !== you ? (
              <>
                <p>{t('yourOpponentOffersADraw')}</p>
                <div className="wcc-actions">
                  <button className="wc-btn primary" disabled={!canAct} onClick={actions.offerDraw}>{t('accept')}</button>
                  <button className="wc-btn" disabled={!canAct} onClick={actions.declineDraw}>{t('decline')}</button>
                </div>
              </>
            ) : (
              <div className="wcc-actions">
                <button className="wc-btn" disabled={!canAct || drawOffer === you} onClick={actions.offerDraw}>
                  {drawOffer === you ? t('drawOffered') : t('offerDraw')}
                </button>
                <button className="wc-btn danger" disabled={!canAct} onClick={() => (confirmResign ? setAsking(true) : actions.resign())}>
                  {t('resign')}
                </button>
              </div>
            )}
          </>
        }
      />
      <PixelDialog
        open={asking && !result}
        title={t('onlineGame.resign')}
        tone="danger"
        onClose={() => setAsking(false)}
        actions={
          <>
            <button className="wc-btn" onClick={() => setAsking(false)} data-autofocus>{t('keepPlaying')}</button>
            <button
              className="wc-btn danger"
              disabled={!canAct}
              onClick={() => {
                setAsking(false);
                actions.resign();
              }}
            >
              {t('resign')}
            </button>
          </>
        }
      />
    </>
  );
}
