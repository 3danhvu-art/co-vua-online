import { useLocale } from '../i18n/LocaleProvider';
/** Landing, sign-in, main menu and settings. Presentational; callbacks come from the app. */
import { type FormEvent, type ReactNode, useState } from 'react';
import { GUEST_ELO_LIMIT } from '../bot/engine';
import IconStylePicker from './IconStylePicker';
import type { IconStyle } from './GameIcon';
import { Icon, Panel, PixelAvatar, ThemeToggle, TopBar } from './components';
import { ABILITY, type AbilityCode, type PieceCode } from './game-data';
import type { Theme, ThemeChoice } from './theme';
import { useSkin } from './SkinProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { WpointChip } from '../shop/WalletContext';
import { PixelScroll } from './PixelScroll';
import { Link, NavLink } from 'react-router';
import './board.css';
import './pages.css';

type Chrome = { theme: Theme; onToggleTheme: () => void };
type Art = { pieceSrc: (code: PieceCode) => string };

function Nav({ signedIn }: { signedIn: boolean }) {
  const { t } = useLocale();
  const links: [string, string][] = signedIn
    ? [['/menu', t('play')], ['/settings', t('settings')]]
    : [['/', t('pages.home')], ['/login', t('signIn')]];
  return (
    <nav className="wc-nav" aria-label={t('mainNavigation')}>
      {links.map(([to, text]) => (
        <NavLink key={to} to={to} end>{text}</NavLink>
      ))}
    </nav>
  );
}

/* ================= Landing (trang chủ) ================= */
/* Layout after the owner's Day mockup (hero + framed board, ticker, numbered sections,
   theme band, call-to-action band). Copy and features follow the WeirdChess spec. */

const TICKER = ['abilitiesForEachPiece', 'spellCardsReplaceMoves', 'weatherChangesTheBoard', 'spellsCannotTakeKings'] as const;

export function Landing({ theme, onToggleTheme, pieceSrc }: Chrome & Art) {
  const { t } = useLocale();
  const pick = (t: Theme) => t !== theme && onToggleTheme();
  return (
    <div className="wc-shell wcp-home">
      <TopBar
        middle={
          <nav className="wc-nav" aria-label={t('pages.home')}>
            <a href="#khac">{t('whatSDifferent')}</a>
            <a href="#che-do">{t('gameModes')}</a>
            <a href="#giao-dien">{t('appearance')}</a>
          </nav>
        }
        actions={
          <>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <Link className="wc-btn ghost wcp-hide-s" to="/login">{t('signIn')}</Link>
            <Link className="wc-btn primary" to="/login">{t('playNow')}</Link>
          </>
        }
      />
      <main>
        <section className="wcp-hero">
          <div className="wcp-hero-copy">
            <span className="wc-chip">{t('chessWithSpecialAbilities')}</span>
            <h1>{t('chess')}<br /><span className="wcp-hl">{t('whereEveryPiece')}</span><br />{t('canHaveATrick')}</h1>
            <p className="wcp-lead">
              {t('landingIntro')}
            </p>
            <div className="wcp-cta">
              <Link className="wc-btn primary big" to="/login">{t('playOnline')}</Link>
              <Link className="wc-btn big" to="/guest">{t('tryItWithoutAnAccount')}</Link>
            </div>
            <p className="wcp-small">{t('preferRegularChessClassicMode')}</p>
          </div>
          <HeroScene pieceSrc={pieceSrc} />
        </section>

        <div className="wcp-ticker" aria-hidden>
          <div>
            {[...TICKER, ...TICKER, ...TICKER].map((key, i) => <span key={i}>✦ {t(key)}</span>)}
          </div>
        </div>

        <section className="wcp-section" id="khac" aria-labelledby="khac-t">
          <header className="wcp-section-head">
            <span className="wc-kicker">{t('landingFeaturesSection')}</span>
            <h2 id="khac-t">{t('itSStillChessWith')}</h2>
          </header>
          <div className="wcp-features">
            <Feature title={t('abilitiesForEachPiece')} art={
              <div className="wcp-art green">
                <img className="px wcp-art-piece" src={pieceSrc('wn')} alt="" />
                <span className="wcp-icons">{(['shield', 'break', 'jump', 'boom'] as const).map((a) => <span key={a} className={`wc-badge wc-ab-${a}`} title={ABILITY[a].name} />)}</span>
              </div>
            }>
              {t('landingAbilitiesDescription')}
            </Feature>
            <Feature title={t('spellCardsReplaceMoves')} art={
              <div className="wcp-art cream">
                {(['shield', 'freeze', 'teleport'] as const).map((c) => <img key={c} className="px wcp-art-card" src={`/art/cards/${c}.png`} alt="" />)}
              </div>
            }>
              {t('landingCardsDescription')}
            </Feature>
            <Feature title={t('weatherChangesTheBoard')} art={
              <div className="wcp-art tiles">
                {Array.from({ length: 9 }, (_, i) => <i key={i} className={{ 1: 'lava', 5: 'ice', 6: 'portal' }[i] ?? ''} />)}
              </div>
            }>
              {t('landingWeatherDescription')}
            </Feature>
          </div>
        </section>

        <section className="wcp-section" id="che-do" aria-labelledby="che-do-t">
          <header className="wcp-section-head">
            <span className="wc-kicker">{t('landingModesSection')}</span>
            <h2 id="che-do-t">{t('chooseHowYouWantTo')}</h2>
          </header>
          <div className="wcp-modes">
            <Mode href="/login" piece="wk" title={t('weirdRanked')} hot pieceSrc={pieceSrc}>{t('abilitiesSpellCardsAndWeather')}</Mode>
            <Mode href="/login" piece="wr" title={t('classicRanked')} pieceSrc={pieceSrc}>{t('regularChessAgainstOpponentsOf')}</Mode>
            <Mode href="/local" piece="wp" title={t('playOnOneDevice')} pieceSrc={pieceSrc}>{t('landingLocalDescription')}</Mode>
            <Mode href="/bot" piece="wb" title={t('playTheComputer')} pieceSrc={pieceSrc}>{t('practiceAgainstStockfishInClassic')}</Mode>
            <Mode href="/puzzles" piece="wn" title={t('puzzles')} pieceSrc={pieceSrc}>{t('puzzlesDescription')}</Mode>
            <Mode href="/courses" piece="wq" title={t('beginnerCourse')} pieceSrc={pieceSrc}>{t('courseDescription')}</Mode>
          </div>
        </section>

        <section className="wcp-section" id="giao-dien" aria-labelledby="giao-dien-t">
          <div className="wcp-band">
            <div>
              <span className="wc-kicker">{t('landingThemesSection')}</span>
              <h2 id="giao-dien-t">{t('twoThemesOneSetOf')}</h2>
              <p>{t('landingThemesDescription')}</p>
            </div>
            <div className="wcp-minis">
              {(['light', 'dark'] as const).map((themeOption) => (
                <button key={themeOption} className={`wcp-mini t-${themeOption}`} aria-pressed={theme === themeOption} onClick={() => pick(themeOption)}>
                  <span className="wcp-mini-board" aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => (
                      <i key={i}>{i === 1 && <img className="px" src={pieceSrc('bp')} alt="" />}{i === 6 && <img className="px" src={pieceSrc('wn')} alt="" />}</i>
                    ))}
                  </span>
                  <span>{themeOption === 'light' ? t('lightGrassBoard') : t('darkStoneBoard')}</span>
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
          <h2>{t('landingCallToAction')}</h2>
          <Link className="wc-btn big" to="/login">{t('playNowForFree')}</Link>
          <p>{t('landingEndConditions')}</p>
        </section>
      </main>
      <footer className="wcp-foot">
        <span className="wcp-foot-logo">WeirdChess</span>
        <span>{t('computerPlayUsesStockfishJs')}</span>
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

export function GuestLobby({ pieceSrc }: Art) {
  const { t } = useLocale();
  return (
    <section className="wcp-guest" aria-labelledby="guest-title">
      <header>
        <h1 id="guest-title">{t('guest.title')}</h1>
        <p>{t('guest.temporaryMatch')}</p>
      </header>
      <div className="wcp-modes">
        <Mode href="/bot" piece="bn" title={t('playTheComputer')} pieceSrc={pieceSrc}>
          {t('guest.botLimit', GUEST_ELO_LIMIT)}
        </Mode>
        <Mode href="/local" piece="wk" title={t('playOnOneDevice')} pieceSrc={pieceSrc}>
          {t('landingLocalDescription')}
        </Mode>
      </div>
      <footer>
        <p>{t('guest.weirdAccountOnly')}</p>
        <Link className="wc-btn" to="/login" state={{ from: '/weird' }}>{t('signIn')}</Link>
      </footer>
    </section>
  );
}

/** Hero: 6x6 corner of a game. A knight jumps at a pawn with Shield, bounces off, the turn passes. */
const SCENE: (PieceCode | null)[][] = [
  ['br', null, null, 'bq', 'bk', null],
  ['bp', 'bp', null, null, 'bp', 'bp'],
  [null, null, 'bn', 'bp', null, null],
  [null, null, null, 'wp', null, null],
  ['wp', null, null, null, 'wb', null],
  ['wr', null, null, null, 'wk', null],
];
const SCENE_FX: Record<string, string> = { '25': 'lava', '31': 'lava', '22': 'ice' };
const SCENE_AB: Record<string, AbilityCode> = { '11': 'fear', '23': 'shield', '44': 'jump', '40': 'boom' };

function HeroScene({ pieceSrc }: Art) {
  const { t } = useLocale();
  return (
    <figure className="wcp-scene" aria-label={t('landingBlockExample')}>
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
          <span className="wcp-pop" aria-hidden>Shield!</span>
        </div>
      </div>
      <div className="wc-panel wcp-callout a">
        <span className="wc-kicker">{t('pawnAbility')}</span>
        <b>{ABILITY.shield.name}</b>
        <span>{ABILITY.shield.text}</span>
      </div>
      <div className="wc-panel wcp-callout b">
        <span className="wcp-callout-icon" aria-hidden>❄</span>
        <span><b>{t('blackKnightFrozen')}</b><span>{t('cannotMoveNextTurn')}</span></span>
      </div>
    </figure>
  );
}

/* ================= Sign in ================= */

export type AuthSubmit = { mode: 'signin' | 'signup'; name: string; email: string; password: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email: string): boolean {
  // Chặn sớm email sai định dạng hoặc gõ nhầm đuôi .con để tránh tốn lượt gửi email trên Supabase.
  return EMAIL_PATTERN.test(email) && !/\.con$/i.test(email);
}

export function Login({ theme, onToggleTheme, pieceSrc, onSubmit, error, notice, busy, accessHint, initialMode = 'signin' }: Chrome & Art & {
  onSubmit: (data: AuthSubmit) => void;
  error?: string | null;
  notice?: string | null;
  busy?: boolean;
  accessHint?: string;
  initialMode?: AuthSubmit['mode'];
}) {
  const { t } = useLocale();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [local, setLocal] = useState<string | null>(null);
  const signup = mode === 'signup';

  function switchMode(next: 'signin' | 'signup') {
    setMode(next);
    setLocal(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (signup && (cleanName.length < 3 || cleanName.length > 20)) return setLocal(t('yourDisplayNameMustBe'));
    if (!isValidEmail(cleanEmail)) return setLocal(t('invalidEmailAddress'));
    if (signup && password.length < 8) return setLocal(t('atLeast8Characters'));
    setLocal(null);
    onSubmit({ mode, name: cleanName, email: cleanEmail, password });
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
          {accessHint && <p className="wc-hint">{accessHint}</p>}
          <div className="wcp-tabs" role="tablist" aria-label={t('account')}>
            <button role="tab" aria-selected={!signup} onClick={() => switchMode('signin')}>{t('signIn')}</button>
            <button role="tab" aria-selected={signup} onClick={() => switchMode('signup')}>{t('createAccount')}</button>
          </div>
          <form onSubmit={submit} className="wcp-form" noValidate>
            {signup && (
              <label className="wc-field">
                {t('displayName')}
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" required />
                <span className="wc-hint">{t('displayNameHint')}</span>
              </label>
            )}
            <label className="wc-field" data-invalid={!!message && !signup}>
              {t('email')}
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="wc-field">
              {t('password')}
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} required />
              {signup && <span className="wc-hint">{t('atLeast8Characters')}</span>}
            </label>
            {message && <p className="wc-error" role="alert">{message}</p>}
            {notice && <p className="wc-hint" role="status">{notice}</p>}
            <button className="wc-btn primary big" type="submit" disabled={busy}>
              {busy ? t('submitting') : signup ? t('createAccount') : t('signIn')}
            </button>
          </form>
          <div className="wcp-auth-alt"><Link className="wc-btn" to="/guest">{t('guest.title')}</Link></div>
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
  const { t } = useLocale();
  const [picked, setPicked] = useState<'weird' | 'classic'>('classic');
  const weird = weirdRanked && picked === 'weird';
  return (
    <div className="wc-shell">
      <TopBar actions={<><WpointChip /><ThemeToggle theme={theme} onToggle={onToggleTheme} /></>} />
      <main className="wcp-menu">
        <div className="wcp-ranked">
          <section className="wc-panel wcp-profile">
            <PixelAvatar name={profile.name} size={64} />
            <div>
              <h1 className="wcp-hello">{profile.name}</h1>
              <p className="wcp-ratings">
                <span>Weird <b>{profile.ratingWeird ?? '—'}</b></span>
                <span>{t('classic')} <b>{profile.ratingClassic}</b></span>
              </p>
            </div>
          </section>

          <section className="wc-panel wcp-casual" aria-labelledby="casual-title">
            <h2 id="casual-title">{t('casualPlay')}</h2>
            <p className="wcp-mode-note">{t('casualNote')}</p>
            <div className="wcp-casual-actions">
              <Link className="wc-btn primary" to="/weird-bot">{t('weirdBot.title')}</Link>
              <button className="wc-btn" type="button" disabled>{t('casualWeirdOnline')} {t('comingSoon')}</button>
            </div>
          </section>

          <section className="wc-panel wcp-play" aria-labelledby="play-title">
            <h2 id="play-title">{t('rankedMatch')}</h2>
            {notice && <p className="wc-hint" role="status">{notice}</p>}
            <fieldset className="wc-seg" aria-label={t('mode')}>
              <label>
                <input type="radio" name="mode" checked={weird} disabled={!weirdRanked} onChange={() => setPicked('weird')} />
                <span>Weird{!weirdRanked && <> {t('comingSoon')}</>}</span>
              </label>
              <label><input type="radio" name="mode" checked={!weird} onChange={() => setPicked('classic')} /><span>{t('classic')}</span></label>
            </fieldset>
            <p className="wcp-mode-note">
              {weird ? t('pages.abilitiesSpellCardsAndWeather') : t('standardChessWithoutSpells')}
            </p>
            {searching === null ? (
              <button className="wc-btn primary big wcp-search" onClick={onSearch} disabled={!connected}>
                {t('findAMatch')} {weird ? 'Weird' : t('classic')}
              </button>
            ) : (
              <div className="wcp-searching" role="status">
                <span className="wcp-dots" aria-hidden><i /><i /><i /></span>
                <span>{t('searchingForAnOpponent')} {t('searchElapsed', searching)}</span>
                <button className="wc-btn" onClick={onCancel}>{t('cancelSearch')}</button>
              </div>
            )}
            {!connected && (
              <p className="wc-error" role="alert">
                {onRetry ? t('couldNotConnectToThe') : t('serverNotConnectedRetrying')}
                {onRetry && <> <button className="wc-btn" onClick={onRetry}>{t('tryAgain')}</button></>}
              </p>
            )}
          </section>
        </div>

        <nav className="wc-panel wcp-lobby-nav" aria-labelledby="lobby-navigation">
          <h2 className="wc-panel-title" id="lobby-navigation">{t('navigation')}</h2>
          <PixelScroll className="wcp-side-body" label={t('navigation')}>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-play">
              <h3 id="lobby-play">{t('lobbyPlay')}</h3>
              <NavLink to="/menu" end><img src="/art/pieces/wk.png" alt="" />{t('rankedLobby')}</NavLink>
              <Link to="/local"><img src="/art/pieces/wp.png" alt="" />{t('localClassicChess')}</Link>
            </div>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-practice">
              <h3 id="lobby-practice">{t('lobbyPractice')}</h3>
              <Link to="/bot"><img src="/art/pieces/wb.png" alt="" />{t('playTheComputer')}</Link>
              <Link to="/coach"><img src="/art/pieces/wk.png" alt="" />{t('playWithCoach')}</Link>
              <Link to="/puzzles"><img src="/art/pieces/wn.png" alt="" />{t('puzzleMenu')}</Link>
              <Link to="/courses"><img src="/art/pieces/wq.png" alt="" />{t('courses')}</Link>
            </div>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-tools">
              <h3 id="lobby-tools">{t('lobbyTools')}</h3>
              <Link to="/analysis"><img src="/art/pieces/wr.png" alt="" />{t('analysisBoard')}</Link>
              <Link to="/editor"><img src="/art/pieces/wr.png" alt="" />{t('boardEditor')}</Link>
              <Link to="/history"><img src="/art/icons/slow.png" alt="" />{t('gameHistory')}</Link>
              <Link to="/shop"><img src="/art/pieces/wq.png" alt="" />{t('shop.title')}</Link>
              <Link to="/settings"><Icon name="gear" />{t('settings')}</Link>
            </div>
          </PixelScroll>
        </nav>

        <section className="wc-panel wcp-lobby-weird" aria-labelledby="lobby-weird">
          <h2 className="wc-panel-title" id="lobby-weird">{t('weirdAbilities')}</h2>
          <PixelScroll className="wcp-side-body" label={t('weirdAbilities')}>
            <ul className="wcp-lobby-abilities">
              {(Object.keys(ABILITY) as AbilityCode[]).map((code) => (
                <li key={code}><span className={`wc-badge wc-ab-${code}`} aria-hidden>{ABILITY[code].mark}</span>{ABILITY[code].name}</li>
              ))}
            </ul>
            <Link className="wc-btn" to="/weird">{t('tryLoadouts')}</Link>
            <div className="wcp-lobby-grimoire">
              <h3>{t('grimoire')} <small>{t('pages.comingSoon')}</small></h3>
              <p>{t('equipAbilitiesBuildASpell')}</p>
            </div>
          </PixelScroll>
        </section>
      </main>
    </div>
  );
}

/* ================= Settings ================= */

/** Ghi chú Ngày/Đêm theo skin đang mặc (skin huyền thoại: Ngày phe trắng, Đêm phe đen); skin khác dùng ghi chú của bàn mặc định. */
const THEME_NOTES: Record<string, { dark: MessageKey; light: MessageKey }> = {
  'horrorfic-chess': { dark: 'skin.night.horrorfic-chess', light: 'skin.day.horrorfic-chess' },
};

export type Settings = { motion: 'system' | 'reduce' | 'full'; coords: boolean; confirmResign: boolean; iconStyle: IconStyle; moveEffects: boolean };

export function SettingsPage({ theme, onToggleTheme, themeChoice, onTheme, settings, onChange, name, onSignOut, backTo, skinPicker }: Chrome & {
  themeChoice: ThemeChoice;
  onTheme: (c: ThemeChoice) => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  name?: string;
  onSignOut?: () => void;
  backTo: string;
  /** Chọn skin đã có; chỉ khi đã đăng nhập. */
  skinPicker?: ReactNode;
}) {
  const { t } = useLocale();
  const { skin } = useSkin();
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return (
    <div className="wc-shell">
      <TopBar
        middle={<Nav signedIn={name !== undefined} />}
        actions={
          <>
            <Link className="wc-btn" to={backTo}><Icon name="back" />{t('pages.back')}</Link>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main className="wcp-settings">
        <h1>{t('settings')}</h1>
        <Panel title={t('appearance')}>
          {skin.baseTheme === null && <fieldset className="wcp-themes">
            <legend className="wc-hint">{t('themePreferenceHint')}</legend>
            {([['dark', t('pages.dark'), t(THEME_NOTES[skin.id]?.dark ?? 'purpleStoneBoardForLate')], ['light', t('pages.light'), t(THEME_NOTES[skin.id]?.light ?? 'warmGrassBoardForDaytime')], ['system', t('system'), t('followTheSystemSetting')]] as const).map(([value, label, note]) => (
              <label key={value} className={`wcp-theme-opt t-${value}`}>
                <input type="radio" name="theme" checked={themeChoice === value} onChange={() => onTheme(value)} />
                <span className="wcp-swatch" aria-hidden><i /><i /><i /><i /></span>
                <strong>{label}</strong>
                <small>{note}</small>
              </label>
            ))}
          </fieldset>}
        </Panel>

        {skinPicker && <Panel title={t('settings.skin')}>{skinPicker}</Panel>}

        <Panel title={t('iconStyleTitle')}>
          <IconStylePicker value={settings.iconStyle} onChange={(style) => set('iconStyle', style)} />
        </Panel>

        <Panel title={t('motion')}>
          <fieldset className="wc-seg">
            <legend className="wc-hint wcp-legend">{t('boardEffectsAndScreenTransitions')}</legend>
            {([['system', t('system')], ['full', t('full')], ['reduce', t('reduced')]] as const).map(([v, l]) => (
              <label key={v}><input type="radio" name="motion" checked={settings.motion === v} onChange={() => set('motion', v)} /><span>{l}</span></label>
            ))}
          </fieldset>
          {name !== undefined && (
            <>
              <Switch label={t('moveEffects')} checked={settings.moveEffects} onChange={(v) => set('moveEffects', v)} />
              <p className="wc-hint">{t('moveEffectsHint')}</p>
            </>
          )}
        </Panel>

        <Panel title={t('chessboard')}>
          <Switch label={t('showCoordinatesAH1')} checked={settings.coords} onChange={(v) => set('coords', v)} />
          <Switch label={t('confirmBeforeResigning')} checked={settings.confirmResign} onChange={(v) => set('confirmResign', v)} />
          <p className="wc-hint">{t('dragAPieceOrClick')}</p>
        </Panel>

        {name !== undefined && (
          <Panel title={t('account')}>
            <p className="wcp-account"><PixelAvatar name={name} size={40} /> {t('signedInAs')} <b>{name}</b></p>
            {onSignOut && <button className="wc-btn danger" onClick={onSignOut}>{t('signOut')}</button>}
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
