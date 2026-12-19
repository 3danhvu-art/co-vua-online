import { describe, expect, it } from 'vitest';
import { createPreview, DUPLICATE_MARKS, previewReducer, type PreviewAction } from './sunMoonPreview';
import { sessionReducer, startSession } from './sunMoonPreviewSession';

const pull = (roll: number): PreviewAction => ({ type: 'draw', banner: 'moon', roll });
const seed = () => ({ ...createPreview(), stars: { sun: 0, moon: 2 } });

describe('disposable draw presentation', () => {
  it('does not replay a seeded result or reveal a rejected pull', () => {
    const history = previewReducer(seed(), pull(.7));
    const session = startSession(history);
    expect(session.reveal).toBeNull();
    expect(sessionReducer(session, pull(NaN))).toBe(session);
    expect(sessionReducer(session, { type: 'draw', banner: 'sun', roll: 0 })).toBe(session);
  });

  it('locks a committed result until dismissed, without a second debit or reroll', () => {
    const active = sessionReducer(startSession(seed()), pull(.99));
    expect(active.reveal).toBe(active.state.lastDraw);
    expect(active.reveal).toEqual({ banner: 'moon', reward: 'fullSkin', duplicate: false });
    expect(sessionReducer(active, pull(.2))).toBe(active);
    const closed = sessionReducer(active, { type: 'dismiss' });
    expect(closed.reveal).toBeNull();
    expect(closed.state).toBe(active.state);
    expect(closed.state.stars.moon).toBe(1);
    const repeat = sessionReducer(closed, pull(.99));
    expect(repeat.reveal).toEqual({ banner: 'moon', reward: 'fullSkin', duplicate: true });
    expect(repeat.state.owned).toEqual(['moon:fullSkin']);
    expect(repeat.state.marks).toEqual({ sun: 0, moon: DUPLICATE_MARKS });
    expect(repeat.state.pulls.moon).toBe(2);
  });
});
