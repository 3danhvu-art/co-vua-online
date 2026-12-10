import { useLocale } from '../i18n/LocaleProvider';
import Review from '../analysis/Review';
import type { Engine } from '../bot/engine';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';

export default function Replay({ game, onBack, createEngine }: { game: PastGame; onBack: () => void; createEngine?: () => Engine }) {
  const { t } = useLocale();
  return (
    <>
      <button className="link" onClick={onBack}>{t('gameList')}</button>
      <p className="status">
        {t('against')} {game.opponent ?? t('deletedPlayer')}. {resultText(game.result, game.you, t)} ({signed(game.delta)})
      </p>
      <Review moves={game.moves} orientation={game.you === 'w' ? 'white' : 'black'} createEngine={createEngine} />
    </>
  );
}
