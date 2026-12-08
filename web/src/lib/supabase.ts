import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** null khi chưa cấu hình: web vẫn chơi chung máy được. */
export const supabase = url && key ? createClient(url, key) : null;
export const serverUrl = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';
