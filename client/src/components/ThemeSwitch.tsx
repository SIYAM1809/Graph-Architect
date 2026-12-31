'use client';
import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

function subscribe(refresh: () => void) {
  function sync(e: StorageEvent) {
    if (e.key === 'ga.theme' || e.key === null) {
      document.documentElement.dataset.theme =
        e.newValue === 'light' ? 'light' : 'dark';
      refresh();
    }
  }
  window.addEventListener('storage', sync);
  window.addEventListener('themechange', refresh);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener('themechange', refresh);
  };
}

export function useLight() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === 'light',
    () => false,
  );
}

export default function ThemeSwitch() {
  const light = useLight();
  const label = light ? 'Dark mode' : 'Light mode';
  return (
    <button
      className="theme-switch"
      title={label}
      aria-label={label}
      onClick={() => {
        const theme = light ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        try {
          localStorage.setItem('ga.theme', theme);
        } catch {}
        window.dispatchEvent(new Event('themechange'));
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
