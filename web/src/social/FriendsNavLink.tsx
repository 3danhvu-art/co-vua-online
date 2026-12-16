import { NavLink } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { FriendsIcon } from './shared';
import { useSocial } from './SocialContext';
import './social.css';

/** Mục Bạn bè ở thanh điều hướng của sảnh: số trên nút là lời mời kết bạn và tin nhắn chưa đọc. */
export function FriendsNavLink() {
  const { t } = useLocale();
  const social = useSocial();
  const count = social ? social.summary.friendRequests + social.summary.unreadMessages : 0;
  return (
    <NavLink to="/friends" aria-label={count > 0 ? t('social.navLabel', count) : undefined}>
      <FriendsIcon />
      {t('social.friends')}
      {count > 0 && <span className="wcfr-nav-count" aria-hidden>{count > 99 ? '99+' : count}</span>}
    </NavLink>
  );
}
