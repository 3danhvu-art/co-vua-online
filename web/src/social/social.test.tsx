// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getAllTrackableIds } from '../events/data';
import {
  isUserId, loadConversation, respondMatchInvite, searchPlayers, sendMatchInvite, SocialError,
} from './api';
import FriendsPage from './FriendsPage';
import { FriendsNavLink } from './FriendsNavLink';
import { InboxButton } from './InboxButton';
import InviteFriendsDialog from './InviteFriendsDialog';
import { SocialProvider } from './SocialContext';

const ME = '00000000-0000-4000-8000-000000000001';
const LAN = '00000000-0000-4000-8000-000000000002';
const MINH = '00000000-0000-4000-8000-000000000003';

type Rpc = (name: string, args: Record<string, unknown>) => { data?: unknown; error?: { message: string } } | undefined;

/** Client giả: rpc theo bảng xử lý, from('direct_messages') trả về tin nhắn cho sẵn, channel không làm gì. */
function fakeClient(handlers: Record<string, unknown | Rpc>, messages: Record<string, unknown>[] = []) {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const rpc = vi.fn(async (name: string, args: Record<string, unknown> = {}) => {
    calls.push({ name, args });
    const handler = handlers[name];
    if (typeof handler === 'function') return { data: null, error: null, ...(handler as Rpc)(name, args) };
    return { data: handler ?? null, error: null };
  });
  const query = {
    select: () => query,
    or: () => query,
    lt: () => query,
    order: () => query,
    limit: async () => ({ data: [...messages].reverse(), error: null }),
  };
  const channel = { on: () => channel, subscribe: () => channel };
  const client = {
    rpc,
    from: () => query,
    channel: () => channel,
    removeChannel: async () => 'ok',
  } as unknown as SupabaseClient;
  return { client, calls, rpc };
}

const friend = (userId: string, name: string, status: string, unread = 0) => ({
  user_id: userId, display_name: name, rating: 1200, status, since: '2026-12-16T00:00:00Z', unread, last_message_at: null,
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname}{location.search}</p>;
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  Element.prototype.scrollTo ??= function () {};
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('social api', () => {
  it('skips the database for searches shorter than 2 characters', async () => {
    const { client, rpc } = fakeClient({});
    expect(await searchPlayers(client, ' a ')).toEqual([]);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('turns database errors into codes the page can translate', async () => {
    const { client } = fakeClient({ send_match_invite: () => ({ error: { message: 'not_friends' } }) });
    await expect(sendMatchInvite(client, { to: LAN, roomCode: 'ABCD', mode: 'classic' })).rejects.toEqual(new SocialError('not_friends'));
    const odd = fakeClient({ send_match_invite: () => ({ error: { message: 'boom' } }) });
    await expect(sendMatchInvite(odd.client, { to: LAN, roomCode: 'ABCD', mode: 'classic' })).rejects.toMatchObject({ code: 'unknown' });
  });

  it('only builds conversation filters from real user ids', async () => {
    const { client } = fakeClient({});
    expect(isUserId(LAN)).toBe(true);
    expect(isUserId('x,or(sender.neq.0)')).toBe(false);
    await expect(loadConversation(client, ME, 'x),or(true')).rejects.toMatchObject({ code: 'invalid_target' });
  });

  it('returns the room only when an invite is accepted', async () => {
    const room = [{ room_code: 'ABCD', mode: 'weird', rated: true, time_control: '5+3' }];
    const { client, calls } = fakeClient({ respond_match_invite: room });
    expect(await respondMatchInvite(client, 'inv-1', true)).toEqual({ roomCode: 'ABCD', mode: 'weird', rated: true, timeControl: '5+3' });
    expect(await respondMatchInvite(client, 'inv-1', false)).toBeNull();
    expect(calls.map((c) => c.args.p_accept)).toEqual([true, false]);
  });
});

describe('InboxButton', () => {
  function open(handlers: Record<string, unknown | Rpc>, onOpenNotices?: () => void) {
    const fake = fakeClient({
      inbox_summary: [{ friend_requests: 1, match_invites: 1, unread_messages: 2 }],
      list_match_invites: [{
        id: 'inv-1', from_id: LAN, from_name: 'Lan', room_code: 'ABCD', mode: 'weird', rated: false,
        time_control: '10+5', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-16T00:10:00Z',
      }],
      list_friends: [friend(MINH, 'Minh', 'incoming'), friend(LAN, 'Lan', 'friend', 2)],
      respond_match_invite: [{ room_code: 'ABCD', mode: 'weird', rated: false, time_control: '10+5' }],
      ...handlers,
    });
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <SocialProvider client={fake.client} userId={ME}>
          <Routes>
            <Route path="/menu" element={<><InboxButton onOpenNotices={onOpenNotices} /><Where /></>} />
            <Route path="*" element={<Where />} />
          </Routes>
        </SocialProvider>
      </MemoryRouter>,
    );
    return fake;
  }

  it('counts invites, requests, unread messages and unread game news on the header button', async () => {
    open({});
    const expected = 4 + getAllTrackableIds().length;
    const button = await screen.findByRole('button', { name: `Hòm thư, ${expected} mục mới` });
    expect(button.textContent).toBe(expected > 99 ? '99+' : String(expected));
  });

  it('joins a match from an invite and goes to its room', async () => {
    const fake = open({});
    fireEvent.click(await screen.findByRole('button', { name: /Hòm thư/ }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Lan mời bạn vào trận');
    expect(within(dialog).getByText('Minh')).toBeTruthy();
    expect(within(dialog).getByText('2 tin chưa đọc')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Vào trận' }));
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/menu?room=ABCD'));
    expect(fake.calls).toContainEqual({ name: 'respond_match_invite', args: { p_invite: 'inv-1', p_accept: true } });
  });

  it('accepts a friend request from the inbox', async () => {
    const fake = open({ respond_friend_request: 'accepted' });
    fireEvent.click(await screen.findByRole('button', { name: /Hòm thư/ }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Minh');
    const row = within(dialog).getByText('Minh').closest('li')!;
    fireEvent.click(within(row as HTMLElement).getByRole('button', { name: 'Đồng ý' }));
    await waitFor(() => expect(fake.calls).toContainEqual({ name: 'respond_friend_request', args: { p_from: MINH, p_accept: true } }));
  });

  it('opens game news in the existing notices window', async () => {
    const onOpenNotices = vi.fn();
    open({}, onOpenNotices);
    fireEvent.click(await screen.findByRole('button', { name: /Hòm thư/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Xem thông báo' }));
    expect(onOpenNotices).toHaveBeenCalledOnce();
  });

  it('still opens for a signed-out visitor without calling the database', async () => {
    render(
      <MemoryRouter>
        <SocialProvider client={null} userId={null}>
          <InboxButton />
        </SocialProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: /Hòm thư/ }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});

describe('FriendsPage', () => {
  function open(handlers: Record<string, unknown | Rpc>, messages: Record<string, unknown>[] = [], path = '/friends') {
    const fake = fakeClient({
      inbox_summary: [{ friend_requests: 0, match_invites: 0, unread_messages: 0 }],
      list_friends: [friend(LAN, 'Lan', 'friend')],
      list_blocked: [],
      ...handlers,
    }, messages);
    render(
      <MemoryRouter initialEntries={[path]}>
        <SocialProvider client={fake.client} userId={ME}>
          <FriendsPage />
        </SocialProvider>
      </MemoryRouter>,
    );
    return fake;
  }

  it('finds a player and sends a friend request', async () => {
    const fake = open({
      search_players: [{ user_id: MINH, display_name: 'Minh', rating: 1350, relation: 'none' }],
      send_friend_request: 'requested',
    });
    fireEvent.change(await screen.findByRole('searchbox', { name: 'Tìm người chơi' }), { target: { value: 'mi' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Kết bạn' }, { timeout: 2000 }));
    expect(await screen.findByText('Đã gửi lời mời kết bạn đến Minh.')).toBeTruthy();
    expect(fake.calls).toContainEqual({ name: 'search_players', args: { p_query: 'mi' } });
    expect(fake.calls).toContainEqual({ name: 'send_friend_request', args: { p_target: MINH } });
  });

  it('opens a chat, shows the history and sends a message', async () => {
    const fake = open({ send_direct_message: 7, mark_conversation_read: 0 }, [
      { id: 1, sender: LAN, recipient: ME, body: 'Chơi ván không?', created_at: '2026-12-16T01:00:00Z', read_at: null },
    ]);
    fireEvent.click(await screen.findByRole('button', { name: 'Nhắn tin' }));
    expect(await screen.findByText('Chơi ván không?')).toBeTruthy();
    const input = screen.getByPlaceholderText('Nhập tin nhắn…');
    fireEvent.change(input, { target: { value: '  Ok luôn  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi' }));
    await waitFor(() => expect(fake.calls).toContainEqual({ name: 'send_direct_message', args: { p_to: LAN, p_body: 'Ok luôn' } }));
    expect(fake.calls.some((c) => c.name === 'mark_conversation_read')).toBe(true);
  });

  it('shows the summary numbers and points to search when there are no friends yet', async () => {
    open({
      inbox_summary: [{ friend_requests: 1, match_invites: 0, unread_messages: 4 }],
      list_friends: [friend(MINH, 'Minh', 'incoming')],
    });
    const stats = await screen.findByRole('list', { name: 'Tóm tắt' });
    await waitFor(() => expect(within(stats).getByText('Lời mời chờ bạn').previousElementSibling?.textContent).toBe('1'));
    expect(within(stats).getByText('Tin chưa đọc').previousElementSibling?.textContent).toBe('4');
    expect(await screen.findByText('Kết bạn với ai đó trước, rồi hai bạn trò chuyện ở đây.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Chơi cùng bạn bè' })).toBeTruthy();
  });

  it('asks before blocking and then calls the database', async () => {
    const fake = open({ block_user: null });
    await screen.findByText('Lan');
    fireEvent.click(screen.getByText('Chặn', { selector: 'button' }));
    const dialog = await screen.findByRole('dialog', { name: 'Chặn Lan?' });
    expect(fake.calls.some((c) => c.name === 'block_user')).toBe(false);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chặn' }));
    await waitFor(() => expect(fake.calls).toContainEqual({ name: 'block_user', args: { p_target: LAN } }));
  });
});

describe('FriendsNavLink', () => {
  it('links to the friends page and counts requests and unread messages', async () => {
    const fake = fakeClient({ inbox_summary: [{ friend_requests: 2, match_invites: 5, unread_messages: 3 }] });
    render(
      <MemoryRouter>
        <SocialProvider client={fake.client} userId={ME}>
          <FriendsNavLink />
        </SocialProvider>
      </MemoryRouter>,
    );
    const link = await screen.findByRole('link', { name: 'Bạn bè, 5 mục mới' });
    expect(link.getAttribute('href')).toBe('/friends');
  });

  it('shows a plain link when signed out', () => {
    render(
      <MemoryRouter>
        <SocialProvider client={null} userId={null}>
          <FriendsNavLink />
        </SocialProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Bạn bè' }).getAttribute('href')).toBe('/friends');
  });
});

describe('InviteFriendsDialog', () => {
  it('invites an accepted friend to a room', async () => {
    const fake = fakeClient({
      inbox_summary: [],
      list_friends: [friend(LAN, 'Lan', 'friend'), friend(MINH, 'Minh', 'outgoing')],
      send_match_invite: 'inv-9',
    });
    render(
      <MemoryRouter>
        <SocialProvider client={fake.client} userId={ME}>
          <InviteFriendsDialog open onClose={() => {}} roomCode="ROOM42" mode="classic" rated timeControl="10+0" />
        </SocialProvider>
      </MemoryRouter>,
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByText('Lan');
    expect(within(dialog).queryByText('Minh')).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mời' }));
    expect(await within(dialog).findByRole('button', { name: 'Đã mời' })).toBeTruthy();
    expect(fake.calls).toContainEqual({
      name: 'send_match_invite',
      args: { p_to: LAN, p_room_code: 'ROOM42', p_mode: 'classic', p_rated: true, p_time_control: '10+0' },
    });
  });
});
