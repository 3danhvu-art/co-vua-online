import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useRef } from 'react';
import Review from '../analysis/Review';
import type { Engine } from '../bot/engine';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';

export default function Replay({ game, onBack, createEngine }: { game: PastGame; onBack: () => void; createEngine?: () => Engine }) {
  const { t } = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <>
      <div className="wch-replay-info">
        <h2 ref={heading} tabIndex={-1}>{t('againstPlayer', game.opponent ?? t('deletedPlayer'))}</h2>
        <p>{resultText(game.result, game.you, t)} · {t('playedSide', t(game.you === 'w' ? 'whiteColor' : 'blackColor'))} · {signed(game.delta)} Elo</p>
      </div>
      <Review moves={game.moves} orientation={game.you === 'w' ? 'white' : 'black'} createEngine={createEngine} onBack={onBack} backLabel={t('gameList')} />
    </>
  );
}
