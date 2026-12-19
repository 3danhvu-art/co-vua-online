import { CLOUD_RUN_WEB_ORIGIN } from 'shared';

// Chỉ dùng cấu hình công khai của bản production tại đúng địa chỉ Cloud Run này.
// Giữ cặp URL và publishable key cùng dự án, không trộn với cấu hình riêng.
const cloudRun = {
  url: 'https://xvxswivvjfdcovpeuwfk.supabase.co',
  key: 'sb_publishable_HTETvVXZTeymb_3eYN6fRw_1i1lqnaJ',
  serverUrl: 'https://co-vua-online-server-2hdf.onrender.com',
};

export function onlineConfig(origin: string | undefined, env: {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SERVER_URL?: string;
}) {
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  const serverUrl = env.VITE_SERVER_URL?.trim();
  if (origin === CLOUD_RUN_WEB_ORIGIN && !url && !key && !serverUrl) return cloudRun;
  return { url, key, serverUrl: serverUrl || 'http://localhost:3001' };
}
