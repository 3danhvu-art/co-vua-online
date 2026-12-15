// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { HORRORFIC, SKINS as SKIN_REGISTRY, type SkinDef } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import ShopPage from './ShopPage';
import { WalletProvider } from './WalletContext';
import { SkinProvider } from '../ui/SkinProvider';

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.skin;
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
});

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: false },
};

const SKINS = [
  { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
  { id: 'sakura-blossom', base_theme: 'light', price_wp: 3000, source: 'shop', rarity: 'common', active: true, sort: 10 },
];

function open(tables: Record<string, Record<string, unknown>[]>, rpc?: Parameters<typeof fakeSupabase>[1], skins = registry) {
  const fake = fakeSupabase({ profiles: [{ id: 'u1', equipped_skin: 'default' }], ...tables }, rpc);
  const view = render(
    <MemoryRouter>
      <SkinProvider registry={skins}>
        <WalletProvider client={fake.client} userId="u1">
          <ShopPage registry={skins} />
        </WalletProvider>
      </SkinProvider>
    </MemoryRouter>,
  );
  return Object.assign(fake, { view });
}

const card = (name: string) => screen.getByRole('article', { name });

describe('ShopPage', () => {
  it('offers Horrorfic as a Legendary trial even without a catalogue row or Wpoint', async () => {
    const fake = open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 0 }] }, undefined, SKIN_REGISTRY);
    const horrorfic = await screen.findByRole('article', { name: 'Horrorfic Chess' });
    expect(within(horrorfic).getByText('Huyền thoại')).toBeTruthy();
    expect(horrorfic.querySelector('img')?.getAttribute('src')).toContain(`${HORRORFIC}/preview.png`);
    fireEvent.click(within(horrorfic).getByRole('link', { name: 'Chơi thử' }));
    expect(document.documentElement.dataset.skin).toBe(HORRORFIC);
    await screen.findByRole('article', { name: 'Anh đào' });
    expect(document.documentElement.dataset.skin).toBe(HORRORFIC);
    expect(localStorage.getItem('wc-skin')).not.toBe(HORRORFIC);
    expect(fake.calls.rpc).toEqual([]);
  });

  it('buys a skin after confirming, then offers to equip it', async () => {
    const fake = open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 5000 }] }, (name) =>
      name === 'buy_skin' ? { data: 2000 } : { data: null });

    fireEvent.click(await within(await screen.findByRole('article', { name: 'Anh đào' })).findByRole('button', { name: 'Mua · 3.000 Wpoint' }));
    const dialog = screen.getByRole('dialog', { name: 'Mua Anh đào?' });
    expect((dialog).textContent).toContain('Giá 3.000 Wpoint. Số dư sau khi mua: 2.000 Wpoint.');
    expect(fake.calls.rpc).toEqual([]);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Mua' }));
    expect((await screen.findByRole('status')).textContent).toContain('Đã mua Anh đào.');
    expect(fake.calls.rpc).toEqual([['buy_skin', { p_skin_id: 'sakura-blossom' }]]);
    expect((within(card('Anh đào')).getByRole('button', { name: 'Trang bị' })).hasAttribute('disabled')).toBe(false);
    expect(screen.getByText('2.000', { selector: '.wcs-balance b' })).toBeTruthy();
  });

  it('cannot buy without enough Wpoint', async () => {
    open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 2999 }] });
    expect((await within(await screen.findByRole('article', { name: 'Anh đào' })).findByRole('button', { name: 'Không đủ Wpoint · 3.000' })).hasAttribute('disabled')).toBe(true);
  });

  it('shows why a purchase failed', async () => {
    open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 5000 }] }, () => ({ error: { code: 'P0001', message: 'x' } }));
    fireEvent.click(await within(await screen.findByRole('article', { name: 'Anh đào' })).findByRole('button', { name: 'Mua · 3.000 Wpoint' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Mua Anh đào?' })).getByRole('button', { name: 'Mua' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Không đủ Wpoint để mua skin này.');
  });

  it('equips an owned skin', async () => {
    const fake = open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 0 }], user_skins: [{ user_id: 'u1', skin_id: 'sakura-blossom' }] });
    fireEvent.click(await within(await screen.findByRole('article', { name: 'Anh đào' })).findByRole('button', { name: 'Trang bị' }));
    await waitFor(() => expect(within(card('Anh đào')).getByText('Đang dùng')).toBeTruthy());
    expect(fake.calls.rpc).toEqual([['equip_skin', { p_skin_id: 'sakura-blossom' }]]);
    expect(within(card('Mặc định')).getByRole('button', { name: 'Trang bị' })).toBeTruthy();
  });

  it('lists the Wpoint history', async () => {
    open({
      skins: SKINS,
      wallets: [{ user_id: 'u1', balance: 15 }],
      wpoint_ledger: [
        { id: 1, user_id: 'u1', delta: 65, balance_after: 65, reason: 'game_result', ref: 'g1', created_at: '2026-12-11T01:00:00Z' },
        { id: 2, user_id: 'u1', delta: -50, balance_after: 15, reason: 'purchase', ref: 'sakura-blossom', created_at: '2026-12-11T02:00:00Z' },
      ],
    });
    const rows = within(await screen.findByRole('list', { name: 'Lịch sử Wpoint' })).getAllByRole('listitem');
    expect((rows[0]).textContent).toContain('Mua skin Anh đào');
    expect((rows[0]).textContent).toContain('−50');
    expect((rows[0]).textContent).toContain('Còn 15');
    expect((rows[1]).textContent).toContain('Kết quả ván rank');
    expect((rows[1]).textContent).toContain('+65');
  });

  it('says new skins are coming when only the default skin is on the shelf', async () => {
    open({ skins: SKINS.slice(0, 1), wallets: [{ user_id: 'u1', balance: 0 }] });
    expect(await screen.findByText('Skin mới đang được vẽ. Khi xong, skin sẽ lên kệ ở đây.')).toBeTruthy();
    expect(screen.getByText('Chưa có dòng nào. Chơi ván rank để nhận Wpoint.')).toBeTruthy();
  });

  it('dresses each card in its own skin and plays a board intro for it without changing the page skin', async () => {
    open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 5000 }] });
    const sakura = await screen.findByRole('article', { name: 'Anh đào' });
    expect(sakura.dataset.skin).toBe('sakura-blossom');
    expect(sakura.dataset.theme).toBe('light');
    expect(sakura.textContent).toContain('Ô giấy washi');

    fireEvent.click(within(sakura).getByRole('button', { name: 'Xem đoạn giới thiệu bàn cờ Anh đào' }));
    const show = screen.getByRole('dialog', { name: 'Anh đào' });
    expect(show.dataset.skin).toBe('sakura-blossom');
    expect(show.dataset.theme).toBe('light');
    expect(show.dataset.step).toBe('0');
    expect(document.documentElement.dataset.skin).toBe('default');
    expect(within(show).queryByRole('button', { name: 'Mua · 3.000 Wpoint' })).toBeNull();

    fireEvent.click(within(show).getByRole('button', { name: 'Bỏ qua' }));
    expect(show.dataset.done).toBe('true');
    expect(within(show).queryByRole('button', { name: 'Bỏ qua' })).toBeNull();
    expect(within(show).getByRole('button', { name: 'Xem lại' })).toBeTruthy();
    fireEvent.click(within(show).getByRole('button', { name: 'Mua · 3.000 Wpoint' }));
    expect(screen.queryByRole('dialog', { name: 'Anh đào' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Mua Anh đào?' })).toBeTruthy();
    expect(document.documentElement.dataset.skin).toBe('default');
    expect(localStorage.getItem('wc-skin')).not.toBe('sakura-blossom');
  });

  it('opens the intro on its final card, with no motion, when motion is reduced', async () => {
    document.documentElement.dataset.motion = 'reduce';
    open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 5000 }] });
    fireEvent.click(within(await screen.findByRole('article', { name: 'Anh đào' })).getByRole('button', { name: 'Xem đoạn giới thiệu bàn cờ Anh đào' }));
    const show = screen.getByRole('dialog', { name: 'Anh đào' });
    expect(show.dataset.still).toBe('true');
    expect(show.dataset.done).toBe('true');
    expect(within(show).queryByRole('button', { name: 'Bỏ qua' })).toBeNull();
    expect(within(show).queryByRole('button', { name: 'Xem lại' })).toBeNull();
    fireEvent.click(within(show).getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog', { name: 'Anh đào' })).toBeNull();
  });

  it('filters skins by ownership and shows featured spotlight when multiple skins exist', async () => {
    open({ skins: SKINS, wallets: [{ user_id: 'u1', balance: 5000 }] }, undefined, SKIN_REGISTRY);
    await screen.findByRole('article', { name: 'Horrorfic Chess' });
    expect(screen.getByRole('region', { name: /Nổi bật/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Đã sở hữu/ }));
    expect(screen.getByRole('article', { name: 'Mặc định' })).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Anh đào' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Chưa sở hữu/ }));
    expect(screen.getByRole('article', { name: 'Anh đào' })).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Mặc định' })).toBeNull();
  });
});
