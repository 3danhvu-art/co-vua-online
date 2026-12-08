import Review from '../analysis/Review';
import type { Engine } from '../bot/engine';
import { resultText } from '../online/state';
import { type PastGame, signed } from './games';

export default function Replay({ game, onBack, createEngine }: { game: PastGame; onBack: () => void; createEngine?: () => Engine }) {
  return (
    <>
      <button className="link" onClick={onBack}>← Danh sách ván</button>
      <p className="status">
        Với {game.opponent}. {resultText(game.result, game.you)} ({signed(game.delta)})
      </p>
      <Review moves={game.moves} orientation={game.you === 'w' ? 'white' : 'black'} createEngine={createEngine} />
    </>
  );
}
