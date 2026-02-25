// src/stores/globalStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Language = 'zh' | 'en';
type ThemeMode = 'light' | 'dark';

interface GlobalState {
  language: Language;
  themeMode: ThemeMode;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
}

export const useGlobalStore = create<GlobalState>()(
  persist(
    (set) => ({
      language: 'zh',
      themeMode: 'light',
      setLanguage: (lang) => set({ language: lang }),
      toggleTheme: () => set((state) => ({ 
        themeMode: state.themeMode === 'light' ? 'dark' : 'light' 
      })),
    }),
    { name: 'global-settings' }
  )
);
