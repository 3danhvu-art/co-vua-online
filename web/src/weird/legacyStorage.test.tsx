// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { DECK_PRESETS } from 'shared';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DECK_KEY, loadDeck, saveDeck } from './DeckEditor';
import { useStoredGame } from './gameView';

const key = 'co-vua:weird-chung-may';
const archiveKey = (key: string) => key + ':archive:v1';
const raw = ' {"v":3,"decks":{"w":["supply"],"b":["ghost"]}} ';
const valid = { v: 3, cardRules: 2 };
const load = (raw: string | null) => raw?.includes('"cardRules"') ? valid : null;

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('giữ nguyên dữ liệu cũ lúc mở, chỉ lưu bản sao trước lúc thay và không xoá bản sao khi tạo ván mới', () => {
  localStorage.setItem(key, raw);
  const { result } = renderHook(() => useStoredGame(key, load));
  expect(result.current[0]).toBeNull();
  expect(result.current[2]).toBe(raw);
  expect(localStorage.getItem(key)).toBe(raw);
  expect(localStorage.getItem(archiveKey(key))).toBeNull();

  act(() => result.current[1](valid));
  expect(JSON.parse(localStorage.getItem(archiveKey(key))!)).toEqual([raw]);
  expect(localStorage.getItem(key)).toBe(JSON.stringify(valid));
  act(() => result.current[1](null));
  expect(localStorage.getItem(key)).toBeNull();
  expect(JSON.parse(localStorage.getItem(archiveKey(key))!)).toEqual([raw]);
});

it('không ghi đè ván hoặc bộ bài khi bản sao không ghi được', () => {
  const deck = ' ["supply","ghost"] ';
  localStorage.setItem(key, raw);
  localStorage.setItem(DECK_KEY, deck);
  const { result } = renderHook(() => useStoredGame(key, load));
  const native = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key.endsWith(':archive:v1')) throw new DOMException('Quota', 'QuotaExceededError');
    native.call(this, key, value);
  });
  expect(loadDeck()).toEqual(DECK_PRESETS[0].deck);
  expect(saveDeck(DECK_PRESETS[1].deck)).toBe(false);
  act(() => result.current[1](valid));
  expect(localStorage.getItem(key)).toBe(raw);
  expect(localStorage.getItem(DECK_KEY)).toBe(deck);
});

it('sao lưu bộ bài cũ trước khi lưu có chủ ý và không đè lên bản sao cũ hơn', () => {
  const side = 'b' as const, source = `${DECK_KEY}.${side}`;
  localStorage.setItem(archiveKey(source), JSON.stringify([raw]));
  const deck = ' ["supply","ghost"] ';
  localStorage.setItem(source, deck);
  expect(loadDeck(side)).toEqual(DECK_PRESETS[0].deck);
  expect(localStorage.getItem(source)).toBe(deck);
  expect(saveDeck(DECK_PRESETS[1].deck, side)).toBe(true);
  expect(loadDeck(side)).toEqual(DECK_PRESETS[1].deck);
  expect(JSON.parse(localStorage.getItem(archiveKey(source))!)).toEqual([raw, deck]);
  expect(localStorage.getItem(DECK_KEY)).toBeNull();
});
