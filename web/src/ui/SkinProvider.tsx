import { createContext, type ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { type PieceCode, pieceSrcFor } from './game-data';
import {
  applySkin, getSkin, type Loadout, loadLoadout, normalizeLoadout, saveLoadout, type SkinDef, type SkinPart, SKINS, uniformLoadout,
} from './skin';
import { applyTheme, loadThemeChoice } from './theme';

function show(id: string, registry: Record<string, SkinDef>) {
  applySkin(id, document.documentElement, registry);
  if (getSkin(id, registry).baseTheme === null) applyTheme(loadThemeChoice());
}

type SkinContext = {
  /** Skin của trang (phần nền): skin đang xem thử nếu có, nếu không thì phần nền đã lưu. */
  skin: SkinDef;
  /** Skin của từng phần đang hiện. Khi xem thử, cả 4 phần là skin xem thử. */
  parts: Record<SkinPart, SkinDef>;
  /** Đặt cả 4 phần cùng một skin. */
  setSkin: (id: string, keepTrial?: boolean) => void;
  setLoadout: (loadout: Partial<Loadout>, keepTrial?: boolean) => void;
  /** Hình quân theo phần bộ quân. */
  pieceSrc: (code: PieceCode) => string;
  /** Skin đang xem thử trên cả trang (shop), không lưu; null khi không xem thử. */
  trial: string | null;
  tryOn: (id: string | null) => void;
  /** Ảnh nền web mua trong shop ('none' = theo skin). Gắn data-wallpaper lên root. */
  wallpaper: string;
  setWallpaper: (id: string) => void;
};

const WALLPAPER_KEY = 'wc-wallpaper';
function readStored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

const defaultParts = { background: SKINS.default, board: SKINS.default, pieces: SKINS.default, frame: SKINS.default };
const fallback: SkinContext = {
  skin: SKINS.default, parts: defaultParts, setSkin: () => {}, setLoadout: () => {}, pieceSrc: pieceSrcFor(SKINS.default), trial: null, tryOn: () => {},
  wallpaper: 'none', setWallpaper: () => {},
};
const Ctx = createContext<SkinContext>(fallback);

export function SkinProvider({ children, registry = SKINS }: { children: ReactNode; registry?: Record<string, SkinDef> }) {
  const [loadout, setLoadoutState] = useState(() => loadLoadout(localStorage, registry));
  const [trialId, setTrialId] = useState<string | null>(null);
  const [wallpaper, setWallpaperState] = useState(() => readStored(WALLPAPER_KEY) ?? 'none');
  useLayoutEffect(() => {
    // Khi xem thử skin, trang hiện đúng skin đó, không kèm ảnh nền đã mua.
    const root = document.documentElement;
    if (wallpaper === 'none' || trialId !== null) delete root.dataset.wallpaper;
    else root.dataset.wallpaper = wallpaper;
  }, [wallpaper, trialId]);
  const setWallpaper = useCallback((next: string) => {
    setWallpaperState(next);
    try { localStorage.setItem(WALLPAPER_KEY, next); } catch { /* localStorage bị chặn */ }
  }, []);
  const shown = trialId === null ? loadout : uniformLoadout(trialId);
  const skin = getSkin(shown.background, registry);
  useLayoutEffect(() => show(skin.id, registry), [skin.id, registry]);
  const setLoadout = useCallback((next: Partial<Loadout>, keepTrial = false) => {
    setLoadoutState((now) => {
      const merged = normalizeLoadout({ ...now, ...next }, registry);
      saveLoadout(merged, localStorage, registry);
      return merged;
    });
    if (!keepTrial) setTrialId(null);
  }, [registry]);
  const setSkin = useCallback((next: string, keepTrial = false) => setLoadout(uniformLoadout(next), keepTrial), [setLoadout]);
  const tryOn = useCallback((next: string | null) => setTrialId(next === null ? null : getSkin(next, registry).id), [registry]);
  const trial = trialId === null ? null : skin.id;
  const { board, pieces, frame } = shown;
  const parts = useMemo(() => ({
    background: skin, board: getSkin(board, registry), pieces: getSkin(pieces, registry), frame: getSkin(frame, registry),
  }), [skin, board, pieces, frame, registry]);
  const value = useMemo(
    () => ({ skin, parts, setSkin, setLoadout, pieceSrc: pieceSrcFor(parts.pieces), trial, tryOn, wallpaper, setWallpaper }),
    [skin, parts, setSkin, setLoadout, trial, tryOn, wallpaper, setWallpaper],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSkin = () => useContext(Ctx);

/** Ngày/Đêm đang gắn trên root, cập nhật khi đổi. */
export function useRootTheme(): 'dark' | 'light' {
  const read = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const [theme, setTheme] = useState<'dark' | 'light'>(read);
  useEffect(() => {
    setTheme(read());
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/**
 * Thuộc tính gắn lên một cây con (bàn, khung) để nó mang token của skin phần đó thay vì skin của trang.
 * Rỗng khi phần trùng skin của trang, nên người dùng cả bộ không đổi gì.
 */
export function usePartAttrs(part: SkinDef): { 'data-skin'?: string; 'data-theme'?: 'dark' | 'light' } {
  const { skin } = useSkin();
  const theme = useRootTheme();
  if (part.id === skin.id) return {};
  return { 'data-skin': part.id, 'data-theme': part.baseTheme ?? theme };
}
