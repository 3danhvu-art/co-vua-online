import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function introDevDirectoryIndexes(): Plugin {
    return {
        name: 'intro-dev-directory-indexes',
        configureServer(server) {
            // Cloudflare and Vite preview resolve directory indexes; Vite dev's public middleware does not.
            const intro = /^(\/gioi-thieu\/(?:en-US\/|en-GB\/|de\/|zh-CN\/|zh-TW\/)?)(\?.*)?$/;
            server.middlewares.use((req, _res, next) => {
                if (req.url && (req.method === 'GET' || req.method === 'HEAD')) {
                    req.url = req.url.replace(intro, '$1index.html$2');
                }
                next();
            });
        },
    };
}

export default defineConfig({ plugins: [react(), introDevDirectoryIndexes()] });
