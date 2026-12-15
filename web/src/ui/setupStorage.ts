import { type Color, type Deck, DECK_PRESETS, deckErrors, type Loadout, loadoutErrors, mirrorLoadout, PRESETS, presetFor } from 'shared';
import { DECK_KEY, loadDeck } from '../weird/DeckEditor';

export const LOADOUT_KEY = 'weird.loadout.v1';

/** Nạp bộ kỹ năng đã lưu trên máy (lưu theo phía Trắng); lỗi hoặc chưa lưu thì dùng bộ mẫu đầu. */
export function loadSavedLoadout(side: Color = 'w'): Loadout {
  try {
    const raw = JSON.parse(localStorage.getItem(LOADOUT_KEY) ?? 'null') as unknown;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const candidate = raw as Loadout;
      if (loadoutErrors('w', candidate).length === 0) {
        return side === 'w' ? candidate : mirrorLoadout(candidate);
      }
    }
  } catch {
    // Bản lưu hỏng hoặc trình duyệt chặn: dùng bộ mẫu.
  }
  return presetFor(side, PRESETS[0]);
}

/** Lưu bộ kỹ năng phía Trắng vào localStorage (chỉ lưu khi hợp lệ). */
export function saveSavedLoadout(loadout: Loadout): boolean {
  if (loadoutErrors('w', loadout).length > 0) return false;
  try {
    localStorage.setItem(LOADOUT_KEY, JSON.stringify(loadout));
    return true;
  } catch {
    return false;
  }
}

/** Nạp bộ bài 20 lá chung (dùng lại khoá weird.deck.v1 của DeckEditor). */
export function loadSavedDeck(): Deck {
  const deck = loadDeck();
  return deckErrors(deck).length === 0 ? deck : DECK_PRESETS[0].deck;
}

/** Lưu bộ bài 20 lá vào localStorage (đồng bộ với DeckEditor của WeirdBot). */
export function saveSavedDeck(deck: Deck): boolean {
  if (deckErrors(deck).length > 0) return false;
  try {
    localStorage.setItem(DECK_KEY, JSON.stringify(deck));
    return true;
  } catch {
    return false;
  }
}
