import { type FormEvent, useEffect, useId, useState } from 'react';
import {
  AVATAR_LABELS, AVATARS, type AvatarId, type EventFrame, FRAME_LABELS, FRAMES, type FrameId, NAME_COOLDOWN_DAYS, NAME_MAX, NAME_MIN,
  nextRenameAt, type ProfileError, type SaveResult, validName,
} from '../app/profileLook';
import { useLocale } from '../i18n/LocaleProvider';
import { Icon, PixelDialog, ProfileAvatar } from './components';

export type ProfileLook = { avatar: AvatarId; frame: FrameId; nameChangedAt: string | null };

export type ProfileActions = {
  onSaveLook: (avatar: AvatarId, frame: FrameId) => Promise<SaveResult<null>>;
  onRename: (name: string) => Promise<SaveResult<string>>;
  loadEventFrames?: () => Promise<EventFrame[]>;
};

/** Phần Tài khoản trong Cài đặt: avatar + khung + tên, nút Chỉnh hồ sơ và Đăng xuất. */
export function AccountPanelBody({ name, look, actions, onSignOut }: {
  name: string;
  look?: ProfileLook;
  actions?: ProfileActions;
  onSignOut?: () => void;
}) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);
  return (
    <>
      <div className="wcp-account">
        <ProfileAvatar name={name} avatar={look?.avatar} frame={look?.frame} size={48} />
        <p>
          <small className="wc-hint">{t('signedInAs')}</small>
          <b>{name}</b>
        </p>
      </div>
      <div className="wcp-account-actions">
        {look && actions && (
          <button type="button" className="wc-btn" onClick={() => setEditing(true)}>
            <Icon name="user" />{t('profile.edit')}
          </button>
        )}
        {onSignOut && <button type="button" className="wc-btn danger" onClick={onSignOut}>{t('signOut')}</button>}
      </div>
      {look && actions && (
        <ProfileEditor open={editing} name={name} look={look} actions={actions} onClose={() => setEditing(false)} />
      )}
    </>
  );
}

export function ProfileEditor({ open, name, look, actions, onClose }: {
  open: boolean;
  name: string;
  look: ProfileLook;
  actions: ProfileActions;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const id = useId();
  const [avatar, setAvatar] = useState(look.avatar);
  const [frame, setFrame] = useState(look.frame);
  const [rewardFrames, setRewardFrames] = useState<EventFrame[]>([]);
  const loadEventFrames = actions.loadEventFrames;
  useEffect(()=>{
    let current=true;
    if(open&&loadEventFrames) void loadEventFrames().then(v=>{if(current)setRewardFrames(v);},()=>{});
    return ()=>{current=false;};
  },[open,loadEventFrames]);
  const [draftName, setDraftName] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: ProfileError; retryAt?: string } | null>(null);

  // Mở lại thì bắt đầu từ hồ sơ đang lưu.
  useEffect(() => {
    if (!open) return;
    setAvatar(look.avatar);
    setFrame(look.frame);
    setDraftName(name);
    setError(null);
  }, [open, look.avatar, look.frame, name]);

  const lockedUntil = nextRenameAt(look.nameChangedAt);
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'numeric', year: 'numeric' });
  const nameChanged = draftName.trim() !== name;
  const lookChanged = avatar !== look.avatar || frame !== look.frame;
  const nameOk = !nameChanged || validName(draftName);

  async function save(e?: FormEvent) {
    e?.preventDefault();
    if (busy || !nameOk) return;
    if (!nameChanged && !lookChanged) return onClose();
    setBusy(true);
    setError(null);
    try {
      if (lookChanged) {
        const r = await actions.onSaveLook(avatar, frame);
        if (!r.ok) return setError({ key: r.error });
      }
      if (nameChanged) {
        const r = await actions.onRename(draftName);
        if (!r.ok) return setError({ key: r.error, retryAt: r.retryAt });
      }
      onClose();
    } finally {
      setBusy(false);
    }
  }

  const errorText = error && (
    error.key === 'profile.error.tooSoon' && error.retryAt && Number.isFinite(Date.parse(error.retryAt))
      ? t('profile.error.tooSoonUntil', fmt(new Date(error.retryAt)))
      : t(error.key)
  );

  return (
    <PixelDialog
      open={open}
      className="wcp-profile-editor"
      kicker={t('account')}
      title={t('profile.edit')}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="wc-btn" onClick={onClose}>{t('profile.cancel')}</button>
          <button type="submit" form={`${id}-form`} className="wc-btn primary" disabled={busy || !nameOk}>
            {busy ? t('profile.saving') : t('profile.save')}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} className="wcp-pe" onSubmit={(e) => void save(e)}>
        <div className="wcp-pe-preview" aria-hidden="true">
          <ProfileAvatar name={draftName.trim() || name} avatar={avatar} frame={frame} size={72} />
          <b>{draftName.trim() || name}</b>
        </div>

        <fieldset className="wcp-pe-grid">
          <legend>{t('profile.avatar')}</legend>
          {AVATARS.map((a) => (
            <label key={a} className="wcp-pe-opt" title={t(AVATAR_LABELS[a])}>
              <input type="radio" name={`${id}-avatar`} aria-label={t(AVATAR_LABELS[a])} checked={avatar === a} onChange={() => setAvatar(a)} />
              <ProfileAvatar name={name} avatar={a} size={40} />
            </label>
          ))}
        </fieldset>

        <fieldset className="wcp-pe-grid">
          <legend>{t('profile.frame')}</legend>
          {[...new Set<FrameId>([...FRAMES, ...rewardFrames, look.frame])].map((f) => (
            <label key={f} className="wcp-pe-opt" title={t(FRAME_LABELS[f])}>
              <input type="radio" name={`${id}-frame`} aria-label={t(FRAME_LABELS[f])} checked={frame === f} onChange={() => setFrame(f)} />
              <ProfileAvatar name={name} avatar={avatar} frame={f} size={40} />
            </label>
          ))}
        </fieldset>

        <label className="wcp-pe-name">
          <span>{t('profile.displayName')}</span>
          <input
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            maxLength={NAME_MAX}
            autoComplete="nickname"
            disabled={lockedUntil !== null}
            aria-invalid={!nameOk || undefined}
            aria-describedby={`${id}-name-hint`}
          />
        </label>
        <p id={`${id}-name-hint`} className="wc-hint">
          {lockedUntil
            ? t('profile.renameLocked', fmt(lockedUntil))
            : t('profile.renameRule', NAME_MIN, NAME_MAX, NAME_COOLDOWN_DAYS)}
        </p>
        {errorText && <p className="wc-error" role="alert">{errorText}</p>}
      </form>
    </PixelDialog>
  );
}
