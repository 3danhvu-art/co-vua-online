/** Landing, sign-in, main menu and settings. Presentational; callbacks come from the app. */
import { type FormEvent, type ReactNode, useState } from 'react';
import { Icon, Panel, PixelAvatar, ThemeToggle, TopBar } from './components';
import { ABILITY, artIcon, type AbilityCode, type PieceCode } from './game-data';
import type { Theme, ThemeChoice } from './theme';
import { Link, NavLink } from 'react-router';
import './board.css';
import './pages.css';

type Chrome = { theme: Theme; onToggleTheme: () => void };
type Art = { pieceSrc: (code: PieceCode) => string };

function Nav({ signedIn }: { signedIn: boolean }) {
  const links: [string, string][] = signedIn
    ? [['/menu', 'Chơi'], ['/settings', 'Cài đặt']]
    : [['/', 'Trang chủ'], ['/login', 'Đăng nhập']];
  return (
    <nav className="wc-nav" aria-label="Chính">
      {links.map(([to, text]) => (
        <NavLink key={to} to={to} end>{text}</NavLink>
      ))}
    </nav>
  );
}

/* ================= Landing (trang chủ) ================= */
/* Layout after the owner's Day mockup (hero + framed board, ticker, numbered sections,
   theme band, call-to-action band). Copy and features follow the WeirdChess spec. */

const TICKER = ['Ability cho từng quân', 'Thẻ phép thay nước đi', 'Thời tiết đổi bàn cờ', 'Phép không giết được Vua'];

export function Landing({ theme, onToggleTheme, pieceSrc }: Chrome & Art) {
  const pick = (t: Theme) => t !== theme && onToggleTheme();
  return (
    <div className="wc-shell wcp-home">
      <TopBar
        middle={
          <nav className="wc-nav" aria-label="Trang chủ">
            <a href="#khac">Có gì khác</a>
            <a href="#che-do">Chế độ chơi</a>
            <a href="#giao-dien">Giao diện</a>
          </nav>
        }
        actions={
          <>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <Link className="wc-btn ghost wcp-hide-s" to="/login">Đăng nhập</Link>
            <Link className="wc-btn primary" to="/login">Chơi ngay</Link>
          </>
        }
      />
      <main>
        <section className="wcp-hero">
          <div className="wcp-hero-copy">
            <span className="wc-chip">♟ cờ vua · nhưng có chiêu</span>
            <h1>Cờ vua,<br /><span className="wcp-hl">nhưng quân nào</span><br />cũng có chiêu.</h1>
            <p className="wcp-lead">
              Luật cờ giữ nguyên. Mỗi quân mang tối đa hai ability, bạn cầm thêm thẻ phép, và cứ vài lượt bàn cờ lại đổi thời tiết.
            </p>
            <div className="wcp-cta">
              <Link className="wc-btn primary big" to="/login">▶ Chơi online</Link>
              <Link className="wc-btn big" to="/weird">Chơi thử, không cần tài khoản</Link>
            </div>
            <p className="wcp-small">Thích cờ thường? Chế độ Cổ điển vẫn có, với Elo riêng.</p>
          </div>
          <HeroScene pieceSrc={pieceSrc} />
        </section>

        <div className="wcp-ticker" aria-hidden>
          <div>
            {[...TICKER, ...TICKER, ...TICKER].map((t, i) => <span key={i}>✦ {t}</span>)}
          </div>
        </div>

        <section className="wcp-section" id="khac" aria-labelledby="khac-t">
          <header className="wcp-section-head">
            <span className="wc-kicker">01 · Có gì khác</span>
            <h2 id="khac-t">Vẫn là cờ vua. Chỉ thêm vài chiêu.</h2>
          </header>
          <div className="wcp-features">
            <Feature title="Ability cho từng quân" art={
              <div className="wcp-art green">
                <img className="px wcp-art-piece" src={pieceSrc('wn')} alt="" />
                <span className="wcp-icons">{(['range', 'block', 'slow', 'drag'] as const).map((a) => <span key={a} className={`wc-badge wc-ab-${a}`} title={ABILITY[a].name} />)}</span>
              </div>
            }>
              Tầm xa, Chặn, Làm chậm, Kéo theo. Lắp cho tối đa 10 quân, ít nhất 4 tốt. Đối thủ luôn thấy quân nào có gì.
            </Feature>
            <Feature title="Thẻ phép thay nước đi" art={
              <div className="wcp-art cream">
                {(['shield', 'freeze', 'teleport'] as const).map((c) => <img key={c} className="px wcp-art-card" src={`/art/cards/${c}.png`} alt="" />)}
              </div>
            }>
              Mang bộ 10 lá vào trận. Ăn quân để tích năng lượng, 3 điểm đổi 1 lá. Dùng lá là hết lượt.
            </Feature>
            <Feature title="Thời tiết đổi bàn cờ" art={
              <div className="wcp-art tiles">
                {Array.from({ length: 9 }, (_, i) => <i key={i} className={{ 1: 'lava', 5: 'ice', 6: 'portal' }[i] ?? ''} />)}
              </div>
            }>
              Kỷ Băng Hà, Dung Nham, Cổng Không Gian. Báo trước một lượt, chạy ba lượt. Chọn board skill để kháng hoặc tận dụng.
            </Feature>
          </div>
        </section>

        <section className="wcp-section" id="che-do" aria-labelledby="che-do-t">
          <header className="wcp-section-head">
            <span className="wc-kicker">02 · Chế độ chơi</span>
            <h2 id="che-do-t">Chọn cách bạn muốn đấu.</h2>
          </header>
          <div className="wcp-modes">
            <Mode href="/login" piece="wk" title="Xếp hạng Weird" hot pieceSrc={pieceSrc}>Ability, thẻ phép và thời tiết. Elo Weird riêng.</Mode>
            <Mode href="/login" piece="wr" title="Xếp hạng Cổ điển" pieceSrc={pieceSrc}>Cờ vua thường, ghép đối thủ cùng trình.</Mode>
            <Mode href="/local" piece="wp" title="Chơi chung máy" pieceSrc={pieceSrc}>Hai người, một màn hình. Có cả Weird.</Mode>
            <Mode href="/bot" piece="wb" title="Chơi với máy" pieceSrc={pieceSrc}>Luyện với Stockfish, chế độ Cổ điển.</Mode>
            <Mode href="/puzzles" piece="wn" title="Bài tập chiến thuật" pieceSrc={pieceSrc}>Giải đòn chiến thuật và chiếu hết theo độ khó.</Mode>
            <Mode href="/courses" piece="wq" title="Khóa học cơ bản" pieceSrc={pieceSrc}>5 chặng tương tác từ luật FIDE, khai cuộc, phòng thủ đến tàn cuộc.</Mode>
          </div>
        </section>

        <section className="wcp-section" id="giao-dien" aria-labelledby="giao-dien-t">
          <div className="wcp-band">
            <div>
              <span className="wc-kicker">03 · Sáng hay tối?</span>
              <h2 id="giao-dien-t">Hai giao diện, một bộ quân.</h2>
              <p>Bàn cỏ cho ban ngày, bàn đá tím cho ván đêm khuya. Đổi bằng nút trên thanh menu, hoặc bấm thử bên cạnh.</p>
            </div>
            <div className="wcp-minis">
              {(['light', 'dark'] as const).map((t) => (
                <button key={t} className={`wcp-mini t-${t}`} aria-pressed={theme === t} onClick={() => pick(t)}>
                  <span className="wcp-mini-board" aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => (
                      <i key={i}>{i === 1 && <img className="px" src={pieceSrc('bp')} alt="" />}{i === 6 && <img className="px" src={pieceSrc('wn')} alt="" />}</i>
                    ))}
                  </span>
                  <span>{t === 'light' ? 'Sáng · Bàn cỏ' : 'Tối · Bàn đá'}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="wcp-final">
          <div className="wcp-final-pieces" aria-hidden>
            <img className="px" src={pieceSrc('bk')} alt="" />
            <img className="px wcp-lift" src={pieceSrc('wk')} alt="" />
          </div>
          <h2>Sẵn sàng cho một ván có chiêu?</h2>
          <Link className="wc-btn big" to="/login">▶ Chơi ngay, miễn phí</Link>
          <p>Một luật không đổi: phép không bao giờ giết được Vua. Ván chỉ kết thúc bằng chiếu hết, đầu hàng hoặc hết giờ, như cờ vua thật.</p>
        </section>
      </main>
      <footer className="wcp-foot">
        <span className="wcp-foot-logo">WeirdChess</span>
        <span>Chơi với máy dùng Stockfish.js (GPLv3)</span>
      </footer>
    </div>
  );
}

function Feature({ title, art, children }: { title: string; art: ReactNode; children: ReactNode }) {
  return (
    <article className="wc-panel wcp-feature">
      <div aria-hidden>{art}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </article>
  );
}

function Mode({ href, piece, title, hot, children, pieceSrc }: Art & {
  href: string; piece: PieceCode; title: string; hot?: boolean; children: ReactNode;
}) {
  return (
    <Link className={`wcp-mode${hot ? ' hot' : ''}`} to={href}>
      <img className="px" src={pieceSrc(piece)} alt="" width={80} height={80} />
      <b>{title}</b>
      <span>{children}</span>
    </Link>
  );
}

/** Hero: 6x6 corner of a game. A knight jumps at a pawn with Chặn, bounces off, the turn passes. */
const SCENE: (PieceCode | null)[][] = [
  ['br', null, null, 'bq', 'bk', null],
  ['bp', 'bp', null, null, 'bp', 'bp'],
  [null, null, 'bn', 'bp', null, null],
  [null, null, null, 'wp', null, null],
  ['wp', null, null, null, 'wb', null],
  ['wr', null, null, null, 'wk', null],
];
const SCENE_FX: Record<string, string> = { '25': 'lava', '31': 'lava', '22': 'ice' };
const SCENE_AB: Record<string, AbilityCode> = { '11': 'slow', '23': 'block', '44': 'range', '40': 'drag' };

function HeroScene({ pieceSrc }: Art) {
  return (
    <figure className="wcp-scene" aria-label="Mã trắng nhảy vào ăn Tốt đen có Chặn, bị chặn lại và mất lượt">
      <div className="wcp-scene-board">
        {SCENE.flatMap((row, r) =>
          row.map((piece, c) => {
            const sq = `${r}${c}`;
            return (
              <div key={sq} className={`wcp-sq ${(r + c) % 2 === 0 ? 'l' : 'd'}${sq === '23' ? ' target' : ''}`}>
                {SCENE_FX[sq] && <span className={`wcb-fx ${SCENE_FX[sq]}`} />}
                {piece && <img className="px" src={pieceSrc(piece)} alt="" />}
                {SCENE_AB[sq] && <span className="wc-badges"><span className={`wc-badge wc-ab-${SCENE_AB[sq]}`} /></span>}
              </div>
            );
          }),
        )}
        <div className="wcp-anim">
          <img className="px wcp-knight" src={pieceSrc('wn')} alt="" />
          <span className="wcp-shield" aria-hidden />
          <span className="wcp-pop" aria-hidden>Chặn!</span>
        </div>
      </div>
      <div className="wc-panel wcp-callout a">
        <span className="wc-kicker">Ability · Tốt</span>
        <b>{ABILITY.block.name}</b>
        <span>{ABILITY.block.text}</span>
      </div>
      <div className="wc-panel wcp-callout b">
        <span className="wcp-callout-icon" aria-hidden>❄</span>
        <span><b>Mã đen bị Đóng Băng</b><span>Không đi được lượt kế</span></span>
      </div>
    </figure>
  );
}

/* ================= Sign in ================= */

export type AuthSubmit = { mode: 'signin' | 'signup'; name: string; email: string; password: string };

export function Login({ theme, onToggleTheme, pieceSrc, onSubmit, error, notice, busy }: Chrome & Art & {
  onSubmit: (data: AuthSubmit) => void;
  error?: string | null;
  notice?: string | null;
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
      <TopBar middle={<Nav signedIn={false} />} actions={<ThemeToggle theme={theme} onToggle={onToggleTheme} />} />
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
            {notice && <p className="wc-hint" role="status">{notice}</p>}
            <button className="wc-btn primary big" type="submit" disabled={busy}>
              {busy ? 'Đang gửi…' : signup ? 'Tạo tài khoản' : 'Đăng nhập'}
            </button>
          </form>
          <p className="wcp-auth-alt">Chỉ muốn thử? <Link to="/local">Chơi chung máy, không cần tài khoản</Link></p>
        </section>
      </main>
    </div>
  );
}

/* ================= Main menu ================= */

export type MenuProps = Chrome & {
  profile: { name: string; ratingWeird: number | null; ratingClassic: number };
  weirdRanked?: boolean;
  searching: number | null;
  onSearch: () => void;
  onCancel: () => void;
  connected: boolean;
  onRetry?: () => void;
  notice?: string | null;
};

export function Menu({ theme, onToggleTheme, profile, weirdRanked = false, searching, onSearch, onCancel, connected, onRetry, notice }: MenuProps) {
  const [picked, setPicked] = useState<'weird' | 'classic'>('classic');
  const weird = weirdRanked && picked === 'weird';
  return (
    <div className="wc-shell">
      <TopBar actions={<ThemeToggle theme={theme} onToggle={onToggleTheme} />} />
      <main className="wcp-menu">
        <div className="wcp-ranked">
          <section className="wc-panel wcp-profile">
            <PixelAvatar name={profile.name} size={64} />
            <div>
              <h1 className="wcp-hello">{profile.name}</h1>
              <p className="wcp-ratings">
                <span>Weird <b>{profile.ratingWeird ?? '—'}</b></span>
                <span>Cổ điển <b>{profile.ratingClassic}</b></span>
              </p>
            </div>
          </section>

          <section className="wc-panel wcp-play" aria-labelledby="play-title">
            <h2 id="play-title">Trận xếp hạng</h2>
            {notice && <p className="wc-hint" role="status">{notice}</p>}
            <fieldset className="wc-seg" aria-label="Chế độ">
              <label>
                <input type="radio" name="mode" checked={weird} disabled={!weirdRanked} onChange={() => setPicked('weird')} />
                <span>Weird{!weirdRanked && ' · Sắp có'}</span>
              </label>
              <label><input type="radio" name="mode" checked={!weird} onChange={() => setPicked('classic')} /><span>Cổ điển</span></label>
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
            {!connected && (
              <p className="wc-error" role="alert">
                {onRetry ? 'Không kết nối được máy chủ.' : 'Chưa kết nối được máy chủ. Đang thử lại…'}
                {onRetry && <> <button className="wc-btn" onClick={onRetry}>Thử lại</button></>}
              </p>
            )}
          </section>
        </div>

        <nav className="wc-panel wcp-lobby-nav" aria-labelledby="lobby-navigation">
          <h2 className="wc-panel-title" id="lobby-navigation">Điều hướng</h2>
          <div className="wcp-nav-group" role="group" aria-labelledby="lobby-play">
            <h3 id="lobby-play">Thi đấu</h3>
            <NavLink to="/menu" end><img src="/art/pieces/wk.png" alt="" />Sảnh xếp hạng</NavLink>
            <Link to="/local"><img src="/art/pieces/wp.png" alt="" />Cờ thường chung máy</Link>
          </div>
          <div className="wcp-nav-group" role="group" aria-labelledby="lobby-practice">
            <h3 id="lobby-practice">Học &amp; luyện tập</h3>
            <Link to="/bot"><img src="/art/pieces/wb.png" alt="" />Chơi với máy</Link>
            <Link to="/coach"><img src="/art/pieces/wk.png" alt="" />Đấu cùng HLV</Link>
            <Link to="/puzzles"><img src="/art/pieces/wn.png" alt="" />Bài tập (Puzzle)</Link>
            <Link to="/courses"><img src="/art/pieces/wq.png" alt="" />Khóa học</Link>
          </div>
          <div className="wcp-nav-group" role="group" aria-labelledby="lobby-tools">
            <h3 id="lobby-tools">Công cụ &amp; cài đặt</h3>
            <Link to="/analysis"><img src="/art/pieces/wr.png" alt="" />Bàn phân tích</Link>
            <Link to="/editor"><img src="/art/pieces/wr.png" alt="" />Xếp bàn cờ</Link>
            <Link to="/history"><img src={artIcon('slow')} alt="" />Lịch sử</Link>
            <Link to="/settings"><Icon name="gear" />Cài đặt</Link>
          </div>
        </nav>

        <section className="wc-panel wcp-lobby-weird" aria-labelledby="lobby-weird">
          <h2 className="wc-panel-title" id="lobby-weird">Kỹ năng Weird</h2>
          <ul className="wcp-lobby-abilities">
            {(Object.keys(ABILITY) as AbilityCode[]).map((code) => (
              <li key={code}><img src={artIcon(code)} alt="" />{ABILITY[code].name}</li>
            ))}
          </ul>
          <Link className="wc-btn" to="/weird">Thử bộ kỹ năng</Link>
          <div className="wcp-lobby-grimoire">
            <h3>Grimoire <small>Sắp có</small></h3>
            <p>Tự lắp kỹ năng, chọn bộ thẻ phép và kỹ năng bàn cờ.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ================= Settings ================= */

export type Settings = { motion: 'system' | 'reduce' | 'full'; shake: boolean; coords: boolean; confirmResign: boolean; moveEffects: boolean };

export function SettingsPage({ theme, onToggleTheme, themeChoice, onTheme, settings, onChange, name, onSignOut, backTo }: Chrome & {
  themeChoice: ThemeChoice;
  onTheme: (c: ThemeChoice) => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  name?: string;
  onSignOut?: () => void;
  backTo: string;
}) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return (
    <div className="wc-shell">
      <TopBar
        middle={<Nav signedIn={name !== undefined} />}
        actions={
          <>
            <Link className="wc-btn" to={backTo}><Icon name="back" />Quay lại</Link>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main className="wcp-settings">
        <h1>Cài đặt</h1>
        <Panel title="Giao diện">
          <fieldset className="wcp-themes">
            <legend className="wc-hint">Chủ đề màu. Lưu trên máy này.</legend>
            {([['dark', 'Tối', 'Bàn đá tím cho ván đêm khuya'], ['light', 'Sáng', 'Bàn cỏ ấm áp ban ngày'], ['system', 'Theo máy', 'Đổi theo cài đặt hệ thống']] as const).map(([value, label, note]) => (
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
          <Switch label="Hiệu ứng đánh giá nước đi" checked={settings.moveEffects} onChange={(v) => set('moveEffects', v)} />
          <p className="wc-hint">Áp dụng cho hiệu ứng mũi tên và tia sáng khi đi nước Thiên tài.</p>
        </Panel>

        <Panel title="Bàn cờ">
          <Switch label="Hiện toạ độ a–h, 1–8" checked={settings.coords} onChange={(v) => set('coords', v)} />
          <Switch label="Hỏi lại trước khi đầu hàng" checked={settings.confirmResign} onChange={(v) => set('confirmResign', v)} />
          <p className="wc-hint">Đi quân bằng kéo-thả hoặc bấm quân rồi bấm ô đích. Trong bàn Weird, dùng phím mũi tên để di chuyển và Enter để chọn.</p>
        </Panel>

        {name !== undefined && (
          <Panel title="Tài khoản">
            <p className="wcp-account"><PixelAvatar name={name} size={40} /> Đang đăng nhập: <b>{name}</b></p>
            {onSignOut && <button className="wc-btn danger" onClick={onSignOut}>Đăng xuất</button>}
          </Panel>
        )}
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
