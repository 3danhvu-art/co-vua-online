// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGameEvents } from './data';
import EventExperience from './EventExperience';
import type { EventPhase, EventProgressResponse } from './useEventProgress';

const event = getGameEvents('vi').find(({id}) => id === 'sun-moon-launch')!;
afterEach(cleanup);

function reply(phase: EventPhase): EventProgressResponse {
  return {
    ok: true, code: 'ok',
    progress: {
      eventId: event.id, phase, points: 10, todayPoints: 10, coins: 50, tickets: 2,
      owns: phase === 'closed' ? ['legacy'] : [],
      ownedRewards: phase === 'closed' ? [{id:'legacy',name:'Existing reward'}] : [], claimedToday: false, loginCount: 0, canClaim: phase === 'earning',
      completed: [], earned: [], weekStartsAt: null,
      earnStartsAt: '2027-01-01T00:00:00Z', earnEndsAt: '2027-01-16T00:00:00Z', spendEndsAt: '2027-01-17T00:00:00Z',
    },
    // This enabled catalog is a test fixture only. The migration does not enable rewards.
    catalog: {
      mode: 'timed', active: phase !== 'preview', onlineRewardsAvailable: false,
      dailyCap: 20, daily: {coins:20,tickets:1,limit:null},
      milestones: [{points: 40, name: 'Test milestone', coins:30}],
      drawPool: [{id: 'star', name: 'Test prize', chance: 100, duplicateCoins: 15}],
      shop: [{id: 'dawn', name: 'Test shop item', cost: 40}],
    },
  };
}

function mount(phase: EventPhase, userId: string | null = 'player') {
  const data = reply(phase);
  const rpc = vi.fn(async (method: string, payload: Record<string, unknown>) => {
    if (method === 'event_action') {
      if (payload.p_action === 'draw') {
        data.progress.tickets -= 1;
        data.progress.owns.push('star');
        data.progress.ownedRewards.push({id:'star',name:'Test prize'});
        data.result = {itemId:'star',name:'Test prize'};
      } else if (payload.p_action === 'exchange') {
        data.progress.owns.push('dawn');
        data.progress.ownedRewards.push({id:'dawn',name:'Test shop item'});
        data.progress.coins -= 40;
        data.result = {itemId:'dawn',name:'Test shop item'};
      } else if (payload.p_action === 'claim') {
        data.progress.claimedToday = true;
        data.progress.canClaim = false;
        data.progress.loginCount += 1;
      } else if (payload.p_action === 'solve') {
        data.progress.completed.push('sun1');
        data.progress.points += 10;
      }
    }
    return { data: structuredClone(data), error: null };
  });
  render(<MemoryRouter><EventExperience event={event} milestones={[]} eventClient={{rpc} as unknown as SupabaseClient} eventUserId={userId} /></MemoryRouter>);
  return {rpc,data};
}

function tab(name: string) {
  fireEvent.click(within(screen.getByRole('navigation', {name:'Hoạt động sự kiện'})).getByRole('button', {name}));
}
function solve() {
  const board = screen.getByLabelText('Bàn cờ thử thách');
  for (const sq of ['e1','e8']) {
    const tile = board.querySelector('[data-sq="'+sq+'"]');
    expect(tile).not.toBeNull();
    fireEvent.click(tile!);
  }
}

describe('dedicated event interaction and approved phases', () => {
  it('renders sign-in and real practice but never calls reward handlers for guests', async () => {
    const {rpc} = mount('earning',null);
    expect(screen.getByRole('link',{name:'Đăng nhập'}).getAttribute('href')).toBe('/login');
    solve();
    expect(screen.getByText(/Xe lên e8 chiếu hết/)).toBeTruthy();
    expect(document.querySelector('[data-cue=solved]')).toBeTruthy();
    expect(document.querySelector('[data-cue=reward]')).toBeNull();
    tab('Đấu online');
    expect(screen.getByText('Chưa có ghép trận sự kiện. Chơi đơn vẫn khả dụng.')).toBeTruthy();
    tab('Điểm danh');
    expect(screen.queryByRole('button',{name:'Nhận quà hôm nay'})).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('leaves unpublished reward catalog values and dates hidden while allowing practice', async () => {
    const {rpc} = mount('preview');
    await screen.findByText('Chưa công bố lịch hoặc phần thưởng. Bạn vẫn có thể chơi thử.');
    solve();
    tab('Vòng quay');
    expect(screen.queryByText('Test prize')).toBeNull();
    expect(screen.queryByText('Hạn cuối đổi quà')).toBeNull();
    expect(screen.queryByRole('button',{name:'Quay · 1 vé'})).toBeNull();
    expect(rpc.mock.calls.map(([method])=>method)).toEqual(['event_progress']);
  });

  it('uses the server-approved earning path for the canonical solo solution and check-in', async () => {
    const {rpc} = mount('earning');
    await screen.findAllByText('Đang kiếm thưởng');
    solve();
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('event_action', expect.objectContaining({
      p_action:'solve', p_value:'sun1', p_solution:['move:e1:e8'],
    })));
    tab('Điểm danh');
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button',{name:'Nhận quà hôm nay'}).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button',{name:'Nhận quà hôm nay'}));
    const claimed = await screen.findByRole<HTMLButtonElement>('button',{name:'Đã nhận hôm nay'});
    expect(claimed.disabled).toBe(true);
  });

  it('honors the spend-only tail: does not submit claim or solve, but accepts draw and exchange', async () => {
    const {rpc} = mount('spend');
    expect(await screen.findByText('Hạn cuối đổi quà')).toBeTruthy();
    solve();
    tab('Điểm danh');
    const claim = screen.getByRole<HTMLButtonElement>('button',{name:'Nhận quà hôm nay'});
    expect(claim.disabled).toBe(true);
    fireEvent.click(claim);
    tab('Vòng quay');
    expect(screen.getByText('Quà trùng tự đổi thành 15 xu.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Quay · 1 vé'}));
    expect((await screen.findByText('Đã nhận Test prize.')).getAttribute('data-result')).toBe('confirmed');
    expect(document.querySelector('[data-cue=reward]')?.getAttribute('aria-hidden')).toBe('true');
    tab('Đổi quà');
    fireEvent.click(screen.getByRole('button',{name:'40 xu'}));
    expect(await screen.findByRole('button',{name:'Đã sở hữu'})).toBeTruthy();
    expect(rpc.mock.calls.filter(([method])=>method==='event_action').map(([,payload])=>payload.p_action)).toEqual(['draw','exchange']);
  });

  it('shows earned items but disables spending when a timed event is closed', async () => {
    const {rpc} = mount('closed');
    await screen.findAllByText('Đã kết thúc');
    expect(screen.getByText('Existing reward')).toBeTruthy();
    tab('Vòng quay');
    expect(screen.getByRole<HTMLButtonElement>('button',{name:'Quay · 1 vé'}).disabled).toBe(true);
    tab('Đổi quà');
    expect(screen.getByRole<HTMLButtonElement>('button',{name:'40 xu'}).disabled).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
