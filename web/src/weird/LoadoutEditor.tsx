import { copyFor } from '../i18n/extended/copy';
import { type PointerEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ABILITY_CODES, ABILITY_INFO, type AbilityCode, type Color, EXCLUSIVE, GAMBLER_EXCLUSIVE, KING_CATEGORIES, LEGACY_ABILITY_CODES, type Loadout, loadoutErrors, NOT_ON_KING, PRESETS, presetFor, SCOUT_EXCLUSIVE, SHIELD_TEXT_V4 } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { CATEGORY_NAME, type PieceCode, pieceSrc, SIDE_NAME } from '../ui/game-data';
import AbilityDemo from '../ui/AbilityDemo';
import { pieceName } from './events';

type SkillPointer = {
  id: number;
  code: AbilityCode;
  x: number;
  y: number;
  dragging: boolean;
};

const BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'] as const;
const FILES = 'abcdefgh';
const PRESET_NAMES: Record<string, MessageKey> = { balanced: 'balanced', attack: 'attack', defense: 'defense' };

function AbilityIcon({ code, small = false }: { code: AbilityCode; small?: boolean }) {
  const size = small ? 12 : 24;
  return <img className="wcw-ability-icon" src={`${import.meta.env.BASE_URL}art/icons/${small ? 'small/' : ''}${code}.png`} width={size} height={size} alt="" draggable={false} />;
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

/** Danh sách kỹ năng chọn được theo luật: ván cũ 11, luật mới (ruleset 4) 17. */
export const abilityCodesFor = (ruleset?: 4): readonly AbilityCode[] => (ruleset === 4 ? ABILITY_CODES : LEGACY_ABILITY_CODES);

/** Mô tả kỹ năng theo luật của ván (Khiên đổi nghĩa ở ruleset 4). */
export const abilityText = (code: AbilityCode, ruleset?: 4): string => (ruleset === 4 && code === 'shield' ? SHIELD_TEXT_V4 : ABILITY_INFO[code].text);

const V4_EXCLUSIVE = [...EXCLUSIVE, ...SCOUT_EXCLUSIVE, ...GAMBLER_EXCLUSIVE];

/** Ability của một bộ kèm tên, xếp theo danh sách của luật nên không lộ ability nằm ở quân nào. */
export function abilityEntries(loadout: Loadout, ruleset?: 4): { code: AbilityCode; name: string }[] {
  const used = new Set(Object.values(loadout).flat());
  return abilityCodesFor(ruleset).filter((c) => used.has(c)).map((code) => ({ code, name: ABILITY_INFO[code].name }));
}

/** Tên ability của một bộ (thứ tự như abilityEntries). */
export const abilityNames = (loadout: Loadout, ruleset?: 4): string[] => abilityEntries(loadout, ruleset).map((e) => e.name);

type Props = {
  side: Color;
  value: Loadout;
  onChange: (loadout: Loadout) => void;
  /** Tên ability của đối thủ (không kèm vị trí); bỏ trống khi chưa có. */
  opponentNames?: string[];
  /** Luật của ván: 4 = luật mới (17 kỹ năng, cặp loại trừ, Vua không lắp Trinh Thám/Con Bạc/Dịch Chuyển). Mặc định ván cũ. */
  ruleset?: 4;
};

/** Màn tự lắp 8 ability cho một bên. */
export default function LoadoutEditor({ side, value, onChange, opponentNames, ruleset }: Props) {
  const { t, locale } = useLocale();
  const [preview, setPreview] = useState<AbilityCode>('shield');
  const [armed, setArmed] = useState<AbilityCode | null>(null);
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{ code: AbilityCode; x: number; y: number } | null>(null);
  const pointer = useRef<SkillPointer | null>(null);
  const justDragged = useRef(false);
  const errors = loadoutErrors(side, value, ruleset);
  const codes = abilityCodesFor(ruleset);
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
      || (ruleset === 4 && ((king && NOT_ON_KING.includes(code))
        || V4_EXCLUSIVE.some(([a, b]) => (a === code && codesAt(square).includes(b)) || (b === code && codesAt(square).includes(a)))))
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

  function startDrag(event: PointerEvent<HTMLButtonElement>, code: AbilityCode) {
    if (event.button !== 0 || !event.isPrimary) return;
    justDragged.current = false;
    // Touch can scroll the skill list from the label, and drag from the icon.
    if (event.pointerType !== 'mouse' && !(event.target as Element).closest('.wcw-skill-grip')) return;
    pointer.current = { id: event.pointerId, code, x: event.clientX, y: event.clientY, dragging: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    if (!active.dragging) {
      if (Math.hypot(event.clientX - active.x, event.clientY - active.y) < 8) return;
      active.dragging = true;
      justDragged.current = true;
      setPreview(active.code);
      setArmed(active.code);
      setNotice('');
    }
    setGhost({ code: active.code, x: event.clientX, y: event.clientY });
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    pointer.current = null;
    if (!active.dragging) return;
    setGhost(null);
    setArmed(null);
    if (event.type !== 'pointerup') return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-loadout-square]');
    if (target?.dataset.loadoutSquare && event.currentTarget.closest('.wcw-editor')?.contains(target)) {
      equip(target.dataset.loadoutSquare, active.code);
    }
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
                aria-label={`${name}${codes.length ? `: ${codes.map((c) => copyFor(t, ABILITY_INFO[c].name)).join(', ')}` : ''}`}
                aria-pressed={selected === square}
                className="wcw-editor-piece"
                data-valid={armed ? !blocked(square, armed) : undefined}
                data-loadout-square={square}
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
            <strong>{copyFor(t, ABILITY_INFO[preview].name)}</strong> · {copyFor(t, CATEGORY_NAME[ABILITY_INFO[preview].category])}
            <p>{locale === 'vi' ? abilityText(preview, ruleset) : t(ruleset === 4 && preview === 'shield' ? 'abilityHint.shieldV4' : `abilityHint.${preview}`)}</p>
          </div>
        </div>
      </section>
      <section className="wc-panel wcw-library">
        <h3>{selected ? t('weirdPlay.abilitiesOf', pieceName(selected, t)) : t('abilitySymbols')}</h3>
        <p aria-live="polite">{notice || (armed ? t('kit.target', copyFor(t, ABILITY_INFO[armed].name)) : t('kit.help'))}</p>
        <div className="wcw-skills">
          {codes.map((code) => {
            const current = owner(code);
            const name = copyFor(t, ABILITY_INFO[code].name);
            return (
              <div className="wcw-skill" key={code} data-preview={preview === code}>
                <button type="button" className="wcw-skill-picker" aria-pressed={armed === code}
                  onPointerDown={(event) => startDrag(event, code)}
                  onPointerMove={moveDrag}
                  onPointerUp={finishDrag}
                  onPointerCancel={finishDrag}
                  onLostPointerCapture={finishDrag}
                  onClick={(event) => {
                    if (event.detail !== 0 && justDragged.current) return;
                    setNotice('');
                    setPreview(code);
                    setArmed(armed === code ? null : code);
                  }}>
                  <span className="wcw-skill-grip" onContextMenu={(event) => event.preventDefault()}>
                    <AbilityIcon code={code} />
                  </span>{name}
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
      {ghost && createPortal(
        <div className="wcw-skill-ghost" aria-hidden style={{ left: ghost.x, top: ghost.y }}>
          <AbilityIcon code={ghost.code} />
        </div>, document.body,
      )}
      {opponentNames && (
        <section aria-label={t('loadoutEditor.opponentCarries')}>
          <h4>{t('loadoutEditor.opponentCarries')}</h4>
          <ul>{opponentNames.map((n) => <li key={n}>{n}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
