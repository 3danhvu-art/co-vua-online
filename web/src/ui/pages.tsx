/** Landing, sign-in, main menu and settings. Presentational; callbacks come from the app. */
import { type FormEvent, type ReactNode, useState } from 'react';
import { Icon, Panel, PixelAvatar, ThemeToggle, TopBar } from './components';
import { ABILITY, type PieceCode } from './game-data';
import type { Theme, ThemeChoice } from './theme';
import './pages.css';

type Chrome = { theme: Theme; onToggleTheme: () => void };
type Art = { pieceSrc: (code: PieceCode) => string };

function Nav({ current, signedIn }: { current: string; signedIn: boolean }) {
  const links: [string, string][] = signedIn
    ? [['#/menu', 'Chơi'], ['#/settings', 'Cài đặt']]
    : [['#/', 'Trang chủ'], ['#/login', 'Đăng nhập']];
  return (
    <nav className="wc-nav" aria-label="Chính">
      {links.map(([href, text]) => (
        <a key={href} href={href} aria-current={href === current ? 'page' : undefined}>{text}</a>
      ))}
    </nav>
  );
}

/* ================= Landing (trang chủ) ================= */

export function Landing({ theme, onToggleTheme, pieceSrc }: Chrome & Art) {
  return (
    <div className="wc-shell">
      <TopBar middle={<Nav current="#/" signedIn={false} />} actions={<ThemeToggle theme={theme} onToggle={onToggleTheme} />} />
      <main className="wcp-landing">
        <section className="wcp-hero">
          <div className="wcp-hero-copy">
            <h1>Cờ vua, nhưng quân nào cũng có chiêu.</h1>
            <p className="wcp-lead">
              Luật cờ giữ nguyên. Mỗi quân mang tối đa hai ability, bạn cầm thêm thẻ phép, và cứ vài lượt bàn cờ lại đổi thời tiết.
            </p>
            <div className="wcp-cta">
              <a className="wc-btn primary big" href="#/login">Chơi online</a>
              <a className="wc-btn big" href="#/match">Chơi thử, không cần tài khoản</a>
            </div>
            <p className="wcp-small">Thích cờ thường? Chế độ Cổ điển vẫn có, với Elo riêng.</p>
          </div>
          <HeroScene pieceSrc={pieceSrc} />
        </section>

        <section className="wcp-features" aria-label="Có gì khác">
          <Feature title="Ability cho từng quân" art={<span className="wcp-badges">{(['range', 'block', 'slow', 'drag'] as const).map((a) => <span key={a} className={`wc-badge wc-ab-${a}`}>{ABILITY[a].mark}</span>)}</span>}>
            Tầm xa, Chặn, Làm chậm, Kéo theo. Lắp cho tối đa 10 quân, ít nhất 4 tốt. Đối thủ luôn thấy quân nào có gì.
          </Feature>
          <Feature title="Thẻ phép thay nước đi" art={<span className="wcp-mini-cards"><i>◆</i><i>✱</i><i>⇄</i></span>}>
            Mang bộ 10 lá vào trận. Ăn quân để tích năng lượng, 3 điểm đổi 1 lá. Dùng lá là hết lượt.
          </Feature>
          <Feature title="Thời tiết đổi bàn cờ" art={<span className="wcp-weathers"><i className="w-ice" /><i className="w-lava" /><i className="w-portal" /></span>}>
            Kỷ Băng Hà, Dung Nham, Cổng Không Gian. Báo trước một lượt, chạy ba lượt. Chọn board skill để kháng hoặc tận dụng.
          </Feature>
        </section>

        <section className="wcp-rule wc-panel">
          <h2>Một luật không đổi</h2>
          <p>Phép không bao giờ giết được Vua. Ván chỉ kết thúc bằng chiếu hết, đầu hàng hoặc hết giờ, như cờ vua thật.</p>
        </section>
      </main>
      <footer className="wcp-foot">
        <span>WeirdChess</span>
        <span>Chơi với máy dùng Stockfish.js (GPLv3)</span>
      </footer>
    </div>
  );
}

function Feature({ title, art, children }: { title: string; art: ReactNode; children: ReactNode }) {
  return (
    <article className="wcp-feature">
      <div className="wcp-feature-art" aria-hidden>{art}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

/** Looping 4x3 vignette: a knight jumps at a pawn with Chặn, bounces off, the turn passes. */
function HeroScene({ pieceSrc }: Art) {
  const layout: (PieceCode | null)[][] = [
    [null, 'bk', null, null],
    [null, null, 'bp', null],
    [null, null, null, null],
    [null, 'wn', null, 'wk'],
  ];
  return (
    <figure className="wcp-scene" aria-label="Mã trắng nhảy vào ăn Tốt đen có Chặn, bị chặn lại và mất lượt">
      <div className="wcp-scene-board">
        {layout.flatMap((row, r) =>
          row.map((piece, c) => {
            const light = (r + c) % 2 === 0;
            const sq = `${r}${c}`;
            return (
              <div key={sq} className={`wcp-sq ${light ? 'l' : 'd'}${sq === '12' ? ' target' : ''}`}>
                {piece && piece !== 'wn' && <img className="px" src={pieceSrc(piece)} alt="" />}
                {sq === '12' && <span className="wc-badges wc-side-b wcp-scene-badge"><span className="wc-badge wc-ab-block">C</span></span>}
              </div>
            );
          }),
        )}
        <img className="px wcp-knight" src={pieceSrc('wn')} alt="" />
        <span className="wcp-shield" aria-hidden />
        <span className="wcp-pop" aria-hidden>Chặn!</span>
      </div>
      <figcaption>Tốt có <b>Chặn</b>: Mã bật lại, Trắng mất lượt.</figcaption>
    </figure>
  );
}

/* ================= Sign in ================= */

export type AuthSubmit = { mode: 'signin' | 'signup'; name: string; email: string; password: string };

export function Login({ theme, onToggleTheme, pieceSrc, onSubmit, error, busy }: Chrome & Art & {
  onSubmit: (data: AuthSubmit) => void;
  error?: string | null;
  busy?: boolean;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [local, setLocal] = useState<string | null>(null);
  const signup = mode === 'signup';

  function submit(event: FormEvent) {
    event.preventDefault();
    if (signup && (name.trim().length < 3 || name.trim().length > 20)) return setLocal('Tên hiển thị cần 3 đến 20 ký tự.');
    setLocal(null);
    onSubmit({ mode, name: name.trim(), email, password });
  }
  const message = local ?? error;

  return (
    <div className="wc-shell">
      <TopBar middle={<Nav current="#/login" signedIn={false} />} actions={<ThemeToggle theme={theme} onToggle={onToggleTheme} />} />
      <main className="wcp-auth">
        <div className="wcp-auth-art" aria-hidden>
          {(['wk', 'bq', 'wn', 'bp'] as PieceCode[]).map((p) => <img key={p} className="px" src={pieceSrc(p)} alt="" />)}
        </div>
        <section className="wc-panel wcp-auth-card">
          <div className="wcp-tabs" role="tablist" aria-label="Tài khoản">
            <button role="tab" aria-selected={!signup} onClick={() => setMode('signin')}>Đăng nhập</button>
            <button role="tab" aria-selected={signup} onClick={() => setMode('signup')}>Tạo tài khoản</button>
          </div>
          <form onSubmit={submit} className="wcp-form" noValidate>
            {signup && (
              <label className="wc-field">
                Tên hiển thị
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" required />
                <span className="wc-hint">3–20 ký tự, người khác sẽ thấy tên này.</span>
              </label>
            )}
            <label className="wc-field" data-invalid={!!message && !signup}>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="wc-field">
              Mật khẩu
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} required />
              {signup && <span className="wc-hint">Ít nhất 8 ký tự.</span>}
            </label>
            {message && <p className="wc-error" role="alert">{message}</p>}
            <button className="wc-btn primary big" type="submit" disabled={busy}>
              {busy ? 'Đang gửi…' : signup ? 'Tạo tài khoản' : 'Đăng nhập'}
            </button>
          </form>
          <p className="wcp-auth-alt">Chỉ muốn thử? <a href="#/match">Chơi chung máy, không cần tài khoản</a></p>
        </section>
      </main>
    </div>
  );
}

/* ================= Main menu ================= */

export type MenuProps = Chrome & {
  profile: { name: string; ratingWeird: number; ratingClassic: number };
  mode: 'weird' | 'classic';
  onMode: (mode: 'weird' | 'classic') => void;
  searching: number | null;
  onSearch: () => void;
  onCancel: () => void;
  connected: boolean;
};

export function Menu({ theme, onToggleTheme, profile, mode, onMode, searching, onSearch, onCancel, connected }: MenuProps) {
  const weird = mode === 'weird';
  return (
    <div className="wc-shell">
      <TopBar
        middle={<Nav current="#/menu" signedIn />}
        actions={
          <>
            <a className="wc-btn icon" href="#/settings" aria-label="Cài đặt"><Icon name="gear" /></a>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main className="wcp-menu">
        <section className="wc-panel wcp-profile">
          <PixelAvatar name={profile.name} size={64} />
          <div>
            <h1 className="wcp-hello">{profile.name}</h1>
            <p className="wcp-ratings">
              <span>Weird <b>{profile.ratingWeird}</b></span>
              <span>Cổ điển <b>{profile.ratingClassic}</b></span>
            </p>
          </div>
        </section>

        <section className="wc-panel wcp-play" aria-labelledby="play-title">
          <h2 id="play-title">Trận xếp hạng</h2>
          <fieldset className="wc-seg" aria-label="Chế độ">
            <label><input type="radio" name="mode" checked={weird} onChange={() => onMode('weird')} /><span>Weird</span></label>
            <label><input type="radio" name="mode" checked={!weird} onChange={() => onMode('classic')} /><span>Cổ điển</span></label>
          </fieldset>
          <p className="wcp-mode-note">
            {weird ? 'Ability, thẻ phép và thời tiết. Mang bộ trang bị đang lắp trong Grimoire.' : 'Cờ vua chuẩn, không phép.'}
          </p>
          {searching === null ? (
            <button className="wc-btn primary big wcp-search" onClick={onSearch} disabled={!connected}>
              Tìm trận {weird ? 'Weird' : 'Cổ điển'}
            </button>
          ) : (
            <div className="wcp-searching" role="status">
              <span className="wcp-dots" aria-hidden><i /><i /><i /></span>
              <span>Đang tìm đối thủ… {searching} giây</span>
              <button className="wc-btn" onClick={onCancel}>Huỷ tìm</button>
            </div>
          )}
          {!connected && <p className="wc-error" role="alert">Chưa kết nối được máy chủ. Đang thử lại…</p>}
        </section>

        <nav className="wcp-tiles" aria-label="Chế độ khác">
          <Tile href="#/match" title="Chơi chung máy" text="Hai người, một màn hình. Có cả Weird." />
          <Tile href="#/menu" title="Chơi với máy" text="Luyện với Stockfish, chế độ Cổ điển." />
          <Tile title="Grimoire" text="Lắp ability, chọn bộ 10 lá và board skill." soon />
          <Tile href="#/menu" title="Lịch sử" text="Xem lại các ván online đã chơi." />
        </nav>
      </main>
    </div>
  );
}

function Tile({ href, title, text, soon }: { href?: string; title: string; text: string; soon?: boolean }) {
  const body = (
    <>
      <strong>{title}</strong>
      <span>{text}</span>
      {soon && <em>Sắp có</em>}
    </>
  );
  return soon ? <div className="wcp-tile soon" aria-disabled="true">{body}</div> : <a className="wcp-tile" href={href}>{body}</a>;
}

/* ================= Settings ================= */

export type Settings = { motion: 'system' | 'reduce' | 'full'; shake: boolean; coords: boolean; confirmResign: boolean };

export function SettingsPage({ theme, onToggleTheme, themeChoice, onTheme, settings, onChange, name, onSignOut }: Chrome & {
  themeChoice: ThemeChoice;
  onTheme: (c: ThemeChoice) => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  name: string;
  onSignOut: () => void;
}) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return (
    <div className="wc-shell">
      <TopBar
        middle={<Nav current="#/settings" signedIn />}
        actions={
          <>
            <a className="wc-btn" href="#/menu"><Icon name="back" />Quay lại</a>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main className="wcp-settings">
        <h1>Cài đặt</h1>
        <Panel title="Giao diện">
          <fieldset className="wcp-themes">
            <legend className="wc-hint">Chủ đề màu. Lưu trên máy này.</legend>
            {([['dark', 'Tối', 'Đấu trường dưới ánh đuốc'], ['light', 'Sáng', 'Bàn cỏ ấm áp'], ['system', 'Theo máy', 'Đổi theo cài đặt hệ thống']] as const).map(([value, label, note]) => (
              <label key={value} className={`wcp-theme-opt t-${value}`}>
                <input type="radio" name="theme" checked={themeChoice === value} onChange={() => onTheme(value)} />
                <span className="wcp-swatch" aria-hidden><i /><i /><i /><i /></span>
                <strong>{label}</strong>
                <small>{note}</small>
              </label>
            ))}
          </fieldset>
        </Panel>

        <Panel title="Chuyển động">
          <fieldset className="wc-seg">
            <legend className="wc-hint wcp-legend">Hiệu ứng trên bàn cờ và khi chuyển màn.</legend>
            {([['system', 'Theo máy'], ['full', 'Đầy đủ'], ['reduce', 'Giảm tối đa']] as const).map(([v, l]) => (
              <label key={v}><input type="radio" name="motion" checked={settings.motion === v} onChange={() => set('motion', v)} /><span>{l}</span></label>
            ))}
          </fieldset>
          <Switch label="Rung màn khi ăn quân" checked={settings.shake} onChange={(v) => set('shake', v)} />
        </Panel>

        <Panel title="Bàn cờ">
          <Switch label="Hiện toạ độ a–h, 1–8" checked={settings.coords} onChange={(v) => set('coords', v)} />
          <Switch label="Hỏi lại trước khi đầu hàng" checked={settings.confirmResign} onChange={(v) => set('confirmResign', v)} />
          <p className="wc-hint">Đi quân bằng kéo-thả hoặc bấm quân rồi bấm ô đích. Bàn phím: phím mũi tên để di chuyển, Enter để chọn.</p>
        </Panel>

        <Panel title="Tài khoản">
          <p className="wcp-account"><PixelAvatar name={name} size={40} /> Đang đăng nhập: <b>{name}</b></p>
          <button className="wc-btn danger" onClick={onSignOut}>Đăng xuất</button>
        </Panel>
      </main>
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="wc-switch">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden />
    </label>
  );
}
