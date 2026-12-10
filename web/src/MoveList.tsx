import { useLocale } from './i18n/LocaleProvider';
import { useEffect, useRef } from 'react';

export default function MoveList({ moves }: { moves: readonly string[] }) {
  const { t } = useLocale();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [moves.length]);

  if (!moves.length) return <p className="wcc-empty">{t('noMovesYet')}</p>;

  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <ol ref={list} className="moves" aria-label={t('moveList')}>
      {turns.map(([white, black], i) => (
        <li key={i}>
          <span aria-current={i * 2 + 1 === moves.length ? 'step' : undefined}>{white}</span>
          <span aria-current={i * 2 + 2 === moves.length ? 'step' : undefined}>{black}</span>
        </li>
      ))}
    </ol>
  );
}
