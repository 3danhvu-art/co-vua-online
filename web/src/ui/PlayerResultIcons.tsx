import type { Color, Result } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import GameIcon, { type GameIconName } from './GameIcon';

export default function PlayerResultIcons({ color, result }: { color: Color; result: Result | null }) {
  const { t } = useLocale();
  if (!result || result.reason === 'aborted') return null;
  const side = color === 'w' ? 'white' : 'black';
  const icons: [GameIconName, MessageKey][] = [];
  if (!result.winner) icons.push([`draw-${side}`, 'draw']);
  else if (result.winner === color) {
    icons.push(['winner', 'iconWinner']);
    if (result.reason === 'timeout') icons.push([`time-${side}`, 'iconTimeWin']);
  } else if (result.reason === 'checkmate') icons.push([`mate-${side}`, 'checkmate']);
  else if (result.reason === 'resign') icons.push([`resign-${side}`, 'resign']);

  if (!icons.length) return null;
  const label = icons.map(([, meaning]) => t(meaning)).join(' · ');
  return (
    <span className="wc-result-icons" role="img" aria-label={label} title={label}>
      {icons.map(([name]) => <GameIcon key={name} name={name} />)}
    </span>
  );
}
