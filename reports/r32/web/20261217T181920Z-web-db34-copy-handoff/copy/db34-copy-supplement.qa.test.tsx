// @vitest-environment jsdom
// Separate evidence-only fixture; the candidate patch contains only five copy lines.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../i18n/LocaleProvider';
import { defaultLocale, loadLocale, localeStorageKey, translator } from '../i18n/locale';
import { SkinProvider } from '../ui/SkinProvider';
import type { SkinDef } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import ShopPage from './ShopPage';
import { WalletProvider } from './WalletContext';
import { checkoutIntentKey, chestIntentKey } from './shopPending';
import type { ShopV2 } from './shopV2';

const owner = '36107d78-6528-42fd-8f78-84c9497765c0';
const id = '0e07608c-d682-49bf-ad7c-a8ccede2da4b';
const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: false },
};

const copy = {
  vi: {
    banner: 'Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.',
    update: 'Cần cập nhật để mua hàng. Bạn vẫn có thể tra cứu biên nhận.',
    chest: 'Đang đối soát lần mở này.',
    checkout: 'Đang đối soát lần mua này.',
    check: 'Kiểm tra lại', end: 'Kết thúc chờ',
    title: 'Kết thúc chờ giao dịch?', confirm: 'Xác nhận kết thúc chờ', later: 'Để sau',
    body: 'Máy chủ sẽ trả lại biên nhận nếu giao dịch đã ghi. Nếu chưa ghi, máy chủ sẽ ngăn yêu cầu này ghi sau đó. Không gửi lần mua mới.',
    terminal: 'Đã kết thúc chờ. Lần này không bị trừ Wpoint.',
    openChest: 'Mở · 5.000 Wpoint', buyBundle: 'Mua cả bộ · 2.500 Wpoint',
  },
  'en-US': {
    banner: 'Purchase mode could not be verified. New purchases are unavailable for now.',
    update: 'An update is required for purchases. You can still check receipts.',
    chest: 'Checking this chest opening.',
    checkout: 'Checking this purchase.',
    check: 'Check again', end: 'End waiting',
    title: 'End waiting for this purchase?', confirm: 'Confirm end waiting', later: 'Not now',
    body: 'If the purchase completed, the server will return its receipt. Otherwise it will prevent this request from completing later. This does not send a new purchase.',
    terminal: 'Waiting ended. No Wpoint was charged for this request.',
    openChest: 'Open · 5,000 Wpoint', buyBundle: 'Buy set · 2,500 Wpoint',
  },
} as const;

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  Object.defineProperty(navigator, 'locks', { configurable: true, value: {
    request: (key: string, opts: { ifAvailable?: boolean }, cb: (lock: object) => unknown) => Promise.resolve().then(() => cb({ name: key })),
  }});
});
afterEach(() => { cleanup(); localStorage.clear(); });

describe.each(['vi', 'en-US'] as const)('DB34 copy-only supplement: %s', (locale) => {
  it('missing capability still says update required, without purchase or resolve', async () => {
    const lang = copy[locale];
    localStorage.setItem(localeStorageKey, locale);
    localStorage.setItem(chestIntentKey(owner), JSON.stringify({ requestId: id, chestId: 'chest:rare' }));
    const now = Date.now();
    const ends = new Date(now + 3600000).toISOString();
    const fake = fakeSupabase({ wallets: [{ user_id: owner, balance: 60_000 }] }, (name, args) => {
      if (name === 'get_shop') return { data: { now: new Date(now).toISOString(), bundles: [], bundlesEndAt: ends, singles: [], singlesEndAt: ends } };
      if (name === 'get_shop_purchase_mode') return { error: { code: 'PGRST202', message: 'QA missing RPC' } };
      expect(name).toBe('get_chest_receipt');
      expect(args).toEqual({ p_request_id: id });
      return { data: { status: 'unknown' } };
    });
    render(<LocaleProvider><MemoryRouter><SkinProvider registry={registry}>
      <WalletProvider client={fake.client} userId={owner}><ShopPage registry={registry} /></WalletProvider>
    </SkinProvider></MemoryRouter></LocaleProvider>);
    expect(await screen.findByText(lang.update)).toBeTruthy();
    expect(await screen.findByText(lang.chest)).toBeTruthy();
    expect(screen.queryByText(lang.banner)).toBeNull();
    expect(fake.calls.rpc.map(([name]) => name).filter((n) => n !== 'get_shop' && n !== 'get_shop_purchase_mode')).toEqual(['get_chest_receipt']);
  });

  it.each(['chest', 'checkout'] as const)('%s: unknown purchase copy and explicit owner resolution coexist without permitting a buy', async (lane) => {
    const lang = copy[locale];
    const reader = lane === 'chest' ? 'get_chest_receipt' : 'get_shop_checkout_receipt';
    const slot = lane === 'chest' ? chestIntentKey(owner) : checkoutIntentKey(owner);
    const stored = lane === 'chest' ? { requestId: id, chestId: 'chest:rare' } : { requestId: id, kind: 'bundle', itemId: 'sakura-blossom' };
    localStorage.setItem(localeStorageKey, locale);
    localStorage.setItem(slot, JSON.stringify(stored));
    const now = Date.now();
    const ends = new Date(now + 3_600_000).toISOString();
    const shelf: ShopV2 = {
      now: new Date(now).toISOString(), discount: .2, bundlesEndAt: ends, singlesEndAt: ends, chests: [],
      bundles: [{ slot: 0, skinId: 'sakura-blossom', rarity: 'rare', endsAt: ends, fullPrice: 3000, price: 2500, missing: 1, parts: [] }],
      singles: [{ slot: 0, id: 'chest:rare', kind: 'chest', skinId: null, part: null, value: 'rare', rarity: 'rare', price: 5000, placeholder: true, owned: false }],
    };
    const fake = fakeSupabase({
      profiles: [{ id: owner, equipped_skin: 'default', avatar: 'auto', frame: 'none', wallpaper: 'none' }],
      wallets: [{ user_id: owner, balance: 60_000 }],
    }, (name, args) => {
      switch (name) {
        case 'get_shop': return { data: shelf };
        case 'get_shop_purchase_mode': return { error: { code: 'NETWORK', message: 'QA unverified' } };
        case 'resolve_shop_pending':
          expect(args).toEqual({ p_request_id: id, p_expected_owner: owner });
          return { data: { status: 'cancelled', requestId: id } };
        default:
          expect(name).toBe(reader);
          expect(args).toEqual({ p_request_id: id });
          return { data: { status: 'unknown' } };
      }
    });
    render(<LocaleProvider><MemoryRouter><SkinProvider registry={registry}>
      <WalletProvider client={fake.client} userId={owner}><ShopPage registry={registry} /></WalletProvider>
    </SkinProvider></MemoryRouter></LocaleProvider>);
    const domainCalls = () => fake.calls.rpc.filter(([name]) => !['get_shop', 'get_shop_purchase_mode'].includes(name)).map(([name]) => name);
    const enabled = async (label: string) => {
      const node = await screen.findByRole('button', { name: label }) as HTMLButtonElement;
      await waitFor(() => expect(node.disabled).toBe(false));
      return node;
    };
    const assertNoPurchase = () => {
      const names = fake.calls.rpc.map(([name]) => name);
      expect(names.filter((n) => ['get_shop_quote', 'checkout_shop_quote', 'checkout_shop_quote_v2', 'buy_bundle', 'buy_shop_item', 'open_chest', 'open_chest_with_receipt'].includes(n))).toEqual([]);
    };

    expect(await screen.findByText(lang.banner)).toBeTruthy();
    expect(await screen.findByText(lang[lane])).toBeTruthy();
    expect((await screen.findByRole('button', { name: lang.openChest }) as HTMLButtonElement).disabled).toBe(true);
    expect((await screen.findByRole('button', { name: lang.buyBundle }) as HTMLButtonElement).disabled).toBe(true);
    expect(domainCalls()).toEqual([reader]);

    fireEvent.click(await enabled(lang.check));
    await waitFor(() => expect(domainCalls()).toEqual([reader, reader]));
    fireEvent.click(await enabled(lang.end));
    const dialog = screen.getByRole('dialog', { name: lang.title });
    expect(within(dialog).getByText(lang.body)).toBeTruthy();
    expect(domainCalls()).toEqual([reader, reader]);
    fireEvent.click(within(dialog).getByRole('button', { name: lang.later }));
    expect(domainCalls()).toEqual([reader, reader]);
    assertNoPurchase();

    fireEvent.click(await enabled(lang.end));
    fireEvent.click(within(screen.getByRole('dialog', { name: lang.title })).getByRole('button', { name: lang.confirm }));
    expect(await screen.findByText(lang.terminal)).toBeTruthy();
    expect(screen.getByText(lang.banner)).toBeTruthy();
    expect(domainCalls()).toEqual([reader, reader, 'resolve_shop_pending']);
    expect((screen.getByRole('button', { name: lang.openChest }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: lang.buyBundle }) as HTMLButtonElement).disabled).toBe(true);
    expect(JSON.parse(localStorage.getItem(slot)!)).toEqual(stored);
    assertNoPurchase();
  });
});


it('all five texts distinguish unavailable new purchases, while en-GB inherits en-US', () => {
  const expected = {
    'vi': copy.vi.banner,
    'en-US': copy['en-US'].banner,
    'en-GB': copy['en-US'].banner,
    'de': 'Der Kaufmodus konnte nicht bestätigt werden. Neue Käufe sind vorerst nicht möglich.',
    'zh-CN': '无法确认购买模式，暂时无法进行新的购买。',
    'zh-TW': '無法確認購買模式，暫時無法進行新的購買。',
  } as const;
  for (const locale of Object.keys(expected) as (keyof typeof expected)[]) {
    expect(translator(locale)('shopv2.modeUnknown')).toBe(expected[locale]);
  }
});

it('missing, unknown and unavailable stored locale all fall back to English US', () => {
  expect(defaultLocale).toBe('en-US');
  expect(loadLocale()).toBe('en-US');
  localStorage.setItem(localeStorageKey, 'unknown-locale');
  expect(loadLocale()).toBe('en-US');
  const storage = vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => { throw new Error('QA storage unavailable'); });
  try { expect(loadLocale()).toBe('en-US'); } finally { storage.mockRestore(); }
});
