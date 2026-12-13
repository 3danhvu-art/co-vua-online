import { useState } from 'react';
import { ABILITY_CODES, ABILITY_INFO, type AbilityCode, type Color, KING_CATEGORIES, type Loadout, loadoutErrors, PRESETS, presetFor } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { CATEGORY_NAME, type PieceCode, pieceSrc, SIDE_NAME } from '../ui/game-data';
import AbilityDemo from '../ui/AbilityDemo';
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
  const files = side === 'w' ? [...FILES] : [...FILES].reverse();
  return [
    ...files.map((f) => ({ square: f + front, type: 'p' })),
    ...files.map((f) => ({ square: f + back, type: BACK[FILES.indexOf(f)] })),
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
  const { t, locale } = useLocale();
  const [preview, setPreview] = useState<AbilityCode>('shield');
  const [armed, setArmed] = useState<AbilityCode | null>(null);
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const errors = loadoutErrors(side, value);
  const total = Object.values(value).reduce((n, codes) => n + codes.length, 0);
  const codesAt = (sq: string): readonly AbilityCode[] => value[sq] ?? [];
  const squares = homeSquares(side);
  const owner = (code: AbilityCode) => Object.keys(value).find((sq) => value[sq].includes(code));
  const pawns = squares.filter(({ type, square }) => type === 'p' && codesAt(square).length).length;

  function blocked(square: string, code: AbilityCode) {
    if (codesAt(square).includes(code)) return false;
    const king = squares.find((s) => s.square === square)?.type === 'k';
    return codesAt(square).length >= (king ? 1 : 2)
      || (king && !KING_CATEGORIES.includes(ABILITY_INFO[code].category))
      || (!owner(code) && total >= 8);
  }

  function equip(square: string | null, code: AbilityCode) {
    setPreview(code);
    if (square && blocked(square, code)) {
      setNotice(t(!owner(code) && total >= 8 ? 'kit.full' : 'kit.invalid', square));
      return;
    }
    const next = { ...value };
    const old = owner(code);
    if (old) {
      next[old] = next[old].filter((c) => c !== code);
      if (!next[old].length) delete next[old];
    }
    if (square) next[square] = [...(next[square] ?? []), code];
    setSelected(square ?? old ?? null);
    setArmed(null);
    setNotice('');
    onChange(next);
  }

  return (
    <div className="wcw-editor">
      <section className="wc-panel wcw-kit">
        <h3>{t('loadoutEditor.title', t(SIDE_NAME[side]))}</h3>

        <div role="group" aria-label={t('loadoutEditor.presets')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="wc-btn" onClick={() => {
              setArmed(null);
              setNotice('');
              onChange(presetFor(side, p));
            }}>{PRESET_NAMES[p.id] ? t(PRESET_NAMES[p.id]) : p.name}</button>
          ))}
        </div>

        <div className="wcw-editor-pieces" role="group" aria-label={t('loadoutEditor.yourPieces')}>
          {squares.map(({ square, type }) => {
            const codes = codesAt(square);
            const name = pieceName(square, t);
            return (
              <button
                key={square}
                type="button"
                aria-label={`${name}${codes.length ? `: ${codes.map((c) => ABILITY_INFO[c].name).join(', ')}` : ''}`}
                aria-pressed={selected === square}
                className="wcw-editor-piece"
                data-valid={armed ? !blocked(square, armed) : undefined}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const code = e.dataTransfer.getData('application/x-weird-skill') as AbilityCode;
                  if (ABILITY_CODES.includes(code)) equip(square, code);
                }}
                onClick={() => {
                  if (armed) return equip(square, armed);
                  setSelected(selected === square ? null : square);
                  setNotice('');
                  if (codes[0]) setPreview(codes[0]);
                }}
              >
                <small>{square}</small>
                <img className="wcw-editor-piece-sprite" src={pieceSrc(`${side}${type}` as PieceCode)} alt="" width={36} height={36} />
                <span className="wcw-editor-piece-icons" aria-hidden>{codes.map((code) => <AbilityIcon key={code} code={code} small />)}</span>
              </button>
            );
          })}
        </div>

        <div className="wcw-counts">
          <b>{t('loadoutEditor.equipped', total)}</b>
          <span>{t('kit.pawns', pawns)}</span>
        </div>
        <p>{t('kit.rules')}</p>
        {errors.map((error) => <p key={error} className="wcw-error" role="alert">{error}</p>)}
        <div className="wcw-preview" aria-live="polite">
          <AbilityDemo code={preview} />
          <div>
            <strong>{ABILITY_INFO[preview].name}</strong> · {CATEGORY_NAME[ABILITY_INFO[preview].category]}
            <p>{locale === 'vi' ? ABILITY_INFO[preview].text : t(`abilityHint.${preview}`)}</p>
          </div>
        </div>
      </section>
      <section className="wc-panel wcw-library">
        <h3>{selected ? t('weirdPlay.abilitiesOf', pieceName(selected, t)) : t('abilitySymbols')}</h3>
        <p aria-live="polite">{notice || (armed ? t('kit.target', ABILITY_INFO[armed].name) : t('kit.help'))}</p>
        <div className="wcw-skills">
          {ABILITY_CODES.map((code) => {
            const current = owner(code);
            const name = ABILITY_INFO[code].name;
            return (
              <div className="wcw-skill" key={code} data-preview={preview === code}>
                <button type="button" draggable aria-pressed={armed === code}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-weird-skill', code);
                    const icon = e.currentTarget.querySelector('img');
                    if (icon) e.dataTransfer.setDragImage(icon, icon.width / 2, icon.height / 2);
                    setPreview(code);
                    setArmed(code);
                  }}
                  onDragEnd={() => setArmed(null)}
                  onClick={() => {
                    setNotice('');
                    setPreview(code);
                    setArmed(armed === code ? null : code);
                  }}>
                  <AbilityIcon code={code} />{name}
                </button>
                {current && <button className="wcw-remove" aria-label={t('kit.remove', name, current)}
                  onClick={() => equip(null, code)}>{current} ×</button>}
                {selected && <label>
                  <input type="checkbox" aria-label={name} checked={current === selected}
                    disabled={Boolean(current && current !== selected) || blocked(selected, code)}
                    onChange={(e) => equip(e.target.checked ? selected : null, code)} />
                  <span className="wc-sr">{name}</span>
                </label>}
              </div>
            );
          })}
        </div>
      </section>
      {opponentNames && (
        <section aria-label={t('loadoutEditor.opponentCarries')}>
          <h4>{t('loadoutEditor.opponentCarries')}</h4>
          <ul>{opponentNames.map((n) => <li key={n}>{n}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
