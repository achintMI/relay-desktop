# Relay Desktop

The native desktop build of [Relay](https://github.com/achintMI/relay-client) — a self-hosted API client — packaged with [Tauri](https://tauri.app).

The web version of Relay is fully client-side, which means it's subject to the same CORS restrictions any browser-based tool has. This desktop build solves that: requests are sent through Tauri's native HTTP plugin (Rust, via `@tauri-apps/plugin-http`) instead of the webview's `fetch`, so they aren't subject to browser CORS enforcement at all — the same approach Postman and Insomnia's desktop apps use.

The UI itself is the same Relay frontend (React + TypeScript), copied in as-is. When run as a plain web app (`npm run dev` without Tauri), it falls back to the regular browser `fetch` automatically.

## Features

Everything in the web version — request builder with variable interpolation, collections, environments, history, auth helpers, tabs, cURL import, code export, resizable panels, command palette — plus:

- **No CORS restrictions** — requests are sent from the native Rust side, not the browser.

## Getting started

Requires Node.js 18+ and Rust (`cargo`/`rustc`).

```bash
npm install
npm run tauri dev     # launch the native app in dev mode
```

To build a distributable app for your platform:

```bash
npm run tauri build
```

Output lands in `src-tauri/target/release/bundle/`.

## Tech stack

- **React 18 + TypeScript**, built with **Vite**
- **Tauri 2** (Rust) for the native shell and window
- **@tauri-apps/plugin-http** for CORS-free requests
- zustand, CodeMirror 6, @dnd-kit, lucide-react — same as the web version

## Project structure

Same `src/` as the web version, plus:

```
src-tauri/            Rust side — window config, plugins, capabilities
  tauri.conf.json      app metadata, window size, bundle config
  capabilities/        permission scopes (http:default is scoped to allow any http(s) URL,
                        since this is a general-purpose API client hitting arbitrary hosts)
src/utils/httpClient.ts  the fetch/Tauri-http switch
```
