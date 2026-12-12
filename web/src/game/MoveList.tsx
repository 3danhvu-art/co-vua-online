import { useLocale } from '../i18n/LocaleProvider';
import { useEffect, useRef } from 'react';
import { KINDS, type MoveKind } from '../analysis/judge';
import MoveIcon from '../analysis/MoveIcon';

export default function MoveList({ moves, kinds }: {
  moves: readonly string[];
  kinds?: readonly (MoveKind | undefined)[];
}) {
  const { t } = useLocale();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const movesList = list.current;
    if (!movesList) return;
    const panel = movesList.closest<HTMLElement>('[role="tabpanel"]');
    if (!panel) return;
    const showLatest = () => { panel.scrollTop = panel.scrollHeight; };
    showLatest();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(showLatest);
    observer.observe(movesList);
    return () => observer.disconnect();
  }, [moves.length]);

  if (!moves.length) return <p className="wcc-empty">{t('noMovesYet')}</p>;

  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <ol ref={list} className="moves" aria-label={t('moveList')}>
      {turns.map(([white, black], i) => (
        <li key={i}>
          {[white, black].map((san, offset) => {
            const index = i * 2 + offset;
            const kind = kinds?.[index];
            return (
              <span key={offset} aria-current={index + 1 === moves.length ? 'step' : undefined} title={kind ? t(KINDS[kind].label) : undefined}>
                {san}{kind && <MoveIcon kind={kind} />}
              </span>
            );
          })}
        </li>
      ))}
    </ol>
  );
}
