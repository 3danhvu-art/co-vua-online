import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_TIME_CONTROL, type MatchMode, normalizeRoomCode, ROOM_CODE_LENGTH, type RoomColor, type RoomError, type RoomInfo,
  type RoomOptions, TIME_CONTROL_INCREMENTS, TIME_CONTROL_MINUTES, type TimeControl,
} from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import type { AvatarId, FrameId } from '../app/profileLook';
import { Icon, PixelDialog, ProfileAvatar } from './components';
import { RANK_LABELS, rankTier } from './rank';
import InviteFriendsDialog from '../social/InviteFriendsDialog';
import { useSocial } from '../social/SocialContext';
import './hubs.css';

/* ================= Thẻ người chơi ================= */

/** Khiên pixel tô theo bậc hạng; màu lấy từ token --rank-* để skin đổi được. */
export function RankBadge({ rating }: { rating: number | null }) {
  const { t } = useLocale();
  const tier = rankTier(rating);
  return (
    <span className="wcp-rank" data-tier={tier} role="img" aria-label={t(RANK_LABELS[tier])} title={t(RANK_LABELS[tier])}>
      <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
        <path d="M2 2h12v7h-1v2h-1v1h-1v1H9v1H7v-1H5v-1H4v-1H3V9H2z" fill="currentColor" />
        <path d="M5 5h6v1h-1v3H9v1H7V9H6V6H5z" fill="var(--panel)" opacity="0.55" />
      </svg>
    </span>
  );
}

export function PlayerCard({ name, avatar, frame, title, ratingClassic, ratingWeird }: {
  name: string;
  avatar?: AvatarId;
  frame?: FrameId;
  /** Biệt danh riêng (dành cho top rank sau này). Chưa có thì giữ chỗ trống để thẻ không nhảy. */
  title?: string | null;
  ratingClassic: number;
  ratingWeird: number | null;
}) {
  const { t } = useLocale();
  return (
    <section className="wc-panel wcp-profile" aria-label={t('lobby.playerCard')}>
      <ProfileAvatar name={name} avatar={avatar} frame={frame} size={72} />
      <div className="wcp-id">
        <h1 className="wcp-hello">{name}</h1>
        <p className="wcp-title" aria-hidden={title ? undefined : true}>{title || ' '}</p>
      </div>
      <dl className="wcp-ratings">
        <div>
          <dt>{t('classic')}:</dt>
          <dd><b>{ratingClassic}</b><RankBadge rating={ratingClassic} /></dd>
        </div>
        <div>
          <dt>Weird:</dt>
          <dd><b>{ratingWeird ?? '—'}</b><RankBadge rating={ratingWeird} /></dd>
        </div>
      </dl>
    </section>
  );
}

/* ================= Phòng riêng ================= */

export const ROOM_ERRORS: Record<RoomError, MessageKey> = {
  not_found: 'room.error.not_found',
  self: 'room.error.self',
  busy: 'room.error.busy',
  unsupported: 'room.error.unsupported',
};

export const timeControlText = ({ baseMinutes, incrementSeconds }: TimeControl) => `${baseMinutes}+${incrementSeconds}`;

/** Link mời: mở sảnh và tự vào phòng (xem `useRoomInvite`). Phần bạn bè gửi link này làm lời mời trực tiếp. */
export function roomInviteUrl(code: string, origin = typeof window === 'undefined' ? '' : window.location.origin): string {
  return `${origin}/menu?room=${code}`;
}

/**
 * Mở sảnh bằng link mời (`/menu?room=MÃ`) thì tự vào phòng khi đã kết nối, rồi bỏ mã khỏi địa chỉ
 * để tải lại trang không vào lại. Đây là chỗ nối cho lời mời trực tiếp từ phần bạn bè.
 */
export function useRoomInvite(enabled: boolean, join: (code: string) => void): void {
  const [params, setParams] = useSearchParams();
  const code = normalizeRoomCode(params.get('room'));
  const joinRef = useRef(join);
  joinRef.current = join;
  useEffect(() => {
    if (!enabled || !code) return;
    joinRef.current(code);
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('room');
      return next;
    }, { replace: true });
  }, [enabled, code, setParams]);
}

function JoinForm({ onJoin, disabled, autoFocus, compact }: {
  onJoin: (code: string) => void; disabled?: boolean; autoFocus?: boolean; compact?: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const [code, setCode] = useState('');
  const valid = normalizeRoomCode(code);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (valid) onJoin(valid);
  };
  return (
    <form className={`wcp-join${compact ? ' compact' : ''}`} onSubmit={submit}>
      <label htmlFor={id}>{compact ? t('room.haveCode') : t('room.codeLabel')}</label>
      <input
        id={id}
        className="wcp-code-input"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        maxLength={ROOM_CODE_LENGTH}
        placeholder={t('room.codePlaceholder')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        data-autofocus={autoFocus || undefined}
      />
      <button className="wc-btn" type="submit" disabled={disabled || !valid}>{t('room.join')}</button>
    </form>
  );
}

export function JoinRoomInline({ onJoin, disabled }: { onJoin: (code: string) => void; disabled?: boolean }) {
  return <JoinForm compact onJoin={onJoin} disabled={disabled} />;
}

function Choice<T extends string | number>({ name, legend, options, value, onChange, label, disabled }: {
  name: string; legend: string; options: readonly T[]; value: T; onChange: (value: T) => void;
  label: (value: T) => string; disabled?: (value: T) => boolean;
}) {
  return (
    <fieldset className="wc-seg wcp-room-choice">
      <legend className="wc-hint wcp-legend">{legend}</legend>
      {options.map((option) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === option} disabled={disabled?.(option)} onChange={() => onChange(option)} />
          <span>{label(option)}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function CustomMatchDialog({ open, mode, connected, error, onClose, onCreate, onJoin }: {
  open: boolean;
  mode: MatchMode;
  connected: boolean;
  error: RoomError | null;
  onClose: () => void;
  onCreate: (options: RoomOptions) => void;
  onJoin: (code: string) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [baseMinutes, setBase] = useState<number>(DEFAULT_TIME_CONTROL.baseMinutes);
  const [incrementSeconds, setIncrement] = useState<number>(DEFAULT_TIME_CONTROL.incrementSeconds);
  const [color, setColor] = useState<RoomColor>('random');
  useEffect(() => {
    if (open) setTab('create');
  }, [open]);
  const colors: readonly RoomColor[] = ['w', 'random', 'b'];
  const colorLabel: Record<RoomColor, MessageKey> = { w: 'room.white', b: 'room.black', random: 'room.random' };

  return (
    <PixelDialog
      open={open}
      className="wcp-room-dialog"
      kicker={t(mode === 'casual' ? 'room.kickerCasual' : 'room.kickerRanked')}
      title={t('room.dialogTitle')}
      onClose={onClose}
      actions={
        <>
          <button className="wc-btn" type="button" onClick={onClose}>{t('cancel')}</button>
          {tab === 'create' && (
            <button
              className="wc-btn primary"
              type="button"
              disabled={!connected}
              onClick={() => onCreate({ mode, style: 'classic', color, timeControl: { baseMinutes, incrementSeconds } })}
            >
              {t('room.create')}
            </button>
          )}
        </>
      }
    >
      <div className="wch-mode-tabs wcp-room-tabs" role="tablist" aria-label={t('room.dialogTitle')}>
        {(['create', 'join'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`${id}-${value}`}
            aria-selected={tab === value}
            aria-controls={`${id}-panel`}
            className={`wch-mode-tab${tab === value ? ' on' : ''}`}
            onClick={() => setTab(value)}
          >
            {t(value === 'create' ? 'room.tabCreate' : 'room.tabJoin')}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="wcp-room-panel">
        {tab === 'create' ? (
          <>
            <fieldset className="wc-seg wcp-room-choice">
              <legend className="wc-hint wcp-legend">{t('room.style')}</legend>
              <label><input type="radio" name={`${id}-style`} checked readOnly /><span>{t('classic')}</span></label>
              <label><input type="radio" name={`${id}-style`} disabled /><span>Weird {t('comingSoon')}</span></label>
            </fieldset>
            <Choice name={`${id}-base`} legend={t('room.time')} options={TIME_CONTROL_MINUTES} value={baseMinutes as typeof TIME_CONTROL_MINUTES[number]}
              onChange={setBase} label={(value) => t('room.minutes', value)} />
            <Choice name={`${id}-inc`} legend={t('room.increment')} options={TIME_CONTROL_INCREMENTS} value={incrementSeconds as typeof TIME_CONTROL_INCREMENTS[number]}
              onChange={setIncrement} label={(value) => t('room.seconds', value)} />
            <Choice name={`${id}-color`} legend={t('room.color')} options={colors} value={color} onChange={setColor}
              label={(value) => t(colorLabel[value])} />
            <p className="wcp-mode-note">{t(mode === 'casual' ? 'room.casualNote' : 'room.rankedNote')}</p>
          </>
        ) : (
          <JoinForm onJoin={onJoin} disabled={!connected} autoFocus />
        )}
        {error && <p className="wc-error" role="alert">{t(ROOM_ERRORS[error])}</p>}
      </div>
    </PixelDialog>
  );
}

export function RoomWaiting({ room, onCancel }: { room: RoomInfo; onCancel: () => void }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const copy = (what: 'code' | 'link') => {
    const text = what === 'code' ? room.code : roomInviteUrl(room.code);
    void navigator.clipboard?.writeText(text).then(() => setCopied(what), () => {});
  };
  const colorKey: Record<RoomColor, MessageKey> = { w: 'room.white', b: 'room.black', random: 'room.random' };
  const social = useSocial();
  const [inviting, setInviting] = useState(false);
  return (
    <div className="wcp-room-wait" role="status">
      <p className="wcp-room-head">
        <span className="wcp-dots" aria-hidden><i /><i /><i /></span>
        <span>{t('room.waiting')}</span>
      </p>
      <p className="wcp-room-code">
        <span className="wc-hint">{t('room.codeLabel')}</span>
        <b>{room.code}</b>
      </p>
      <p className="wcp-mode-note">
        {t(room.mode === 'casual' ? 'room.kickerCasual' : 'room.kickerRanked')} · {timeControlText(room.timeControl)} · {t('room.color')} {t(colorKey[room.color])}
      </p>
      <p className="wcp-mode-note">{t('room.shareHint')}</p>
      <div className="wcp-room-actions">
        <button className="wc-btn" type="button" onClick={() => copy('code')}>{copied === 'code' ? t('room.copied') : t('room.copyCode')}</button>
        <button className="wc-btn" type="button" onClick={() => copy('link')}>{copied === 'link' ? t('room.copied') : t('room.copyLink')}</button>
        {social && (
          <button className="wc-btn primary" type="button" onClick={() => setInviting(true)}>
            <Icon name="user" />{t('social.inviteFriends')}
          </button>
        )}
        <button className="wc-btn danger" type="button" onClick={onCancel}>{t('room.cancel')}</button>
      </div>
      {social && (
        <InviteFriendsDialog
          open={inviting}
          onClose={() => setInviting(false)}
          roomCode={room.code}
          mode={room.style === 'weird' ? 'weird' : 'classic'}
          rated={room.mode === 'ranked'}
          timeControl={timeControlText(room.timeControl)}
        />
      )}
    </div>
  );
}

/** Nút "+" ở góc phải tiêu đề mục Casual và Rank. */
export function CreateMatchButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="wc-btn icon wcp-create-match" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon name="plus" />
    </button>
  );
}
