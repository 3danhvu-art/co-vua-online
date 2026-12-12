import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { type PieceCode, pieceSrcFor } from './game-data';
import { applySkin, getSkin, loadSkinId, saveSkinId, SKINS, type SkinDef } from './skin';
import { applyTheme, loadThemeChoice } from './theme';

function show(id: string, registry: Record<string, SkinDef>) {
  applySkin(id, document.documentElement, registry);
  if (getSkin(id, registry).baseTheme === null) applyTheme(loadThemeChoice());
}

type SkinContext = {
  /** Skin đang hiện: skin đang xem thử nếu có, nếu không thì skin đã lưu. */
  skin: SkinDef;
  setSkin: (id: string, keepTrial?: boolean) => void;
  pieceSrc: (code: PieceCode) => string;
  /** Skin đang xem thử trên cả trang (shop), không lưu; null khi không xem thử. */
  trial: string | null;
  tryOn: (id: string | null) => void;
};

const fallback: SkinContext = { skin: SKINS.default, setSkin: () => {}, pieceSrc: pieceSrcFor(SKINS.default), trial: null, tryOn: () => {} };
const Ctx = createContext<SkinContext>(fallback);

export function SkinProvider({ children, registry = SKINS }: { children: ReactNode; registry?: Record<string, SkinDef> }) {
  const [id, setId] = useState(() => loadSkinId(localStorage, registry));
  const [trialId, setTrialId] = useState<string | null>(null);
  const skin = getSkin(trialId ?? id, registry);
  useLayoutEffect(() => show(skin.id, registry), [skin.id, registry]);
  const setSkin = useCallback((next: string, keepTrial = false) => {
    saveSkinId(next, localStorage, registry);
    if (!keepTrial) {
      setTrialId(null);
      show(next, registry);
    }
    setId(getSkin(next, registry).id);
  }, [registry]);
  const tryOn = useCallback((next: string | null) => setTrialId(next === null ? null : getSkin(next, registry).id), [registry]);
  const trial = trialId === null ? null : skin.id;
  const value = useMemo(() => ({ skin, setSkin, pieceSrc: pieceSrcFor(skin), trial, tryOn }), [skin, setSkin, trial, tryOn]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSkin = () => useContext(Ctx);
