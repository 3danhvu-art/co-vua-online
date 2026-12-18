import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

for (const key of ['VITE_SERVER_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']) {
  if (process.env[key]?.trim()) throw new Error(`Guest Beta must not define ${key}`);
}

export default defineConfig({
  plugins: [
    {
      name: 'guest-beta-no-skin-styles',
      enforce: 'pre',
      transform(code, id) {
        if (/\/web\/src\/styles\.css$/.test(id)) {
          const theme = readFileSync(new URL('./src/ui/theme.css', import.meta.url), 'utf8')
            .split('\n').filter(line => !line.includes("@import './skins/") && !line.includes('/art/wallpapers/'))
            .join('\n').replace("@import './chrome.css';", "@import './ui/chrome.css';");
          return code.replace("@import './ui/theme.css';", () => theme);
        }
      },
    },
    react(),
  ],
  envDir: false,
  publicDir: false,
  build: {
    outDir: 'dist-beta-guest',
    emptyOutDir: true,
    rolldownOptions: { input: fileURLToPath(new URL('./beta-guest.html', import.meta.url)) },
  },
});
