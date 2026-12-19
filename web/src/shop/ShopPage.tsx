import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { asAvatar, asFrame, isShopAvatar, isShopFrame, saveLook, SHOP_AVATAR_SKIN, SHOP_FRAME_SKIN, shopFrameAvatar, type AvatarId, type FrameId } from '../app/profileLook';
import type { MessageKey } from '../i18n/messages/vi';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog, ProfileAvatar } from '../ui/components';
import { pieceSrcFor, type PieceCode } from '../ui/game-data';
import { getSkin, HORRORFIC, SKIN_PARTS, type SkinDef, type SkinPart, SKINS } from '../ui/skin';
import { useSkin } from '../ui/SkinProvider';
import { chosenTheme } from '../ui/theme';
import SkinShowcase from './SkinShowcase';
import {
  type Bundle, buyBundle, buyItem, type ChestOdds, type ChestRarity, type ChestResult, type Inventory, type ItemKind, loadInventory, loadShopV2,
  openChest, ownedByPart, ownedValues, type ShopV2, type Single, timeLeft,
} from './shopV2';
import { useWallet } from './WalletContext';
import { type LedgerEntry, loadLedger, type ShopError } from './wpoint';
import './shop.css';
import './shop-v2.css';

const SKIN_NAMES: Record<string, MessageKey> = {
  default: 'skin.name.default',
  'sakura-blossom': 'skin.name.sakura-blossom',
  'royal-crimson': 'skin.name.royal-crimson',
  'pet-board': 'skin.name.pet-board',
  [HORRORFIC]: 'skin.name.horrorfic-chess',
  'sun-moon-goddess': 'skin.name.sun-moon-goddess',
  'minimalist': 'skin.name.minimalist',
  picasso: 'skin.name.picasso',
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
  'minimalist': 'skin.desc.minimalist',
  picasso: 'skin.desc.picasso',
};

const ERRORS: Record<ShopError, MessageKey> = {
  notEnough: 'shop.error.notEnough',
  owned: 'shop.error.owned',
  notForSale: 'shopv2.error.notForSale',
  failed: 'shop.error.failed',
};

const PART_NAMES: Record<SkinPart, MessageKey> = {
  background: 'shopv2.part.background',
  board: 'shopv2.part.board',
  pieces: 'shopv2.part.pieces',
  frame: 'shopv2.part.frame',
};
const PART_EFFECTS: Record<SkinPart, MessageKey> = {
  background: 'shopv2.effects.background',
  board: 'shopv2.effects.board',
  pieces: 'shopv2.effects.pieces',
  frame: 'shopv2.effects.frame',
};
const KIND_NAMES: Record<ItemKind, MessageKey> = {
  skin_part: 'shopv2.kind.skin_part',
  avatar: 'shopv2.kind.avatar',
  avatar_frame: 'shopv2.kind.avatar_frame',
  wallpaper: 'shopv2.kind.wallpaper',
  chest: 'shopv2.kind.chest',
};
const CHEST_NAMES: Record<ChestRarity, MessageKey> = {
  common: 'shopv2.chest.common',
  rare: 'shopv2.chest.rare',
  epic: 'shopv2.chest.epic',
};
const isChest = (value: string): value is ChestRarity => Object.hasOwn(CHEST_NAMES, value);
const WALLPAPER_NAMES: Record<string, MessageKey> = {
  'dusk-grid': 'shopv2.wallpaper.dusk-grid',
  'moss-tiles': 'shopv2.wallpaper.moss-tiles',
  'star-field': 'shopv2.wallpaper.star-field',
};

/**
 * Tên hiển thị của một món: 'sakura-blossom:board', 'avatar:pet-king', 'frame:sakura', 'wallpaper:dusk-grid', 'chest:basic',
 * và ref trong lịch sử Wpoint ('item:…', 'bundle:<skin>', 'chest:<request>', hoặc id skin cũ).
 */
export function useItemName() {
  const { t } = useLocale();
  const skinName = useSkinName();
  return useCallback(function nameOf(id: string): string {
    const cut = id.indexOf(':');
    if (cut < 0) return skinName(id);
    const head = id.slice(0, cut);
    const rest = id.slice(cut + 1);
    if (head === 'item') return nameOf(rest);
    if (head === 'bundle') return t('shopv2.bundleName', skinName(rest));
    if (head === 'chest') {
      // 'chest:rare' (món) hoặc 'chest:rare:<request>' (lịch sử); 'chest:<request>' là hòm thử cũ.
      const kind = rest.split(':')[0];
      return isChest(kind) ? t(CHEST_NAMES[kind]) : t('shopv2.kind.chest');
    }
    if (head === 'wallpaper') return WALLPAPER_NAMES[rest] ? t(WALLPAPER_NAMES[rest]) : rest;
    if (head === 'avatar' && Object.hasOwn(SHOP_AVATAR_SKIN, rest)) {
      return t('shopv2.avatarName', skinName(SHOP_AVATAR_SKIN[rest as keyof typeof SHOP_AVATAR_SKIN]));
    }
    if (head === 'frame' && Object.hasOwn(SHOP_FRAME_SKIN, rest)) {
      return t('shopv2.frameName', skinName(SHOP_FRAME_SKIN[rest as keyof typeof SHOP_FRAME_SKIN]));
    }
    if ((SKIN_PARTS as readonly string[]).includes(rest)) return t('shopv2.partName', t(PART_NAMES[rest as SkinPart]), skinName(head));
    return id;
  }, [t, skinName]);
}

/** Góc bàn cờ nhỏ vẽ bằng token và bộ quân của skin, cho skin chưa có ảnh shop và ô chọn trong cài đặt. */
const PREVIEW: (PieceCode | null)[] = ['br', 'bn', null, 'bk', 'bp', null, 'bp', null, null, 'wp', null, null, 'wq', null, 'wn', 'wk'];

/** Ảnh skin: preview.png của AI 3 (180x180, vẽ từ chính bộ hình) hoặc góc bàn vẽ bằng token. mini = luôn vẽ bằng token; empty = bàn không quân. */
export function SkinPreview({ skin, mini = false, empty = false }: { skin: SkinDef; mini?: boolean; empty?: boolean }) {
  if (skin.preview && !mini) {
    return <img className="wcs-preview-art" src={`${import.meta.env.BASE_URL}art/skins/${skin.id}/preview.png`} alt="" width={180} height={180} />;
  }
  const src = pieceSrcFor(skin);
  return (
    <div className={`wcs-preview${mini ? ' mini' : ''}`} data-skin={skin.id} data-theme={skin.baseTheme ?? chosenTheme()} aria-hidden>
      <div className="wcs-preview-board">
        {PREVIEW.map((piece, i) => (
          <span key={i} className={(Math.floor(i / 4) + i) % 2 ? 'dark' : 'light'}>
            {piece && !empty && <img src={src(piece)} alt="" width={40} height={40} />}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Hình một phần skin, vẽ bằng chính token và hình của skin đó. */
function PartArt({ skin, part }: { skin: SkinDef; part: SkinPart }) {
  const theme = skin.baseTheme ?? chosenTheme();
  if (part === 'board' && skin.shopBoard) {
    // Ảnh nhỏ phóng to một vùng 3x3 ô của mặt bàn, vẽ từ chính ô lát hoặc ảnh bàn của skin (giống nhau ở Ngày và Đêm).
    return (
      <span className="wcsv-art wcsv-art-board wcsv-art-board-img" data-skin={skin.id} data-theme={theme} aria-hidden>
        <img src={`${import.meta.env.BASE_URL}art/skins/${skin.id}/shop-board.webp`} alt="" width={192} height={192} loading="lazy" decoding="async" />
      </span>
    );
  }
  if (part === 'board') return <span className="wcsv-art wcsv-art-board" aria-hidden><SkinPreview skin={skin} mini empty /></span>;
  if (part === 'pieces') {
    const src = pieceSrcFor(skin);
    return (
      <span className="wcsv-art wcsv-art-pieces" data-skin={skin.id} data-theme={theme} aria-hidden>
        <img src={src('wk')} alt="" width={40} height={40} />
        <img src={src('bq')} alt="" width={40} height={40} />
      </span>
    );
  }
  if (part === 'frame') return <span className="wcsv-art wcsv-art-frame" data-skin={skin.id} data-theme={theme} aria-hidden><i /></span>;
  if (skin.shopBg) {
    // Ảnh nhỏ của trang khi mặc nền này: cảnh nền và một bảng màu giao diện của skin, theo Ngày/Đêm đang chọn.
    return (
      <span className="wcsv-art wcsv-art-bg wcsv-art-bg-img" data-skin={skin.id} data-theme={theme} aria-hidden>
        <img src={`${import.meta.env.BASE_URL}art/skins/${skin.id}/shop-bg-${theme}.webp`} alt="" width={192} height={192} loading="lazy" decoding="async" />
      </span>
    );
  }
  return <span className="wcsv-art wcsv-art-bg" data-skin={skin.id} data-theme={theme} aria-hidden />;
}

function ItemArt({ item, size = 48 }: { item: Pick<Single, 'kind' | 'skinId' | 'part' | 'value'>; size?: number }) {
  if (item.kind === 'skin_part' && item.skinId && item.part) return <PartArt skin={getSkin(item.skinId)} part={item.part} />;
  if (item.kind === 'avatar' || item.kind === 'avatar_frame') {
    const frame = item.kind === 'avatar_frame' ? asFrame(item.value) : 'none';
    const avatar = item.kind === 'avatar' ? asAvatar(item.value) : shopFrameAvatar(frame);
    return (
      <span className="wcsv-art wcsv-art-avatar" aria-hidden>
        <ProfileAvatar name="?" avatar={avatar} frame={frame} size={size} animatedArtwork />
      </span>
    );
  }
  if (item.kind === 'wallpaper') return <span className="wcsv-art wcsv-art-wallpaper" data-tile={item.value} aria-hidden />;
  return <span className="wcsv-art wcsv-art-chest" data-chest={item.value} aria-hidden />;
}

function hasDedicatedCosmeticArt({ kind, value }: Pick<Single, 'kind' | 'value'>) {
  return (kind === 'avatar' && isShopAvatar(value)) || (kind === 'avatar_frame' && isShopFrame(value));
}

/** Giờ hiện tại, đổi mỗi giây cho đồng hồ đếm ngược. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

function Countdown({ endsAt, now }: { endsAt: string; now: number }) {
  const { t } = useLocale();
  const { d, h, m, s } = timeLeft(endsAt, now);
  const text = d > 0 ? t('shopv2.time.dh', d, h) : h > 0 ? t('shopv2.time.hm', h, m) : t('shopv2.time.ms', m, s);
  return <time className="wcsv-timer" dateTime={endsAt}>{t('shopv2.resetIn', text)}</time>;
}

function Price({ value, was }: { value: number; was?: number }) {
  const { locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  return (
    <span className="wcsv-price">
      {was !== undefined && was > value && <del>{number.format(was)}</del>}
      <span className="wc-wpoint-coin" aria-hidden>W</span>
      <b>{number.format(value)}</b>
    </span>
  );
}

function BuyButton({ price, balance, busy, label, onBuy }: { price: number; balance: number | null; busy: boolean; label: MessageKey; onBuy: () => void }) {
  const { t, locale } = useLocale();
  const text = new Intl.NumberFormat(locale).format(price);
  if (balance !== null && balance < price) return <button type="button" className="wc-btn" disabled>{t('shop.notEnough', text)}</button>;
  return <button type="button" className="wc-btn primary" onClick={onBuy} disabled={busy || balance === null}>{t(label, text)}</button>;
}

/**
 * Thẻ bộ skin lớn. Chỉ ô hình bên trái mặc màu của skin; phần chữ giữ màu của trang để luôn dễ đọc.
 * Không dùng .wcs-tag (định vị tuyệt đối) trong thẻ này: nhãn "Đã có cả bộ" nằm ngay trong hàng mua.
 */
function BundleCard({ bundle, discount, balance, busy, onBuy, onTry }: {
  bundle: Bundle; discount: number; balance: number | null; busy: boolean; onBuy: () => void; onTry: () => void;
}) {
  const { t } = useLocale();
  const { tryOn } = useSkin();
  const name = useSkinName()(bundle.skinId);
  const skin = getSkin(bundle.skinId);
  const desc = SKIN_DESCRIPTIONS[bundle.skinId];
  const owned = bundle.missing === 0;
  return (
    <article className="wcsv-bundle" aria-label={name} data-rarity={bundle.rarity} data-owned={owned || undefined}>
      <div className="wcsv-bundle-stage" data-skin={skin.id} data-theme={skin.baseTheme ?? chosenTheme()}>
        {!owned && <span className="wcsv-sale">{t('shopv2.sale', Math.round(discount * 100))}</span>}
        <SkinPreview skin={skin} />
      </div>
      <div className="wcsv-bundle-copy">
        <div className="wcsv-bundle-head">
          <div className="wcsv-badges">
            <span className="wcs-rarity" data-rarity={bundle.rarity}>{t(`rarity.${bundle.rarity}`)}</span>
            <span className="wcsv-note">{t('shopv2.bundleOnly')}</span>
          </div>
          <h3>{name}</h3>
          {desc && <p className="wcs-desc">{t(desc)}</p>}
        </div>
        <ul className="wcsv-parts" aria-label={t('shopv2.partsLabel')}>
          {bundle.parts.map((part) => (
            <li key={part.id} data-owned={part.owned || undefined}>
              <PartArt skin={skin} part={part.part} />
              <span className="wcsv-part-name">{t(PART_NAMES[part.part])}</span>
              {part.owned && <small className="wcsv-part-state">{t('shop.ownedBadge')}</small>}
            </li>
          ))}
        </ul>
        <div className="wcsv-bundle-foot">
          {bundle.extras && bundle.extras.length > 0 && (
            <div className="wcsv-extras">
              <small>{t('shopv2.extras')}</small>
              <ul aria-label={t('shopv2.extras')}>
                {bundle.extras.map((extra) => (
                  <li key={extra.id} data-owned={extra.owned || undefined}>
                    <ItemArt item={{ kind: extra.kind, skinId: bundle.skinId, part: null, value: extra.value }} size={24} />
                    <span>{t(KIND_NAMES[extra.kind])}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="wcsv-buy-row">
            {owned ? <span className="wcsv-owned-all">{t('shopv2.ownedAll')}</span> : <Price value={bundle.price} was={bundle.fullPrice} />}
            <div className="wcs-actions">
              {!owned && <BuyButton price={bundle.price} balance={balance} busy={busy} label="shopv2.buyBundle" onBuy={onBuy} />}
              <button type="button" className="wc-btn" aria-label={t('shop.tryOnLabel', name)} onClick={onTry}>{t('shop.tryOn')}</button>
              {!owned && <Link className="wc-btn" to="/local" onClick={() => tryOn(skin.id)}>{t('shop.playTrial')}</Link>}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Thẻ món lẻ nằm ngang: hình bên trái, tên và nút mua bên phải, để chữ to và dễ đọc. */
function SingleCard({ item, balance, busy, onBuy }: { item: Single; balance: number | null; busy: boolean; onBuy: () => void }) {
  const { t } = useLocale();
  const name = useItemName()(item.id);
  const chest = item.kind === 'chest';
  return (
    <li>
      <article className="wcsv-item" aria-label={name} data-rarity={item.rarity} data-owned={item.owned || undefined}>
        <div className="wcsv-item-art">
          <ItemArt item={item} />
          {item.placeholder && !hasDedicatedCosmeticArt(item) && <span className="wcsv-placeholder">{t('shopv2.placeholderArt')}</span>}
        </div>
        <div className="wcsv-item-copy">
          <div className="wcsv-item-meta">
            <span className="wcs-rarity" data-rarity={item.rarity}>{t(`rarity.${item.rarity}`)}</span>
            <small>{chest && isChest(item.value) ? t('shopv2.chestHint', t(`rarity.${item.value}`)) : t(KIND_NAMES[item.kind])}</small>
          </div>
          <h3>{name}</h3>
        </div>
        <div className="wcsv-item-buy">
          {item.owned && !chest
            ? <span className="wcsv-owned-all">{t('shop.ownedBadge')}</span>
            : <BuyButton price={item.price} balance={balance} busy={busy} label={chest ? 'shopv2.openChest' : 'shop.buy'} onBuy={onBuy} />}
        </div>
      </article>
    </li>
  );
}

/** Kệ bộ skin: một bộ lớn mỗi lần, vuốt ngang hoặc bấm mũi tên để xem bộ khác. */
function BundleRail({ shop, balance, busy, now, onBuy, onTry }: {
  shop: ShopV2; balance: number | null; busy: boolean; now: number; onBuy: (b: Bundle) => void; onTry: (b: Bundle) => void;
}) {
  const { t } = useLocale();
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = shop.bundles.length;
  const go = (next: number) => {
    const target = Math.max(0, Math.min(count - 1, next));
    setIndex(target);
    const el = rail.current;
    el?.scrollTo?.({ left: target * el.clientWidth, behavior: 'smooth' });
  };
  return (
    <section className="wcsv-bundles" aria-label={t('shopv2.bundles')}>
      <div className="wcsv-sec-head">
        <h2>{t('shopv2.bundles')}</h2>
        <Countdown endsAt={shop.bundlesEndAt} now={now} />
        {count > 1 && (
          <div className="wcsv-rail-nav">
            <button type="button" className="wc-btn" aria-label={t('shopv2.prev')} disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
            <span aria-live="polite">{t('shopv2.slide', index + 1, count)}</span>
            <button type="button" className="wc-btn" aria-label={t('shopv2.next')} disabled={index >= count - 1} onClick={() => go(index + 1)}>›</button>
          </div>
        )}
      </div>
      {count === 0 ? <p className="wc-hint">{t('shopv2.empty')}</p> : (
        <div
          className="wcsv-rail"
          ref={rail}
          onScroll={(event) => {
            const el = event.currentTarget;
            if (el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {shop.bundles.map((bundle) => (
            <BundleCard key={bundle.skinId} bundle={bundle} discount={shop.discount} balance={balance} busy={busy}
              onBuy={() => onBuy(bundle)} onTry={() => onTry(bundle)} />
          ))}
        </div>
      )}
    </section>
  );
}

function Ledger({ rows }: { rows: LedgerEntry[] }) {
  const { t, locale } = useLocale();
  const name = useItemName();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' });
  const number = new Intl.NumberFormat(locale);
  if (rows.length === 0) return <p className="wc-hint">{t('ledger.empty')}</p>;
  return (
    <ul className="wcs-ledger" aria-label={t('ledger.title')}>
      {rows.map((row) => (
        <li key={row.id}>
          <time dateTime={row.createdAt}>{date.format(new Date(row.createdAt))}</time>
          <span className="wcs-ledger-reason">{t(`ledger.reason.${row.reason}`, name(row.ref))}</span>
          <b data-direction={Math.sign(row.delta)}>{row.delta > 0 ? '+' : '−'}{number.format(Math.abs(row.delta))}</b>
          <small>{t('ledger.balanceAfter', number.format(row.balanceAfter))}</small>
        </li>
      ))}
    </ul>
  );
}

function ChestOddsLine({ odds }: { odds: ChestOdds }) {
  const { t, locale } = useLocale();
  const pct = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  return <p className="wc-hint">{t('shopv2.chestOdds', pct.format(odds.frame), pct.format(odds.board), pct.format(odds.pieces), pct.format(odds.set), pct.format(odds.refund))}</p>;
}

function LockerRow({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="wcsv-locker-row">
      <legend><b>{title}</b> <small>{hint}</small></legend>
      <div className="wcsv-locker-list">{children}</div>
    </fieldset>
  );
}

/** Tủ đồ: trang bị từng phần skin, avatar, khung avatar và ảnh nền web đã có. */
function Locker({ inv, registry, onChange }: { inv: Inventory; registry: Record<string, SkinDef>; onChange: (inv: Inventory) => void }) {
  const { t } = useLocale();
  const wallet = useWallet();
  const skinName = useSkinName();
  const itemName = useItemName();
  const [failed, setFailed] = useState(false);
  if (!wallet) return null;
  const byPart = ownedByPart(inv, registry);
  const avatars = ownedValues(inv, 'avatar');
  const frames = ownedValues(inv, 'frame');
  const wallpapers = ownedValues(inv, 'wallpaper');
  const look = (avatar: string, frame: string) => saveLook(wallet.client, avatar as AvatarId, frame as FrameId).then((r) => r.ok);

  async function run(task: Promise<boolean>, next: Inventory) {
    setFailed(false);
    if (await task) onChange(next);
    else setFailed(true);
  }

  return (
    <div className="wcsv-locker">
      <p className="wc-hint">{t('shopv2.locker.hint')}</p>
      {SKIN_PARTS.map((part) => (
        <LockerRow key={part} title={t(PART_NAMES[part])} hint={t(PART_EFFECTS[part])}>
          {byPart[part].map((id) => (
            <label key={id} className="wcsv-locker-opt">
              <input type="radio" name={`part-${part}`} checked={inv.loadout[part] === id}
                onChange={() => void run(wallet.equipPart(part, id), { ...inv, loadout: { ...inv.loadout, [part]: id } })} />
              <PartArt skin={getSkin(id, registry)} part={part} />
              <span>{skinName(id)}</span>
            </label>
          ))}
        </LockerRow>
      ))}
      <LockerRow title={t('shopv2.kind.avatar')} hint={t('shopv2.locker.avatarHint')}>
        {avatars.length === 0 && <p className="wc-hint">{t('shopv2.locker.none')}</p>}
        {avatars.map((id) => (
          <label key={id} className="wcsv-locker-opt">
            <input type="radio" name="avatar" checked={inv.avatar === id}
              onChange={() => void run(look(id, inv.frame), { ...inv, avatar: id })} />
            <ItemArt item={{ kind: 'avatar', skinId: null, part: null, value: id }} />
            <span>{itemName(`avatar:${id}`)}</span>
          </label>
        ))}
      </LockerRow>
      <LockerRow title={t('shopv2.kind.avatar_frame')} hint={t('shopv2.locker.avatarHint')}>
        {frames.length === 0 && <p className="wc-hint">{t('shopv2.locker.none')}</p>}
        {frames.map((id) => (
          <label key={id} className="wcsv-locker-opt">
            <input type="radio" name="frame" checked={inv.frame === id}
              onChange={() => void run(look(inv.avatar, id), { ...inv, frame: id })} />
            <ItemArt item={{ kind: 'avatar_frame', skinId: null, part: null, value: id }} />
            <span>{itemName(`frame:${id}`)}</span>
          </label>
        ))}
      </LockerRow>
      {wallpapers.length > 0 && <LockerRow title={t('shopv2.kind.wallpaper')} hint={t('shopv2.locker.wallpaperHint')}>
        <label className="wcsv-locker-opt">
          <input type="radio" name="wallpaper" checked={inv.wallpaper === 'none'}
            onChange={() => void run(wallet.setWallpaper('none'), { ...inv, wallpaper: 'none' })} />
          <span className="wcsv-art wcsv-art-bg" aria-hidden />
          <span>{t('shopv2.locker.wallpaperNone')}</span>
        </label>
        {wallpapers.map((id) => (
          <label key={id} className="wcsv-locker-opt">
            <input type="radio" name="wallpaper" checked={inv.wallpaper === id}
              onChange={() => void run(wallet.setWallpaper(id), { ...inv, wallpaper: id })} />
            <ItemArt item={{ kind: 'wallpaper', skinId: null, part: null, value: id }} />
            <span>{itemName(`wallpaper:${id}`)}</span>
          </label>
        ))}
      </LockerRow>}
      {failed && <p className="wc-error" role="alert">{t('shop.error.failed')}</p>}
    </div>
  );
}

type Confirm = { kind: 'bundle'; bundle: Bundle } | { kind: 'item'; item: Single };

export default function ShopPage({ registry = SKINS }: { registry?: Record<string, SkinDef> }) {
  const { t, locale } = useLocale();
  const wallet = useWallet();
  const skinName = useSkinName();
  const itemName = useItemName();
  const [shop, setShop] = useState<ShopV2 | 'error' | null>(null);
  const [inv, setInv] = useState<Inventory | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[] | null>(null);
  const [showLedger, setShowLedger] = useState(false);
  const [tab, setTab] = useState<'store' | 'locker'>('store');
  const [attempt, setAttempt] = useState(0);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'status' | 'alert'; text: string } | null>(null);
  // Bộ đang chiếu đoạn giới thiệu (nút Xem thử); trang giữ nguyên skin của bạn.
  const [showing, setShowing] = useState<Bundle | null>(null);
  const [reloadedFor, setReloadedFor] = useState(0);
  const now = useNow();
  const client = wallet?.client;
  const userId = wallet?.userId;

  useEffect(() => {
    if (!client || !userId) return;
    let current = true;
    loadShopV2(client).then((value) => current && setShop(value), () => current && setShop('error'));
    loadInventory(client, userId, registry).then((value) => current && setInv(value), () => {});
    return () => void (current = false);
  }, [client, userId, registry, attempt]);

  useEffect(() => {
    if (!client || !showLedger) return;
    let current = true;
    loadLedger(client).then((value) => current && setLedger(value), () => current && setLedger([]));
    return () => void (current = false);
  }, [client, showLedger]);

  // Hết giờ thì tải kệ mới từ máy chủ (một lần cho mỗi mốc).
  const ready = shop && shop !== 'error' ? shop : null;
  const nextReset = ready ? Math.min(Date.parse(ready.singlesEndAt), Date.parse(ready.bundlesEndAt)) : Infinity;
  useEffect(() => {
    if (now >= nextReset && reloadedFor !== nextReset) {
      setReloadedFor(nextReset);
      setAttempt((n) => n + 1);
    }
  }, [now, nextReset, reloadedFor]);

  if (!wallet) return null;
  const balance = wallet.balance;
  const number = new Intl.NumberFormat(locale);

  function chestMessage(result: ChestResult) {
    const prize = result.prize === 'set' ? t('shopv2.prize.set', skinName(result.skinId)) : itemName(`${result.skinId}:${result.prize}`);
    return result.items.length === 0 ? t('shopv2.wonDuplicate', prize, number.format(result.refund)) : t('shopv2.won', prize);
  }

  async function buy(choice: Confirm) {
    if (!client) return;
    setConfirm(null);
    setBusy(true);
    setMessage(null);
    if (choice.kind === 'item' && choice.item.kind === 'chest') {
      const opened = await openChest(client, choice.item.id);
      setBusy(false);
      setAttempt((n) => n + 1);
      if ('error' in opened) {
        setMessage({ kind: 'alert', text: t(ERRORS[opened.error]) });
        return;
      }
      wallet?.setBalance(opened.result.balance);
      setMessage({ kind: 'status', text: chestMessage(opened.result) });
      return;
    }
    const result = choice.kind === 'bundle' ? await buyBundle(client, choice.bundle.skinId) : await buyItem(client, choice.item.id);
    setBusy(false);
    setAttempt((n) => n + 1);
    if ('error' in result) {
      setMessage({ kind: 'alert', text: t(ERRORS[result.error]) });
      return;
    }
    wallet?.setBalance(result.balance);
    const name = choice.kind === 'bundle' ? t('shopv2.bundleName', skinName(choice.bundle.skinId)) : itemName(choice.item.id);
    setMessage({ kind: 'status', text: t('shop.bought', name) });
  }

  const cost = confirm ? (confirm.kind === 'bundle' ? confirm.bundle.price : confirm.item.price) : 0;
  const confirmName = confirm ? (confirm.kind === 'bundle' ? t('shopv2.bundleName', skinName(confirm.bundle.skinId)) : itemName(confirm.item.id)) : '';
  const confirmChest = confirm?.kind === 'item' && confirm.item.kind === 'chest';

  return (
    <div className="wcsv">
      <header className="wc-panel wcsv-head">
        <h1>{t('shop.title')}</h1>
        <div className="wcsv-tabs" role="tablist" aria-label={t('shop.title')}>
          {(['store', 'locker'] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key}
              className={`wcs-pill${tab === key ? ' is-active' : ''}`} onClick={() => setTab(key)}>
              {t(`shopv2.tab.${key}`)}
            </button>
          ))}
        </div>
        <button type="button" className="wc-btn" onClick={() => { setLedger(null); setShowLedger(true); }}>{t('ledger.title')}</button>
        {balance !== null && (
          <p className="wcsv-balance" aria-label={t('shop.balance')}>
            <span className="wc-wpoint-coin" aria-hidden>W</span>
            <b>{number.format(balance)}</b>
          </p>
        )}
      </header>

      {message && <p className={`wcsv-msg ${message.kind === 'alert' ? 'wc-error' : 'wc-hint'}`} role={message.kind}>{message.text}</p>}

      {shop === null ? (
        <p className="wc-hint" role="status">{t('loading')}</p>
      ) : shop === 'error' ? (
        <p className="wc-error" role="alert">
          {t('shop.loadFailed')} <button type="button" className="wc-btn" onClick={() => setAttempt((n) => n + 1)}>{t('tryAgain')}</button>
        </p>
      ) : tab === 'locker' ? (
        inv ? <Locker inv={inv} registry={registry} onChange={setInv} /> : <p className="wc-hint" role="status">{t('loading')}</p>
      ) : (
        <div className="wcsv-store">
          <BundleRail shop={shop} balance={balance} busy={busy} now={now}
            onBuy={(bundle) => setConfirm({ kind: 'bundle', bundle })} onTry={(bundle) => setShowing(bundle)} />
          <section className="wcsv-singles" aria-label={t('shopv2.singles')}>
            <div className="wcsv-sec-head">
              <h2>{t('shopv2.singles')}</h2>
              <Countdown endsAt={shop.singlesEndAt} now={now} />
            </div>
            {shop.singles.length === 0 ? <p className="wc-hint">{t('shopv2.empty')}</p> : (
              <ul className="wcsv-grid">
                {shop.singles.map((item) => (
                  <SingleCard key={item.id} item={item} balance={balance} busy={busy} onBuy={() => setConfirm({ kind: 'item', item })} />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {showing && (
        <SkinShowcase
          key={showing.skinId}
          skin={getSkin(showing.skinId, registry)}
          name={skinName(showing.skinId)}
          rarity={showing.rarity}
          description={SKIN_DESCRIPTIONS[showing.skinId] ? t(SKIN_DESCRIPTIONS[showing.skinId]) : undefined}
          onClose={() => setShowing(null)}
          actions={showing.missing > 0 ? (
            <BuyButton price={showing.price} balance={balance} busy={busy} label="shopv2.buyBundle"
              onBuy={() => { const bundle = showing; setShowing(null); setConfirm({ kind: 'bundle', bundle }); }} />
          ) : null}
        />
      )}

      <PixelDialog open={showLedger} title={t('ledger.title')} onClose={() => setShowLedger(false)} className="wcsv-ledger-dialog"
        actions={<button type="button" className="wc-btn" data-autofocus onClick={() => setShowLedger(false)}>{t('shopv2.close')}</button>}>
        {ledger === null ? <p className="wc-hint">{t('loading')}</p> : <Ledger rows={ledger} />}
      </PixelDialog>

      <PixelDialog
        open={confirm !== null}
        title={t(confirmChest ? 'shopv2.chestTitle' : 'shop.confirmTitle', confirmName)}
        onClose={() => setConfirm(null)}
        actions={
          <>
            <button type="button" className="wc-btn" data-autofocus onClick={() => setConfirm(null)}>{t('shop.later')}</button>
            <button type="button" className="wc-btn primary" onClick={() => confirm && void buy(confirm)}>{t(confirmChest ? 'shopv2.confirmOpen' : 'shop.confirmBuy')}</button>
          </>
        }
      >
        {confirm && balance !== null && (
          <>
            <p>{t('shop.confirmBody', number.format(cost), number.format(balance - cost))}</p>
            {confirm.kind === 'bundle' && confirm.bundle.missing < confirm.bundle.parts.length && (
              <p className="wc-hint">{t('shopv2.partialHint', confirm.bundle.parts.length - confirm.bundle.missing)}</p>
            )}
            {confirmChest && ready?.chestOdds && <ChestOddsLine odds={ready.chestOdds} />}
          </>
        )}
      </PixelDialog>
    </div>
  );
}
