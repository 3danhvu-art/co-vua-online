import type { MessageKey } from '../i18n/messages/vi';
import type { AuthSubmit } from '../ui/pages';

type AuthResult = {
  data: { session: unknown; user?: { identities?: unknown[] | null } | null };
  error: { message: string; code?: string } | null };

export type Auth = {
  signInWithPassword(input: { email: string; password: string }): Promise<AuthResult>;
  signUp(input: {
    email: string;
    password: string;
    options: { data: { display_name: string }; emailRedirectTo: string };
  }): Promise<AuthResult>;
};

export const ERRORS: Partial<Record<string, MessageKey>> = {
  invalid_credentials: 'incorrectEmailOrPassword',
  email_not_confirmed: 'youHaveNotVerifiedYour',
  user_already_exists: 'thisEmailIsAlreadyRegistered',
  weak_password: 'thePasswordIsTooWeak',
  email_address_not_authorized: 'theTestMailServerCannot',
  email_address_invalid: 'invalidEmailAddress',
  over_email_send_rate_limit: 'tooManyEmailsSentTry',
  over_request_rate_limit: 'tooManyRequestsTryLater',
  unexpected_failure: 'couldNotCreateAnAccount',
};

export async function submitAuth(
  auth: Auth,
  data: AuthSubmit,
): Promise<{ error: MessageKey | null; notice: MessageKey | null }> {
  try {
    const { data: result, error } =
      data.mode === 'signup'
        ? await auth.signUp({
            email: data.email,
            password: data.password,
            options: { data: { display_name: data.name }, emailRedirectTo: window.location.origin },
          })
        : await auth.signInWithPassword({ email: data.email, password: data.password });
    if (error) return { error: ERRORS[error.code ?? ''] ?? 'authError', notice: null };
    // Supabase không báo lỗi khi đăng ký lại một email đã xác nhận (chống dò email):
    // trả về user giả với identities rỗng và KHÔNG gửi email nào. Báo cho người dùng
    // thay vì bảo họ đi kiểm tra một email không bao giờ tới.
    if (data.mode === 'signup' && Array.isArray(result.user?.identities) && result.user.identities.length === 0) {
      return { error: 'thisEmailIsAlreadyRegistered', notice: null };
    }
    if (!result.session) return { error: null, notice: 'verifyEmailNotice' };
    return { error: null, notice: null };
  } catch {
    return { error: 'connectionFailed', notice: null };
  }
}
