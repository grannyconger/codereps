import { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'ocean' | 'contrast';

export const THEMES: { id: Theme; label: string; icon: string }[] = [
  { id: 'light',    label: 'Light',    icon: '☀' },
  { id: 'dark',     label: 'Dark',     icon: '🌙' },
  { id: 'ocean',    label: 'Ocean',    icon: '🌊' },
  { id: 'contrast', label: 'Contrast', icon: '◑' },
];

const STORAGE_KEY = 'codereps_theme';

interface ThemeContextValue {
  theme: Theme;
  cycleTheme: () => void;
  themeLabel: string;
  themeIcon: string;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  cycleTheme: () => {},
  themeLabel: 'Light',
  themeIcon: '☀',
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');

  // Restore from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
      if (saved && THEMES.find((t) => t.id === saved)) {
        setTheme(saved);
      }
    } catch {}
  }, []);

  // Apply data-theme attribute to <html> and persist
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch {}
  }, [theme]);

  function cycleTheme() {
    setTheme((current) => {
      const idx = THEMES.findIndex((t) => t.id === current);
      return THEMES[(idx + 1) % THEMES.length].id;
    });
  }

  const current = THEMES.find((t) => t.id === theme)!;

  return (
    <ThemeContext.Provider
      value={{ theme, cycleTheme, themeLabel: current.label, themeIcon: current.icon }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
