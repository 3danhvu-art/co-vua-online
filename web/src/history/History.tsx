import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useState } from 'react';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';
import Replay from './Replay';

type Props = { load: () => Promise<PastGame[]>; onBack: () => void };

export default function History({ load, onBack }: Props) {
  const { t, locale } = useLocale();
  const [games, setGames] = useState<PastGame[] | 'error' | null>(null);
  const [open, setOpen] = useState<PastGame | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setGames(null);
    load().then(
      (list) => current && setGames(list),
      () => current && setGames('error'),
    );
    return () => void (current = false);
  }, [load, attempt]);

  if (open) return <Replay game={open} onBack={() => setOpen(null)} />;

  return (
    <section className="history">
      <button className="link" onClick={onBack}>{t('home')}</button>
      <h2>{t('gameHistory')}</h2>
      {games === null ? (
        <p>{t('loading')}</p>
      ) : games === 'error' ? (
        <p className="notice">
          {t('couldNotLoadGameHistory')} <button onClick={() => setAttempt(attempt + 1)}>{t('tryAgain')}</button>
        </p>
      ) : games.length === 0 ? (
        <p>{t('youHaveNotPlayedAny')}</p>
      ) : (
        <ul>
          {games.map((game) => (
            <li key={game.id}>
              <button onClick={() => setOpen(game)}>
                <span>
                  <strong>{game.opponent ?? t('deletedPlayer')}</strong>
                  <small>{new Date(game.finishedAt).toLocaleString(locale)}</small>
                </span>
                <span>
                  {resultText(game.result, game.you, t)}
                  <small>{signed(game.delta)} → {game.rating}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
