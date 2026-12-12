/** Màn chọn bộ bài 20 lá (spec thẻ bài mục 2.1, 6): lưới 12 lá, +/− mỗi lá, bộ mẫu; bộ đã chọn nhớ trên máy. */
import { CARD_CODES, type CardCode, DECK_PRESETS, DECK_SIZE, type Deck, deckErrors, MAX_COPIES } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { CARD } from '../ui/game-data';

export const DECK_KEY = 'weird.deck.v1';
const PRESET_NAMES: Record<string, MessageKey> = { balanced: 'deck.preset.balanced', trick: 'deck.preset.trick' };

/** Bộ đã lưu nếu hợp lệ, không thì bộ mẫu đầu tiên. */
export function loadDeck(): Deck {
  try {
    const data = JSON.parse(localStorage.getItem(DECK_KEY) ?? 'null') as unknown;
    if (Array.isArray(data) && deckErrors(data as Deck).length === 0) return data as Deck;
  } catch {
    // Bản lưu hỏng: dùng bộ mẫu.
  }
  return DECK_PRESETS[0].deck;
}

function saveDeck(deck: Deck) {
  try {
    localStorage.setItem(DECK_KEY, JSON.stringify(deck));
  } catch {
    // Trình duyệt chặn lưu: vẫn chơi được.
  }
}

type Props = {
  deck: Deck;
  onChange(deck: Deck): void;
  onDone(): void;
  /** Chữ nút xong (mặc định "Xong"). */
  doneLabel?: string;
};

export default function DeckEditor({ deck, onChange, onDone, doneLabel }: Props) {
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
    <div className="wcw-deck">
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
            <li key={code} className="wcw-deck-card" data-card={code}>
              <span className="wcw-deck-glyph" aria-hidden>{CARD[code].glyph}</span>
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
      <p aria-live="polite">{t('deck.chosen', deck.length, DECK_SIZE)}</p>
      <button
        type="button"
        className="wc-btn primary big"
        disabled={invalid}
        onClick={() => {
          saveDeck(deck);
          onDone();
        }}
      >
        {doneLabel ?? t('deck.done')}
      </button>
    </div>
  );
}
