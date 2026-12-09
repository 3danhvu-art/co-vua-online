import { type FormEvent, useState } from 'react';

type AuthResult = { data: { session: unknown }; error: { message: string; code?: string } | null };

export type Auth = {
  signInWithPassword(input: { email: string; password: string }): Promise<AuthResult>;
  signUp(input: {
    email: string;
    password: string;
    options: { data: { display_name: string }; emailRedirectTo: string };
  }): Promise<AuthResult>;
};

const ERRORS: Record<string, string> = {
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  email_not_confirmed: 'Bạn chưa xác nhận email.',
  user_already_exists: 'Email này đã được đăng ký.',
  weak_password: 'Mật khẩu quá yếu.',
  email_address_not_authorized: 'Máy chủ email thử nghiệm không gửi được đến địa chỉ này.',
  over_email_send_rate_limit: 'Đã gửi quá nhiều email, hãy thử lại sau.',
  unexpected_failure: 'Không đăng ký được. Tên hiển thị có thể đã được dùng.',
};
const NAME_TAKEN = 'Tên hiển thị này đã có người dùng, hãy chọn tên khác.';

// Supabase Auth gói lỗi trigger tạo hồ sơ (thường là tên trùng) thành câu chung này.
const messageOf = (error: { message: string; code?: string }) =>
  ERRORS[error.code ?? ''] ?? (error.message === 'Database error saving new user' ? ERRORS.unexpected_failure : error.message);

type Props = {
  auth: Auth;
  /** Hỏi trước tên hiển thị đã có người dùng chưa; lỗi mạng thì cứ thử đăng ký. */
  nameTaken?: (name: string) => Promise<boolean>;
};

export default function AuthForm({ auth, nameTaken }: Props) {
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const displayName = name.trim();
    if (registering && (displayName.length < 3 || displayName.length > 20)) {
      setError('Tên hiển thị cần 3 đến 20 ký tự.');
      return;
    }
    setBusy(true);
    try {
      if (registering && nameTaken && (await nameTaken(displayName).catch(() => false))) {
        setError(NAME_TAKEN);
        return;
      }
      const { data, error } = registering
        ? await auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName }, emailRedirectTo: window.location.origin },
          })
        : await auth.signInWithPassword({ email, password });
      if (error) setError(messageOf(error));
      else if (!data.session) setMessage('Mở email và bấm liên kết xác nhận, sau đó đăng nhập.');
    } catch {
      setError('Không kết nối được. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth" onSubmit={submit}>
      <h2>{registering ? 'Đăng ký' : 'Đăng nhập để chơi online'}</h2>
      {registering && (
        <label>
          Tên hiển thị
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
      )}
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        Mật khẩu
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={registering ? 'new-password' : 'current-password'}
          minLength={registering ? 8 : undefined}
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}
      <button type="submit" disabled={busy}>{registering ? 'Đăng ký' : 'Đăng nhập'}</button>
      <button type="button" className="link" onClick={() => setRegistering(!registering)}>
        {registering ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
      </button>
    </form>
  );
}
