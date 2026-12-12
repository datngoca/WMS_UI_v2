import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css';

import { App } from "./app";

// Tự động tải lại 1 lần khi trình duyệt giữ chunk cũ sau khi server vừa deploy bản mới
const CHUNK_RELOAD_KEY = "wms_chunk_reload_at";
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
  if (Date.now() - last > 10_000) {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    window.location.reload();
  }
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore service worker registration errors in unsupported contexts
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
