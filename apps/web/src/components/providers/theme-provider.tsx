'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { SupportedLanguage, ThemeMode, UnitSystem } from '@fitverse/core';

interface AppContextValue {
  theme: ThemeMode;
  resolvedTheme: 'dark' | 'light';
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  unitSystem: UnitSystem;
  setUnitSystem: (unit: UnitSystem) => void;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
}

const AppThemeContext = createContext<AppContextValue>({
  theme: 'dark',
  resolvedTheme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
  unitSystem: 'metric',
  setUnitSystem: () => {},
  language: 'en',
  setLanguage: () => {},
});

function resolveThemeMode(mode: ThemeMode): 'dark' | 'light' {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  }
  return mode;
}

export function ThemeProvider({
  children,
  initialTheme = 'dark',
  initialUnit = 'metric',
  initialLanguage = 'en',
}: {
  children: React.ReactNode;
  initialTheme?: ThemeMode;
  initialUnit?: UnitSystem;
  initialLanguage?: SupportedLanguage;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>('dark');
  const [unitSystem, setUnitSystemState] = useState<UnitSystem>(initialUnit);
  const [language, setLanguageState] = useState<SupportedLanguage>(initialLanguage);

  const applyTheme = (mode: ThemeMode) => {
    const resolved = resolveThemeMode(mode);
    setResolvedTheme(resolved);
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(resolved);
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('fitverse-theme') as ThemeMode | null;
    const savedUnit = localStorage.getItem('fitverse-unit') as UnitSystem | null;
    const savedLang = localStorage.getItem('fitverse-lang') as SupportedLanguage | null;

    const nextTheme: ThemeMode =
      savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system'
        ? savedTheme
        : initialTheme;
    const nextUnit: UnitSystem =
      savedUnit === 'imperial' || savedUnit === 'metric' ? savedUnit : initialUnit;
    const nextLang: SupportedLanguage =
      savedLang === 'hi' || savedLang === 'en' ? savedLang : initialLanguage;

    setThemeState(nextTheme);
    setUnitSystemState(nextUnit);
    setLanguageState(nextLang);
    applyTheme(nextTheme);

    const media = window.matchMedia('(prefers-color-scheme: light)');
    const onMediaChange = () => {
      const current = (localStorage.getItem('fitverse-theme') as ThemeMode) || nextTheme;
      if (current === 'system') applyTheme('system');
    };
    media.addEventListener('change', onMediaChange);
    return () => media.removeEventListener('change', onMediaChange);
  }, [initialTheme, initialUnit, initialLanguage]);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem('fitverse-theme', next);
    applyTheme(next);
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const setUnitSystem = (unit: UnitSystem) => {
    setUnitSystemState(unit);
    localStorage.setItem('fitverse-unit', unit);
  };

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('fitverse-lang', lang);
  };

  return (
    <AppThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,
        unitSystem,
        setUnitSystem,
        language,
        setLanguage,
      }}
    >
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(AppThemeContext);
}
