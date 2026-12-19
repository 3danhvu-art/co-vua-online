import { RowsSkeleton } from '../ui/Loading';
import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { replay } from 'shared';
import { endReasonText } from '../online/state';
import { pieceSrc } from '../ui/game-data';
import { type PastGame, signed } from './games';
import Replay from './Replay';
import './history.css';

type Props = { load: () => Promise<PastGame[]>; onBack: () => void };

const RESULTS = { win: 'gameWon', draw: 'gameDrawn', loss: 'gameLost', cancelled: 'gameCancelled' } as const;
const FILTERS = { all: 'allGames', win: 'gameWon', draw: 'gameDrawn', loss: 'gameLost' } as const;

function outcome({ result, you }: PastGame): keyof typeof RESULTS {
  if (result.reason === 'aborted') return 'cancelled';
  if (result.winner === null) return 'draw';
  return result.winner === you ? 'win' : 'loss';
}

function FinalPosition({ moves, you }: Pick<PastGame, 'moves' | 'you'>) {
  const squares = useMemo(() => {
    const rows = replay(moves).board();
    const board = rows.flat();
    return you === 'w' ? board : board.reverse();
  }, [moves, you]);

  return (
    <span className="wch-board" aria-hidden>
      {squares.map((piece, index) => (
        <span key={index} className={(Math.floor(index / 8) + index) % 2 ? 'dark' : undefined}>
          {piece && <img src={pieceSrc(`${piece.color}${piece.type}`)} alt="" width={16} height={16} loading="lazy" />}
        </span>
      ))}
    </span>
  );
}

function GameCard({ game, onOpen }: { game: PastGame; onOpen: () => void }) {
  const { t, locale } = useLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' });
  const result = outcome(game);
  return (
    <button type="button" className="wch-card" id={`wch-game-${game.id}`} onClick={onOpen}>
      <FinalPosition moves={game.moves} you={game.you} />
      <span className="wch-card-player">
        <span className="wch-opponent">
          <strong>{game.opponent ?? t('deletedPlayer')}</strong>
          <small>{game.opponentRating} Elo</small>
        </span>
        <span className="wch-card-info">
          <span className="wch-side" data-side={game.you}>{t('playedSide', t(game.you === 'w' ? 'whiteColor' : 'blackColor'))}</span>
          <span>{t('movesCount', game.moves.length)}</span>
          <span className="wch-kind" data-kind={game.kind}>
            {t(game.kind === 'casual' ? 'online.casualTag' : 'history.ranked')}
            {game.timeControl ? ` · ${game.timeControl}` : ''}
          </span>
        </span>
        <time dateTime={game.finishedAt}>{date.format(new Date(game.finishedAt))}</time>
      </span>
      <span className="wch-card-result">
        <span className="wch-result" data-result={result}>{t(RESULTS[result])}</span>
        <span>{endReasonText(game.result.reason, t)}</span>
      </span>
      <span className="wch-card-elo">
        {game.kind === 'ranked' ? (
          <>
            <span className="wch-elo-change" data-direction={Math.sign(game.delta)}>{signed(game.delta)} Elo</span>
            <span>{game.rating - game.delta} → {game.rating}</span>
          </>
        ) : (
          <>
            <span className="wch-elo-change" data-direction={0}>{t('history.unrated')}</span>
            <span>{game.rating} Elo</span>
          </>
        )}
      </span>
      <span className="wch-card-action">{t('viewGame')} <span aria-hidden>›</span></span>
    </button>
  );
}

export default function History({ load, onBack }: Props) {
  const { t } = useLocale();
  const [games, setGames] = useState<PastGame[] | 'error' | null>(null);
  const [open, setOpen] = useState<PastGame | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<keyof typeof FILTERS>('all');
  const lastOpened = useRef<string | null>(null);

  useEffect(() => {
    let current = true;
    setGames(null);
    load().then(
      (list) => current && setGames(list),
      () => current && setGames('error'),
    );
    return () => void (current = false);
  }, [load, attempt]);

  useEffect(() => {
    if (!open && lastOpened.current) {
      document.getElementById(`wch-game-${lastOpened.current}`)?.focus();
      lastOpened.current = null;
    }
  }, [open]);

  if (open) return <Replay game={open} onBack={() => setOpen(null)} />;

  const loaded = Array.isArray(games) ? games : [];
  const visible = loaded.filter((game) => filter === 'all' || outcome(game) === filter);
  const totals = { win: 0, draw: 0, loss: 0, cancelled: 0 };
  for (const game of loaded) totals[outcome(game)]++;

  return (
    <section className="wch-history" aria-labelledby="wch-title">
      <header className="wch-header wc-panel">
        <div>
          <h1 id="wch-title">{t('matchHistory')}</h1>
          <p>{t('historyCaption')}</p>
        </div>
        <img className="wch-header-piece" src={pieceSrc('wn')} alt="" width={80} height={80} />
      </header>
      {games === null ? (
        <RowsSkeleton label={t('loading')} />
      ) : games === 'error' ? (
        <div className="wc-panel wch-state">
          <p role="alert">{t('couldNotLoadGameHistory')}</p>
          <button type="button" className="wc-btn" onClick={() => setAttempt((count) => count + 1)}>{t('tryAgain')}</button>
        </div>
      ) : games.length === 0 ? (
        <div className="wc-panel wch-state">
          <p>{t('youHaveNotPlayedAny')}</p>
          <button type="button" className="wc-btn primary" onClick={onBack}>{t('goToRankedLobby')}</button>
        </div>
      ) : (
        <>
          <dl className="wch-totals" aria-label={t('recentGameStats')}>
            <div><dt>{t('gameCount')}</dt><dd>{games.length}</dd></div>
            <div data-result="win"><dt>{t('gameWon')}</dt><dd>{totals.win}</dd></div>
            <div data-result="draw"><dt>{t('draw')}</dt><dd>{totals.draw}</dd></div>
            <div data-result="loss"><dt>Thua</dt><dd>{totals.loss}</dd></div>
          </dl>
          <div className="wch-toolbar">
            <h2>{t('recentGames')}</h2>
            <div className="wch-filters" role="group" aria-label={t('resultFilter')}>
              {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
                <button key={key} type="button" aria-pressed={key === filter} onClick={() => setFilter(key)}>{t(FILTERS[key])}</button>
              ))}
            </div>
          </div>
          {visible.length === 0 ? (
            <p className="wc-panel wch-state" role="status">{t('noMatchingGames')}</p>
          ) : (
            <ul className="wch-list">
              {visible.map((game) => (
                <li key={game.id}>
                  <GameCard game={game} onOpen={() => {
                    lastOpened.current = game.id;
                    setOpen(game);
                  }} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
