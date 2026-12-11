import { useCallback, useEffect, useState } from 'react';
import type { MessageKey } from '../i18n/messages/vi';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel, PixelDialog } from '../ui/components';
import { pieceSrcFor, type PieceCode } from '../ui/game-data';
import { getSkin, SKINS, type SkinDef } from '../ui/skin';
import { useWallet } from './WalletContext';
import { buySkin, type CatalogSkin, cardState, type LedgerEntry, loadLedger, loadShop, type ShopError, type ShopState } from './wpoint';
import './shop.css';

const SKIN_NAMES: Record<string, MessageKey> = {
  default: 'skin.name.default',
  'sakura-blossom': 'skin.name.sakura-blossom',
  'royal-crimson': 'skin.name.royal-crimson',
};

export function useSkinName() {
  const { t } = useLocale();
  return useCallback((id: string) => (SKIN_NAMES[id] ? t(SKIN_NAMES[id]) : id), [t]);
}

const ERRORS: Record<ShopError, MessageKey> = {
  notEnough: 'shop.error.notEnough',
  owned: 'shop.error.owned',
  notForSale: 'shop.error.notForSale',
  failed: 'shop.error.failed',
};

/** Góc bàn cờ nhỏ vẽ bằng token và bộ quân của skin, gắn data-skin để không đổi giao diện cả trang. */
const PREVIEW: (PieceCode | null)[] = ['br', 'bn', null, 'bk', 'bp', null, 'bp', null, null, 'wp', null, null, 'wq', null, 'wn', 'wk'];

export function SkinPreview({ skin, large = false }: { skin: SkinDef; large?: boolean }) {
  const src = pieceSrcFor(skin);
  return (
    <div className={`wcs-preview${large ? ' large' : ''}`} data-skin={skin.id} data-theme={skin.baseTheme ?? undefined} aria-hidden>
      <div className="wcs-preview-board">
        {PREVIEW.map((piece, i) => (
          <span key={i} className={(Math.floor(i / 4) + i) % 2 ? 'dark' : 'light'}>
            {piece && <img src={src(piece)} alt="" width={large ? 40 : 28} height={large ? 40 : 28} />}
          </span>
        ))}
      </div>
    </div>
  );
}

function SkinCard({ skin, def, state, onBuy, onEquip, onPreview, busy }: {
  skin: CatalogSkin; def: SkinDef; state: ReturnType<typeof cardState>;
  onBuy: () => void; onEquip: () => void; onPreview: () => void; busy: boolean;
}) {
  const { t, locale } = useLocale();
  const name = useSkinName()(skin.id);
  const price = skin.price === null ? '' : new Intl.NumberFormat(locale).format(skin.price);
  return (
    <article className="wc-panel wcs-card" aria-label={name} data-state={state}>
      <button type="button" className="wcs-card-preview" onClick={onPreview} aria-label={t('shop.preview', name)}>
        <SkinPreview skin={def} />
      </button>
      <div className="wcs-card-info">
        <h3>{name}</h3>
        <span className="wcs-rarity" data-rarity={skin.rarity}>{t(`rarity.${skin.rarity}`)}</span>
      </div>
      {state === 'equipped' ? (
        <p className="wcs-card-state">{t('shop.equipped')}</p>
      ) : state === 'owned' ? (
        <button type="button" className="wc-btn" onClick={onEquip} disabled={busy}>{t('shop.equip')}</button>
      ) : state === 'eventOnly' ? (
        <p className="wcs-card-state">{t('shop.eventOnly')}</p>
      ) : state === 'buy' ? (
        <button type="button" className="wc-btn primary" onClick={onBuy} disabled={busy}>{t('shop.buy', price)}</button>
      ) : (
        <button type="button" className="wc-btn" disabled>{t('shop.notEnough', price)}</button>
      )}
    </article>
  );
}

function Ledger({ rows }: { rows: LedgerEntry[] }) {
  const { t, locale } = useLocale();
  const name = useSkinName();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' });
  const number = new Intl.NumberFormat(locale);
  if (rows.length === 0) return <p className="wc-hint">{t('ledger.empty')}</p>;
  return (
    <ul className="wcs-ledger" aria-label={t('ledger.title')}>
      {rows.map((row) => (
        <li key={row.id}>
          <time dateTime={row.createdAt}>{date.format(new Date(row.createdAt))}</time>
          <span>{t(`ledger.reason.${row.reason}`, name(row.ref))}</span>
          <b data-direction={Math.sign(row.delta)}>{row.delta > 0 ? '+' : '−'}{number.format(Math.abs(row.delta))}</b>
          <small>{t('ledger.balanceAfter', number.format(row.balanceAfter))}</small>
        </li>
      ))}
    </ul>
  );
}

export default function ShopPage({ registry = SKINS }: { registry?: Record<string, SkinDef> }) {
  const { t, locale } = useLocale();
  const wallet = useWallet();
  const skinName = useSkinName();
  const [shop, setShop] = useState<ShopState | 'error' | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[] | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState<CatalogSkin | null>(null);
  const [confirm, setConfirm] = useState<CatalogSkin | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'status' | 'alert'; text: string } | null>(null);
  const client = wallet?.client;
  const userId = wallet?.userId;

  useEffect(() => {
    if (!client || !userId) return;
    let current = true;
    setShop(null);
    loadShop(client, userId, registry).then((value) => current && setShop(value), () => current && setShop('error'));
    loadLedger(client).then((value) => current && setLedger(value), () => current && setLedger([]));
    return () => void (current = false);
  }, [client, userId, registry, attempt]);

  if (!wallet) return null;
  const number = new Intl.NumberFormat(locale);
  const balance = wallet.balance;

  async function buy(skin: CatalogSkin) {
    if (!client || shop === null || shop === 'error') return;
    setConfirm(null);
    setBusy(true);
    setMessage(null);
    const result = await buySkin(client, skin.id);
    setBusy(false);
    if ('error' in result) {
      setMessage({ kind: 'alert', text: t(ERRORS[result.error]) });
      if (result.error === 'owned') setAttempt((n) => n + 1);
      return;
    }
    wallet?.setBalance(result.balance);
    setShop({ ...shop, owned: [...shop.owned, skin.id] });
    setMessage({ kind: 'status', text: t('shop.bought', skinName(skin.id)) });
    loadLedger(client).then(setLedger, () => {});
  }

  async function equip(skin: CatalogSkin) {
    if (!wallet || shop === null || shop === 'error') return;
    setBusy(true);
    setMessage(null);
    const ok = await wallet.equip(skin.id);
    setBusy(false);
    if (ok) setShop({ ...shop, equipped: skin.id });
    else setMessage({ kind: 'alert', text: t('shop.error.failed') });
  }

  const forSale = shop && shop !== 'error' ? shop.skins.filter((skin) => skin.id !== 'default') : [];

  return (
    <div className="wcs-shop">
      <header className="wcs-head">
        <div>
          <h1>{t('shop.title')}</h1>
          <p className="wc-hint">{t('shop.intro')}</p>
        </div>
        {balance !== null && (
          <p className="wc-panel wcs-balance">
            <span>{t('shop.balance')}</span>
            <b>{number.format(balance)}</b>
            <small>Wpoint</small>
          </p>
        )}
      </header>

      {message && <p className={message.kind === 'alert' ? 'wc-error' : 'wc-hint'} role={message.kind}>{message.text}</p>}

      {shop === null ? (
        <p className="wc-hint" role="status">{t('loading')}</p>
      ) : shop === 'error' ? (
        <p className="wc-error" role="alert">
          {t('shop.loadFailed')} <button type="button" className="wc-btn" onClick={() => setAttempt((n) => n + 1)}>{t('tryAgain')}</button>
        </p>
      ) : (
        <>
          <div className="wcs-grid">
            {shop.skins.map((skin) => (
              <SkinCard
                key={skin.id}
                skin={skin}
                def={getSkin(skin.id, registry)}
                state={cardState(skin, { owned: shop.owned, equipped: shop.equipped, balance })}
                busy={busy}
                onBuy={() => setConfirm(skin)}
                onEquip={() => void equip(skin)}
                onPreview={() => setPreview(skin)}
              />
            ))}
          </div>
          {forSale.length === 0 && <p className="wc-hint">{t('shop.empty')}</p>}
        </>
      )}

      <Panel title={t('ledger.title')} className="wcs-history">
        {ledger === null ? <p className="wc-hint">{t('loading')}</p> : <Ledger rows={ledger} />}
      </Panel>

      <PixelDialog
        open={preview !== null}
        title={preview ? skinName(preview.id) : ''}
        kicker={preview ? t(`rarity.${preview.rarity}`) : undefined}
        onClose={() => setPreview(null)}
        actions={<button type="button" className="wc-btn" data-autofocus onClick={() => setPreview(null)}>{t('shop.close')}</button>}
      >
        {preview && <SkinPreview skin={getSkin(preview.id, registry)} large />}
      </PixelDialog>

      <PixelDialog
        open={confirm !== null}
        title={confirm ? t('shop.confirmTitle', skinName(confirm.id)) : ''}
        onClose={() => setConfirm(null)}
        actions={
          <>
            <button type="button" className="wc-btn" data-autofocus onClick={() => setConfirm(null)}>{t('shop.later')}</button>
            <button type="button" className="wc-btn primary" onClick={() => confirm && void buy(confirm)}>{t('shop.confirmBuy')}</button>
          </>
        }
      >
        {confirm && confirm.price !== null && balance !== null && (
          <p>{t('shop.confirmBody', number.format(confirm.price), number.format(balance - confirm.price))}</p>
        )}
      </PixelDialog>
    </div>
  );
}
