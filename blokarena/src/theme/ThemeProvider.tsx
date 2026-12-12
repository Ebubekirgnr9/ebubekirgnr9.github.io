import React, { createContext, useContext, useMemo } from 'react';
import { useSettings } from '../hooks/useServices';
import { DARK, LIGHT, type Palette } from './theme';

const Ctx = createContext<Palette>(LIGHT);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const settings = useSettings();
  const palette = useMemo(() => (settings.theme === 'dark' ? DARK : LIGHT), [settings.theme]);
  return <Ctx.Provider value={palette}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
