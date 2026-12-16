import type { AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { createGameServer } from './app';
import { webOrigins } from './webOrigins';

const cloudflare = 'https://co-vua-online.3danhvu.workers.dev';
const cloudRun = 'https://weirdchess-frontend-694778561458.asia-southeast1.run.app';

it('giữ nguyên máy cục bộ và các bản triển khai riêng', () => {
  expect(webOrigins()).toEqual(['http://localhost:5173']);
  expect(webOrigins('https://demo.example/')).toEqual(['https://demo.example']);
});

it('WEB_ORIGINS thay thế hoàn toàn cấu hình mặc định', () => {
  expect(webOrigins(cloudflare, ' https://a.example/, https://b.example,https://a.example,'))
    .toEqual(['https://a.example', 'https://b.example']);
  expect(webOrigins(cloudflare, cloudflare)).toEqual([cloudflare]);
});

it('Socket.IO trả đúng origin cho cả hai giao diện và không cấp CORS cho trang khác', async () => {
  const server = createGameServer({ authenticate: async () => null, corsOrigin: webOrigins(cloudflare + '/') });
  try {
    await new Promise<void>((done) => server.httpServer.listen(0, '127.0.0.1', done));
    const { port } = server.httpServer.address() as AddressInfo;
    const url = 'http://127.0.0.1:' + port + '/socket.io/?EIO=4&transport=polling';
    for (const origin of [cloudflare, cloudRun, 'https://other.example']) {
      const response = await fetch(url, {
        method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
      });
      expect(response.headers.get('access-control-allow-origin')).toBe(origin === 'https://other.example' ? null : origin);
    }
  } finally {
    await server.close();
  }
});
