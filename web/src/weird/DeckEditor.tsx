/** Màn chọn bộ bài 20 lá (spec thẻ bài mục 2.1, 6): lưới 12 lá, +/− mỗi lá, bộ mẫu; bộ đã chọn nhớ trên máy. */
import { CARD_CODES, type CardCode, type Color, DECK_PRESETS, DECK_SIZE, type Deck, deckErrors, MAX_COPIES } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { CARD, cardIcon } from '../ui/game-data';
import { archiveBeforeReplacing, LegacyStorageNotice, readStored } from './legacyStorage';

export const DECK_KEY = 'weird.deck.v1';
const PRESET_NAMES: Record<string, MessageKey> = { balanced: 'deck.preset.balanced', trick: 'deck.preset.trick' };

/** Khoá lưu: hai người một máy lưu riêng từng bên (weird.deck.v1.w / .b), đấu máy dùng khoá chung. */
const keyOf = (side?: Color) => (side ? `${DECK_KEY}.${side}` : DECK_KEY);

function parseDeck(raw: string | null): Deck | null {
  try {
    const data: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(data) && deckErrors(data as Deck).length === 0 ? data as Deck : null;
  } catch {
    return null;
  }
}

/** Bộ đã lưu nếu hợp lệ, không thì bộ mẫu đầu tiên. Việc đọc không ghi/xoá bộ cũ. */
export function loadDeck(side?: Color): Deck {
  return parseDeck(readStored(keyOf(side))) ?? DECK_PRESETS[0].deck;
}

export function saveDeck(deck: Deck, side?: Color): boolean {
  if (deckErrors(deck).length > 0) return false;
  try {
    const key = keyOf(side);
    const previous = localStorage.getItem(key);
    if (previous !== null && parseDeck(previous) === null) archiveBeforeReplacing(key, previous);
    localStorage.setItem(key, JSON.stringify(deck));
    return true;
  } catch {
    // Nếu không thể sao lưu thì không ghi đè bộ cũ.
    return false;
  }
}

export function LegacyDeckNotice({ side }: { side?: Color }) {
  const storageKey = keyOf(side);
  const current = readStored(storageKey);
  return <LegacyStorageNotice storageKey={storageKey} kind="deck" blocked={parseDeck(current) === null ? current : null} />;
}

/** Danh sách lá của một bộ kèm số bản (công khai cho đối thủ lúc chuẩn bị, spec 2.1). */
export function DeckList({ deck }: { deck: Deck }) {
  const { t } = useLocale();
  return (
    <section className="wc-panel wcw-deck-list" aria-label={t('deck.opponent')}>
      <h4>{t('deck.opponent')}</h4>
      <ul>
        {CARD_CODES.filter((code) => deck.includes(code)).map((code) => (
          <li key={code}>
            <img className="px wcw-inline-card-icon" src={cardIcon(code)} alt="" width={16} height={16} />
            {t(CARD[code].name)} ×{deck.filter((c) => c === code).length}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Props = {
  deck: Deck;
  onChange(deck: Deck): void;
  onDone(): void;
  /** Chữ nút xong (mặc định "Xong"). */
  doneLabel?: string;
  /** Bên chọn (hai người một máy): lưu bộ riêng cho bên đó. */
  side?: Color;
};

export default function DeckEditor({ deck, onChange, onDone, doneLabel, side }: Props) {
  const { t } = useLocale();
  const count = (code: CardCode) => deck.filter((c) => c === code).length;
  const full = deck.length >= DECK_SIZE;
  const invalid = deckErrors(deck).length > 0;

  function add(code: CardCode) {
    onChange([...deck, code]);
  }
  function remove(code: CardCode) {
    const i = deck.lastIndexOf(code);
    onChange(deck.filter((_, j) => j !== i));
  }

  return (
    <section className="wc-panel wcw-deck" aria-label={t('spellCards')}>
      <LegacyDeckNotice side={side} />
      <div role="group" aria-label={t('deck.presets')} className="wcw-choice">
        {DECK_PRESETS.map((p) => (
          <button key={p.id} type="button" className="wc-btn" onClick={() => onChange(p.deck)}>
            {t('deck.preset', PRESET_NAMES[p.id] ? t(PRESET_NAMES[p.id]) : p.name)}
          </button>
        ))}
      </div>
      <ul className="wcw-deck-grid" aria-label={t('deck.cards')}>
        {CARD_CODES.map((code) => {
          const name = t(CARD[code].name);
          const n = count(code);
          return (
            <li key={code} className="wcw-deck-card" data-card={code} data-category={CARD[code].category}>
              <img className="px wcw-deck-icon" src={cardIcon(code)} alt="" width={24} height={24} />
              <b>{name}</b>
              <small>{t(CARD[code].text)}</small>
              <span className="wcw-deck-count">
                <button type="button" className="wc-btn" aria-label={t('deck.remove', name)} disabled={n === 0} onClick={() => remove(code)}>−</button>
                <output aria-label={t('deck.copies', name)}>{n}</output>
                <button type="button" className="wc-btn" aria-label={t('deck.add', name)} disabled={n >= MAX_COPIES || full} onClick={() => add(code)}>+</button>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="wcw-deck-foot">
        <p className="wcw-deck-status" aria-live="polite">{t('deck.chosen', deck.length, DECK_SIZE)}</p>
        <button
          type="button"
          className="wc-btn primary big"
          disabled={invalid}
          onClick={() => {
            saveDeck(deck, side);
            onDone();
          }}
        >
          {doneLabel ?? t('deck.done')}
        </button>
      </div>
    </section>
  );
}
