import { StrictMode, useState, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import '../../src/events/eventChallenge.css';
import '../../src/events/event-experience.css';
import '../../src/ui/skins/event-tokens.css';
import '../../src/events/eventVisuals.css';
import '../../src/events/event-activity-art.css';
import { cases, seed, type LabCase } from './labFixtures';
import Panel from '../../src/events/SunMoonPreviewPanel';
import './lab.css';

function Lab() {
  const [active, select] = useState<LabCase>('season');
  const [epoch, restart] = useState(0);
  const [night, setNight] = useState(true);
  useLayoutEffect(() => { document.documentElement.dataset.theme = night ? 'dark':'light'; }, [night]);
  function load(id: LabCase) { select(id); restart(n => n + 1); }
  return <main className="wcev-page--detail lab" data-event-style="sun-moon-launch">
    <header className="lab-top">
      <div className="lab-brand">
        <span>WEIRDCHESS <i> / </i> BẢN KIỂM THỬ</span>
        <h1>Nhật Nguyệt Thần Điện</h1>
        <p className="lab-disclaimer">Mô phỏng · Không trao quà thật · Không thanh toán</p>
      </div>
      <button className="wc-btn lab-theme" type="button" onClick={() => setNight(!night)}>
        <img width="22" height="22" alt="" src={'/art/skins/sun-moon-goddess/target-'+ (night ? 'sun' : 'moon') +'.png'} />
        <span>{night ? 'Bật giao diện ngày':'Bật giao diện đêm'}</span>
      </button>
    </header>
    <section className="lab-controls" aria-label="Dữ liệu kiểm thử">
      <label htmlFor="fixture">Dữ liệu mẫu</label>
      <div className="lab-picker">
        <select id="fixture" value={active} onChange={e => load(e.currentTarget.value as LabCase)}>
          {(Object.keys(cases) as LabCase[]).map(id => <option value={id} key={id}>{cases[id].title}</option>)}
        </select>
      </div>
      <button className="wc-btn" type="button" onClick={() => load(active)}>Nạp lại mẫu</button>
      <button className="wc-btn" type="button" onClick={() => load('empty')}>Ví trống</button>
      <p role="status" className="lab-note" key={epoch}>{cases[active].note}</p>
    </section>
    <Panel key={epoch} rehearsal={{initialState: seed(active), initialSection: cases[active].section, openInventory: active === 'duplicate'}} />
    <footer><span>Mẫu kiểm thử từ GitHub · #85 / #86</span><span>Không đăng nhập, không thanh toán, không cấp quà thật.</span></footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Lab /></StrictMode>);
