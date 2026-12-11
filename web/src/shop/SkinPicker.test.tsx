// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import type { SkinDef } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import SkinPicker from './SkinPicker';
import { WalletProvider } from './WalletContext';

afterEach(cleanup);

const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: false },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: false },
};

it('offers only owned skins and saves the pick to the account', async () => {
  const fake = fakeSupabase({
    skins: [
      { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
      { id: 'sakura-blossom', base_theme: 'light', price_wp: 3000, source: 'shop', rarity: 'common', active: true, sort: 10 },
      { id: 'royal-crimson', base_theme: 'dark', price_wp: 8000, source: 'shop', rarity: 'rare', active: true, sort: 20 },
    ],
    user_skins: [{ user_id: 'u1', skin_id: 'sakura-blossom' }],
    profiles: [{ id: 'u1', equipped_skin: 'default' }],
  });
  render(
    <MemoryRouter>
      <WalletProvider client={fake.client} userId="u1"><SkinPicker registry={registry} /></WalletProvider>
    </MemoryRouter>,
  );
  const sakura = await screen.findByRole('radio', { name: 'Anh đào' });
  expect((screen.getByRole('radio', { name: 'Mặc định' }) as HTMLInputElement).checked).toBe(true);
  expect(screen.queryByRole('radio', { name: 'Hoàng gia đỏ' })).toBeNull();

  fireEvent.click(sakura);
  await waitFor(() => expect((screen.getByRole('radio', { name: 'Anh đào' }) as HTMLInputElement).checked).toBe(true));
  expect(fake.calls.rpc).toEqual([['equip_skin', { p_skin_id: 'sakura-blossom' }]]);
  expect(screen.getByRole('link', { name: 'Shop skin' }).getAttribute('href')).toBe('/shop');
});

describe('without a wallet', () => {
  it('renders nothing', () => {
    const { container } = render(<SkinPicker registry={registry} />);
    expect(container.innerHTML).toBe('');
  });
});
