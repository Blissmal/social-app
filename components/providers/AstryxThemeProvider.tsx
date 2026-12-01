"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Theme, type ThemeMode } from "@astryxdesign/core/theme";
import { LayerProvider } from "@astryxdesign/core/Layer";
import { themes, defaultThemeSlug } from "@/astryx-themes";

interface AppThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  mode: "light",
  setMode: () => {},
  toggleMode: () => {},
});

export function useAppThemeMode() {
  return useContext(AppThemeContext);
}

export function AstryxThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    const saved = window.localStorage.getItem("socially-theme-mode");
    if (saved === "light" || saved === "dark") {
      setMode(saved);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setMode("dark");
    }
  }, []);

  const handleSetMode = (next: ThemeMode) => {
    setMode(next);
    window.localStorage.setItem("socially-theme-mode", next);
  };

  const toggleMode = () => {
    handleSetMode(mode === "dark" ? "light" : "dark");
  };

  return (
    <AppThemeContext.Provider
      value={{ mode, setMode: handleSetMode, toggleMode }}
    >
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <LayerProvider>{children}</LayerProvider>
      </Theme>
    </AppThemeContext.Provider>
  );
}
