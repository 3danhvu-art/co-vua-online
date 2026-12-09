import { type FormEvent, useState } from 'react';
import { type Auth, submitAuth } from './app/auth';

export default function AuthForm({ auth }: { auth: Auth }) {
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
    const result = await submitAuth(auth, {
      mode: registering ? 'signup' : 'signin',
      name: displayName,
      email,
      password,
    });
    setError(result.error);
    setMessage(result.notice);
    setBusy(false);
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
