import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import { AppProvider } from './state/AppContext';
import { initSupabaseSync } from './services/supabaseSync';
import { mergeImportedData } from './services/importedData';
import './index.css';

// Se l'archiviazione del browser non è disponibile (es. frame isolati), usa una memoria temporanea.
for (const name of ['localStorage', 'sessionStorage'] as const) {
  try {
    window[name].setItem('tc:probe', '1');
    window[name].removeItem('tc:probe');
  } catch {
    const m = new Map<string, string>();
    const mem = {
      get length() { return m.size; },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, String(v)),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
    };
    try {
      Object.defineProperty(window, name, { value: mem, configurable: true });
    } catch {
      /* ignora */
    }
  }
}

// VITE_ROUTER=hash per l'hosting statico senza riscrittura degli URL (es. anteprima pubblicata).
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

void initSupabaseSync().catch((e) => console.warn('Supabase non inizializzato', e));
void mergeImportedData();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Router>
      <AppProvider>
        <App />
      </AppProvider>
    </Router>
  </React.StrictMode>,
);
