// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { SkinDef } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import ShopPage from './ShopPage';
import type { ShopV2 } from './shopV2';
import { WalletProvider } from './WalletContext';
import { SkinProvider } from '../ui/SkinProvider';
import { MotionPreferenceContext } from '../app/settings';

afterEach(() => {
  cleanup();
  localStorage.clear();
  for (const key of ['skin', 'theme', 'motion', 'wallpaper']) delete document.documentElement.dataset[key];
});

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: false },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: false },
};

const HOUR = 3_600_000;
const parts = (skin: string, prices: [number, number, number, number], owned: string[] = []) =>
  (['background', 'board', 'pieces', 'frame'] as const).map((part, i) => ({ id: `${skin}:${part}`, part, price: prices[i]!, owned: owned.includes(part) }));

function shelf(overrides: Partial<ShopV2> = {}): ShopV2 {
  const now = Date.now();
  return {
    now: new Date(now).toISOString(),
    discount: 0.2,
    bundles: [
      { slot: 0, skinId: 'sakura-blossom', rarity: 'rare', endsAt: '', fullPrice: 3000, price: 2400, missing: 4, parts: parts('sakura-blossom', [900, 750, 1050, 300]) },
      { slot: 1, skinId: 'royal-crimson', rarity: 'epic', endsAt: '', fullPrice: 8000, price: 4400, missing: 2, parts: parts('royal-crimson', [2400, 2000, 2800, 800], ['background', 'board']) },
    ],
    bundlesEndAt: new Date(now + 50 * HOUR + 30_000).toISOString(),
    singles: [
      { slot: 0, id: 'sakura-blossom:board', kind: 'skin_part', skinId: 'sakura-blossom', part: 'board', value: 'board', rarity: 'rare', price: 750, placeholder: false, owned: false },
      { slot: 1, id: 'avatar:pet-king', kind: 'avatar', skinId: null, part: null, value: 'pet-king', rarity: 'common', price: 800, placeholder: false, owned: false },
      { slot: 2, id: 'frame:sakura', kind: 'avatar_frame', skinId: null, part: null, value: 'sakura', rarity: 'rare', price: 1000, placeholder: true, owned: false },
      { slot: 3, id: 'wallpaper:dusk-grid', kind: 'wallpaper', skinId: null, part: null, value: 'dusk-grid', rarity: 'common', price: 900, placeholder: true, owned: true },
      { slot: 4, id: 'royal-crimson:pieces', kind: 'skin_part', skinId: 'royal-crimson', part: 'pieces', value: 'pieces', rarity: 'epic', price: 2800, placeholder: false, owned: false },
      { slot: 5, id: 'sakura-blossom:frame', kind: 'skin_part', skinId: 'sakura-blossom', part: 'frame', value: 'frame', rarity: 'rare', price: 300, placeholder: false, owned: false },
    ],
    singlesEndAt: new Date(now + 5 * HOUR + 7 * 60_000 + 30_000).toISOString(),
    chests: [],
    ...overrides,
  };
}

type Rpc = NonNullable<Parameters<typeof fakeSupabase>[1]>;

function open(tables: Record<string, Record<string, unknown>[]>, rpc: Rpc = () => ({ data: null }), shop: () => ShopV2 = shelf, motion: 'full' | 'reduce' = 'full') {
  const fake = fakeSupabase(
    { profiles: [{ id: 'u1', equipped_skin: 'default', avatar: 'auto', frame: 'none', wallpaper: 'none' }], ...tables },
    (name, args) => (name === 'get_shop' ? { data: shop() } : rpc(name, args)),
  );
  const view = render(
    <MemoryRouter>
      <SkinProvider registry={registry}>
        <WalletProvider client={fake.client} userId="u1">
          <MotionPreferenceContext.Provider value={motion}>
            <ShopPage registry={registry} />
          </MotionPreferenceContext.Provider>
        </WalletProvider>
      </SkinProvider>
    </MemoryRouter>,
  );
  const writes = () => fake.calls.rpc.filter(([name]) => name !== 'get_shop');
  return Object.assign(fake, { view, writes });
}

const wallet = (balance: number) => ({ wallets: [{ user_id: 'u1', balance }] });

describe('ShopPage', () => {
  it('shows one large bundle at 20% off and six single items, each with a reset timer', async () => {
    const fake = open(wallet(5000));
    const sakura = await screen.findByRole('article', { name: 'Anh đào' });
    // Chỉ ô hình mặc màu của skin; phần chữ giữ màu của trang.
    const stage = sakura.querySelector<HTMLElement>('.wcsv-bundle-stage')!;
    expect(stage.dataset.skin).toBe('sakura-blossom');
    expect(stage.dataset.theme).toBe('light');
    expect(sakura.dataset.skin).toBeUndefined();
    expect(within(sakura).getByText('−20%')).toBeTruthy();
    expect(within(sakura).getByText('Chỉ bán cả bộ')).toBeTruthy();
    expect(within(sakura).getByText('3.000', { selector: 'del' })).toBeTruthy();
    expect(within(within(sakura).getByRole('list', { name: 'Các phần trong bộ' })).getAllByRole('listitem').map((li) => li.textContent))
      .toEqual(['Nền web', 'Bàn cờ', 'Bộ quân', 'Khung bàn cờ']);
    // Nền web hiện ảnh nhỏ của trang skin (giao diện cố định Ngày của Anh đào), không còn chỉ là ô màu.
    const bgArt = within(sakura).getByText('Nền web').closest('li')!.querySelector('.wcsv-art-bg img');
    expect(bgArt?.getAttribute('src')).toMatch(/art\/skins\/sakura-blossom\/shop-bg-light\.webp$/);
    // Bàn cờ hiện ảnh nhỏ phóng to mặt bàn của skin, không còn là ô màu 4x4.
    const boardArt = within(sakura).getByText('Bàn cờ').closest('li')!.querySelector('.wcsv-art-board img');
    expect(boardArt?.getAttribute('src')).toMatch(/art\/skins\/sakura-blossom\/shop-board\.webp$/);
    // Không có nút mua lẻ từng phần trong bộ.
    expect(within(sakura).getAllByRole('button').map((b) => b.textContent)).toEqual(['Mua cả bộ · 2.400 Wpoint', 'Xem thử']);

    const singles = within(screen.getByRole('region', { name: 'Món lẻ hôm nay' }));
    expect(singles.getAllByRole('article').map((a) => a.getAttribute('aria-label'))).toEqual([
      'Bàn cờ Anh đào', 'Avatar Pet Board', 'Khung avatar Anh đào', 'Lưới hoàng hôn', 'Bộ quân Hoàng gia đỏ', 'Khung bàn cờ Anh đào',
    ]);
    expect(within(singles.getByRole('article', { name: 'Khung avatar Anh đào' })).queryByText('Hình tạm')).toBeNull();
    expect(within(singles.getByRole('article', { name: 'Lưới hoàng hôn' })).getByText('Hình tạm')).toBeTruthy();
    expect(within(singles.getByRole('article', { name: 'Lưới hoàng hôn' })).getByText('Đã có')).toBeTruthy();
    expect(screen.getByText('Đổi sau 2 ngày 2 giờ')).toBeTruthy();
    expect(screen.getByText('Đổi sau 5 giờ 7 phút')).toBeTruthy();
    expect(fake.writes()).toEqual([]);
  });

  const legendary = [
    ['horrorfic', 'horrorfic-chess', 'Horrorfic Chess'],
    ['sunmoon', 'sun-moon-goddess', 'Nhật Nguyệt Thần Điện'],
    ['minimal', 'minimalist', 'Tối Giản (Minimalist)'],
  ] as const;
  const legendaryShelf = () => shelf({ singles: legendary.flatMap(([id, skinId], index) => [
    { slot: index * 2, id: `avatar:${id}-king`, kind: 'avatar', skinId, part: null, value: `${id}-king`, rarity: 'legendary', price: 3500, placeholder: false, owned: false },
    { slot: index * 2 + 1, id: `frame:${id}`, kind: 'avatar_frame', skinId, part: null, value: id, rarity: 'legendary', price: 3000, placeholder: true, owned: false },
  ]) });

  it.each(['full', 'reduce'] as const)('uses the correct portrait and frame for Legendary in %s mode by default', async (motion) => {
    const fake = open(wallet(5000), undefined, legendaryShelf, motion);
    for (const [id, , label] of legendary) {
      const avatar = await screen.findByRole('article', { name: `Avatar ${label}` });
      const frame = screen.getByRole('article', { name: `Khung avatar ${label}` });
      const base = `/art/shop/profile/${id}`;
      const portrait = `${base}/avatar${motion === 'full' ? '-motion' : ''}.webp`;
      expect(avatar.querySelector('img.wc-avatar')?.getAttribute('src')).toBe(portrait);
      expect(frame.querySelector('img.wc-avatar')?.getAttribute('src')).toBe(portrait);
      expect(frame.querySelector('img.wc-avatar-art-frame')?.getAttribute('src')).toBe(`${base}/${motion === 'full' ? 'frame-motion.webp' : 'frame.png'}`);
      expect(within(frame).queryByText('Hình tạm')).toBeNull();
    }
    expect(fake.writes()).toEqual([]);
  });

  it('keeps other sets still and recovers from failed animation or artwork requests', async () => {
    open(wallet(5000));
    const still = await screen.findByRole('article', { name: 'Khung avatar Anh đào' });
    expect(still.querySelector('.wc-avatar-art-frame')?.getAttribute('src')).toBe('/art/shop/profile/sakura/frame.png');
    fireEvent.error(still.querySelector('.wc-avatar-art-frame')!);
    expect(still.querySelector('.wc-frame')?.hasAttribute('data-art-frame')).toBe(false);
    expect(still.querySelector('.wc-frame')?.hasAttribute('data-shop-frame')).toBe(true);
    const pet = screen.getByRole('article', { name: 'Avatar Pet Board' });
    expect(pet.querySelector('img.wc-avatar')?.getAttribute('src')).toBe('/art/shop/profile/pet/avatar.webp');
    fireEvent.error(pet.querySelector('img.wc-avatar')!);
    expect(pet.querySelector('img.wc-avatar')?.getAttribute('src')).toBe('/art/skins/pet-board/pieces/wk.png');
    cleanup();

    open(wallet(5000), undefined, legendaryShelf);
    const card = await screen.findByRole('article', { name: 'Khung avatar Horrorfic Chess' });
    fireEvent.error(card.querySelector('img.wc-avatar')!);
    fireEvent.error(card.querySelector('img.wc-avatar-art-frame')!);
    expect(card.querySelector('img.wc-avatar')?.getAttribute('src')).toBe('/art/shop/profile/horrorfic/avatar.webp');
    expect(card.querySelector('img.wc-avatar-art-frame')?.getAttribute('src')).toBe('/art/shop/profile/horrorfic/frame.png');
  });

  it('slides to the next bundle', async () => {
    open(wallet(5000));
    await screen.findByRole('article', { name: 'Anh đào' });
    expect(screen.getByText('1/2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bộ sau' }));
    expect(screen.getByText('2/2')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Bộ sau' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Bộ trước' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('buys one single item after confirming', async () => {
    const fake = open(wallet(5000), (name) => (name === 'buy_shop_item' ? { data: 4250 } : { data: null }));
    const board = await screen.findByRole('article', { name: 'Bàn cờ Anh đào' });
    await waitFor(() => expect(within(board).getByRole('button', { name: 'Mua · 750 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(board).getByRole('button', { name: 'Mua · 750 Wpoint' }));
    const dialog = screen.getByRole('dialog', { name: 'Mua Bàn cờ Anh đào?' });
    expect(dialog.textContent).toContain('Giá 750 Wpoint. Số dư sau khi mua: 4.250 Wpoint.');
    expect(fake.writes()).toEqual([]);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Mua' }));
    expect((await screen.findByRole('status')).textContent).toContain('Đã mua Bàn cờ Anh đào.');
    expect(fake.writes()).toEqual([['buy_shop_item', { p_item_id: 'sakura-blossom:board' }]]);
    expect(screen.getByText('4.250', { selector: '.wcsv-balance b' })).toBeTruthy();
    // Tải lại kệ sau khi mua.
    await waitFor(() => expect(fake.calls.rpc.filter(([name]) => name === 'get_shop').length).toBe(2));
  });

  it('buys a whole bundle and says which parts are already owned', async () => {
    const fake = open(wallet(9000), (name) => (name === 'buy_bundle' ? { data: 4600 } : { data: null }));
    await screen.findByRole('article', { name: 'Anh đào' });
    const crimson = screen.getByRole('article', { name: 'Hoàng gia đỏ' });
    expect(within(crimson).getAllByText('Đã có')).toHaveLength(2);
    await waitFor(() => expect(within(crimson).getByRole('button', { name: 'Mua cả bộ · 4.400 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(crimson).getByRole('button', { name: 'Mua cả bộ · 4.400 Wpoint' }));
    const dialog = screen.getByRole('dialog', { name: 'Mua Bộ Hoàng gia đỏ?' });
    expect(dialog.textContent).toContain('Bạn đã có 2 phần của bộ này, chỉ trả tiền phần còn thiếu.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mua' }));
    expect((await screen.findByRole('status')).textContent).toContain('Đã mua Bộ Hoàng gia đỏ.');
    expect(fake.writes()).toEqual([['buy_bundle', { p_skin_id: 'royal-crimson' }]]);
  });

  it('shows the avatar and frame given free with a bundle', async () => {
    open(wallet(5000), undefined, () => shelf({
      bundles: [{ ...shelf().bundles[0]!, extras: [
        { id: 'avatar:sakura-king', kind: 'avatar', value: 'sakura-king', owned: false },
        { id: 'frame:sakura', kind: 'avatar_frame', value: 'sakura', owned: true },
      ] }],
    }));
    const sakura = await screen.findByRole('article', { name: 'Anh đào' });
    const extras = within(sakura).getByRole('list', { name: 'Tặng kèm khi mua cả bộ' });
    expect(within(extras).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Ảnh avatar', 'Khung avatar']);
  });

  it('opens a chest from the shelf, shows the odds and what dropped', async () => {
    const chest = { slot: 0, id: 'chest:rare', kind: 'chest' as const, skinId: null, part: null, value: 'rare', rarity: 'rare' as const, price: 10000, placeholder: true, owned: false };
    let opens = 0;
    const fake = open(wallet(30000), (name) => {
      if (name !== 'open_chest') return { data: null };
      opens += 1;
      return opens === 1
        ? { data: { chest: 'rare', skinId: 'sakura-blossom', prize: 'frame', items: ['sakura-blossom:frame'], refund: 0, balance: 20000 } }
        : { data: { chest: 'rare', skinId: 'sakura-blossom', prize: 'frame', items: [], refund: 3500, balance: 13500 } };
    }, () => shelf({ singles: [chest], chestOdds: { frame: 0.69, board: 0.28, pieces: 0.021, set: 0.009, refund: 0.35 } }));
    const card = await screen.findByRole('article', { name: 'Hòm hiếm' });
    expect(within(card).getByText('Ra 1 món của skin độ hiếm Hiếm')).toBeTruthy();
    await waitFor(() => expect(within(card).getByRole('button', { name: 'Mở · 10.000 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(card).getByRole('button', { name: 'Mở · 10.000 Wpoint' }));
    const dialog = screen.getByRole('dialog', { name: 'Mở Hòm hiếm?' });
    expect(dialog.textContent).toContain('Khung bàn cờ 69% · Bàn cờ 28% · Bộ quân 2,1% · Cả bộ 0,9%. Trùng món đã có thì hoàn 35% giá hòm.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mở' }));
    expect((await screen.findByRole('status')).textContent).toContain('Bạn nhận được Khung bàn cờ Anh đào.');
    const [[name, args]] = fake.writes() as [[string, { p_chest_id: string; p_request_id: string }]];
    expect(name).toBe('open_chest');
    expect(args.p_chest_id).toBe('chest:rare');
    expect(args.p_request_id).toMatch(/^[0-9a-f-]{36}$/);

    // Hòm vẫn trên kệ, mở lại được; trùng món thì báo hoàn tiền.
    const again = await screen.findByRole('article', { name: 'Hòm hiếm' });
    await waitFor(() => expect(within(again).getByRole('button', { name: 'Mở · 10.000 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(again).getByRole('button', { name: 'Mở · 10.000 Wpoint' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Mở Hòm hiếm?' })).getByRole('button', { name: 'Mở' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Khung bàn cờ Anh đào bạn đã có, hoàn 3.500 Wpoint.'));
    expect(screen.getByText('13.500', { selector: '.wcsv-balance b' })).toBeTruthy();
  });

  it('cannot buy without enough Wpoint', async () => {
    open(wallet(700));
    const board = await screen.findByRole('article', { name: 'Bàn cờ Anh đào' });
    expect((await within(board).findByRole('button', { name: 'Không đủ Wpoint · 750' })).hasAttribute('disabled')).toBe(true);
    expect(within(screen.getByRole('article', { name: 'Anh đào' })).getByRole('button', { name: 'Không đủ Wpoint · 2.400' }).hasAttribute('disabled')).toBe(true);
  });

  it('says when an item left the shelf and reloads it', async () => {
    const fake = open(wallet(5000), () => ({ error: { code: 'P0002', message: 'x' } }));
    const board = await screen.findByRole('article', { name: 'Bàn cờ Anh đào' });
    await waitFor(() => expect(within(board).getByRole('button', { name: 'Mua · 750 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(board).getByRole('button', { name: 'Mua · 750 Wpoint' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Mua Bàn cờ Anh đào?' })).getByRole('button', { name: 'Mua' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Món này không còn trên kệ.');
    await waitFor(() => expect(fake.calls.rpc.filter(([name]) => name === 'get_shop').length).toBe(2));
  });

  it('marks a fully owned bundle and hides its buy button', async () => {
    open(wallet(5000), undefined, () => shelf({
      bundles: [{ slot: 0, skinId: 'sakura-blossom', rarity: 'rare', endsAt: '', fullPrice: 3000, price: 0, missing: 0,
        parts: parts('sakura-blossom', [900, 750, 1050, 300], ['background', 'board', 'pieces', 'frame']) }],
    }));
    const sakura = await screen.findByRole('article', { name: 'Anh đào' });
    // Nhãn nằm trong hàng mua của thẻ, không dùng .wcs-tag (định vị tuyệt đối, từng bay lên góc màn hình).
    const ownedAll = within(sakura).getByText('Đã có cả bộ');
    expect(ownedAll.closest('.wcsv-buy-row')).toBeTruthy();
    expect(ownedAll.classList.contains('wcs-tag')).toBe(false);
    expect(within(sakura).queryByText('−20%')).toBeNull();
    expect(within(sakura).getAllByRole('button').map((b) => b.textContent)).toEqual(['Xem thử']);
    expect(screen.queryByRole('button', { name: 'Bộ sau' })).toBeNull();
  });

  it('plays the bundle intro without changing the page skin and can buy from its last card', async () => {
    open(wallet(5000));
    const sakura = await screen.findByRole('article', { name: 'Anh đào' });
    await waitFor(() => expect(within(sakura).getByRole('button', { name: 'Mua cả bộ · 2.400 Wpoint' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(within(sakura).getByRole('button', { name: 'Xem đoạn giới thiệu bàn cờ Anh đào' }));
    const show = screen.getByRole('dialog', { name: 'Anh đào' });
    expect(show.dataset.skin).toBe('sakura-blossom');
    expect(document.documentElement.dataset.skin).toBe('default');
    fireEvent.click(within(show).getByRole('button', { name: 'Bỏ qua' }));
    fireEvent.click(within(show).getByRole('button', { name: 'Mua cả bộ · 2.400 Wpoint' }));
    expect(screen.queryByRole('dialog', { name: 'Anh đào' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Mua Bộ Anh đào?' })).toBeTruthy();
    expect(document.documentElement.dataset.skin).toBe('default');
  });

  it('equips skin parts, avatars and wallpapers from the locker', async () => {
    const fake = open({
      ...wallet(0),
      user_skins: [{ user_id: 'u1', skin_id: 'sakura-blossom' }],
      user_items: [
        { user_id: 'u1', item_id: 'royal-crimson:board' },
        { user_id: 'u1', item_id: 'avatar:pet-king' },
        { user_id: 'u1', item_id: 'wallpaper:dusk-grid' },
      ],
    });
    await screen.findByRole('article', { name: 'Anh đào' });
    fireEvent.click(screen.getByRole('tab', { name: 'Tủ đồ' }));

    const board = await screen.findByRole('group', { name: /^Bàn cờ/ });
    expect(within(board).getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual(['Mặc định', 'Anh đào', 'Hoàng gia đỏ']);
    const pieces = screen.getByRole('group', { name: /^Bộ quân/ });
    expect(within(pieces).getAllByRole('radio')).toHaveLength(2);
    expect((within(board).getByRole('radio', { name: 'Mặc định' }) as HTMLInputElement).checked).toBe(true);

    fireEvent.click(within(board).getByRole('radio', { name: 'Hoàng gia đỏ' }));
    await waitFor(() => expect((within(board).getByRole('radio', { name: 'Hoàng gia đỏ' }) as HTMLInputElement).checked).toBe(true));
    expect(fake.writes()).toContainEqual(['equip_skin_part', { p_part: 'board', p_skin_id: 'royal-crimson' }]);
    expect(JSON.parse(localStorage.getItem('wc-skin-parts') ?? '{}').board).toBe('royal-crimson');

    const avatar = screen.getByRole('group', { name: /^Ảnh avatar/ });
    fireEvent.click(within(avatar).getByRole('radio', { name: 'Avatar Pet Board' }));
    await waitFor(() => expect(fake.writes().some(([name, args]) => name === 'set_profile_look' && args.p_avatar === 'pet-king')).toBe(true));
    expect(within(screen.getByRole('group', { name: /^Khung avatar/ })).getByText('Chưa có món nào.')).toBeTruthy();

    fireEvent.click(within(screen.getByRole('group', { name: /^Ảnh nền web/ })).getByRole('radio', { name: 'Lưới hoàng hôn' }));
    await waitFor(() => expect(document.documentElement.dataset.wallpaper).toBe('dusk-grid'));
    expect(fake.writes()).toContainEqual(['set_wallpaper', { p_wallpaper: 'dusk-grid' }]);
  });

  it('lists the Wpoint history with item names', async () => {
    open({
      ...wallet(15),
      wpoint_ledger: [
        { id: 5, user_id: 'u1', delta: 3500, balance_after: 2415, reason: 'refund', ref: 'chest:rare:cccccccc-cccc-4ccc-8ccc-cccccccccccc', created_at: '2026-12-17T05:00:00Z' },
        { id: 4, user_id: 'u1', delta: -10000, balance_after: 15, reason: 'purchase', ref: 'chest:rare:cccccccc-cccc-4ccc-8ccc-cccccccccccc', created_at: '2026-12-17T04:00:00Z' },
        { id: 3, user_id: 'u1', delta: -2400, balance_after: 15, reason: 'purchase', ref: 'bundle:sakura-blossom', created_at: '2026-12-17T03:00:00Z' },
        { id: 2, user_id: 'u1', delta: -750, balance_after: 2415, reason: 'purchase', ref: 'item:royal-crimson:board', created_at: '2026-12-17T02:00:00Z' },
        { id: 1, user_id: 'u1', delta: 65, balance_after: 3165, reason: 'game_result', ref: 'g1', created_at: '2026-12-11T01:00:00Z' },
      ],
    });
    await screen.findByRole('article', { name: 'Anh đào' });
    fireEvent.click(screen.getByRole('button', { name: 'Lịch sử Wpoint' }));
    const rows = within(await screen.findByRole('list', { name: 'Lịch sử Wpoint' })).getAllByRole('listitem');
    expect(rows[0]!.textContent).toContain('Hoàn Wpoint');
    expect(rows[0]!.textContent).toContain('+3.500');
    expect(rows[1]!.textContent).toContain('Mua Hòm hiếm');
    expect(rows[2]!.textContent).toContain('Mua Bộ Anh đào');
    expect(rows[2]!.textContent).toContain('−2.400');
    expect(rows[3]!.textContent).toContain('Mua Bàn cờ Hoàng gia đỏ');
    expect(rows[4]!.textContent).toContain('Kết quả ván rank');
  });
});
