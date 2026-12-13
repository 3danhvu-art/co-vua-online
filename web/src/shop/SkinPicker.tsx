import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { getSkin, SKINS, type SkinDef } from '../ui/skin';
import { SkinPreview, useSkinName } from './ShopPage';
import { useWallet } from './WalletContext';
import { loadShop, type ShopState } from './wpoint';
import './shop.css';

/** Chọn skin trong cài đặt: skin mặc định và các skin đã có. Lưu lên tài khoản. */
export default function SkinPicker({ registry = SKINS }: { registry?: Record<string, SkinDef> }) {
  const { t } = useLocale();
  const wallet = useWallet();
  const name = useSkinName();
  const [shop, setShop] = useState<ShopState | null>(null);
  const [failed, setFailed] = useState(false);
  const client = wallet?.client;
  const userId = wallet?.userId;

  useEffect(() => {
    if (!client || !userId) return;
    let current = true;
    loadShop(client, userId, registry).then((value) => current && setShop(value), () => {});
    return () => void (current = false);
  }, [client, userId, registry]);

  if (!wallet || !shop) return null;
  const mine = shop.skins.filter((skin) => skin.source === 'default' || shop.owned.includes(skin.id));

  async function pick(id: string) {
    if (!wallet || !shop) return;
    setFailed(false);
    if (await wallet.equip(id)) setShop({ ...shop, equipped: id });
    else setFailed(true);
  }

  return (
    <fieldset className="wcs-picker">
      <legend className="wc-hint">{t('settings.skinHint')}</legend>
      <div className="wcs-picker-list">
        {mine.map((skin) => (
          <label key={skin.id} className="wcs-picker-opt">
            <input type="radio" name="skin" checked={shop.equipped === skin.id} onChange={() => void pick(skin.id)} />
            <SkinPreview skin={getSkin(skin.id, registry)} mini />
            <strong>{name(skin.id)}</strong>
          </label>
        ))}
      </div>
      {failed && <p className="wc-error" role="alert">{t('shop.error.failed')}</p>}
      <Link className="wc-btn" to="/shop">{t('shop.title')}</Link>
    </fieldset>
  );
}
