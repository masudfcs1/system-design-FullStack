"use client";

import { create } from "zustand";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "sf-theme";

interface ThemeState {
  theme: ThemeMode;
  hydrated: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  initTheme: () => void;
}

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  if (theme === "dark") {
    html.classList.add("dark");
    html.classList.remove("light");
  } else {
    html.classList.remove("dark");
    html.classList.add("light");
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "dark",
  hydrated: false,

  initTheme: () => {
    if (typeof window === "undefined") return;
    let resolved: ThemeMode = "dark";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        resolved = saved;
      } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
        resolved = "light";
      }
    } catch {
      resolved = "dark";
    }
    applyThemeToDom(resolved);
    set({ theme: resolved, hydrated: true });
  },

  setTheme: (theme) => {
    applyThemeToDom(theme);
    set({ theme, hydrated: true });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === "dark" ? "light" : "dark";
    applyThemeToDom(next);
    set({ theme: next, hydrated: true });
  },
}));
