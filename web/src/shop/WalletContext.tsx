import type { SupabaseClient } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { useSkin } from '../ui/SkinProvider';
import { equipSkin, type GameWpoint, loadBalance, loadGameWpoint, loadShop } from './wpoint';

export type Wallet = {
  client: SupabaseClient;
  userId: string;
  /** null khi chưa tải xong hoặc database chưa có ví. */
  balance: number | null;
  setBalance: (balance: number) => void;
  refresh: () => void;
  gameWpoint: (gameId: string) => Promise<GameWpoint>;
  /** Lưu lên tài khoản rồi đổi skin trên máy này. false khi database từ chối. */
  equip: (skinId: string) => Promise<boolean>;
};

const Ctx = createContext<Wallet | null>(null);

/** Ví của người đã đăng nhập (null khi chưa đăng nhập). Cũng đưa skin đang dùng của tài khoản về máy này. */
export function WalletProvider({ client, userId, children }: { client: SupabaseClient | null; userId: string | null; children: ReactNode }) {
  const { setSkin } = useSkin();
  const [balance, setBalance] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!client || !userId) {
      setBalance(null);
      return;
    }
    let current = true;
    void loadBalance(client, userId).then((value) => current && setBalance(value), () => {});
    return () => void (current = false);
  }, [client, userId, attempt]);

  useEffect(() => {
    if (!client || !userId) return;
    let current = true;
    void loadShop(client, userId).then(({ equipped }) => current && setSkin(equipped, true), () => {});
    return () => void (current = false);
  }, [client, userId, setSkin]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  const gameWpoint = useCallback(
    (gameId: string) => (client && userId ? loadGameWpoint(client, userId, gameId) : Promise.resolve(null)),
    [client, userId],
  );
  const equip = useCallback(async (skinId: string) => {
    const ok = !!client && await equipSkin(client, skinId);
    if (ok) setSkin(skinId);
    return ok;
  }, [client, setSkin]);

  const value = useMemo<Wallet | null>(
    () => (client && userId ? { client, userId, balance, setBalance, refresh, gameWpoint, equip } : null),
    [client, userId, balance, refresh, gameWpoint, equip],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useWallet = () => useContext(Ctx);

/** Số dư ở thanh trên cùng, bấm để mở shop. Ẩn khi chưa đăng nhập hoặc chưa có ví. */
export function WpointChip() {
  const { t, locale } = useLocale();
  const wallet = useWallet();
  if (wallet?.balance == null) return null;
  const amount = new Intl.NumberFormat(locale).format(wallet.balance);
  return (
    <Link className="wc-btn wc-wpoint" to="/shop" aria-label={t('wpoint.balanceLabel', amount)} title={t('shop.title')}>
      <span className="wc-wpoint-coin" aria-hidden>W</span>
      <span>{amount}</span>
    </Link>
  );
}
