import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { type PieceCode, pieceSrcFor } from './game-data';
import { applySkin, getSkin, loadSkinId, saveSkinId, SKINS, type SkinDef } from './skin';
import { applyTheme, loadThemeChoice } from './theme';

function show(id: string, registry: Record<string, SkinDef>) {
  applySkin(id, document.documentElement, registry);
  if (getSkin(id, registry).baseTheme === null) applyTheme(loadThemeChoice());
}

type SkinContext = { skin: SkinDef; setSkin: (id: string) => void; pieceSrc: (code: PieceCode) => string };

const fallback: SkinContext = { skin: SKINS.default, setSkin: () => {}, pieceSrc: pieceSrcFor(SKINS.default) };
const Ctx = createContext<SkinContext>(fallback);

export function SkinProvider({ children, registry = SKINS }: { children: ReactNode; registry?: Record<string, SkinDef> }) {
  const [id, setId] = useState(() => loadSkinId(localStorage, registry));
  const skin = getSkin(id, registry);
  useLayoutEffect(() => show(skin.id, registry), [skin.id, registry]);
  const setSkin = useCallback((next: string) => {
    saveSkinId(next, localStorage, registry);
    show(next, registry);
    setId(getSkin(next, registry).id);
  }, [registry]);
  const value = useMemo(() => ({ skin, setSkin, pieceSrc: pieceSrcFor(skin) }), [skin, setSkin]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSkin = () => useContext(Ctx);
