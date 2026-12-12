import { useState } from 'react';
import { ABILITY_CODES, ABILITY_INFO, type AbilityCode, type Color, KING_CATEGORIES, type Loadout, loadoutErrors, PRESETS, presetFor } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { type PieceCode, pieceSrc, SIDE_NAME } from '../ui/game-data';
import { pieceName } from './events';

const BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'] as const;
const FILES = 'abcdefgh';
const PRESET_NAMES: Record<string, MessageKey> = { balanced: 'balanced', attack: 'attack', defense: 'defense' };

function AbilityIcon({ code, small = false }: { code: AbilityCode; small?: boolean }) {
  const size = small ? 12 : 24;
  return <img className="wcw-ability-icon" src={`${import.meta.env.BASE_URL}art/icons/${small ? 'small/' : ''}${code}.png`} width={size} height={size} alt="" />;
}

/** 16 ô xuất phát của một bên: hàng tốt trước, hàng quân sau, như trên bàn. */
function homeSquares(side: Color): { square: string; type: string }[] {
  const front = side === 'w' ? '2' : '7';
  const back = side === 'w' ? '1' : '8';
  return [
    ...[...FILES].map((f) => ({ square: f + front, type: 'p' })),
    ...[...FILES].map((f, i) => ({ square: f + back, type: BACK[i] })),
  ];
}

/** Ability của một bộ kèm tên, xếp theo ABILITY_CODES nên không lộ ability nằm ở quân nào. */
export function abilityEntries(loadout: Loadout): { code: AbilityCode; name: string }[] {
  const used = new Set(Object.values(loadout).flat());
  return ABILITY_CODES.filter((c) => used.has(c)).map((code) => ({ code, name: ABILITY_INFO[code].name }));
}

/** Tên ability của một bộ (thứ tự như abilityEntries). */
export const abilityNames = (loadout: Loadout): string[] => abilityEntries(loadout).map((e) => e.name);

type Props = {
  side: Color;
  value: Loadout;
  onChange: (loadout: Loadout) => void;
  /** Tên ability của đối thủ (không kèm vị trí); bỏ trống khi chưa có. */
  opponentNames?: string[];
};

/** Màn tự lắp 8 ability cho một bên. */
export default function LoadoutEditor({ side, value, onChange, opponentNames }: Props) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const errors = loadoutErrors(side, value);
  const total = Object.values(value).reduce((n, codes) => n + codes.length, 0);
  const codesAt = (sq: string): readonly AbilityCode[] => value[sq] ?? [];
  const usedElsewhere = (sq: string, code: AbilityCode) => Object.entries(value).some(([s, c]) => s !== sq && c.includes(code));
  const selectedType = selected ? homeSquares(side).find((s) => s.square === selected)?.type : null;

  function toggle(sq: string, code: AbilityCode, on: boolean) {
    const next = { ...value };
    const codes = on ? [...codesAt(sq), code] : codesAt(sq).filter((c) => c !== code);
    if (codes.length) next[sq] = codes;
    else delete next[sq];
    onChange(next);
  }

  return (
    <div className="wcw-editor">
      <h3>{t('loadoutEditor.title', t(SIDE_NAME[side]))}</h3>

      <div role="group" aria-label={t('loadoutEditor.presets')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="wc-btn" onClick={() => onChange(presetFor(side, p))}>{PRESET_NAMES[p.id] ? t(PRESET_NAMES[p.id]) : p.name}</button>
        ))}
      </div>

      <div className="wcw-editor-pieces" role="group" aria-label={t('loadoutEditor.yourPieces')}>
        {homeSquares(side).map(({ square, type }) => {
          const codes = codesAt(square);
          const name = pieceName(square, t);
          return (
            <button
              key={square}
              type="button"
              aria-label={`${name}${codes.length ? `: ${codes.map((c) => ABILITY_INFO[c].name).join(', ')}` : ''}`}
              aria-pressed={selected === square}
              className="wc-btn wcw-editor-piece"
              onClick={() => setSelected(selected === square ? null : square)}
            >
              <img className="wcw-editor-piece-sprite" src={pieceSrc(`${side}${type}` as PieceCode)} alt="" width={36} height={36} />
              <span className="wcw-editor-piece-icons" aria-hidden>{codes.map((code) => <AbilityIcon key={code} code={code} small />)}</span>
            </button>
          );
        })}
      </div>

      {selected && (
        <fieldset>
          <legend>{t('weirdPlay.abilitiesOf', pieceName(selected, t))}</legend>
          {ABILITY_CODES.map((code) => {
            const checked = codesAt(selected).includes(code);
            const kingBlocked = selectedType === 'k' && !KING_CATEGORIES.includes(ABILITY_INFO[code].category);
            const disabled = !checked && (usedElsewhere(selected, code) || codesAt(selected).length >= 2 || kingBlocked);
            return (
              <label key={code} className="wcw-editor-ability" data-disabled={disabled || undefined}>
                <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => toggle(selected, code, e.target.checked)} />
                <AbilityIcon code={code} />
                <span>{ABILITY_INFO[code].name}</span>
              </label>
            );
          })}
        </fieldset>
      )}

      <p>{t('loadoutEditor.equipped', total)}</p>
      {errors.map((e) => <p key={e} className="wcw-error" role="alert"><b aria-hidden>!</b> {e}</p>)}

      {opponentNames && (
        <section aria-label={t('loadoutEditor.opponentCarries')}>
          <h4>{t('loadoutEditor.opponentCarries')}</h4>
          <ul>{opponentNames.map((n) => <li key={n}>{n}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
