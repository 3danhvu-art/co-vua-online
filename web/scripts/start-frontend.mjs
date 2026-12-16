import { createServer } from 'node:http';
import { accessSync } from 'node:fs';
import { extname } from 'node:path';
import handler from 'serve-handler';

// npm start runs from the repository root. Fail early if Vite output is missing.
accessSync('web/dist/index.html');
const port = Number(process.env.PORT || 8080);
const options = {
  public: 'web/dist',
  directoryListing: false,
  cleanUrls: true,
  headers: [{
    source: 'qa/nhat-nguyet/**',
    headers: [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Cache-Control', value: 'no-store' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'" },
    ],
  }],
};
const spa = { ...options, rewrites: [{ source: '**', destination: '/index.html' }] };

createServer((request, response) => {
  const path = request.url.split('?')[0];
  // Preserve static directory indexes and return real 404s for missing assets.
  const route = !extname(path) && !/^\/(gioi-thieu|qa)(\/|$)/.test(path);
  return handler(request, response, route ? spa : options);
}).listen(port, '0.0.0.0', () => console.log('WeirdChess frontend listening on', port));
