import type { CardRulesVersion } from 'shared';
import { useCopy } from '../i18n/extended/useCopy';
import { useEffect, useId, useState } from 'react';
import { Link, useInRouterContext } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { resetWeirdTours } from './tourState';
import { Icon } from '../ui/components';
import GameIcon from '../ui/GameIcon';
import { pieceSrc } from '../ui/game-data';
import { useGuideContent } from './useGuideContent';
import { SquareDemo } from './GuidePage';
import './guide.css';

export type QuickHelpTab = 'ability' | 'cards' | 'weather' | 'markers' | 'moves';

const TABS: readonly { id: QuickHelpTab; label: string }[] = [
  { id: 'ability', label: '11 Ability' },
  { id: 'cards', label: '11 Thẻ bài' },
  { id: 'weather', label: 'Thời tiết' },
  { id: 'markers', label: 'Ký hiệu' },
  { id: 'moves', label: 'Đánh giá nước' },
];

export function QuickHelpModal({
  open,
  onClose,
  initialTab = 'ability',
  showWeirdTourReplay = false,
  cardRules,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: QuickHelpTab;
  showWeirdTourReplay?: boolean;
  cardRules?: CardRulesVersion;
}) {
  const tr = useCopy();
  const { ABILITY_GUIDES, BOARD_MARKERS, CARD_ENERGY, CARD_GUIDES, MOVE_KIND_GUIDES, PIECE_TAG_GUIDES, WEATHER_GUIDES } = useGuideContent(cardRules);
  const { t } = useLocale();
  const inRouter = useInRouterContext();
  const [tab, setTab] = useState<QuickHelpTab>(initialTab);
  const titleId = useId();

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="wcg-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wcg-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="wcg-modal-head">
          <h2 id={titleId}>{t('quickGuide')}</h2>
          <button type="button" className="wc-btn" onClick={onClose} aria-label={t('closeGuide')}>
            ✕
          </button>
        </header>

        <div className="wcg-modal-tabs" role="tablist" aria-label={t('quickGuide')}>
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className="wcg-modal-tab"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="wcg-modal-body" role="tabpanel">
          {tab === 'ability' && (
            <>
              <p className="wcg-muted">
                {tr("Mỗi ability dùng") + ' '}<strong>{tr("1 lần/trận")}</strong>{tr(". Chuột trái = đi thường ·") + ' '}<strong>{tr("chuột phải (giữ lâu)")}</strong> {tr("vào ô đích = đi bằng ability.")}</p>
              <div className="wcg-compact-grid">
                {ABILITY_GUIDES.map((ab) => (
                  <div key={ab.code} className="wcg-compact-item">
                    <img className="px" src={ab.icon} alt="" width={32} height={32} />
                    <div>
                      <strong>{ab.name}</strong>
                      <p>{ab.short}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'cards' && (
            <>
              <p className="wcg-muted">
                {tr("Bộ 20 lá · tối đa 1 lá/lượt · ăn quân tích điểm (")}<strong>{tr("3đ = 1 lá")}</strong>):
              </p>
              <div className="wcg-energy-row">
                {CARD_ENERGY.filter((e) => e.points !== '0').map((e) => (
                  <span key={e.piece} className="wcg-energy-chip">
                    <img className="px" src={pieceSrc(e.piece)} alt="" />
                    <span>{e.name}</span>
                    <b>{e.points}</b>
                  </span>
                ))}
              </div>
              <div className="wcg-grid-2">
                {CARD_GUIDES.map((c) => (
                  <div key={c.code} className="wcg-card">
                    <div className="wcg-spell-head">
                      <span className="wcg-spell-glyph" aria-hidden="true">{c.glyph}</span>
                      <div>
                        <h3>{c.name}</h3>
                        <span className={`wcg-pill ${c.costsMove ? 'cost' : 'free'}`}>
                          {c.costsMove ? tr("Tính nước") : tr("Không tính nước")}
                        </span>
                      </div>
                    </div>
                    <p>{c.short}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'weather' && (
            <>
              <p className="wcg-muted">
                {tr("Báo trước") + ' '}<strong>{tr("8–10 nước")}</strong> {tr("bằng dấu") + ' '}<strong>!</strong>{tr(". Vua cháy đủ 5 🔥 hoặc rơi hố là") + ' '}<strong>{tr("thua ngay")}</strong> {tr("(Shield đỡ được 1 lần).")}</p>
              {WEATHER_GUIDES.map((w) => (
                <div key={w.kind} className="wcg-weather-block">
                  <div className="wcg-weather-title">
                    <img className="px" src={w.icon} alt="" />
                    <h3>{w.name}</h3>
                  </div>
                  <div className="wcg-grid-2">
                    {w.skills.map((sk) => (
                      <div key={sk.code} className="wcg-wskill">
                        <div className="wcg-wskill-head">
                          <img className="px" src={sk.icon} alt="" />
                          <strong>{sk.name}</strong>
                        </div>
                        <p className="wcg-muted">{sk.short}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'markers' && (
            <>
              <p className="wcg-muted">
                {tr("Huy hiệu ability trên quân phe mình:") + ' '}<strong>{tr("mờ")}</strong> {tr("= chưa lộ,") + ' '}<strong>{tr("sáng")}</strong> {tr("= đã lộ,") + ' '}<strong>{tr("gạch chéo đỏ")}</strong> {tr("= đã dùng.")}</p>
              <div className="wcg-tag-grid">
                {PIECE_TAG_GUIDES.map((tg) => (
                  <div key={tg.symbol} className="wcg-tag-row">
                    <span className="wcg-tag-pill" aria-hidden="true">{tg.symbol}</span>
                    <div>
                      <strong>{tg.name}</strong>
                      <p>{tg.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="wcg-marker-grid">
                {BOARD_MARKERS.map((m) => (
                  <div key={m.kind} className="wcg-marker-item">
                    <SquareDemo kind={m.kind} />
                    <div>
                      <strong>{m.title}</strong>
                      <p className="wcg-muted">{m.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'moves' && (
            <>
              <p className="wcg-muted">
                {tr("Phân loại nước đi dựa trên phần xác suất thắng bị mất theo đánh giá của Stockfish (0–100%).")}</p>
              <div className="wcg-move-grid">
                {MOVE_KIND_GUIDES.map((m) => (
                  <div key={m.kind} className="wcg-move-item">
                    <GameIcon name={m.kind} />
                    <div>
                      <div className="wcg-move-head">
                        <strong>{m.name}</strong>
                        <span>{m.rule}</span>
                      </div>
                      <p>{m.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <footer className="wcg-modal-foot">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {inRouter ? (
              <Link className="wc-btn primary" to="/guide" onClick={onClose}>
                {t('openFullGuide')}
              </Link>
            ) : (
              <a className="wc-btn primary" href="/guide">
                {t('openFullGuide')}
              </a>
            )}
            {showWeirdTourReplay && (
              <button
                type="button"
                className="wc-btn"
                onClick={() => {
                  onClose();
                  resetWeirdTours();
                }}
              >
                {tr("Xem lại tour Weird")}</button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

export function QuickHelpButton({
  initialTab = 'ability',
  compact = false,
  className = '',
  showWeirdTourReplay = false,
  cardRules,
}: {
  initialTab?: QuickHelpTab;
  compact?: boolean;
  className?: string;
  showWeirdTourReplay?: boolean;
  cardRules?: CardRulesVersion;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`wc-btn${compact ? ' icon' : ' wcg-help-trigger'}${className ? ` ${className}` : ''}`}
        onClick={() => setOpen(true)}
        aria-label={t('quickGuide')}
        title={t('quickGuide')}
      >
        <Icon name="help" />
        {!compact && <span>{t('quickGuide')}</span>}
      </button>
      <QuickHelpModal
        open={open}
        onClose={() => setOpen(false)}
        initialTab={initialTab}
        showWeirdTourReplay={showWeirdTourReplay}
        cardRules={cardRules}
      />
    </>
  );
}
