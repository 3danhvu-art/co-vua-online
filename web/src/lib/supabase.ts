import { createClient } from '@supabase/supabase-js';
import { onlineConfig } from './onlineConfig';

const config = onlineConfig(globalThis.location?.origin, {
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_SERVER_URL: import.meta.env.VITE_SERVER_URL,
});

/** null khi chưa cấu hình: web vẫn chơi chung máy được. */
export const supabase = config.url && config.key ? createClient(config.url, config.key) : null;
export const serverUrl = config.serverUrl;
