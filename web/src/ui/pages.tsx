import { copyFor } from '../i18n/extended/copy';
import { useCopy } from '../i18n/extended/useCopy';
import { useLocale } from '../i18n/LocaleProvider';
/** Landing, sign-in, main menu and settings. Presentational; callbacks come from the app. */
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundManager } from '../audio/soundManager';
import { SOUND_PACK_LABELS, type SoundPackId } from '../audio/themes';
import { GUEST_ELO_LIMIT } from '../bot/engine';
import IconStylePicker from './IconStylePicker';
import type { IconStyle } from './GameIcon';
import { Icon, Panel, ThemeToggle, TopBar } from './components';
import { AccountPanelBody, type ProfileActions, type ProfileLook } from './ProfileEditor';
import type { AvatarId, FrameId } from '../app/profileLook';
import { ABILITY, type AbilityCode, type PieceCode } from './game-data';
import type { Theme, ThemeChoice } from './theme';
import { useSkin } from './SkinProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { WpointChip } from '../shop/WalletContext';
import EventsModal from '../events/EventsModal';
import { LobbyEventsPanel } from '../events/LobbyEventsPanel';
import { FriendsNavLink } from '../social/FriendsNavLink';
import { InboxButton } from '../social/InboxButton';
import LobbyShowcaseStrip from '../guide/LobbyShowcaseStrip';
import { getLegalContent } from '../legal/localized';
import { PixelScroll } from './PixelScroll';
import { playEffect, startAmbient } from '../vfx';
import { Link, NavLink } from 'react-router';
import type { MatchMode, RoomError, RoomInfo, RoomOptions } from 'shared';
import {
  CreateMatchButton, CustomMatchDialog, JoinRoomInline, PlayerCard, ROOM_ERRORS, RoomWaiting, useRoomInvite,
} from './LobbyParts';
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

const TICKER = ['abilitiesForEachPiece', 'weatherChangesTheBoard', 'landingSkinsTitle', 'spellsCannotTakeKings'] as const;
const HERO_WEATHER_TILES: Record<string, 'lava' | 'ice' | 'disaster'> = { '25': 'lava', '31': 'lava', '22': 'ice', '05': 'disaster' };
const FEATURE_WEATHER_SLOTS = [
  { kind: 'ice', icon: '/art/icons/weather/wall.png' },
  { kind: 'lava', icon: '/art/icons/weather/carpet.png' },
  { kind: 'base' },
  { kind: 'base' },
  { kind: 'disaster', icon: '/art/icons/weather/quake.png' },
  { kind: 'ice', icon: '/art/icons/weather/chill.png' },
  { kind: 'lava', icon: '/art/icons/weather/rock.png' },
  { kind: 'base' },
  { kind: 'disaster', icon: '/art/icons/weather/collapse.png' },
] as const;
const FEATURE_SKINS = ['sakura-blossom', 'royal-crimson', 'pet-board', 'horrorfic-chess'] as const;

export function Landing({ theme, onToggleTheme, pieceSrc }: Chrome & Art) {
  const tr = useCopy();
  const { t, locale } = useLocale();
  const legal = getLegalContent(locale);
  const pick = (next: Theme) => next !== theme && onToggleTheme();
  return (
    <div className="wc-shell wcp-home" data-theme={theme}>
      <TopBar
        middle={
          <nav className="wc-nav" aria-label={t('pages.home')}>
            <a href="#khac">{t('whatSDifferent')}</a>
            <a href="#che-do">{t('gameModes')}</a>
            <a href="#giao-dien">{t('appearance')}</a>
            <Link to="/guide">{t('guide')}</Link>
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
        <div className="wcp-cover">
          <section className="wcp-hero">
            <div className="wcp-hero-copy">
              <span className="wc-chip wcp-hero-chip">
                <img className="px" src="/art/icons/shield.png" alt="" width={18} height={18} />
                {t('chessWithSpecialAbilities')}
              </span>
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
        </div>

        <div className="wcp-ticker" aria-hidden>
          <div className="wcp-ticker-rail">
            {[0, 1].map((dup) => (
              <div key={dup} className="wcp-ticker-track">
                {[...TICKER, ...TICKER].map((key, i) => <span key={i}>✦ {t(key)}</span>)}
              </div>
            ))}
          </div>
        </div>

        <section className="wcp-section" id="khac" aria-labelledby="khac-t">
          <header className="wcp-section-head">
            <span className="wc-kicker">{t('landingFeaturesSection')}</span>
            <h2 id="khac-t">{t('itSStillChessWith')}</h2>
          </header>
          <div className="wcp-features">
            <Feature index="01" tag={t('landingTagAbilities')} title={t('abilitiesForEachPiece')} art={
              <div className="wcp-art green">
                <img className="px wcp-art-piece" src={pieceSrc('wn')} alt="" />
                <span className="wcp-icons">
                  {(['shield', 'break', 'jump', 'boom', 'zombie', 'fear'] as const).map((a) => (
                    <span key={a} className={`wc-badge wc-ab-${a}`} title={copyFor(t, ABILITY[a].name)} />
                  ))}
                </span>
              </div>
            }>
              {t('landingAbilitiesDescription')}
            </Feature>
            <Feature index="02" tag={t('landingTagWeather')} title={t('weatherChangesTheBoard')} art={
              <div className="wcp-art tiles">
                {FEATURE_WEATHER_SLOTS.map((slot, i) => (
                  <i key={i} className={`wcp-wt-${slot.kind}`}>
                    {'icon' in slot && <img className="px" src={slot.icon} alt="" width={32} height={32} />}
                  </i>
                ))}
              </div>
            }>
              {t('landingWeatherDescription')}
            </Feature>
            <Feature index="03" tag={t('landingTagSkins')} title={t('landingSkinsTitle')} art={
              <div className="wcp-art skins">
                {FEATURE_SKINS.map((id) => (
                  <img key={id} className="px wcp-art-skin" src={`/art/skins/${id}/preview.png`} alt="" width={112} height={112} />
                ))}
              </div>
            }>
              {t('landingSkinsDescription')}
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
            <Mode href="/local" piece="wp" title={t('nav.twoPlayer')} pieceSrc={pieceSrc}>{t('landingLocalDescription')}</Mode>
            <Mode href="/bot" piece="wb" title={t('nav.playWithBot')} pieceSrc={pieceSrc}>{t('practiceAgainstStockfishInClassic')}</Mode>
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
                <button key={themeOption} type="button" className={`wcp-mini t-${themeOption}`} aria-pressed={theme === themeOption} onClick={() => pick(themeOption)}>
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
          <div className="wcp-final-inner">
            <div className="wcp-final-pieces" aria-hidden>
              <img className="px" src={pieceSrc('bk')} alt="" />
              <img className="px wcp-lift" src={pieceSrc('wk')} alt="" />
            </div>
            <h2>{t('landingCallToAction')}</h2>
            <Link className="wc-btn big" to="/login">{t('playNowForFree')}</Link>
            <p>{t('landingEndConditions')}</p>
          </div>
        </section>
      </main>
      <footer className="wcp-foot">
        <div className="wcp-foot-inner">
          <div className="wcp-foot-grid">
            <div className="wcp-foot-brand">
              <Link className="wcp-foot-logo" to="/">
                <img className="px" src={pieceSrc('wn')} alt="" width={28} height={28} />
                <span>WeirdChess</span>
              </Link>
              <p className="wcp-foot-tagline">{t('footerTagline')}</p>
              <button type="button" className="wcp-foot-theme" onClick={onToggleTheme}>
                <span>{theme === 'light' ? '☀' : '☾'}</span>
                <span>{t('footerThemeLabel')}</span>
              </button>
            </div>
            <div className="wcp-foot-col">
              <h4>{t('footerPlay')}</h4>
              <ul>
                <li><Link to="/login">{t('weirdRanked')}</Link></li>
                <li><Link to="/login">{t('classicRanked')}</Link></li>
                <li><Link to="/bot">{t('nav.playWithBot')}</Link></li>
                <li><Link to="/local">{t('nav.twoPlayer')}</Link></li>
              </ul>
            </div>
            <div className="wcp-foot-col">
              <h4>{t('footerLearn')}</h4>
              <ul>
                <li><Link to="/puzzles">{t('puzzles')}</Link></li>
                <li><Link to="/courses">{t('beginnerCourse')}</Link></li>
                <li><Link to="/analysis">{t('analysisBoard')}</Link></li>
                <li><Link to="/shop">{t('shop.title')}</Link></li>
              </ul>
            </div>
            <div className="wcp-foot-col">
              <h4>{t('footerExplore')}</h4>
              <ul>
                <li><a href="#khac">{t('whatSDifferent')}</a></li>
                <li><a href="#che-do">{t('gameModes')}</a></li>
                <li><a href="#giao-dien">{t('appearance')}</a></li>
                <li><a href={locale === 'vi' ? '/gioi-thieu/' : `/gioi-thieu/${locale}/`} hrefLang={locale}>{t('aboutWeirdChess')}</a></li>
                <li><Link to="/login">{t('signIn')}</Link></li>
              </ul>
            </div>
            <div className="wcp-foot-col">
              <h4>{tr("Pháp lý & Quy tắc")}</h4>
              <ul>
                {legal.sections.map((sec) => (
                  <li key={sec.id}>
                    <Link to={`/terms?tab=${sec.id}`}>{sec.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="wcp-foot-bottom">
            <span>© 2026 WeirdChess</span>
            <nav className="wcp-foot-legal" aria-label={tr("Pháp lý")}>
              <Link to="/terms?tab=terms">{tr("Điều khoản")}</Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms?tab=rules">{tr("Quy tắc công bằng")}</Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms?tab=privacy">{tr("Bảo mật")}</Link>
            </nav>
            <span>{t('computerPlayUsesStockfishJs')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Feature({ index, tag, title, art, children }: { index: string; tag: string; title: string; art: ReactNode; children: ReactNode }) {
  return (
    <article className="wc-panel wcp-feature">
      <div className="wcp-feature-stage" aria-hidden>{art}</div>
      <div className="wcp-feature-meta">
        <span className="wcp-feature-num">{index}</span>
        <span className="wc-kicker">{tag}</span>
      </div>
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
  const tr = useCopy();
  const { t, locale } = useLocale();
  const legal = getLegalContent(locale);
  return (
    <section className="wcp-guest" aria-labelledby="guest-title">
      <header>
        <h1 id="guest-title">{t('guest.title')}</h1>
        <p>{t('guest.temporaryMatch')}</p>
      </header>
      <div className="wcp-modes">
        <Mode href="/bot" piece="bn" title={t('nav.playWithBot')} pieceSrc={pieceSrc}>
          {t('guest.botLimit', GUEST_ELO_LIMIT)}
        </Mode>
        <Mode href="/local" piece="wk" title={t('nav.twoPlayer')} pieceSrc={pieceSrc}>
          {t('landingLocalDescription')}
        </Mode>
      </div>
      <footer>
        <p>{t('guest.weirdAccountOnly')}</p>
        <Link className="wc-btn" to="/login" state={{ from: '/local/weird' }}>{t('signIn')}</Link>
        <nav className="wcp-guest-legal" aria-label={tr("Điều khoản và Quy tắc")}>
          {legal.sections.map((sec) => (
            <Link key={sec.id} to={`/terms?tab=${sec.id}`}>
              {sec.label}
            </Link>
          ))}
        </nav>
      </footer>
    </section>
  );
}

/** Hero: 6x6 corner of a live WeirdChess match (files a-f, ranks 8-3) with real pixelfx VFX. */
const SCENE: (PieceCode | null)[][] = [
  ['br', null, null, 'bq', 'bk', null],
  ['bp', 'bp', null, null, 'bp', 'bp'],
  [null, null, 'bn', 'bp', null, null],
  [null, null, null, 'wp', null, null],
  ['wp', null, null, null, 'wb', null],
  ['wr', null, null, null, 'wk', null],
];
const SCENE_AB: Record<string, AbilityCode> = { '11': 'fear', '23': 'shield', '44': 'jump', '40': 'boom' };

function HeroScene({ pieceSrc }: Art) {
  const tr = useCopy();
  const { t } = useLocale();
  const underRef = useRef<HTMLCanvasElement | null>(null);
  const overRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const under = underRef.current;
    const over = overRef.current;
    if (!under || !over) return;
    const target = { under, over };
    const board = { squareSize: 80, orientation: 'white' as const };
    const stops: (() => void)[] = [];
    try {
      stops.push(startAmbient(target, 'weather.chill', ['c6'], board));
      stops.push(startAmbient(target, 'weather.carpet', ['f6', 'b5'], board));
      stops.push(startAmbient(target, 'weather.quake', ['f8'], board));
    } catch {
      return;
    }

    // Sync Shield pixelfx burst with the knight impact (~1520ms into each 4000ms cycle).
    let timer = 0;
    const fireShield = () => {
      try {
        void playEffect(target, 'ability.shield', ['d6', 'c4'], board);
      } catch {
        // Ignore in headless/non-canvas environments.
      }
    };
    const first = window.setTimeout(() => {
      fireShield();
      timer = window.setInterval(fireShield, 4000);
    }, 1520);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      for (const stop of stops) stop();
    };
  }, []);

  return (
    <figure className="wcp-scene" aria-label={t('landingBlockExample')}>
      <div className="wcp-scene-board">
        {SCENE.flatMap((row, r) =>
          row.map((piece, c) => {
            const sq = `${r}${c}`;
            const weather = HERO_WEATHER_TILES[sq];
            return (
              <div key={sq} className={`wcp-sq ${(r + c) % 2 === 0 ? 'l' : 'd'}${sq === '23' ? ' target' : ''}${weather ? ` wcp-sq-${weather}` : ''}`}>
                {piece && <img className="px" src={pieceSrc(piece)} alt="" />}
                {SCENE_AB[sq] && <span className="wc-badges"><span className={`wc-badge wc-ab-${SCENE_AB[sq]}`} /></span>}
              </div>
            );
          }),
        )}
        <div className="wcp-vfx-clip" aria-hidden>
          <canvas ref={underRef} className="wcp-vfx-layer under" width={320} height={320} />
          <canvas ref={overRef} className="wcp-vfx-layer over" width={320} height={320} />
        </div>
        <div className="wcp-anim">
          <img className="px wcp-knight" src={pieceSrc('wn')} alt="" />
          <span className="wcp-shield" aria-hidden />
          <span className="wcp-pop" aria-hidden>{tr("Shield!")}</span>
        </div>
      </div>
      <div className="wc-panel wcp-callout a">
        <div className="wcp-callout-head">
          <span className="wc-badge wc-ab-shield" aria-hidden />
          <div>
            <span className="wc-kicker">{t('pawnAbility')}</span>
            <b>{ABILITY.shield.name}</b>
          </div>
        </div>
        <span>{t('landingShieldCallout')}</span>
      </div>
      <div className="wc-panel wcp-callout b">
        <img className="px wcp-callout-sticker" src="/art/icons/weather/chill.png" alt="" width={32} height={32} />
        <span><b>{t('landingWeatherCalloutTitle')}</b><span>{t('landingWeatherCalloutText')}</span></span>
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
  const tr = useCopy();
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
            {signup && (
              <p className="wcp-auth-legal">
                {tr("Khi tạo tài khoản, bạn đồng ý với")}{' '}
                <Link to="/terms?tab=terms">{tr("Điều khoản sử dụng")}</Link> &amp;{' '}
                <Link to="/terms?tab=rules">{tr("Quy tắc công bằng")}</Link>.
              </p>
            )}
          </form>
          <div className="wcp-auth-alt"><Link className="wc-btn" to="/guest">{t('guest.title')}</Link></div>
        </section>
      </main>
    </div>
  );
}

/* ================= Main menu ================= */

export type MenuProps = Chrome & {
  profile: { name: string; ratingWeird: number | null; ratingClassic: number; title?: string | null; avatar?: AvatarId; frame?: FrameId };
  weirdRanked?: boolean;
  searching: number | null;
  /** Hàng đang chờ, để hiện "đang tìm" đúng mục Casual hay Rank. */
  searchingMode?: MatchMode;
  onSearch: (mode?: MatchMode) => void;
  onCancel: () => void;
  /** Phòng riêng đang mở (chờ người vào bằng mã) và lỗi phòng gần nhất. */
  room?: RoomInfo | null;
  roomError?: RoomError | null;
  onCreateRoom?: (options: RoomOptions) => void;
  onJoinRoom?: (code: string) => void;
  onCancelRoom?: () => void;
  connected: boolean;
  onRetry?: () => void;
  notice?: string | null;
  onReplayOnboarding?: () => void;
};

export function Menu({
  theme, onToggleTheme, profile, weirdRanked = false, searching, searchingMode = 'ranked', onSearch, onCancel, connected, onRetry, notice,
  room = null, roomError = null, onCreateRoom, onJoinRoom, onCancelRoom, onReplayOnboarding: _onReplayOnboarding,
}: MenuProps) {
  const tr = useCopy();
  const { t } = useLocale();
  const { skin } = useSkin();
  const [picked, setPicked] = useState<'weird' | 'classic'>('classic');
  const [hideUi, setHideUi] = useState(false);
  const [customMatch, setCustomMatch] = useState<MatchMode | null>(null);
  const rooms = !!onCreateRoom && !!onJoinRoom;
  useRoomInvite(connected && rooms, (code) => onJoinRoom?.(code));
  // Phòng đã mở hoặc đã vào ván thì đóng hộp thoại.
  useEffect(() => {
    if (room) setCustomMatch(null);
  }, [room]);
  const [eventsHub, setEventsHub] = useState<{ open: boolean; tab: 'events' | 'notices'; id?: string }>({
    open: false,
    tab: 'events',
  });

  useEffect(() => {
    if (!hideUi) return;
    document.documentElement.classList.add('wcp-bg-view-lock');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHideUi(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('wcp-bg-view-lock');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [hideUi]);

  const weird = weirdRanked && picked === 'weird';
  return (
    <>
      <div className={`wc-shell${hideUi ? ' wcp-bg-view' : ''}`} aria-hidden={hideUi || undefined}>
      <TopBar
        actions={
          <>
            <WpointChip />
            <InboxButton onOpenNotices={() => setEventsHub({ open: true, tab: 'notices' })} />
            <button
              type="button"
              className="wc-btn icon wcp-hide-ui-btn"
              onClick={() => {
                setEventsHub((prev) => ({ ...prev, open: false }));
                setHideUi(true);
              }}
              aria-label={t('hideUiTitle')}
              title={t('hideUiTitle')}
            >
              <Icon name="eyeOff" />
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main className="wcp-menu">
        <div className="wcp-ranked">
          <PlayerCard name={profile.name} avatar={profile.avatar} frame={profile.frame} title={profile.title} ratingClassic={profile.ratingClassic} ratingWeird={profile.ratingWeird} />

          <section className="wc-panel wcp-casual" aria-labelledby="casual-title">
            <div className="wcp-lobby-head">
              <h2 id="casual-title">{t('casualPlay')}</h2>
              {rooms && <CreateMatchButton label={t('room.createCasual')} onClick={() => setCustomMatch('casual')} />}
            </div>
            <p className="wcp-mode-note">{t('casualNote')}</p>
            {room?.mode === 'casual' ? (
              <RoomWaiting room={room} onCancel={() => onCancelRoom?.()} />
            ) : searching !== null && searchingMode === 'casual' ? (
              <div className="wcp-searching" role="status">
                <span className="wcp-dots" aria-hidden><i /><i /><i /></span>
                <span>{t('searchingForAnOpponent')} {t('searchElapsed', searching)}</span>
                <button className="wc-btn" onClick={onCancel}>{t('cancelSearch')}</button>
              </div>
            ) : (
              <div className="wcp-casual-modes">
                <button className="wcp-casual-mode" type="button" disabled>
                  <b>{t('casualWeirdOnline')}</b>
                  <small>{t('lobby.weirdOnlineDesc')}</small>
                  <span className="wch-badge">{t('comingSoon').replace(/^·\s*/, '')}</span>
                </button>
                <button
                  className="wcp-casual-mode primary"
                  type="button"
                  disabled={!connected || searching !== null}
                  onClick={() => onSearch('casual')}
                  aria-label={t('lobby.findCasual')}
                >
                  <b>{t('lobby.casualOnline')}</b>
                  <small>{t('lobby.casualOnlineDesc')}</small>
                </button>
              </div>
            )}
            {rooms && !room && <JoinRoomInline onJoin={(code) => onJoinRoom?.(code)} disabled={!connected} />}
            {roomError && !customMatch && <p className="wc-error" role="alert">{t(ROOM_ERRORS[roomError])}</p>}
          </section>

          <section className="wc-panel wcp-play" aria-labelledby="play-title">
            <div className="wcp-lobby-head">
              <h2 id="play-title">{t('rankedMatch')}</h2>
              {rooms && <CreateMatchButton label={t('room.createRanked')} onClick={() => setCustomMatch('ranked')} />}
            </div>
            {notice && <p className="wc-hint" role="status">{notice}</p>}
            <fieldset className="wc-seg" aria-label={t('mode')}>
              <label>
                <input type="radio" name="mode" checked={weird} disabled={!weirdRanked} onChange={() => setPicked('weird')} />
                <span>{tr("Weird")}{!weirdRanked && <> {t('comingSoon')}</>}</span>
              </label>
              <label><input type="radio" name="mode" checked={!weird} onChange={() => setPicked('classic')} /><span>{t('classic')}</span></label>
            </fieldset>
            <p className="wcp-mode-note">
              {weird ? t('pages.abilitiesSpellCardsAndWeather') : t('standardChessWithoutSpells')}
            </p>
            {room?.mode === 'ranked' ? (
              <RoomWaiting room={room} onCancel={() => onCancelRoom?.()} />
            ) : searching === null || searchingMode !== 'ranked' ? (
              <button className="wc-btn primary big wcp-search" onClick={() => onSearch('ranked')} disabled={!connected || searching !== null}>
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
              <Link to="/bot"><img src="/art/pieces/wb.png" alt="" />{t('nav.playWithBot')}</Link>
              <Link to="/local"><img src="/art/pieces/wp.png" alt="" />{t('nav.twoPlayer')}</Link>
              <FriendsNavLink />
            </div>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-weird-nav">
              <h3 id="lobby-weird-nav">{t('lobbyWeird')}</h3>
              <Link to="/setup"><img src="/art/icons/shield.png" alt="" />{t('setup.navTitle')}</Link>
            </div>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-practice">
              <h3 id="lobby-practice">{t('nav.learnGroup')}</h3>
              <Link to="/learn"><img src="/art/pieces/wn.png" alt="" />{t('nav.learn')}</Link>
            </div>
            <div className="wcp-nav-group" role="group" aria-labelledby="lobby-tools">
              <h3 id="lobby-tools">{t('lobbyTools')}</h3>
              <Link to="/analysis"><img src="/art/pieces/wr.png" alt="" />{t('analysisBoard')}</Link>
              <Link to="/editor"><img src="/art/pieces/wr.png" alt="" />{t('boardEditor')}</Link>
              <Link to="/history"><img src="/art/icons/slow.png" alt="" />{t('gameHistory')}</Link>
              <Link to="/shop"><img src="/art/pieces/wq.png" alt="" />{t('shop.title')}</Link>
              <Link to="/events"><img src="/art/icons/pixel/winner.png" alt="" />{tr("Sự kiện & Tin tức")}</Link>
              <Link to="/guide"><Icon name="help" />{t('guide')}</Link>
              <Link to="/settings"><Icon name="gear" />{t('settings')}</Link>
            </div>
          </PixelScroll>
        </nav>

        <section className="wc-panel wcp-lobby-weird wcp-lobby-updates" aria-labelledby="lobby-updates">
          <h2 className="wc-panel-title" id="lobby-updates">{t('lobbyUpdates')}</h2>
          <PixelScroll className="wcp-side-body" label={t('lobbyUpdates')}>
            <LobbyEventsPanel
              theme={skin.baseTheme ?? theme}
              onOpenHub={(tab, id) => setEventsHub({ open: true, tab, id })}
            />
          </PixelScroll>
        </section>

        <LobbyShowcaseStrip />
      </main>
      {rooms && (
        <CustomMatchDialog
          open={customMatch !== null}
          mode={customMatch ?? 'casual'}
          connected={connected}
          error={roomError}
          onClose={() => setCustomMatch(null)}
          onCreate={(options) => onCreateRoom?.(options)}
          onJoin={(code) => onJoinRoom?.(code)}
        />
      )}
      <EventsModal
        open={eventsHub.open}
        initialTab={eventsHub.tab}
        initialId={eventsHub.id}
        onClose={() => setEventsHub((s) => ({ ...s, open: false }))}
      />
      </div>
      {hideUi && typeof document !== 'undefined' && createPortal(
        <div className="wcp-bg-restore">
          <span className="wcp-bg-hint" role="status">{t('showUiHint')}</span>
          <button
            type="button"
            className="wc-btn icon wcp-bg-restore-btn"
            onClick={() => setHideUi(false)}
            aria-label={t('showUi')}
            title={t('showUiHint')}
          >
            <Icon name="eye" />
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}

/* ================= Settings ================= */

/** Ghi chú Ngày/Đêm theo skin đang mặc (skin huyền thoại và Picasso: Ngày phe trắng, Đêm phe đen); skin khác dùng ghi chú của bàn mặc định. */
const THEME_NOTES: Record<string, { dark: MessageKey; light: MessageKey }> = {
  'horrorfic-chess': { dark: 'skin.night.horrorfic-chess', light: 'skin.day.horrorfic-chess' },
  'sun-moon-goddess': { dark: 'skin.night.sun-moon-goddess', light: 'skin.day.sun-moon-goddess' },
  'minimalist': { dark: 'skin.night.minimalist', light: 'skin.day.minimalist' },
  picasso: { dark: 'skin.night.picasso', light: 'skin.day.picasso' },
};

export type Settings = { motion: 'system' | 'reduce' | 'full'; coords: boolean; confirmResign: boolean; iconStyle: IconStyle; moveEffects: boolean };

const CUE_PACK_OPTIONS: readonly SoundPackId[] = ['chess-default', 'chess-electronic'];

function SoundPackPicker() {
  const { t } = useLocale();
  const [pack, setPack] = useState(() => soundManager.getSettings().soundPack);
  const options = CUE_PACK_OPTIONS.includes(pack) ? CUE_PACK_OPTIONS : [pack, ...CUE_PACK_OPTIONS];

  function choose(soundPack: SoundPackId) {
    setPack(soundManager.updateSettings({ soundPack }).soundPack);
    soundManager.playSfx('ui-click');
  }

  return (
    <fieldset className="wc-seg">
      <legend className="wc-hint wcp-legend">{t('settings.soundPack')}</legend>
      {options.map((id) => (
        <label key={id}>
          <input type="radio" name="sound-pack" aria-label={t(SOUND_PACK_LABELS[id])} checked={pack === id} data-sfx="ui-click" onChange={() => choose(id)} />
          <span>{t(SOUND_PACK_LABELS[id])}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function SettingsPage({
  theme, onToggleTheme, themeChoice, onTheme, settings, onChange, name, onSignOut, backTo, skinPicker,
  onReplayAccountTour, onResetWeirdTour, look, profileActions,
}: Chrome & {
  themeChoice: ThemeChoice;
  onTheme: (c: ThemeChoice) => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  name?: string;
  onSignOut?: () => void;
  backTo: string;
  /** Chọn skin đã có; chỉ khi đã đăng nhập. */
  skinPicker?: ReactNode;
  onReplayAccountTour?: () => void;
  onResetWeirdTour?: () => void;
  /** Avatar, khung và lần đổi tên gần nhất; có cả `profileActions` thì hiện nút Chỉnh hồ sơ. */
  look?: ProfileLook;
  profileActions?: ProfileActions;
}) {
  const tr = useCopy();
  const { t, locale } = useLocale();
  const legal = getLegalContent(locale);
  const { skin } = useSkin();
  const [weirdTourResetNote, setWeirdTourResetNote] = useState(false);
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
      <main className="wcp-settings" data-signed-in={name !== undefined}>
        <h1>{t('settings')}</h1>
        <div className="wcp-settings-column">
          {skin.baseTheme === null && <Panel title={t('appearance')}>
            <fieldset className="wcp-themes">
              <legend className="wc-hint">{t('themePreferenceHint')}</legend>
              {([['dark', t('pages.dark'), t(THEME_NOTES[skin.id]?.dark ?? 'purpleStoneBoardForLate')], ['light', t('pages.light'), t(THEME_NOTES[skin.id]?.light ?? 'warmGrassBoardForDaytime')], ['system', t('system'), t('followTheSystemSetting')]] as const).map(([value, label, note]) => (
                <label key={value} className={`wcp-theme-opt t-${value}`}>
                  <input type="radio" name="theme" checked={themeChoice === value} onChange={() => onTheme(value)} />
                  <span className="wcp-swatch" aria-hidden><i /><i /><i /><i /></span>
                  <strong>{label}</strong>
                  <small>{note}</small>
                </label>
              ))}
            </fieldset>
          </Panel>}

          {skinPicker && <Panel className="wcp-skins" title={t('settings.skin')}>{skinPicker}</Panel>}

          <Panel className="wcp-legal" title={tr("Điều khoản, Quy tắc & Pháp lý")}>
            <div className="wcp-legal-links">
              {legal.sections.map((sec) => (
                <Link key={sec.id} className="wc-btn" to={`/terms?tab=${sec.id}`}>
                  {sec.label}
                </Link>
              ))}
            </div>
            <p className="wc-hint">
              {legal.versionLine}
            </p>
          </Panel>
        </div>
        <div className="wcp-settings-column">
          <Panel title={t('iconStyleTitle')}>
            <IconStylePicker value={settings.iconStyle} onChange={(style) => set('iconStyle', style)} />
          </Panel>

          <Panel title={t('motion')}>
            <fieldset className="wc-seg">
              <legend className="wc-hint wcp-legend">{t('boardEffectsAndScreenTransitions')}</legend>
              {([['full', t('full')], ['reduce', t('reduced')]] as const).map(([v, l]) => (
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

          <Panel title={t('settings.audio')}>
            <SoundPackPicker />
          </Panel>
        </div>
        <div className="wcp-settings-column">
          <Panel title={t('chessboard')}>
            <Switch label={t('showCoordinatesAH1')} checked={settings.coords} onChange={(v) => set('coords', v)} />
            <Switch label={t('confirmBeforeResigning')} checked={settings.confirmResign} onChange={(v) => set('confirmResign', v)} />
            <p className="wc-hint">{t('dragAPieceOrClick')}</p>
          </Panel>

          {name !== undefined && (
            <Panel title={tr("Hướng dẫn & Tour tương tác")}>
              <p className="wc-hint">{tr("Mở lại phần giới thiệu tính năng ở Sảnh hoặc đặt lại tour hướng dẫn từng bước cho chế độ Weird.")}</p>
              <div className="wcp-tour-actions">
                {onReplayAccountTour && (
                  <button type="button" className="wc-btn" onClick={onReplayAccountTour}>
                    {tr("Xem lại giới thiệu tài khoản")}</button>
                )}
                {onResetWeirdTour && (
                  <button
                    type="button"
                    className="wc-btn"
                    onClick={() => {
                      onResetWeirdTour();
                      setWeirdTourResetNote(true);
                    }}
                  >
                    {tr("Đặt lại tour chế độ Weird")}</button>
                )}
                <Link className="wc-btn" to="/guide"><Icon name="help" />{t('guide')}</Link>
              </div>
              {weirdTourResetNote && (
                <p className="wc-hint" style={{ marginTop: 8 }}>
                  {tr("Đã đặt lại — tour tương tác sẽ tự bật ở lần tới bạn vào chế độ Weird.")}</p>
              )}
            </Panel>
          )}

          {name !== undefined && (
            <Panel title={t('account')}>
              <AccountPanelBody name={name} look={look} actions={profileActions} onSignOut={onSignOut} />
            </Panel>
          )}
        </div>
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
