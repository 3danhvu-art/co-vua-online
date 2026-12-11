import { expect, it } from 'vitest';

type Fs = {
  readdirSync: (dir: string, options: { recursive: true }) => string[];
  readFileSync: (path: string, encoding: 'utf8') => string;
};

const ALLOWED = (path: string) => path === 'ui/theme.css' || path.startsWith('ui/skins/');
const MARK = '/* fixed: theme preview */';
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const NEUTRAL = /^\s*(0\s*,\s*0\s*,\s*0|255\s*,\s*255\s*,\s*255|0\s+0\s+0|255\s+255\s+255)\b/;

function hasColor(line: string): boolean {
  if (HEX.test(line)) return true;
  for (const match of line.matchAll(/rgba?\(([^)]*)\)/g)) if (!NEUTRAL.test(match[1]!)) return true;
  return false;
}

it('màu trong CSS đi qua token của theme.css để skin ghi đè được', async () => {
  const { readdirSync, readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as Fs;
  const files = readdirSync('src', { recursive: true }).map((path) => path.replaceAll('\\', '/')).filter((path) => path.endsWith('.css'));
  expect(files).toContain('analysis/analysis.css');
  const offenders = files.filter((path) => !ALLOWED(path)).flatMap((path) =>
    readFileSync(`src/${path}`, 'utf8').split('\n').flatMap((line, i) =>
      hasColor(line) && !line.includes(MARK) ? [`${path}:${i + 1}: ${line.trim()}`] : []),
  );
  expect(offenders).toEqual([]);
});
