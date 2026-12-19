import { useCopy } from '../i18n/extended/useCopy';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Panel } from '../ui/components';
import GameIcon from '../ui/GameIcon';
import { pieceSrc } from '../ui/game-data';
import type { SquareMarkerGuide } from './content';
import { useGuideContent } from './useGuideContent';
import '../ui/board.css';
import '../ui/ability-badges.css';
import './guide.css';
import { GuideDetailProvider, DetailTrigger, abilityEntry, cardEntry, weatherEntry, infoEntry, LavaFramePreview } from './GuideDetail';

export type GuideMode = 'simple' | 'full';

export function SquareDemo({ kind }: { kind: SquareMarkerGuide['kind'] }) {
  switch (kind) {
    case 'sel':
      return (
        <span className="wcg-demo-sq sel" aria-hidden="true">
          <img className="px" src={pieceSrc('wn')} alt="" />
        </span>
      );
    case 'tgt':
      return <span className="wcg-demo-sq tgt" aria-hidden="true" />;
    case 'cap':
      return (
        <span className="wcg-demo-sq dark cap" aria-hidden="true">
          <img className="px" src={pieceSrc('bp')} alt="" />
        </span>
      );
    case 'last':
      return (
        <span className="wcg-demo-sq last" aria-hidden="true">
          <img className="px" src={pieceSrc('wp')} alt="" />
        </span>
      );
    case 'check':
      return (
        <span className="wcg-demo-sq check" aria-hidden="true">
          <img className="px" src={pieceSrc('wk')} alt="" />
        </span>
      );
    case 'fog':
      return (
        <span className="wcg-demo-sq dark" aria-hidden="true">
          <img className="px" src={pieceSrc('wr')} alt="" />
          <span className="wcg-demo-fog" />
        </span>
      );
  }
}

function SimpleGuide({ onOpenFull }: { onOpenFull: () => void }) {
  const tr = useCopy();
  const { ABILITY_GUIDES, CARD_GUIDES, SIMPLE_CONTROLS, SIMPLE_STEPS, SIMPLE_SYMBOLS, WEATHER_GUIDES } = useGuideContent();
  const freeCards = CARD_GUIDES.filter((c) => !c.costsMove);
  const moveCards = CARD_GUIDES.filter((c) => c.costsMove);

  return (
    <div className="wcg-simple" role="tabpanel" aria-label={tr("Hướng dẫn đơn giản")}>
      {/* 3 bước vào trận */}
      <Panel className="wcg-section" aria-labelledby="simple-3steps">
        <div className="wcg-section-head">
          <h2 id="simple-3steps">{tr("Chơi Weird trong 3 bước")}</h2>
          <span className="wcg-pill live">{tr("Đọc nhanh 30 giây")}</span>
        </div>
        <div className="wcg-grid-3">
          {SIMPLE_STEPS.map((st) => (
            <div key={st.num} className="wcg-step-card">
              <div className="wcg-step-top">
                <span className="wcg-step-num">{st.num}</span>
                <img className="px" src={st.icon} alt="" width={36} height={36} />
              </div>
              <h3>{st.title}</h3>
              <p>{st.line}</p>
            </div>
          ))}
        </div>

        <div className="wcg-controls-grid">
          {SIMPLE_CONTROLS.map((c) => (
            <div key={c.label} className="wcg-control-row">
              <strong>{c.label}</strong>
              <span>{c.text}</span>
            </div>
          ))}
        </div>
      </Panel>

      {/* 11 Ability tóm tắt 1 dòng */}
      <Panel className="wcg-section" aria-labelledby="simple-abilities">
        <div className="wcg-section-head">
          <h2 id="simple-abilities">{tr("11 Kỹ năng (Ability) — mỗi cái dùng 1 lần")}</h2>
          <span className="wcg-tag">{tr("Đều ẩn với đối thủ tới khi dùng")}</span>
        </div>
        <div className="wcg-compact-grid">
          {ABILITY_GUIDES.map((ab) => (
            <div key={ab.code} className="wcg-compact-item wcgd-select">
              <DetailTrigger entry={abilityEntry(ab)} />
              <img className="px" src={ab.icon} alt="" width={32} height={32} />
              <div>
                <strong>{ab.name}</strong>
                <p>{ab.short}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* 11 Thẻ bài tóm tắt 2 nhóm */}
      <Panel className="wcg-section" aria-labelledby="simple-cards">
        <div className="wcg-section-head">
          <h2 id="simple-cards">{tr("11 Thẻ bài phép — ăn quân rút bài (3đ = 1 lá)")}</h2>
          <span className="wcg-tag">{tr("Tối đa 1 lá/lượt · 10 lá/trận")}</span>
        </div>
        <div className="wcg-grid-2">
          <div className="wcg-card">
            <h3 className="wcg-subhead" style={{ marginTop: 0 }}>
              <span className="wcg-pill free">{tr("Không tính nước")}</span> {tr("Đánh xong vẫn đi cờ")}</h3>
            <ul className="wcg-simple-list">
              {freeCards.map((c) => (
                <li key={c.code} className="wcgd-select">
              <DetailTrigger entry={cardEntry(c,c.costsMove?tr("Tính nước"):tr("Không tính nước"))} />
                  <span className="wcg-inline-glyph" aria-hidden="true">{c.glyph}</span>
                  <b>{c.name}:</b> {c.short}
                </li>
              ))}
            </ul>
          </div>
          <div className="wcg-card">
            <h3 className="wcg-subhead" style={{ marginTop: 0 }}>
              <span className="wcg-pill cost">{tr("Tính nước")}</span> {tr("Đánh thay cho nước đi")}</h3>
            <ul className="wcg-simple-list">
              {moveCards.map((c) => (
                <li key={c.code} className="wcgd-select">
              <DetailTrigger entry={cardEntry(c,c.costsMove?tr("Tính nước"):tr("Không tính nước"))} />
                  <span className="wcg-inline-glyph" aria-hidden="true">{c.glyph}</span>
                  <b>{c.name}:</b> {c.short}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Panel>

      {/* 3 Thời tiết tóm tắt */}
      <Panel className="wcg-section" aria-labelledby="simple-weather">
        <div className="wcg-section-head">
          <h2 id="simple-weather">{tr("3 Thời tiết — báo trước bằng dấu !")}</h2>
          <span className="wcg-tag">{tr("Vua cháy 5🔥 hoặc rơi hố = thua ngay")}</span>
        </div>
        <div className="wcg-grid-3">
          {WEATHER_GUIDES.map((w) => (
            <div key={w.kind} className="wcg-card">
              <div className="wcg-weather-title">
                <img className="px" src={w.icon} alt="" />
                <h3>{w.name}</h3>
              </div>
              {w.kind==='lava'&&<LavaFramePreview icon={w.icon}/>}
              <ul className="wcg-simple-list">
                {w.skills.map((sk) => (
                  <li key={sk.code} className="wcgd-select">
              <DetailTrigger entry={weatherEntry(w,sk,tr("Thời lượng:"),tr("Số ô:"))} />
                    <img className="px wcg-inline-icon" src={sk.icon} alt="" width={20} height={20} />
                    <b>{sk.name}:</b> {sk.short}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>

      {/* 6 Ký hiệu cần nhớ nhất */}
      <Panel className="wcg-section" aria-labelledby="simple-symbols">
        <div className="wcg-section-head">
          <h2 id="simple-symbols">{tr("6 Ký hiệu cần nhớ trên bàn cờ")}</h2>
        </div>
        <div className="wcg-grid-3">
          {SIMPLE_SYMBOLS.map((s) => (
            <div key={s.symbol} className="wcg-tag-row wcgd-select">
              <DetailTrigger entry={infoEntry(s.symbol,s.symbol,s.meaning,s.symbol)} />
              <span className="wcg-tag-pill" aria-hidden="true">{s.symbol}</span>
              <p style={{ margin: 0 }}>{s.meaning}</p>
            </div>
          ))}
        </div>
        <div className="wcg-switch-banner">
          <p>{tr("Muốn xem luật chi tiết từng ability, bảng năng lượng, 10 mức đánh giá Stockfish và tất cả các chế độ khác trên web?")}</p>
          <button type="button" className="wc-btn primary" onClick={onOpenFull}>
            {tr("Chuyển sang bản Đầy đủ")}</button>
        </div>
      </Panel>
    </div>
  );
}

function FullGuide({ onOpenSimple }: { onOpenSimple: () => void }) {
  const tr = useCopy();
  const { ABILITY_GROUPS, ABILITY_GUIDES, BADGE_STATE_GUIDES, BOARD_MARKERS, CARD_ENERGY, CARD_GUIDES, CARD_RULES, CORE_PRINCIPLES, LOADOUT_RULES, MOVE_KIND_GUIDES, PIECE_TAG_GUIDES, TOC_ITEMS, UPCOMING_FEATURES, WEATHER_CYCLE_RULES, WEATHER_GUIDES, WEB_FEATURES } = useGuideContent();
  return (
    <div className="wcg-full" role="tabpanel" aria-label={tr("Hướng dẫn đầy đủ")}>
      <nav className="wcg-toc" aria-label={tr("Mục lục hướng dẫn")}>
        <span className="wcg-toc-title">{tr("Mục lục:")}</span>
        {TOC_ITEMS.map((item) => (
          <a key={item.id} href={`#${item.id}`} data-badge={item.badge}>
            <span className="wcg-toc-dot" aria-hidden="true" />
            {item.label}
          </a>
        ))}
      </nav>

      {/* 1. Luật Weird & Ẩn thông tin */}
      <Panel id="bat-dau" className="wcg-section" aria-labelledby="sec-bat-dau">
        <div className="wcg-section-head">
          <h2 id="sec-bat-dau">{tr("1. Luật Weird &amp; Cơ chế ẩn thông tin")}</h2>
          <span className="wcg-pill live">{tr("Đang hoạt động")}</span>
        </div>
        <div className="wcg-grid-2">
          {CORE_PRINCIPLES.map((item) => (
            <div key={item.title} className="wcg-card wcgd-select">
              <DetailTrigger entry={infoEntry(item.title,item.title,item.text)} />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
        <h3 className="wcg-subhead">{tr("Luật lắp bộ kỹ năng trước ván")}</h3>
        <ul className="wcg-list">
          {LOADOUT_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </Panel>

      {/* 2. 11 Ability */}
      <Panel id="ability" className="wcg-section" aria-labelledby="sec-ability">
        <div className="wcg-section-head">
          <h2 id="sec-ability">{tr("2. Mười một Kỹ năng quân cờ (Ability)")}</h2>
          <span className="wcg-pill live">{tr("Đang hoạt động")}</span>
        </div>
        <p className="wcg-muted">
          {tr("Mỗi ability chỉ lắp cho 1 quân và kích hoạt tối đa") + ' '}<strong>{tr("1 lần/trận")}</strong>{tr(". Khi vào ván, bạn luôn thấy đủ ability phe mình, còn đối thủ chỉ thấy sau khi ability kích hoạt.")}</p>

        {ABILITY_GROUPS.map((grp) => (
          <div key={grp.category} style={{ display: 'grid', gap: 10 }}>
            <h3 className="wcg-subhead">
              {grp.title}
              <span className="wcg-tag">{grp.kingAllowed ? tr("Vua lắp được") : tr("Vua không lắp được")}</span>
            </h3>
            <div className="wcg-grid-2">
              {ABILITY_GUIDES.filter((a) => a.category === grp.category).map((ab) => (
                <section key={ab.code} className="wcg-card wcgd-select">
              <DetailTrigger entry={abilityEntry(ab)} />
                  <div className="wcg-ability-head">
                    <img className="px" src={ab.icon} alt="" width={48} height={48} />
                    <div>
                      <h3>{ab.name}</h3>
                      <div className="wcg-ability-meta">
                        <span className="wcg-tag">{ab.groupLabel}</span>
                        <span className="wcg-tag">{tr("Ký hiệu:") + ' '}{ab.mark}</span>
                      </div>
                    </div>
                  </div>
                  <p>{ab.summary}</p>
                  <p className="wcg-detail">{ab.details}</p>
                </section>
              ))}
            </div>
          </div>
        ))}
      </Panel>

      {/* 3. 11 Thẻ bài & Năng lượng */}
      <Panel id="the-bai" className="wcg-section" aria-labelledby="sec-the-bai">
        <div className="wcg-section-head">
          <h2 id="sec-the-bai">{tr("3. Mười một Thẻ bài phép &amp; Thanh năng lượng")}</h2>
          <span className="wcg-pill live">{tr("Đang hoạt động")}</span>
        </div>
        <ul className="wcg-list">
          {CARD_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>

        <div>
          <p className="wcg-muted" style={{ marginBottom: 8 }}>
            <strong>{tr("Năng lượng nhận khi ăn quân")}</strong> {tr("(cứ") + ' '}<strong>{tr("3 điểm")}</strong> {tr("tự rút 1 lá, điểm thừa giữ lại):")}</p>
          <div className="wcg-energy-row">
            {CARD_ENERGY.map((e) => (
              <span key={e.piece} className="wcg-energy-chip">
                <img className="px" src={pieceSrc(e.piece)} alt="" />
                <span>{e.name}</span>
                <b>{e.points}</b>
              </span>
            ))}
          </div>
        </div>

        <div className="wcg-grid-3">
          {CARD_GUIDES.map((card) => (
            <section key={card.code} className="wcg-card wcgd-select">
              <DetailTrigger entry={cardEntry(card,card.costsMove?tr("Tính nước"):tr("Không tính nước"))} />
              <div className="wcg-spell-head">
                {card.art ? (
                  <img className="px wcg-spell-art" src={card.art} alt="" />
                ) : (
                  <span className="wcg-spell-glyph" aria-hidden="true">{card.glyph}</span>
                )}
                <div>
                  <h3>{card.name}</h3>
                  <div className="wcg-spell-badges">
                    <span className={`wcg-pill ${card.costsMove ? 'cost' : 'free'}`}>
                      {card.costsMove ? tr("Tính nước") : tr("Không tính nước")}
                    </span>
                    <span className="wcg-tag">{card.group}</span>
                  </div>
                </div>
              </div>
              <p>{card.text}</p>
              {card.note && <p className="wcg-detail">{card.note}</p>}
            </section>
          ))}
        </div>
      </Panel>

      {/* 4. Thời tiết & 6 Kỹ năng thời tiết */}
      <Panel id="thoi-tiet" className="wcg-section" aria-labelledby="sec-thoi-tiet">
        <div className="wcg-section-head">
          <h2 id="sec-thoi-tiet">{tr("4. Thời tiết bàn cờ (3 loại × 2 kỹ năng)")}</h2>
          <span className="wcg-pill live">{tr("Đang hoạt động")}</span>
        </div>
        <ul className="wcg-list">
          {WEATHER_CYCLE_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>

        {WEATHER_GUIDES.map((w) => (
          <section key={w.kind} className="wcg-weather-block">
            <div className="wcg-weather-title">
              <img className="px" src={w.icon} alt="" />
              <div>
                <h3>{w.name}</h3>
                <p className="wcg-muted">{w.summary}</p>
              </div>
            </div>
            {w.kind==='lava'&&<LavaFramePreview icon={w.icon}/>}
            <div className="wcg-grid-2">
              {w.skills.map((sk) => (
                <div key={sk.code} className="wcg-wskill wcgd-select">
              <DetailTrigger entry={weatherEntry(w,sk,tr("Thời lượng:"),tr("Số ô:"))} />
                  <div className="wcg-wskill-head">
                    <img className="px" src={sk.icon} alt="" />
                    <strong>{sk.name}</strong>
                  </div>
                  <div className="wcg-wskill-meta">
                    <span className="wcg-tag">{tr("Thời lượng:") + ' '}{sk.duration}</span>
                    <span className="wcg-tag">{tr("Số ô:") + ' '}{sk.squares}</span>
                  </div>
                  <p className="wcg-muted">{sk.effect}</p>
                </div>
              ))}
            </div>
          </section>
        ))}

        <p className="wcg-soon-banner">
          <strong>{tr("Mẹo sống còn:")}</strong> {tr("Ability") + ' '}<strong>{tr("Shield")}</strong> {tr("chưa dùng có thể đỡ 1 lần chết do bị thiêu hoặc rơi hố (tiêu Shield, đứng yên 1 lượt, xóa cháy bỏng / lấp hố). Nếu tất cả quân đều bị choáng hoặc đóng băng, hãy dùng nút") + ' '}<strong>{tr("Bỏ lượt (bị khống chế)")}</strong>.
        </p>
      </Panel>

      {/* 5. Ký hiệu trên giao diện & 10 mức đánh giá nước đi */}
      <Panel id="ky-hieu" className="wcg-section" aria-labelledby="sec-ky-hieu">
        <div className="wcg-section-head">
          <h2 id="sec-ky-hieu">{tr("5. Ký hiệu giao diện, Trạng thái &amp; Đánh giá nước đi")}</h2>
          <span className="wcg-pill live">{tr("Toàn bộ web")}</span>
        </div>

        <h3 className="wcg-subhead">{tr("3 trạng thái huy hiệu Ability trên quân cờ")}</h3>
        <div className="wcg-grid-3">
          {BADGE_STATE_GUIDES.map((b) => (
            <div key={b.state} className="wcg-card">
              <div className="wcg-badge-demo">
                <span
                  className={`wc-badge wc-ab-shield${b.state !== 'revealed' ? ` is-${b.state}` : ''}`}
                  aria-hidden="true"
                >
                  {tr("S")}</span>
                <strong>{b.title}</strong>
              </div>
              <p>{b.desc}</p>
            </div>
          ))}
        </div>

        <h3 className="wcg-subhead">{tr("Nhãn trạng thái góc trên phải ô / quân cờ")}</h3>
        <div className="wcg-tag-grid">
          {PIECE_TAG_GUIDES.map((tg) => (
            <div key={tg.symbol} className="wcg-tag-row wcgd-select">
              <DetailTrigger entry={infoEntry(tg.symbol,tg.name,tg.desc,tg.symbol)} />
              <span className="wcg-tag-pill" aria-hidden="true">{tg.symbol}</span>
              <div>
                <strong>{tg.name}</strong>
                <p>{tg.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <h3 className="wcg-subhead">{tr("Màu ô &amp; Dấu hiệu trên bàn cờ")}</h3>
        <div className="wcg-marker-grid">
          {BOARD_MARKERS.map((m) => (
            <div key={m.kind} className="wcg-marker-item wcgd-select">
              <DetailTrigger entry={infoEntry(m.kind,m.title,m.desc)} />
              <SquareDemo kind={m.kind} />
              <div>
                <strong>{m.title}</strong>
                <p className="wcg-muted">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <h3 className="wcg-subhead">{tr("10 mức phân loại nước đi (Phân tích, Xem lại ván &amp; HLV)")}</h3>
        <p className="wcg-muted">
          {tr("Hệ thống đánh giá bằng Stockfish quy đổi điểm thế cờ sang xác suất thắng (0–100%). Độ chính xác ván đấu (0–100%) được tính từ phần xác suất thắng bị mất ở mỗi nước đi. Thanh đánh giá cạnh bàn cờ hiển thị lợi thế theo Trắng (")}<code>+</code> {tr("lợi Trắng,") + ' '}<code>-</code> {tr("lợi Đen,") + ' '}<code>{tr("M3")}</code> {tr("chiếu hết sau 3 nước).")}</p>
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
      </Panel>

      {/* 6. Các chế độ & Tính năng khác trên web */}
      <Panel id="tinh-nang" className="wcg-section" aria-labelledby="sec-tinh-nang">
        <div className="wcg-section-head">
          <h2 id="sec-tinh-nang">{tr("6. Các chế độ chơi &amp; Tính năng khác trên web")}</h2>
          <span className="wcg-pill live">{tr("Đang hoạt động")}</span>
        </div>
        <p className="wcg-muted">
          {tr("Ngoài chế độ Weird, WeirdChess tích hợp đầy đủ hệ sinh thái luyện tập và thi đấu Cờ Cổ điển — từ đấu máy Stockfish, Huấn luyện viên, Puzzle, Khóa học cho đến Cửa hàng Skin &amp; VFX.")}</p>
        <div className="wcg-grid-2">
          {WEB_FEATURES.map((feat) => (
            <section key={feat.id} className="wcg-card">
              <div className="wcg-ability-head">
                <img className="px" src={pieceSrc(feat.piece)} alt="" width={40} height={40} />
                <div>
                  <h3>{feat.title}</h3>
                  <div className="wcg-ability-meta">
                    <span className="wcg-tag">{feat.access}</span>
                  </div>
                </div>
              </div>
              <p>{feat.summary}</p>
              <ul className="wcg-list">
                {feat.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <div className="wcg-feature-foot">
                <Link className="wc-btn" to={feat.route}>{feat.cta}</Link>
              </div>
            </section>
          ))}
        </div>
      </Panel>

      {/* 7. Sắp ra mắt */}
      <Panel id="sap-ra-mat" className="wcg-section" aria-labelledby="sec-sap-ra-mat">
        <div className="wcg-section-head">
          <h2 id="sec-sap-ra-mat">{tr("7. Sắp ra mắt")}</h2>
          <span className="wcg-pill soon">{tr("Đang phát triển")}</span>
        </div>
        <div className="wcg-grid-3">
          {UPCOMING_FEATURES.map((f) => (
            <div key={f.title} className="wcg-card">
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="wcg-switch-banner">
          <p>{tr("Muốn xem bản tóm tắt gọn nhẹ để nhớ nhanh trước khi vào trận?")}</p>
          <button type="button" className="wc-btn" onClick={onOpenSimple}>
            {tr("Quay về bản Đơn giản")}</button>
        </div>
      </Panel>
    </div>
  );
}

export default function GuidePage() {
  const tr = useCopy();
  const [params, setParams] = useSearchParams();
  const initial: GuideMode = params.get('view') === 'full' ? 'full' : 'simple';
  const [mode, setMode] = useState<GuideMode>(initial);

  function switchMode(next: GuideMode) {
    setMode(next);
    const updated = new URLSearchParams(params);
    if (next === 'full') updated.set('view', 'full');
    else updated.delete('view');
    setParams(updated, { replace: true });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0 });
    }
  }

  return (
    <GuideDetailProvider><article className="wc wcg" aria-labelledby="guide-page-title">
      <header className="wcg-hero">
        <div className="wcg-hero-top">
          <span className="wcg-pill live">{tr("11 Ability · 11 Thẻ bài · 3 Thời tiết")}</span>
        </div>
        <h1 id="guide-page-title" className="wcg-title">{tr("Hướng dẫn chơi WeirdChess")}</h1>
        <p className="wcg-lead">
          {mode === 'simple'
            ? tr("Bản tóm tắt ngắn gọn để hiểu ngay cách chơi WeirdChess trong 30 giây. Chuyển sang bản Đầy đủ nếu bạn cần tra cứu luật chi tiết.")
            : tr("Tài liệu tra cứu chi tiết toàn bộ luật Weird, 11 Ability, 11 Thẻ bài, 3 Thời tiết, ký hiệu UI, 10 mức đánh giá nước đi và các chế độ web.")}
        </p>

        <div className="wcg-mode-switch" role="tablist" aria-label={tr("Chế độ xem hướng dẫn")}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simple'}
            className="wcg-mode-btn"
            onClick={() => switchMode('simple')}
          >
            <strong>{tr("Đơn giản hóa")}</strong>
            <span>{tr("Đọc nhanh 30 giây · ít chữ, dễ hiểu")}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'full'}
            className="wcg-mode-btn"
            onClick={() => switchMode('full')}
          >
            <strong>{tr("Đầy đủ (Chi tiết)")}</strong>
            <span>{tr("Mọi thông số, ngoại lệ &amp; tính năng web")}</span>
          </button>
        </div>

        <div className="wcg-hero-actions">
          <Link className="wc-btn primary" to="/bot?mode=weird">{tr("Đấu Bot Weird ngay")}</Link>
          <Link className="wc-btn" to="/weird">{tr("Chơi Weird chung máy")}</Link>
          <Link className="wc-btn" to="/analysis">{tr("Mở bàn phân tích")}</Link>
        </div>
      </header>

      {mode === 'simple' ? (
        <SimpleGuide onOpenFull={() => switchMode('full')} />
      ) : (
        <FullGuide onOpenSimple={() => switchMode('simple')} />
      )}
    </article></GuideDetailProvider>
  );
}
