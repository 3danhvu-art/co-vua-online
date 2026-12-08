/**
 * Dev-only UI gallery: open http://localhost:5173/src/ui/gallery.html (not part of the build).
 * Uses AI 3's sample art from docs/design/art/samples/gold until final art lands in web/public/art.
 */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import {
  type AbilityCode, AbilityBadges, BoardSkillButton, type CardArt, CardHand, type CardCode, EnergyBar, EventLog,
  type LogEvent, OpponentCards, type SkillCode, SkillPick, WeatherAlert,
} from './weird';

const art = import.meta.glob('../../../docs/design/art/samples/gold/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const img = (name: string) => art[`../../../docs/design/art/samples/gold/${name}.png`];

const cardArt: CardArt = { shield: img('card-shield'), back: img('card-back') };

const START = [
  'br bn bb bq bk bb bn br',
  'bp bp bp bp .. bp bp bp',
  '.. .. .. .. .. .. .. ..',
  '.. .. .. .. bp .. .. ..',
  '.. .. .. .. wp .. .. ..',
  '.. .. .. .. .. wn .. ..',
  'wp wp wp wp .. wp wp wp',
  'wr wn wb wq wk wb .. wr',
].map((row) => row.split(' '));

const ABILITIES: Record<string, AbilityCode[]> = {
  e4: ['range', 'block'], a2: ['slow'], b2: ['drag'], f3: ['range'],
  e5: ['block'], d7: ['range', 'drag'], h7: ['slow'],
};

function MockBoard({ selected, targets }: { selected?: string; targets?: string[] }) {
  return (
    <div className="board wc-mock-board" role="img" aria-label="Bàn cờ mẫu">
      <div className="wc-grid">
        {START.flatMap((row, r) =>
          row.map((piece, c) => {
            const sq = `${'abcdefgh'[c]}${8 - r}`;
            const light = (r + c) % 2 === 0;
            return (
              <div key={sq} className={`wc-sq${sq === selected ? ' sel' : ''}${targets?.includes(sq) ? ' tgt' : ''}`} style={{ backgroundImage: `url(${img(light ? 'light' : 'dark')})` }}>
                {piece !== '..' && <img src={img(piece)} alt={piece} />}
                {ABILITIES[sq] && <AbilityBadges abilities={ABILITIES[sq]} side={piece[0] as 'w' | 'b'} />}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}

const EVENTS: LogEvent[] = [
  { turn: 6, side: 'w', text: 'Mã f3 ăn Tốt e5', kind: 'capture' },
  { turn: 6, side: 'b', text: 'Tốt e5 có Chặn: Mã không ăn được, Trắng mất lượt', kind: 'ability' },
  { turn: 7, side: 'b', text: 'dùng Đóng Băng lên Hậu d1', kind: 'card' },
  { turn: 8, side: 'w', text: 'Sắp đến Kỷ Băng Hà (lượt 9-11)', kind: 'weather' },
];

function Match() {
  const [picked, setPicked] = useState<number | null>(null);
  const [skillOpen, setSkillOpen] = useState(false);
  const [skill, setSkill] = useState<SkillCode | null>(null);
  const [seconds, setSeconds] = useState(20);
  useEffect(() => {
    if (!skillOpen) return;
    setSeconds(20);
    const t = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [skillOpen]);
  const hand: CardCode[] = ['shield', 'freeze', 'teleport'];

  return (
    <>
      <p className="status" role="status">Đến lượt bạn</p>
      <div className="layout wc-match">
        <div className="board-column">
          <div className="player">
            <span>kimngan (1240)</span>
            <OpponentCards count={2} deck={['teleport', 'teleport', 'shield', 'shield', 'shield', 'freeze', 'freeze', 'revive', 'revive', 'revive']} art={cardArt} />
            <strong>04:12</strong>
          </div>
          <WeatherAlert weather="ice" phase="warn" turns={1} />
          <MockBoard selected="f3" targets={['e5', 'g5', 'h4', 'd4', 'g1']} />
          <div className="player active">
            <span>Bạn (1198)</span>
            <strong>05:31</strong>
          </div>
        </div>
        <aside>
          <EnergyBar points={2.5} received={3} />
          <CardHand cards={hand} art={cardArt} selected={picked} onPick={(i) => setPicked(picked === i ? null : i)} />
          {picked !== null && <p className="wc-dim">Chọn quân để dùng lá. Dùng bài thay cho nước đi.</p>}
          <BoardSkillButton skill={skill ?? 'fur'} state={skill ? 'locked' : 'ready'} />
          <EventLog events={EVENTS} />
          <div className="actions">
            <button onClick={() => setSkillOpen(true)}>Xem màn chọn skill</button>
            <button className="secondary">Đầu hàng</button>
          </div>
        </aside>
      </div>
      {skillOpen && (
        <SkillPick
          weathers={['ice', 'lava']}
          owned={['fur', 'boots', 'blizzard']}
          seconds={seconds}
          picked={skill}
          onPick={(s) => {
            setSkill(s);
            setTimeout(() => setSkillOpen(false), 400);
          }}
        />
      )}
    </>
  );
}

function States() {
  return (
    <section className="wc-states">
      <h2>Trạng thái</h2>
      <div className="actions">
        <button className="primary">Chính</button>
        <button>Thường</button>
        <button className="secondary">Phụ</button>
        <button disabled>Khoá</button>
        <button aria-pressed="true">Đã chọn</button>
      </div>
      <WeatherAlert weather="ice" phase="active" turns={2} />
      <WeatherAlert weather="lava" phase="warn" turns={1} />
      <WeatherAlert weather="portal" phase="active" turns={3} />
      <div className="actions">
        <BoardSkillButton skill="boots" state="locked" />
        <BoardSkillButton skill="blizzard" state="used" />
      </div>
      <EnergyBar points={1.5} received={9} />
      <EnergyBar points={0} received={10} />
      <CardHand cards={[]} art={cardArt} />
      <p className="notice">Đang kết nối máy chủ…</p>
      <p role="alert">Email hoặc mật khẩu không đúng.</p>
      <label>Email<input placeholder="ban@vidu.vn" /></label>
    </section>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1>WeirdChess</h1>
      <Match />
      <States />
    </main>
  </StrictMode>,
);
