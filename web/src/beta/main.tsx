import { StrictMode, type ReactNode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Link, Route, Routes, useLocation } from 'react-router';
import ErrorBoundary from '../app/ErrorBoundary';
import { MotionPreferenceContext, useSettings } from '../app/settings';
import { installUiClickSfx, soundManager } from '../audio/soundManager';
import BotGame from '../bot/BotGame';
import { GUEST_ELO_LIMIT } from '../bot/engine';
import LocalGame from '../game/LocalGame';
import { LocaleProvider, useLocale } from '../i18n/LocaleProvider';
import { IconStyleContext } from '../ui/GameIcon';
import { GuestAccountPromptContext } from '../ui/GuestResultDialog';
import { Icon, Panel, ThemeToggle, TopBar } from '../ui/components';
import { pieceSrc } from '../ui/game-data';
import { useTheme } from '../ui/theme';
import '../styles.css';
import './beta.css';

const BetaRouter = import.meta.env.BASE_URL === '/beta-khach/' ? HashRouter : BrowserRouter;

const copy = {
  vi: ['Bản thử công khai · Chế độ khách', 'Bản thử này chỉ có cờ cổ điển. Không cần tài khoản và không lưu ván lên máy chủ.', 'Chưa mở trong bản thử', 'Về sảnh khách', 'Hai người thay phiên nhau trên cùng thiết bị. Với Bot, hãy chọn màu và mức chơi trước khi bắt đầu.', 'Âm thanh'],
  'en-US': ['Public preview · Guest mode', 'This build includes classic chess only. No account is needed and games are not saved to a server.', 'Not available in this beta', 'Back to guest lobby', 'Take turns on one device. For a bot game, choose your color and level before you start.', 'Sound effects'],
  'en-GB': ['Public preview · Guest mode', 'This build includes classic chess only. No account is needed and games are not saved to a server.', 'Not available in this beta', 'Back to guest lobby', 'Take turns on one device. For a bot game, choose your colour and level before you start.', 'Sound effects'],
  de: ['Öffentliche Vorschau · Gastmodus', 'Diese Version enthält nur klassisches Schach. Ein Konto ist nicht nötig. Partien werden nicht auf einem Server gespeichert.', 'In dieser Beta nicht verfügbar', 'Zurück zur Gastlobby', 'Spielt abwechselnd auf demselben Gerät. Wähle für ein Bot-Spiel vorher Farbe und Spielstärke aus.', 'Soundeffekte'],
  'zh-CN': ['公开测试 · 访客模式', '此版本仅包含标准国际象棋。无需账号，对局不会保存到服务器。', '本次测试暂未开放', '返回访客大厅', '双人可以在同一设备上轮流走棋。与电脑对弈前，请选择执棋颜色和难度。', '音效'],
  'zh-TW': ['公開測試 · 訪客模式', '此版本只提供標準西洋棋，不需帳號，對局也不會儲存在伺服器。', '本次測試尚未開放', '返回訪客大廳', '兩人可以在同一部裝置上輪流走棋。與電腦對弈前，請先選擇執棋顏色和難度。', '音效'],
} as const;

function BetaApp() {
  const { locale, t } = useLocale();
  const [invite, description, unavailable, back, controls, audio] = copy[locale];
  const { pathname, search } = useLocation();
  const { theme, choice, choose, toggle } = useTheme();
  const [settings, setSettings] = useSettings();
  const [sfx, setSfx] = useState(() => soundManager.getSettings().sfxEnabled);
  useEffect(() => installUiClickSfx(), []);

  const lobby = (home: boolean) => <section className="beta-lobby">
    <p className="beta-label">{invite}</p>
    <h1>{home ? 'WeirdChess · Beta 0.1' : t('guest.title')}</h1>
    <p>{description}</p>
    {home ? <Link to="/guest" className="wc-btn primary">{t('guest.title')}</Link> : <>
      <div className="beta-choices">
        <Link className="beta-choice" to="/local/classic"><img src={pieceSrc('wk')} alt="" width="48" height="48" /><strong>{t('nav.twoPlayer')}</strong><span>{t('landingLocalDescription')}</span></Link>
        <Link className="beta-choice" to="/bot"><img src={pieceSrc('bn')} alt="" width="48" height="48" /><strong>{t('nav.playWithBot')}</strong><span>{t('guest.botLimit', GUEST_ELO_LIMIT)}</span></Link>
      </div>
      <p className="wc-hint">{t('guest.temporaryMatch')}</p>
    </>}
  </section>;
  const held = <Panel title={unavailable}><Link className="wc-btn" to="/guest">{back}</Link></Panel>;
  return <IconStyleContext.Provider value={settings.iconStyle}>
    <MotionPreferenceContext.Provider value={settings.motion}>
      <GuestAccountPromptContext.Provider value={false}>
        <div className="wc-shell">
          <TopBar actions={<>
            {pathname !== '/' && <Link className="wc-btn" to={pathname === '/guest' ? '/' : '/guest'}>{t('back')}</Link>}
            {pathname !== '/guide' && <Link className="wc-btn icon" to="/guide" aria-label={t('guide')}><Icon name="help" /></Link>}
            {pathname !== '/settings' && <Link className="wc-btn icon" to="/settings" aria-label={t('settings')}><Icon name="gear" /></Link>}
            <ThemeToggle theme={theme} onToggle={toggle} />
          </>} />
          <main>
            <Routes>
              <Route path="/" element={lobby(true)} />
              <Route path="/guest" element={lobby(false)} />
              <Route path="/local/classic" element={<LocalGame guest />} />
              <Route path="/bot" element={search ? held : <BotGame guest />} />
              <Route path="/guide" element={<section className="beta-info"><h1>{t('guide')}</h1><Panel title={t('chessboard')}><p>{t('dragAPieceOrClick')}</p><p>{controls}</p><p>{t('guest.temporaryMatch')}</p></Panel><Link className="wc-btn" to="/guest">{back}</Link></section>} />
              <Route path="/settings" element={<section className="beta-info"><h1>{t('settings')}</h1>
                <Panel title={t('appearance')}><fieldset className="beta-options"><legend>{t('themePreferenceHint')}</legend>
                  {([['light', t('pages.light')], ['dark', t('pages.dark')], ['system', t('system')]] as const).map(([v,label]) => <label key={v}><input type="radio" name="theme" checked={v===choice} onChange={() => choose(v)} /> {label}</label>)}
                </fieldset></Panel>
                <Panel title={t('motion')}><fieldset className="beta-options"><legend>{t('boardEffectsAndScreenTransitions')}</legend>
                  {([['full', t('full')], ['reduce', t('reduced')]] as const).map(([v,label]) => <label key={v}><input type="radio" name="motion" checked={settings.motion===v} onChange={() => setSettings({...settings, motion:v})} /> {label}</label>)}
                </fieldset></Panel>
                <Panel title={t('chessboard')}><div className="beta-options">
                  <label><input type="checkbox" checked={settings.coords} onChange={(e) => setSettings({...settings, coords:e.target.checked})} /> {t('showCoordinatesAH1')}</label>
                  <label><input type="checkbox" checked={settings.confirmResign} onChange={(e) => setSettings({...settings, confirmResign:e.target.checked})} /> {t('confirmBeforeResigning')}</label>
                </div></Panel>
                <Panel title={t('settings.audio')}><label><input type="checkbox" checked={sfx} onChange={(e) => { const v = e.target.checked; soundManager.updateSettings({sfxEnabled:v}); setSfx(v); }} /> {audio}</label></Panel>
              </section>} />
              <Route path="*" element={held} />
            </Routes>
          </main>
        </div>
      </GuestAccountPromptContext.Provider>
    </MotionPreferenceContext.Provider>
  </IconStyleContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><LocaleProvider><ErrorBoundary><BetaRouter><BetaApp /></BetaRouter></ErrorBoundary></LocaleProvider></StrictMode>);
