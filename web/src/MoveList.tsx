import { useEffect, useRef } from 'react';
import { KINDS, type MoveKind } from './analysis/judge';
import MoveIcon from './analysis/MoveIcon';

export default function MoveList({ moves, kinds }: {
  moves: readonly string[];
  kinds?: readonly (MoveKind | undefined)[];
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [moves.length]);

  if (!moves.length) return <p className="wcc-empty">Chưa có nước nào.</p>;

  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <ol ref={list} className="moves" aria-label="Các nước đã đi">
      {turns.map(([white, black], i) => (
        <li key={i}>
          {[white, black].map((san, offset) => {
            const index = i * 2 + offset;
            const kind = kinds?.[index];
            return (
              <span key={offset} aria-current={index + 1 === moves.length ? 'step' : undefined} title={kind ? KINDS[kind].label : undefined}>
                {san}{kind && <MoveIcon kind={kind} />}
              </span>
            );
          })}
        </li>
      ))}
    </ol>
  );
}
