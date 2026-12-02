import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyThemeToDocument,
  DEFAULT_PORTAL_THEME,
  getNextPortalTheme,
  type PortalTheme,
} from "./theme";

export interface ThemeContextValue {
  theme: PortalTheme;
  setTheme: (next: PortalTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_PORTAL_THEME,
  setTheme: () => undefined,
  toggleTheme: () => undefined,
});

export interface ThemeProviderProps {
  initialTheme?: PortalTheme;
  readTheme?: () => PortalTheme;
  writeTheme?: (theme: PortalTheme) => void;
  children: ReactNode;
}

/** Manages the active dual-theme mode (green default / sky baby-blue) and syncs document tokens. */
export function ThemeProvider({
  initialTheme,
  readTheme,
  writeTheme,
  children,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<PortalTheme>(
    () => initialTheme ?? readTheme?.() ?? DEFAULT_PORTAL_THEME,
  );

  useEffect(() => {
    applyThemeToDocument(theme);
    writeTheme?.(theme);
  }, [theme, writeTheme]);

  const setTheme = useCallback((next: PortalTheme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => getNextPortalTheme(current));
  }, []);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Reads and updates the active Noldg color theme. */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
