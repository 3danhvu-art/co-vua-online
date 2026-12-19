// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { RoomInfo } from 'shared';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RoomWaiting } from '../ui/LobbyParts';
import PlayerAvatar from './PlayerAvatar';
import { useRoomInviteCleanup } from './roomInvites';
import { SocialProvider } from './SocialContext';

const ME = '00000000-0000-4000-8000-000000000001';
const LAN = '00000000-0000-4000-8000-000000000002';
const MINH = '00000000-0000-4000-8000-000000000003';

function fakeClient(profiles: Record<string, unknown>[] = []) {
  const rpcCalls: { name: string; args: Record<string, unknown> }[] = [];
  const inCalls: string[][] = [];
  const rpc = vi.fn(async (name: string, args: Record<string, unknown> = {}) => {
    rpcCalls.push({ name, args });
    if (name === 'list_friends') {
      return { data: [{ user_id: LAN, display_name: 'Lan', rating: 1300, status: 'friend', since: '2026-12-16T00:00:00Z', unread: 0, last_message_at: null }], error: null };
    }
    if (name === 'send_match_invite') return { data: 'inv-1', error: null };
    return { data: null, error: null };
  });
  const query = {
    select: () => query,
    in: async (_col: string, ids: string[]) => {
      inCalls.push(ids);
      return { data: profiles.filter((p) => ids.includes(p.id as string)), error: null };
    },
  };
  const channel = { on: () => channel, subscribe: () => channel };
  const client = { rpc, from: () => query, channel: () => channel, removeChannel: async () => 'ok' } as unknown as SupabaseClient;
  return { client, rpcCalls, inCalls };
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
afterEach(cleanup);

const room = (code: string): RoomInfo => ({ code, mode: 'casual', timeControl: { baseMinutes: 10, incrementSeconds: 5 }, color: 'random', style: 'classic' });

function Lobby({ code }: { code: string | null }) {
  useRoomInviteCleanup(code);
  return code ? <RoomWaiting room={room(code)} onCancel={() => {}} /> : <p>no room</p>;
}

describe('avatar thật của người chơi khác', () => {
  it('gom các avatar trong một lượt thành một truy vấn hồ sơ', async () => {
    const { client, inCalls } = fakeClient([
      { id: LAN, avatar: 'knight', frame: 'gold' },
      { id: MINH, avatar: 'queen', frame: 'none' },
    ]);
    const { container } = render(
      <SocialProvider client={client} userId={ME}>
        <PlayerAvatar userId={LAN} name="Lan" />
        <PlayerAvatar userId={MINH} name="Minh" />
      </SocialProvider>,
    );
    await waitFor(() => expect(container.querySelectorAll('img.wc-avatar-piece')).toHaveLength(2));
    expect(inCalls).toEqual([[LAN, MINH]]);
    expect(container.querySelector('[data-frame="gold"] img')?.getAttribute('src')).toBe('/art/pieces/wn.png');
  });
});

describe('mời bạn bè vào phòng riêng', () => {
  it('có nút mời trong phòng chờ, gửi đúng phòng, và huỷ lời mời khi phòng đóng', async () => {
    const { client, rpcCalls } = fakeClient();
    const view = (code: string | null) => (
      <MemoryRouter>
        <SocialProvider client={client} userId={ME}><Lobby code={code} /></SocialProvider>
      </MemoryRouter>
    );
    const { rerender } = render(view('ABCD23'));
    fireEvent.click(screen.getByRole('button', { name: 'Mời bạn bè' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Mời' }));
    await screen.findByRole('button', { name: 'Đã mời' });
    expect(rpcCalls.find((c) => c.name === 'send_match_invite')?.args).toMatchObject({
      p_to: LAN, p_room_code: 'ABCD23', p_mode: 'classic', p_rated: false, p_time_control: '10+5',
    });

    rerender(view(null));
    await waitFor(() => expect(rpcCalls.some((c) => c.name === 'cancel_match_invite')).toBe(true));
    expect(rpcCalls.find((c) => c.name === 'cancel_match_invite')?.args).toEqual({ p_invite: 'inv-1' });
  });

  it('chưa đăng nhập thì không có nút mời', () => {
    render(<MemoryRouter><SocialProvider client={null} userId={null}><RoomWaiting room={room('ABCD23')} onCancel={() => {}} /></SocialProvider></MemoryRouter>);
    expect(screen.queryByRole('button', { name: 'Mời bạn bè' })).toBeNull();
  });
});
