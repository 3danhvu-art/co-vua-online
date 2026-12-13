import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { MessageKey } from '../i18n/messages/vi';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel, PixelDialog } from '../ui/components';
import { pieceSrcFor, type PieceCode } from '../ui/game-data';
import { getSkin, HORRORFIC, SKINS, type SkinDef } from '../ui/skin';
import { useSkin } from '../ui/SkinProvider';
import { chosenTheme } from '../ui/theme';
import SkinShowcase from './SkinShowcase';
import { useWallet } from './WalletContext';
import { buySkin, type CardState, type CatalogSkin, cardState, type LedgerEntry, loadLedger, loadShop, type ShopError, type ShopState } from './wpoint';
import './shop.css';

const SKIN_NAMES: Record<string, MessageKey> = {
  default: 'skin.name.default',
  'sakura-blossom': 'skin.name.sakura-blossom',
  'royal-crimson': 'skin.name.royal-crimson',
  'pet-board': 'skin.name.pet-board',
  [HORRORFIC]: 'skin.name.horrorfic-chess',
  'sun-moon-goddess': 'skin.name.sun-moon-goddess',
};

export function useSkinName() {
  const { t } = useLocale();
  return useCallback((id: string) => (SKIN_NAMES[id] ? t(SKIN_NAMES[id]) : id), [t]);
}

const SKIN_DESCRIPTIONS: Record<string, MessageKey> = {
  default: 'skin.desc.default',
  'sakura-blossom': 'skin.desc.sakura-blossom',
  'royal-crimson': 'skin.desc.royal-crimson',
  'pet-board': 'skin.desc.pet-board',
  [HORRORFIC]: 'skin.desc.horrorfic-chess',
  'sun-moon-goddess': 'skin.desc.sun-moon-goddess',
};

/** A shop preview stays independent of the paid Wpoint catalogue until a paid release is configured. */
const HORRORFIC_TRIAL: CatalogSkin = { id: HORRORFIC, baseTheme: null, price: null, source: 'shop', rarity: 'legendary', sort: 40 };

const ERRORS: Record<ShopError, MessageKey> = {
  notEnough: 'shop.error.notEnough',
  owned: 'shop.error.owned',
  notForSale: 'shop.error.notForSale',
  failed: 'shop.error.failed',
};

/** Góc bàn cờ nhỏ vẽ bằng token và bộ quân của skin, cho skin chưa có ảnh shop và ô chọn trong cài đặt. */
const PREVIEW: (PieceCode | null)[] = ['br', 'bn', null, 'bk', 'bp', null, 'bp', null, null, 'wp', null, null, 'wq', null, 'wn', 'wk'];

/** Ảnh skin: preview.png của AI 3 (180x180, vẽ từ chính bộ hình) hoặc góc bàn vẽ bằng token. mini = luôn vẽ bằng token. */
export function SkinPreview({ skin, mini = false }: { skin: SkinDef; mini?: boolean }) {
  if (skin.preview && !mini) {
    return <img className="wcs-preview-art" src={`${import.meta.env.BASE_URL}art/skins/${skin.id}/preview.png`} alt="" width={180} height={180} />;
  }
  const src = pieceSrcFor(skin);
  return (
    <div className={`wcs-preview${mini ? ' mini' : ''}`} data-skin={skin.id} data-theme={skin.baseTheme ?? chosenTheme()} aria-hidden>
      <div className="wcs-preview-board">
        {PREVIEW.map((piece, i) => (
          <span key={i} className={(Math.floor(i / 4) + i) % 2 ? 'dark' : 'light'}>
            {piece && <img src={src(piece)} alt="" width={40} height={40} />}
          </span>
        ))}
      </div>
    </div>
  );
}

function SkinAction({ skin, state, busy, onBuy, onEquip }: {
  skin: CatalogSkin; state: CardState; busy: boolean; onBuy: () => void; onEquip: () => void;
}) {
  const { t, locale } = useLocale();
  const { tryOn } = useSkin();
  const price = skin.price === null ? '' : new Intl.NumberFormat(locale).format(skin.price);
  if (state === 'equipped') return null;
  if (state === 'owned') return <button type="button" className="wc-btn primary" onClick={onEquip} disabled={busy}>{t('shop.equip')}</button>;
  if (state === 'eventOnly') return <p className="wcs-card-state">{t('shop.eventOnly')}</p>;
  if (state === 'preview') return (
    <Link className="wc-btn primary" to="/local" onClick={() => tryOn(skin.id)}>{t('shop.playTrial')}</Link>
  );
  if (state === 'buy') return <button type="button" className="wc-btn primary" onClick={onBuy} disabled={busy}>{t('shop.buy', price)}</button>;
  return <button type="button" className="wc-btn" disabled>{t('shop.notEnough', price)}</button>;
}

/** Thẻ skin mặc chính skin đó (data-skin, data-theme): nền, khung, chữ và nút đều là của skin. */
function SkinCard({ skin, def, state, onBuy, onEquip, onTry, busy }: {
  skin: CatalogSkin; def: SkinDef; state: CardState;
  onBuy: () => void; onEquip: () => void; onTry: () => void; busy: boolean;
}) {
  const { t } = useLocale();
  const name = useSkinName()(skin.id);
  const desc = SKIN_DESCRIPTIONS[skin.id];
  return (
    <article className="wcs-card" aria-label={name} data-state={state} data-skin={def.id} data-theme={def.baseTheme ?? chosenTheme()}>
      <div className="wcs-stage">
        {state === 'equipped' && <span className="wcs-tag">{t('shop.equipped')}</span>}
        <SkinPreview skin={def} />
      </div>
      <div className="wcs-card-body">
        <div className="wcs-card-info">
          <h3>{name}</h3>
          <span className="wcs-rarity" data-rarity={skin.rarity}>{t(`rarity.${skin.rarity}`)}</span>
        </div>
        {desc && <p className="wcs-desc">{t(desc)}</p>}
        <div className="wcs-actions">
          <SkinAction skin={skin} state={state} busy={busy} onBuy={onBuy} onEquip={onEquip} />
          <button type="button" className="wc-btn" aria-label={t('shop.tryOnLabel', name)} onClick={onTry}>
            {t('shop.tryOn')}
          </button>
        </div>
      </div>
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
  const [confirm, setConfirm] = useState<CatalogSkin | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'status' | 'alert'; text: string } | null>(null);
  // Skin đang chiếu đoạn giới thiệu (nút Xem thử); trang giữ nguyên skin của bạn.
  const [showing, setShowing] = useState<string | null>(null);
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

  const catalog = shop && shop !== 'error' ? shop.skins : [];
  const preview = Object.hasOwn(registry, HORRORFIC) && !catalog.some((skin) => skin.id === HORRORFIC) ? HORRORFIC_TRIAL : null;
  const cards = preview ? [...catalog, preview] : catalog;
  const stateOf = (skin: CatalogSkin, ready: ShopState) => cardState(skin, { owned: ready.owned, equipped: ready.equipped, balance });
  const shown = showing ? cards.find((skin) => skin.id === showing) : undefined;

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
      ) : null}
      {cards.length > 0 && (
        <div className="wcs-grid">
          {cards.map((skin) => (
            <SkinCard
              key={skin.id}
              skin={skin}
              def={getSkin(skin.id, registry)}
              state={shop && shop !== 'error' ? stateOf(skin, shop) : 'preview'}
              busy={busy}
              onBuy={() => setConfirm(skin)}
              onEquip={() => void equip(skin)}
              onTry={() => setShowing(skin.id)}
            />
          ))}
        </div>
      )}
      {shop && shop !== 'error' && !cards.some((skin) => skin.id !== 'default') && <p className="wc-hint">{t('shop.empty')}</p>}

      {shown && (
        <SkinShowcase
          key={shown.id}
          skin={getSkin(shown.id, registry)}
          name={skinName(shown.id)}
          rarity={shown.rarity}
          description={SKIN_DESCRIPTIONS[shown.id] ? t(SKIN_DESCRIPTIONS[shown.id]) : undefined}
          onClose={() => setShowing(null)}
          actions={
            <SkinAction
              skin={shown}
              state={shop && shop !== 'error' ? stateOf(shown, shop) : 'preview'}
              busy={busy}
              onBuy={() => { setShowing(null); setConfirm(shown); }}
              onEquip={() => void equip(shown)}
            />
          }
        />
      )}

      <Panel title={t('ledger.title')} className="wcs-history">
        {ledger === null ? <p className="wc-hint">{t('loading')}</p> : <Ledger rows={ledger} />}
      </Panel>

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
