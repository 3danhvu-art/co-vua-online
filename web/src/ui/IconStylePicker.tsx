import { KIND_ORDER, KINDS } from '../analysis/judge';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import GameIcon, { type GameIconName, type IconStyle } from './GameIcon';

const STYLES = ['default', 'pixel'] as const;
const SAMPLES = ['brilliant', 'book', 'winner', 'correct'] as const;
type Entry = readonly [GameIconName, MessageKey, ('white' | 'black')?];

const GROUPS: readonly { heading: MessageKey; icons: readonly Entry[] }[] = [
  { heading: 'moveEvaluation', icons: KIND_ORDER.map((kind) => [kind, KINDS[kind].label]) },
  { heading: 'iconGameResult', icons: [
    ['winner', 'iconWinner'],
    ['mate-white', 'checkmate', 'white'],
    ['mate-black', 'checkmate', 'black'],
    ['mate-red', 'iconReviewMate'],
    ['draw-white', 'draw', 'white'],
    ['draw-black', 'draw', 'black'],
    ['resign-white', 'resign', 'white'],
    ['resign-black', 'resign', 'black'],
    ['time-white', 'iconTimeWin', 'white'],
    ['time-black', 'iconTimeWin', 'black'],
  ] },
  { heading: 'iconReviewAndPuzzles', icons: [
    ['retry', 'tryAgain'],
    ['next', 'nextMove'],
    ['end', 'finalPosition'],
    ['correct', 'iconPuzzleCorrect'],
  ] },
];

export default function IconStylePicker({ value, onChange }: {
  value: IconStyle;
  onChange: (style: IconStyle) => void;
}) {
  const { t } = useLocale();
  const labels = { default: 'Default', pixel: 'Pixel' };
  return (
    <>
      <fieldset className="wcp-icon-styles">
        <legend className="wc-hint">{t('iconStylePreference')}</legend>
        {STYLES.map((style) => (
          <label className="wcp-icon-option" key={style}>
            <span className="wcp-icon-choice">
              <input type="radio" name="icon-style" value={style} checked={value === style} onChange={() => onChange(style)} />
              <strong>{labels[style]}</strong>
            </span>
            <span className="wcp-icon-samples">
              {SAMPLES.map((name) => <GameIcon key={name} name={name} style={style} />)}
            </span>
          </label>
        ))}
      </fieldset>
      <details className="wcp-icon-catalog">
        <summary>{t('iconCompare')}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('iconMeaning')}</th>
              {STYLES.map((style) => <th key={style} scope="col">{labels[style]}</th>)}
            </tr>
          </thead>
          {GROUPS.map(({ heading, icons }) => (
            <tbody key={heading}>
              <tr><th scope="rowgroup" colSpan={3}>{t(heading)}</th></tr>
              {icons.map(([name, label, side]) => (
                <tr key={name}>
                  <th scope="row">{t(label)}{side && <small>{t(side)}</small>}</th>
                  {STYLES.map((style) => <td key={style}><GameIcon name={name} style={style} /></td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </details>
    </>
  );
}
