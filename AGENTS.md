# AGENTS.md — Reece's Player

Context for future Freebuff sessions. Read this before changing code.

## What this app is

Reece's Player is a Windows 10/11 desktop hub for retro gaming, local 4K media, and web streaming portals. It is an Electron app with a React renderer.

Supported consoles: PlayStation 2 (PCSX2), PlayStation 1 (DuckStation), GameCube/Wii (Dolphin), Atari (Stella), and Original Xbox (xemu).

- **Version:** 0.0.3
- **Stack:** Electron 33, React 18, TypeScript 5, Vite 5, Tailwind CSS 3, Framer Motion, Lucide React, hls.js, systeminformation, 7zip-bin
- **Main process:** Node/CommonJS, compiled by `tsc -p tsconfig.node.json` to `dist-electron/`
- **Renderer:** React/ES modules, built by Vite to `dist/`
- **Preload:** context-isolated bridge in `src/main/preload.ts`

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server + TypeScript watch + Electron. Waits for `dist-electron/main/main.js`. |
| `npm run build` | Type-checks renderer, compiles main/preload, builds renderer. |
| `npm run electron:start` | Build, then run Electron once. |
| `npm run package` | Build, then `electron-builder --win` (NSIS) into `release/`. |

There is no test suite. Use `npm run build` as the check for code changes.

## Folder structure

```
src/
  main/
    main.ts              Electron lifecycle, window, IPC handlers, local-media protocol, ad block
    preload.ts           contextBridge API (window.electronAPI)
    configStore.ts       JSON persistence, default settings, app root/runtimes paths
    emulatorManager.ts   Downloads, extracts, launches emulators; VC++ and controller profiles
    libraryManager.ts    ROM/media scanning and emulator process launch
    mediaEngine.ts       FFmpeg stream server, probe, subtitles, thumbnails, external mpv
    systemMonitor.ts     CPU/RAM/GPU/OS telemetry
  shared/
    types.ts             All shared types, including ElectronAPI contract
  renderer/
    App.tsx              Shell, tab routing, global state, toasts, quick menu
    components/          TitleBar, TopStatusBar, SidebarDock, DynamicBackground, GameCard, cursor
    pages/               Home, Retro Vault, Media Player, Stream Portal, Engine Setup, Settings
    hooks/               useGamepadNavigation, useSystemStats, useWeather
    utils/               uiAudio synth, cover art, SRT→VTT
    index.css            Tailwind layers, glass styles, focus ring
```

Runtime folders (not committed, in `.gitignore`):

```
runtimes/                Portable emulators, FFmpeg, mpv, gamecontrollerdb.txt
runtimes/_downloads/     Temporary archives and installers
runtimes/xemu/bios/      MCPX boot ROM, Xbox flash BIOS, xbox_hdd.qcow2
roms/                    Default ROM folders (ps2, ps1, gamecube, atari, xbox)
bios/                    BIOS files
```

## Path conventions (`app.isPackaged` vs dev)

- `getAppRootDir()` in `configStore.ts`:
  - dev: `process.cwd()`
  - packaged: the folder that contains the app executable
- `getRuntimesDir()` in `configStore.ts`:
  - dev: `<project>/runtimes`
  - packaged: `<userData>/runtimes` (writable; the install folder may be read-only)
- `ConfigStore` data file: `<userData>/reeces-player-data.json`
- Default ROM folders: `<appRoot>/roms/<platform>` (created on startup)
- Default media folder: the Windows Videos folder
- Emulator installs are portable. `portable.txt` is created next to the emulator executable.
- **PCSX2 gotcha:** PCSX2 reads the *contents* of `portable.txt` as a custom data directory. The file must be empty. A non-empty file creates a folder named after the text. `EmulatorManager` resolves the real PCSX2 data directory before writing `inis/PCSX2.ini`.
- **DuckStation gotcha:** current builds read controller bindings from `[Pad1]`, not `[Controller1]`. `[Controller1]` only holds `Type`. Write both for compatibility.
- **Dolphin gotcha:** `dolphin-emu.org/download` is behind a bot challenge. Resolve the stable tag from GitHub tags and build `https://dl.dolphin-emu.org/releases/<tag>/dolphin-<tag>-x64.7z`.
- **xemu gotcha:** xemu reads `xemu.toml`, not an INI file. Write it next to `xemu.exe` and also pass it with `-config_path`. xemu needs three system files (`sys.files.bootrom_path`, `flashrom_path`, `hdd_path`) before it can boot. Store imported copies in `runtimes/xemu/bios/`.
- **xemu input:** `[input.bindings] port1` needs an SDL GUID. When only a device name is known, omit `port1` and keep `[input] auto_bind = true` so xemu binds the first controller from `gamecontrollerdb.txt`.

## IPC architecture

- Renderer calls `window.electronAPI.<group>.<method>()`.
- Preload maps each method to `ipcRenderer.invoke('<group>:<method>', ...)`.
- Main registers matching `ipcMain.handle` calls in `registerIpcHandlers()`.
- Xbox system files: `emulators:importXboxSystemFile(kind)` opens a picker, copies the file into `runtimes/xemu/bios/`, and saves the path in settings. `emulators:applyXboxConfig(connectedIds)` rewrites `xemu.toml`. `emulators:getStatuses()` also returns `xbox: XboxSystemStatus` (exe + 3 file readiness).
- Push events use `webContents.send` and preload subscription helpers that return an unsubscribe function:
  - `system:telemetry`
  - `emulators:progress`
  - `stream:blockedCount`
  - `window:maximized`, `window:fullscreen`, `window:exitFullscreenShortcut`
  - `game:exited`
- When you add an IPC method, update all three places: `src/shared/types.ts` (`ElectronAPI`), `src/main/preload.ts`, and `src/main/main.ts`.
- The `local-media://` protocol streams local files with HTTP range support. It is registered as a privileged scheme before app ready.
- Stream Portal uses a `persist:streamportal` session and an ad-block URL pattern list in `main.ts`.

## Input architecture

- `useGamepadNavigation` is the single input layer for mouse, keyboard, and controllers.
- Every focusable control must have `data-nav-item`. The hook finds visible items, scores spatial neighbours, and moves focus with D-Pad / left stick.
- Controls inside an element with `data-nav-overlay="true"` take over navigation. Use this for modals and the Start quick menu.
- Bindings:
  - A (0): confirm / click focused item
  - B (1): back / close overlay / blur text input
  - LB (4) / RB (5): previous / next tab
  - Y (3): quick search
  - View/Select (8): fullscreen toggle
  - Start (9): quick menu
  - R3 (11): virtual cursor
  - Right stick or left stick: cursor movement when virtual cursor is on
- Keyboard arrows mirror D-Pad. Escape mirrors B. Enter activates the focused button natively.
- Mouse and keyboard focus are mirrored into the same focus ref, so switching devices does not reset the selection.
- When a text input, textarea, or select has focus, global gamepad shortcuts are paused. B blurs the field.
- Do not create separate controller layouts. One layout serves all input devices.
- `classicUiMode` disables animations, UI sounds, ambient audio, and the Xbox-style tile layout. Keep that toggle working.

## Original Xbox (xemu)

- Install: GitHub `xemu-project/xemu` latest release, asset `xemu-<version>-windows-x86_64.zip`, extracted to `runtimes/xemu/` and `runtimes/xemu/xemu.toml`.
- ROM extensions: `.iso`, `.xiso.iso`, `.xiso`, `.cso`, `.cci`.
- Required files: `mcpx_1.0.bin` (boot ROM), flash BIOS (`.bin`), `xbox_hdd.qcow2`.
- Settings keys: `xboxMcpxPath`, `xboxBiosPath`, `xboxHddPath`.
- Launch: `xemu.exe -config_path <toml> -full-screen -dvd_path <game>`. The launcher rewrites the TOML first and returns to the Retro Vault when xemu exits.
- `xemu.toml` uses `[sys.files]`, `[display]` (`renderer = 'OPENGL'`), `[display.quality] surface_scale`, `[display.window] fullscreen_on_startup`, and `[input]` / `[input.bindings]`.

## Coding rules

- TypeScript strict mode is on. `noUnusedLocals` and `noUnusedParameters` are on. Remove unused imports.
- Renderer imports shared types with `@shared/types`; main uses relative `../shared/types`.
- Use the existing glass classes (`glass-panel`, `glass-pill`) and accent CSS variables. Do not hard-code a second theme.
- Use Framer Motion for page/tile motion, but skip it in `classicUiMode`.
- Use `uiAudio` for focus/select/back/tab sounds. Do not add another audio engine.
- Keep controller and emulator config writes idempotent: preserve unrelated INI sections and comments.
- Validate downloaded executables before running them. Treat VC++ exit codes `0`, `1638`, and `3010` as success.
- Never commit `runtimes/`, `roms/`, `bios/`, `dist/`, `dist-electron/`, or `release/`.
- After changes, run `npm run build`. Report what you checked and what you could not run.
