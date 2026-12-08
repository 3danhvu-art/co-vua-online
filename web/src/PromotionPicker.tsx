import type { Promotion } from './game/game';

const CHOICES: [Promotion, string][] = [['q', 'Hậu'], ['r', 'Xe'], ['b', 'Tượng'], ['n', 'Mã']];

type Props = { onPick: (piece: Promotion) => void; onCancel: () => void };

export default function PromotionPicker({ onPick, onCancel }: Props) {
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-label="Chọn quân phong cấp">
        <p>Phong cấp thành:</p>
        {CHOICES.map(([piece, name]) => (
          <button key={piece} onClick={() => onPick(piece)}>{name}</button>
        ))}
        <button className="secondary" onClick={onCancel}>Huỷ</button>
      </div>
    </div>
  );
}
