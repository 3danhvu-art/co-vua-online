import { PawnLoading } from '../ui/Loading';
import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from '../ui/components';
import PlayerAvatar from './PlayerAvatar';
import { type Friend, listFriends, type MatchMode, sendMatchInvite } from './api';
import { rememberRoomInvite } from './roomInvites';
import { useSocial } from './SocialContext';
import { inviteDetails, useSocialError } from './shared';
import './social.css';

/**
 * Mời bạn bè vào một phòng đấu đã tạo (trận custom Casual hoặc Rank). Người được mời thấy lời mời
 * trong hòm thư; bấm "Vào trận" sẽ chuyển tới matchRoomPath(roomCode).
 *
 * Dùng: <InviteFriendsDialog open roomCode="AB12CD" mode="weird" rated timeControl="10+5" onClose={...} />
 */
export default function InviteFriendsDialog({ open, onClose, roomCode, mode, rated = false, timeControl = null }: {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  mode: MatchMode;
  rated?: boolean;
  timeControl?: string | null;
}) {
  const { t } = useLocale();
  const social = useSocial();
  const errorText = useSocialError();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [invited, setInvited] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const client = social?.client;
  useEffect(() => {
    if (!open || !client) return;
    let current = true;
    void listFriends(client).then(
      (list) => current && setFriends(list.filter((f) => f.status === 'friend')),
      (e) => current && setError(errorText(e)),
    );
    return () => void (current = false);
  }, [open, client, errorText]);

  useEffect(() => setInvited(new Set()), [roomCode]);

  async function invite(friend: Friend) {
    if (!client) return;
    setBusy(friend.userId);
    setError(null);
    try {
      const id = await sendMatchInvite(client, { to: friend.userId, roomCode, mode, rated, timeControl });
      if (typeof id === 'string') rememberRoomInvite(roomCode, id);
      setInvited((set) => new Set(set).add(friend.userId));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <PixelDialog
      open={open}
      onClose={onClose}
      className="wcs-inbox wcs-invite"
      title={t('social.inviteTitle', roomCode)}
      actions={<button type="button" className="wc-btn primary" data-autofocus onClick={onClose}>{t('social.close')}</button>}
    >
      <p className="wc-hint">{inviteDetails(t, { mode, rated, timeControl, roomCode })}. {t('social.inviteHint')}</p>
      {error && <p className="wc-error" role="alert">{error}</p>}
      {!social && <p className="wc-hint">{t('social.error.auth_required')}</p>}
      {social && friends === null && !error && <PawnLoading label={t('social.loading')} />}
      {friends?.length === 0 && <p className="wc-hint">{t('social.inviteNoFriends')}</p>}
      {friends && friends.length > 0 && (
        <ul className="wcs-list">
          {friends.map((f) => {
            const done = invited.has(f.userId);
            return (
              <li key={f.userId} className="wcs-row">
                <PlayerAvatar userId={f.userId} name={f.name} size={36} />
                <span className="wcs-row-main">
                  <strong>{f.name}</strong>
                  <small>{t('social.rating', f.rating)}</small>
                </span>
                <span className="wcs-row-actions">
                  <button
                    type="button"
                    className={`wc-btn${done ? '' : ' primary'}`}
                    disabled={busy !== null || done}
                    onClick={() => void invite(f)}
                  >
                    {done ? t('social.invited') : t('social.invite')}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </PixelDialog>
  );
}
