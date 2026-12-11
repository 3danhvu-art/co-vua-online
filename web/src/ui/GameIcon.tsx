import { createContext, useContext } from 'react';
import { KINDS, type MoveKind } from '../analysis/judge';
import './game-icons.css';

export type IconStyle = 'pixel' | 'default';

export type GameIconName = MoveKind | 'winner' | 'mate-red'
  | `${'mate' | 'draw' | 'resign' | 'time'}-${'white' | 'black'}`
  | 'retry' | 'next' | 'end' | 'correct';

export const IconStyleContext = createContext<IconStyle>('pixel');

export default function GameIcon({ name, style, kind }: {
  name: GameIconName;
  /** Preview an explicit style, independently of the player's selection. */
  style?: IconStyle;
  kind?: MoveKind;
}) {
  const selected = useContext(IconStyleContext);
  const appearance = style ?? selected;
  const directory = appearance === 'pixel' && Object.hasOwn(KINDS, name)
    ? 'analysis'
    : `icons/${appearance}`;

  return (
    <span className="wc-game-icon" data-kind={kind} data-icon={name} data-icon-style={appearance} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}art/${directory}/${name}.png`} alt="" width={24} height={24} draggable={false} />
    </span>
  );
}
