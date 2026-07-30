/**
 * Requests made from inside the Tauri webview are still subject to browser CORS
 * unless routed through the native side. `@tauri-apps/plugin-http`'s fetch runs
 * in Rust and isn't subject to it — use that when running as a desktop app,
 * and fall back to the plain browser fetch otherwise (e.g. `npm run dev`).
 */
export async function performFetch(url: string, init: RequestInit): Promise<Response> {
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    const { fetch: tauriFetch } = await import('@tauri-apps/plugin-http');
    return tauriFetch(url, init);
  }
  return window.fetch(url, init);
}
