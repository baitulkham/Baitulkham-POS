import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'

const KEEP_KEYS = new Set(['misk-erp-token', 'misk-erp-lang']);
for (const key of Object.keys(localStorage)) {
  if (!KEEP_KEYS.has(key)) localStorage.removeItem(key);
}
sessionStorage.clear();

registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[PWA] Ready for offline use')
  },
  onNeedRefresh() {
    console.info('[PWA] New content available')
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
