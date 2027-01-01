"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme | null;
  setTheme: (theme: Theme) => void;
}

const STORAGE_KEY = "vanshos-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getPreferredTheme(): Theme {
  try {
    const storedTheme = window.localStorage.getItem(STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark") {
      return storedTheme;
    }
  } catch {
    // Theme changes still work for this session when storage is unavailable.
  }

  return getSystemTheme();
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setCurrentTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const synchronizeTheme = () => {
      const nextTheme = getPreferredTheme();
      applyTheme(nextTheme);
      setCurrentTheme(nextTheme);
    };

    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    synchronizeTheme();
    systemTheme.addEventListener("change", synchronizeTheme);
    window.addEventListener("storage", synchronizeTheme);

    return () => {
      systemTheme.removeEventListener("change", synchronizeTheme);
      window.removeEventListener("storage", synchronizeTheme);
    };
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Keep the selected theme active in memory.
    }

    applyTheme(nextTheme);
    setCurrentTheme(nextTheme);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
