import { expect, it } from 'vitest';
import { onlineConfig } from './onlineConfig';

const origin = 'https://weirdchess-frontend-694778561458.asia-southeast1.run.app';

it('dùng cấu hình công khai khi trigger Docker để trống các biến Vite', () => {
  const cfg = onlineConfig(origin, { VITE_SERVER_URL: '', VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' });
  expect(cfg.serverUrl).toBe('https://co-vua-online-server-2hdf.onrender.com');
  expect(cfg.url).toBe('https://xvxswivvjfdcovpeuwfk.supabase.co');
  expect(cfg.key).toMatch(/^sb_publishable_/);
});

it('không kích hoạt dự án production cho localhost hoặc bản triển khai riêng', () => {
  for (const host of [undefined, 'http://localhost:5173', 'https://test.example', origin + '.example']) {
    expect(onlineConfig(host, {})).toEqual({ url: undefined, key: undefined, serverUrl: 'http://localhost:3001' });
  }
});

it('giữ nguyên cấu hình riêng, không ghép khóa production với dự án khác', () => {
  const cfg = { VITE_SERVER_URL: 'https://api.example', VITE_SUPABASE_URL: 'https://db.example' };
  expect(onlineConfig(origin, cfg).key).toBeUndefined();
  expect(onlineConfig(origin, { ...cfg, VITE_SUPABASE_PUBLISHABLE_KEY: 'test' })).toEqual({
    serverUrl: cfg.VITE_SERVER_URL, url: cfg.VITE_SUPABASE_URL, key: 'test',
  });
});
