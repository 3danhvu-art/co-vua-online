import type { AuthSubmit } from '../ui/pages';

type AuthResult = { data: { session: unknown }; error: { message: string; code?: string } | null };

export type Auth = {
  signInWithPassword(input: { email: string; password: string }): Promise<AuthResult>;
  signUp(input: {
    email: string;
    password: string;
    options: { data: { display_name: string }; emailRedirectTo: string };
  }): Promise<AuthResult>;
};

export const ERRORS: Record<string, string> = {
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  email_not_confirmed: 'Bạn chưa xác nhận email.',
  user_already_exists: 'Email này đã được đăng ký.',
  weak_password: 'Mật khẩu quá yếu.',
  email_address_not_authorized: 'Máy chủ email thử nghiệm không gửi được đến địa chỉ này.',
  over_email_send_rate_limit: 'Đã gửi quá nhiều email, hãy thử lại sau.',
  unexpected_failure: 'Không đăng ký được. Tên hiển thị có thể đã được dùng.',
};

export async function submitAuth(
  auth: Auth,
  data: AuthSubmit,
): Promise<{ error: string | null; notice: string | null }> {
  try {
    const { data: result, error } =
      data.mode === 'signup'
        ? await auth.signUp({
            email: data.email,
            password: data.password,
            options: { data: { display_name: data.name }, emailRedirectTo: window.location.origin },
          })
        : await auth.signInWithPassword({ email: data.email, password: data.password });
    if (error) return { error: ERRORS[error.code ?? ''] ?? error.message, notice: null };
    if (!result.session) return { error: null, notice: 'Mở email và bấm liên kết xác nhận, sau đó đăng nhập.' };
    return { error: null, notice: null };
  } catch {
    return { error: 'Không kết nối được. Hãy thử lại.', notice: null };
  }
}
