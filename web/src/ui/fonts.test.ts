import { describe, expect, it } from 'vitest';

type Fs = {
  readdirSync: (dir: string, options: { recursive: true }) => string[];
  readFileSync: (path: string, encoding: 'utf8') => string;
};

const fs = async () => (await import(/* @vite-ignore */ 'node:fs' as string)) as Fs;
/** Phông lạ: tên phông viết thẳng hoặc họ phông chung của trình duyệt. */
const FOREIGN = /\b(monospace|serif|sans-serif|system-ui|cursive|fantasy)\b|['"][A-Za-z]/;

describe('phông chữ', () => {
  it('CSS chỉ dùng 2 bộ phông của web qua --font-pixel và --font-body', async () => {
    const { readdirSync, readFileSync } = await fs();
    const files = readdirSync('src', { recursive: true }).map((p) => p.replaceAll('\\', '/')).filter((p) => p.endsWith('.css'));
    expect(files).toContain('ui/theme.css');
    const bad = files.flatMap((path) =>
      readFileSync(`src/${path}`, 'utf8').split('\n').flatMap((line, i) => {
        // Chỗ khai báo phông (@font-face, token --font-*) được phép nêu tên phông.
        if (/@font-face|--font-(pixel|body)\s*:/.test(line)) return [];
        const value = line.match(/font(?:-family)?\s*:\s*([^;}]*)/)?.[1];
        return value && FOREIGN.test(value) ? [`${path}:${i + 1}: ${line.trim()}`] : [];
      }),
    );
    expect(bad).toEqual([]);
  });

  it('nút, ô nhập và code thừa hưởng phông của trang', async () => {
    const theme = (await fs()).readFileSync('src/ui/theme.css', 'utf8');
    expect(theme).toContain(':where(.wc) :where(button, input, select, textarea, optgroup) { font-family: inherit; }');
    expect(theme).toContain(':where(.wc) :where(code, kbd, samp, pre, tt) { font-family: var(--font-body);');
  });
});
