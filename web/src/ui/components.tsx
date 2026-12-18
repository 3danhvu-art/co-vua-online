import { LanguagePicker, useLocale } from '../i18n/LocaleProvider';
/** Shared WeirdChess chrome: icons, avatar, top bar, theme toggle. */
import { type ReactNode, useContext, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { avatarSrc, type AvatarId, type FrameId, isShopAvatar, isShopFrame, shopAvatarSources, shopFrameSources } from '../app/profileLook';
import { MotionPreferenceContext } from '../app/settings';
import type { Theme } from './theme';
import { useSkin } from './SkinProvider';

/* ---------- Pixel icons (16x16 grid, crisp edges) ---------- */
const ICONS = {
  sun: 'M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM5 4h6v1h1v6h-1v1H5v-1H4V5h1z',
  moon: 'M6 1h5v1H8v1H7v2H6v6h1v2h1v1h3v1H6v-1H4v-1H3v-2H2V5h1V3h1V2h2z',
  gear: 'M7 0h2v2h2v1h1V2h2v2h-1v1h1v2h2v2h-2v2h-1v1h1v2h-2v-1h-1v1H9v2H7v-2H5v-1H4v1H2v-2h1v-1H2V9H0V7h2V5h1V4H2V2h2v1h1V2h2zM7 6v1H6v2h1v1h2V9h1V7H9V6z',
  flag: 'M2 1h2v14H2zM4 2h9v1h-1v2h1v1h1v1H4z',
  hand: 'M3 6h2V2h2v4h1V1h2v5h1V2h2v5h1V4h2v7h-1v2h-1v2H5v-2H4v-2H3z',
  back: 'M6 3h2v2H6v1h8v4H6v1h2v2H6v-1H5v-1H4V9H3V7h1V6h1V5h1z',
  user: 'M5 1h6v1h1v5h-1v1H5V7H4V2h1zM3 9h10v1h1v5H2v-5h1z',
  undo: 'M5 2h2v2h5v1h1v1h1v5h-1v1h-1v1H8v-2h3v-1h1V7h-1V6H7v2H5V7H4V6H3V5h1V4h1z',
  flip: 'M3 1h2v1h1v1h1v2H5v9H3V5H1V3h1V2h1zM11 2h2v9h2v2h-1v1h-1v1h-2v-1h-1v-1H9v-2h2z',
  plus: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
  help: 'M5 2h6v2H5zM4 4h2v2H4zM10 4h2v3h-2zM8 7h2v2H8zM7 8h2v3H7zM7 12h2v2H7z',
  eye: 'M5 4h6v1H5zM3 5h2v1H3zM11 5h2v1h-2zM2 6h1v1H2zM13 6h1v1h-1zM1 7h1v2H1zM14 7h1v2h-1zM2 9h1v1H2zM13 9h1v1h-1zM3 10h2v1H3zM11 10h2v1h-2zM5 11h6v1H5zM6 6h4v4H6zM7 7h1v1H7z',
  lock: 'M5 1h6v1h1v5h-2V3H6v4H4V2h1zM3 7h10v8H3zM7 9h2v3H7z',
  eyeOff: 'M2 2h2v2H2zM4 4h2v2H4zM6 6h2v2H6zM8 8h2v2H8zM10 10h2v2h-2zM12 12h2v2h-2zM6 4h5v1H6zM11 5h2v1h-2zM13 6h1v1h-1zM14 7h1v2h-1zM13 9h1v1h-1zM1 7h1v2H1zM2 6h1v1H2zM2 9h1v1H2zM3 10h2v1H3zM5 11h5v1H5z',
};
export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden focusable="false">
      <path d={ICONS[name]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/* ---------- Avatar: 5x5 mirrored pixel pattern from the name ---------- */
function hash(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function PixelAvatar({ name, size = 56, tone = 'var(--accent)' }: { name: string; size?: number; tone?: string }) {
  const { t } = useLocale();
  const h = hash(name);
  const cells: [number, number][] = [];
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++)
      if ((h >> (y * 3 + x)) & 1) {
        cells.push([x, y]);
        if (x < 2) cells.push([4 - x, y]);
      }
  return (
    <svg className="wc-avatar" width={size} height={size} viewBox="-1 -1 7 7" role="img" aria-label={t('avatarFor0', name)} shapeRendering="crispEdges">
      <rect x="-1" y="-1" width="7" height="7" fill="var(--panel-2)" />
      {cells.map(([x, y], i) => <rect key={i} x={x} y={y} width="1" height="1" fill={tone} />)}
    </svg>
  );
}

/** Keep cosmetics layered; broken animation falls back to still art and then the old look. */
export function ProfileAvatar({ name, avatar = 'auto', frame = 'none', size = 56, animatedArtwork = false }: {
  name: string; avatar?: AvatarId; frame?: FrameId; size?: number; animatedArtwork?: boolean;
}) {
  const { t } = useLocale();
  const motion = useContext(MotionPreferenceContext);
  const animate = animatedArtwork && motion === 'full';
  const [failures, setFailures] = useState<ReadonlySet<string>>(() => new Set());
  const fail = (src: string) => setFailures((previous) => previous.has(src) ? previous : new Set([...previous, src]));
  const shopAvatar = isShopAvatar(avatar);
  const shopFrame = isShopFrame(frame);
  const baseAvatar = avatarSrc(avatar);
  const preferredAvatar = shopAvatar
    ? shopAvatarSources(avatar, animate).find((src) => !failures.has(src))
    : (baseAvatar && !failures.has(baseAvatar) ? baseAvatar : undefined);
  const frameArt = shopFrame ? shopFrameSources(frame, animate).find((src) => !failures.has(src)) : undefined;

  return (
    <span
      className="wc-frame"
      data-frame={frame}
      data-shop-frame={shopFrame || undefined}
      data-art-frame={frameArt ? true : undefined}
    >
      {preferredAvatar ? (
        <img
          key={preferredAvatar}
          className="wc-avatar wc-avatar-piece"
          data-art-avatar={preferredAvatar === baseAvatar ? undefined : avatar}
          src={preferredAvatar}
          onError={() => fail(preferredAvatar)}
          width={size}
          height={size}
          alt={t('avatarFor0', name)}
        />
      ) : <PixelAvatar name={name} size={size} />}
      {frameArt && (
        <img
          key={frameArt}
          className="wc-avatar-art-frame"
          src={frameArt}
          width={size}
          height={size}
          onError={() => fail(frameArt)}
          alt=""
          aria-hidden
        />
      )}
    </span>
  );
}

/* ---------- Theme toggle ---------- */
export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const { t } = useLocale();
  const { skin } = useSkin();
  if (skin.baseTheme !== null) return null;
  const next = theme === 'dark' ? t('light') : t('dark');
  return (
    <button className="wc-btn icon" onClick={onToggle} aria-label={t('switchTo0Theme', next)} title={t('components.0Theme', next)}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

/* ---------- Top bar ---------- */
export function TopBar({ middle, actions, chip }: { middle?: ReactNode; actions?: ReactNode; chip?: boolean }) {
  const { t } = useLocale();
  return (
    <header className="wc-top">
      <Link className="wc-logo" to="/" aria-label={t('weirdchessHome')}>
        <img src="/art/pieces/wn.png" alt="" width={40} height={40} />
        <span>Weird<b>Chess</b></span>
      </Link>
      <div className={`wc-top-mid${chip ? ' chip' : ''}`}>{middle}</div>
      <div className="wc-top-actions">{actions}<LanguagePicker /></div>
    </header>
  );
}

export function Panel({ title, aside, children, className = '', ...rest }: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`wc-panel ${className}`} {...rest}>
      {title && (
        <h2 className="wc-panel-title">
          {title}
          {aside && <small>{aside}</small>}
        </h2>
      )}
      {children}
    </section>
  );
}

/**
 * Modal pixel dialog on the native <dialog>: focus trap, Esc and backdrop close come from the browser.
 * Mark the safest action with data-autofocus to focus it on open.
 * tone: 'win' throws confetti, 'lose' and 'danger' tint the ribbon.
 */
export function PixelDialog({ open, title, kicker, tone = 'info', children, illustration, actions, onClose, className = '' }: {
  open: boolean; title: ReactNode; kicker?: ReactNode; tone?: 'info' | 'danger' | 'win' | 'lose';
  children?: ReactNode; illustration?: ReactNode; actions: ReactNode; onClose: () => void; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`wc-dialog ${tone} ${className}`}
      aria-labelledby={`${id}-t`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {open && (
        <div className="wc-panel wc-dialog-body">
          {tone === 'win' && <span className="wc-confetti" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} />)}</span>}
          {kicker && <p className="wc-dialog-kicker">{kicker}</p>}
          <h2 id={`${id}-t`} className="wc-dialog-title">{title}</h2>
          {children && <div className="wc-dialog-text">{children}</div>}
          {illustration && <div className="wc-dialog-illustration" aria-hidden="true">{illustration}</div>}
          <div className="wc-dialog-actions">{actions}</div>
        </div>
      )}
    </dialog>
  );
}
