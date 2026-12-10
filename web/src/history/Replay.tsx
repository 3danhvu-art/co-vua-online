import { useEffect, useRef } from 'react';
import Review from '../analysis/Review';
import type { Engine } from '../bot/engine';
import { resultText } from '../online/state';
import { SIDE_NAME } from '../ui/game-data';
import { type PastGame, signed } from './games';

export default function Replay({ game, onBack, createEngine }: { game: PastGame; onBack: () => void; createEngine?: () => Engine }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <>
      <div className="wch-replay-info">
        <h2 ref={heading} tabIndex={-1}>Đấu với {game.opponent}</h2>
        <p>{resultText(game.result, game.you)} · Cầm {SIDE_NAME[game.you].toLowerCase()} · {signed(game.delta)} Elo</p>
      </div>
      <Review moves={game.moves} orientation={game.you === 'w' ? 'white' : 'black'} createEngine={createEngine} onBack={onBack} backLabel="← Danh sách ván" />
    </>
  );
}
