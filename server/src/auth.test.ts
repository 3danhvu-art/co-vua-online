import { describe, expect, it } from 'vitest';
import { createSupabaseAuthenticator } from './auth';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Giả lập Supabase: chỉ token "good" là hợp lệ. */
function fakeSupabase(profiles: object[]): typeof fetch {
  return async (input, init) => {
    const request = new Request(input as string, init);
    const good = request.headers.get('authorization') === 'Bearer good';
    if (request.url.includes('/auth/v1/user')) {
      return good ? json({ id: 'user-1', aud: 'authenticated' }) : json({ msg: 'bad token' }, 401);
    }
    return json(good ? profiles : []);
  };
}

const make = (profiles: object[]) =>
  createSupabaseAuthenticator('https://example.supabase.co', 'sb_publishable_test', fakeSupabase(profiles));

describe('createSupabaseAuthenticator', () => {
  it('trả về người chơi theo hồ sơ', async () => {
    const authenticate = make([{ display_name: 'An', rating: 1234 }]);
    expect(await authenticate('good')).toEqual({ userId: 'user-1', name: 'An', rating: 1234, avatar: null, frame: null });
  });
  it('gửi kèm avatar và khung đã chọn', async () => {
    const authenticate = make([{ display_name: 'An', rating: 1234, avatar: 'knight', frame: 'gold' }]);
    expect(await authenticate('good')).toEqual({ userId: 'user-1', name: 'An', rating: 1234, avatar: 'knight', frame: 'gold' });
  });
  it('token sai thì null', async () => {
    expect(await make([{ display_name: 'An', rating: 1234 }])('bad')).toBeNull();
  });
  it('không có hồ sơ thì null', async () => {
    expect(await make([])('good')).toBeNull();
  });
});
