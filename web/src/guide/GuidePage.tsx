import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { Panel } from '../ui/components';
import GameIcon from '../ui/GameIcon';
import { pieceSrc } from '../ui/game-data';
import {
  ABILITY_GROUPS,
  ABILITY_GUIDES,
  BADGE_STATE_GUIDES,
  BOARD_MARKERS,
  CARD_ENERGY,
  CARD_GUIDES,
  CARD_RULES,
  CORE_PRINCIPLES,
  LOADOUT_RULES,
  MOVE_KIND_GUIDES,
  PIECE_TAG_GUIDES,
  TOC_ITEMS,
  UPCOMING_FEATURES,
  WEATHER_CYCLE_RULES,
  WEATHER_GUIDES,
  WEB_FEATURES,
  type SquareMarkerGuide,
} from './content';
import '../ui/board.css';
import '../ui/ability-badges.css';
import './guide.css';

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

export default function GuidePage() {
  const { locale } = useLocale();

  return (
    <article className="wc wcg" aria-labelledby="guide-page-title">
      <header className="wcg-hero">
        <div className="wcg-hero-top">
          <span className="wcg-pill live">Đúng luật đang chạy</span>
          <span className="wcg-pill live">11 Ability · 12 Thẻ bài · 3 Thời tiết</span>
        </div>
        <h1 id="guide-page-title" className="wcg-title">Hướng dẫn chơi WeirdChess</h1>
        <p className="wcg-lead">
          Tất cả luật chơi đang hoạt động trên web: <strong>11 kỹ năng ẩn (Ability)</strong>, <strong>12 thẻ bài phép &amp; năng lượng</strong>,
          <strong> 3 kiểu thời tiết động (6 kỹ năng thời tiết)</strong>, cùng bảng giải mã toàn bộ ký hiệu bàn cờ và 10 mức phân loại nước đi.
        </p>
        {locale !== 'vi' && (
          <p className="wcg-lang-note">
            Trang hướng dẫn hiện ưu tiên bản Tiếng Việt đầy đủ trước; các ngôn ngữ khác sẽ được bổ sung ở bản tiếp theo.
          </p>
        )}
        <div className="wcg-hero-actions">
          <Link className="wc-btn primary" to="/weird-bot">Đấu Bot Weird ngay</Link>
          <Link className="wc-btn" to="/weird">Chơi Weird chung máy</Link>
          <Link className="wc-btn" to="/analysis">Mở bàn phân tích</Link>
        </div>
      </header>

      <nav className="wcg-toc" aria-label="Mục lục hướng dẫn">
        <span className="wcg-toc-title">Mục lục:</span>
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
          <h2 id="sec-bat-dau">1. Luật Weird &amp; Cơ chế ẩn thông tin</h2>
          <span className="wcg-pill live">Đang hoạt động</span>
        </div>
        <div className="wcg-grid-2">
          {CORE_PRINCIPLES.map((item) => (
            <div key={item.title} className="wcg-card">
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
        <h3 className="wcg-subhead">Luật lắp bộ kỹ năng trước ván</h3>
        <ul className="wcg-list">
          {LOADOUT_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </Panel>

      {/* 2. 11 Ability */}
      <Panel id="ability" className="wcg-section" aria-labelledby="sec-ability">
        <div className="wcg-section-head">
          <h2 id="sec-ability">2. Mười một Kỹ năng quân cờ (Ability)</h2>
          <span className="wcg-pill live">Đang hoạt động</span>
        </div>
        <p className="wcg-muted">
          Mỗi ability chỉ lắp cho 1 quân và kích hoạt tối đa <strong>1 lần/trận</strong>. Khi vào ván, bạn luôn thấy đủ ability phe mình, còn đối thủ chỉ thấy sau khi ability kích hoạt.
        </p>

        {ABILITY_GROUPS.map((grp) => (
          <div key={grp.category} style={{ display: 'grid', gap: 10 }}>
            <h3 className="wcg-subhead">
              {grp.title}
              <span className="wcg-tag">{grp.kingAllowed ? 'Vua lắp được' : 'Vua không lắp được'}</span>
            </h3>
            <div className="wcg-grid-2">
              {ABILITY_GUIDES.filter((a) => a.category === grp.category).map((ab) => (
                <section key={ab.code} className="wcg-card">
                  <div className="wcg-ability-head">
                    <img className="px" src={ab.icon} alt="" width={48} height={48} />
                    <div>
                      <h3>{ab.name}</h3>
                      <div className="wcg-ability-meta">
                        <span className="wcg-tag">{ab.groupLabel}</span>
                        <span className="wcg-tag">Ký hiệu: {ab.mark}</span>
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

      {/* 3. 12 Thẻ bài & Năng lượng */}
      <Panel id="the-bai" className="wcg-section" aria-labelledby="sec-the-bai">
        <div className="wcg-section-head">
          <h2 id="sec-the-bai">3. Mười hai Thẻ bài phép &amp; Thanh năng lượng</h2>
          <span className="wcg-pill live">Đang hoạt động</span>
        </div>
        <ul className="wcg-list">
          {CARD_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>

        <div>
          <p className="wcg-muted" style={{ marginBottom: 8 }}>
            <strong>Năng lượng nhận khi ăn quân</strong> (cứ <strong>3 điểm</strong> tự rút 1 lá, điểm thừa giữ lại):
          </p>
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
            <section key={card.code} className="wcg-card">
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
                      {card.costsMove ? 'Tính nước' : 'Không tính nước'}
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
          <h2 id="sec-thoi-tiet">4. Thời tiết bàn cờ (3 loại × 2 kỹ năng)</h2>
          <span className="wcg-pill live">Đang hoạt động</span>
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
            <div className="wcg-grid-2">
              {w.skills.map((sk) => (
                <div key={sk.code} className="wcg-wskill">
                  <div className="wcg-wskill-head">
                    <img className="px" src={sk.icon} alt="" />
                    <strong>{sk.name}</strong>
                  </div>
                  <div className="wcg-wskill-meta">
                    <span className="wcg-tag">Thời lượng: {sk.duration}</span>
                    <span className="wcg-tag">Số ô: {sk.squares}</span>
                  </div>
                  <p className="wcg-muted">{sk.effect}</p>
                </div>
              ))}
            </div>
          </section>
        ))}

        <p className="wcg-soon-banner">
          <strong>Mẹo sống còn:</strong> Ability <strong>Shield</strong> chưa dùng có thể đỡ 1 lần chết do bị thiêu hoặc rơi hố (tiêu Shield, đứng yên 1 lượt, xóa cháy bỏng / lấp hố). Nếu tất cả quân đều bị choáng hoặc đóng băng, hãy dùng nút <strong>Bỏ lượt (bị khống chế)</strong>.
        </p>
      </Panel>

      {/* 5. Ký hiệu trên giao diện & 10 mức đánh giá nước đi */}
      <Panel id="ky-hieu" className="wcg-section" aria-labelledby="sec-ky-hieu">
        <div className="wcg-section-head">
          <h2 id="sec-ky-hieu">5. Ký hiệu giao diện, Trạng thái &amp; Đánh giá nước đi</h2>
          <span className="wcg-pill live">Toàn bộ web</span>
        </div>

        <h3 className="wcg-subhead">3 trạng thái huy hiệu Ability trên quân cờ</h3>
        <div className="wcg-grid-3">
          {BADGE_STATE_GUIDES.map((b) => (
            <div key={b.state} className="wcg-card">
              <div className="wcg-badge-demo">
                <span
                  className={`wc-badge wc-ab-shield${b.state !== 'revealed' ? ` is-${b.state}` : ''}`}
                  aria-hidden="true"
                >
                  S
                </span>
                <strong>{b.title}</strong>
              </div>
              <p>{b.desc}</p>
            </div>
          ))}
        </div>

        <h3 className="wcg-subhead">Nhãn trạng thái góc trên phải ô / quân cờ</h3>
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

        <h3 className="wcg-subhead">Màu ô &amp; Dấu hiệu trên bàn cờ</h3>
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

        <h3 className="wcg-subhead">10 mức phân loại nước đi (Phân tích, Xem lại ván &amp; HLV)</h3>
        <p className="wcg-muted">
          Hệ thống đánh giá bằng Stockfish quy đổi điểm thế cờ sang xác suất thắng (0–100%).
          Độ chính xác ván đấu (0–100%) được tính từ phần xác suất thắng bị mất ở mỗi nước đi. Thanh đánh giá cạnh bàn cờ hiển thị
          lợi thế theo Trắng (<code>+</code> lợi Trắng, <code>-</code> lợi Đen, <code>M3</code> chiếu hết sau 3 nước).
        </p>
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
          <h2 id="sec-tinh-nang">6. Các chế độ chơi &amp; Tính năng khác trên web</h2>
          <span className="wcg-pill live">Đang hoạt động</span>
        </div>
        <p className="wcg-muted">
          Ngoài chế độ Weird, WeirdChess tích hợp đầy đủ hệ sinh thái luyện tập và thi đấu Cờ Cổ điển — từ đấu máy Stockfish, Huấn luyện viên, Puzzle, Khóa học cho đến Cửa hàng Skin &amp; VFX.
        </p>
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
          <h2 id="sec-sap-ra-mat">7. Sắp ra mắt</h2>
          <span className="wcg-pill soon">Đang phát triển</span>
        </div>
        <div className="wcg-grid-3">
          {UPCOMING_FEATURES.map((f) => (
            <div key={f.title} className="wcg-card">
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </Panel>
    </article>
  );
}
