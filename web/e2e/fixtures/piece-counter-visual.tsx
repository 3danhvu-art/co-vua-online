// Non-shipped Vite e2e-only fixture. Real WeirdBoard UI on a deliberately
// saturated state: the engine need not allow all these combinations in one game.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { newWeirdGame, weirdFromFen, parseSquare, type WeirdPiece } from 'shared';
import { LocaleProvider } from '../../src/i18n/LocaleProvider';
import { SkinProvider } from '../../src/ui/SkinProvider';
import WeirdBoard from '../../src/weird/WeirdBoard';
import { DECKS, LOADOUTS } from '../../src/weird/cards.test-utils';

export function showCounterFixture(theme = 'light', skin = 'default', owner: 'w'|'b' = 'w') {
  localStorage.setItem('wc-skin', skin);
  localStorage.removeItem('wc-skin-parts');
  localStorage.setItem('wc-theme', theme);
  const base = weirdFromFen('4k3/p6p/8/4N3/2b2R1p/8/P2P4/4K3 w - - 0 1');
  const deck = newWeirdGame(LOADOUTS, { decks: DECKS, seed: 2, cardRules: 3 });
  const square = parseSquare('e5')!;
  const slots: Record<string, Partial<WeirdPiece>> = {
    e5: { wait: 1, stun: 2, chill: 12, weak: 2, fear: 3, boost: 4, revive: 5, burn: 4 },
    c4: { stun: 2, burn: 3 },
    f4: { boost: 2 },
    h4: { stun: 1 },
    a2: { type: 'z', wait: 1 },
    d2: { id: 'Rw0', type: 'q', masked: true, wait: 5 },
    h7: { id: 'Rb0', type: 'q', masked: true, wait: 7 },
  };
  const patches = Object.fromEntries(Object.entries(slots).map(([sq, patch]) => [parseSquare(sq)!, patch]));
  const state = {
    ...base,
    board: base.board.map((p, i) => p ? { ...p, ...patches[i] } : null),
    cards: { ...deck.cards!, reviveWatches:[3].map((turns) => ({
      type:'p' as const, color:'b' as const, victimId:'b7', killerId:base.board[square]!.id, square, turns,
    })) },
  };
  const mount = document.createElement('main');
  mount.setAttribute('data-piece-counter-fixture', '');
  mount.style.cssText = 'position:fixed;inset:0;z-index:48;background:var(--page-decor),var(--page-art),var(--page);overflow:auto;padding:12px';
  document.body.append(mount);
  const root = createRoot(mount);
  root.render(<LocaleProvider><SkinProvider>
    <div className="wc wcw">
      <strong>Ca kiểm thử · các hiệu ứng đang có</strong>
      <p style={{ fontSize: 12, margin: '5px 0 12px' }}>Thế dồn chỉ báo UI, không phải lượt chơi thật.</p>
      <div className="wcw-board" style={{ gap: 0 }}>
        <WeirdBoard state={state} orientation={owner === 'w' ? 'white' : 'black'} ownSide={owner} enabled={false} onMove={() => {}} />
      </div>
    </div>
  </SkinProvider></LocaleProvider>);
}
