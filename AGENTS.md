# AGENTS.md — Reece's Player

Context for future sessions. Read this before changing code.

## What this app is

Reece's Player is a Windows 10/11 10-foot living-room console OS and 4K multimedia hub for retro gaming, local 4K media, and web streaming portals. It is an Electron app with a React renderer, engineered around a **Ryzen 5 1600 + GT 1030 (2 GB VRAM)** baseline (`balanced-1030`) while scaling to `low-spec` iGPUs and `high-end` 4K PCs.

Supported consoles: PlayStation 2 (PCSX2), PlayStation 1 (DuckStation), GameCube/Wii (Dolphin), Atari 2600 (Stella), and Original Xbox (xemu).

- **Version:** 0.0.5
- **Stack:** Electron 33, React 18, TypeScript 5, Vite 7, Tailwind CSS 3, Framer Motion 11, Lucide React, hls.js, systeminformation, 7zip-bin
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
| `npm run package:drive` | Build NSIS installer + stage minimal USB/external-drive setup wizard bundle into `release/external-drive/`. |
| `npm run package:drive:full` | Same as above, also staging portable `runtimes/` and `bios/`. |

There is no test suite. Use `npm run build` (or `npx.cmd tsc --noEmit` + `npx.cmd tsc -p tsconfig.node.json --noEmit` in restricted sandboxes) as the check for code changes.

## Folder structure

```text
src/
  main/
    main.ts              Electron lifecycle, window, IPC handlers, local-media protocol, ad block
    preload.ts           contextBridge API (window.electronAPI)
    configStore.ts       JSON persistence, default settings, app root/runtimes/BIOS paths, bookmarks
    emulatorManager.ts   Downloads, extracts, launches emulators; VC++, BIOS, and controller profiles
    libraryManager.ts    ROM/media scanning, flushMissingRoms, clearMediaLibrary, emulator launch
    mediaEngine.ts       FFmpeg stream server (NVENC/AMF/QSV + SW fallback), probe, subtitles, mpv
    pathSecurity.ts      Authorized local media/stream path validation & traversal protection
    systemMonitor.ts     CPU/RAM/GPU/OS telemetry
  shared/
    types.ts             All shared types, including ElectronAPI contract & VirtualCursorSettings
    defaults.ts          Consolidated createBaseAppSettings(), DEFAULT_CONTROLLER_MAPPING, HARDWARE_PROFILES
  renderer/
    App.tsx              Console shell, app-launch transitions, page back-handlers, toasts, cursor HUD
    components/
      ConsoleTopBar.tsx              PS5-style Home hub top bar + status cluster
      ConsoleAppChrome.tsx           Standalone full-screen app chrome with consistent Home (B) exit
      ConsoleActionBar.tsx           10-foot context-aware bottom action bar
      ControlCenterDrawer.tsx        PS5-style Start slide-over drawer (telemetry, audio, profile, exit)
      AnimatedHeading.tsx            Reusable GPU-composited heading reveal (hero/app/section)
      HeroStage.tsx                  Full-bleed dynamic spotlight stage on Home
      ContentRail.tsx                Dense horizontally-scrolling rails (2:3, 16:9, 1:1) & modern covers
      GameCard.tsx                   Full-bleed PS5/Xbox-style edge-to-edge console game cover
      DynamicBackground.tsx          GPU-composited PS5 drifting light ribbons scaled by hardwareProfile
      VirtualCursorOverlay.tsx       GPU translate3d virtual cursor (4 styles, 4 sizes, 3 glow levels)
      XboxSystemFilesCard.tsx        Shared Xbox system-file status/import/apply card
      ControllerProfileSyncButton.tsx Shared SDL GameControllerDB + emulator profile sync button
      TitleBar.tsx, TopStatusBar.tsx, SidebarDock.tsx (preserved for classicUiMode)
    pages/               HomePage, RetroVaultPage, MediaPlayerPage, StreamPortalPage, EngineSetupPage, SettingsPage
    hooks/               useGamepadNavigation, useSystemStats, useWeather
    utils/               uiAudio (layered Web Audio Foley), coverArt, srtToVtt (.srt/.vtt/.ass)
    index.css            Obsidian/smoked-glass tokens, --ease-out curves, unified 10-foot focus ring, keyframes
external-drive/          Double-click USB installer launcher (.bat) & WinForms setup wizard (.ps1)
scripts/                 package-drive.ps1 external-drive packager
docs/                    EXTERNAL-DRIVE-SETUP.md
.agents/skills/          Local UI/UX, motion (Emil Kowalski), and canvas design guidelines
```

Runtime folders (not committed, in `.gitignore`):

```text
runtimes/                Portable emulators, FFmpeg, mpv, gamecontrollerdb.txt
runtimes/_downloads/     Temporary archives and installers
runtimes/xemu/bios/      MCPX boot ROM, Xbox flash BIOS, xbox_hdd.qcow2
roms/                    Default ROM folders (ps2, ps1, gamecube, atari, xbox)
bios/                    BIOS files (ps1/, ps2_bios/ or ps2/)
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
- **Atari gotcha:** Stella supports Atari 2600 ROMs (`.a26`, `.bin`, `.rom`, `.zip`), not Atari 5200/7800 (`.a52`/`.a78`).
- **xemu gotcha:** xemu reads `xemu.toml`, not an INI file. Write it next to `xemu.exe` and also pass it with `-config_path`. xemu needs three system files (`sys.files.bootrom_path`, `flashrom_path`, `hdd_path`) before it can boot. Store imported copies in `runtimes/xemu/bios/`.
- **xemu input:** `[input.bindings] port1` needs an SDL GUID. When only a device name is known, omit `port1` and keep `[input] auto_bind = true` so xemu binds the first controller from `gamecontrollerdb.txt`.

## IPC architecture

- Renderer calls `window.electronAPI.<group>.<method>()`.
- Preload maps each method to `ipcRenderer.invoke('<group>:<method>', ...)`.
- Main registers matching `ipcMain.handle` calls in `registerIpcHandlers()`.
- Key library maintenance handlers:
  - `library:flushMissingRoms()` — checks indexed ROMs against `fs.existsSync`, removes missing entries from Home & Retro Vault, persists, and returns `FlushMissingRomsResult` (`{ removedCount, remainingCount, games }`).
  - `library:clearMedia()` — clears the persisted local media queue cleanly (`MediaFile[]`).
- Xbox system files: `emulators:importXboxSystemFile(kind)` opens a picker, copies the file into `runtimes/xemu/bios/`, and saves the path in settings. `emulators:applyXboxConfig(connectedIds)` rewrites `xemu.toml`. `emulators:getStatuses()` also returns `xbox: XboxSystemStatus` (exe + 3 file readiness).
- Push events use `webContents.send` and preload subscription helpers that return an unsubscribe function:
  - `system:telemetry`
  - `emulators:progress`
  - `stream:blockedCount`
  - `window:maximized`, `window:fullscreen`, `window:exitFullscreenShortcut`
  - `game:exited`
- When you add an IPC method, update all three places: `src/shared/types.ts` (`ElectronAPI`), `src/main/preload.ts`, and `src/main/main.ts`.
- The `local-media://` protocol and localhost FFmpeg server validate requested file paths via `src/main/pathSecurity.ts`.
- Stream Portal uses a `persist:streamportal` session, a 5-tile saved-sites topbar + "More" overlay (no browser URL bar; site URLs are managed in `SettingsPage.tsx`), Smart TV UA switching, and an Ad/Popup Shield in `main.ts` that allows OAuth sign-in popups and same-site navigation.

## Input architecture

- `useGamepadNavigation` is the single input layer for mouse, keyboard, and controllers.
- **100% coverage rule:** Every interactive `<button>`, `<input>`, `<select>`, and `<textarea>` must have `data-nav-item`. The hook finds visible items, scores spatial neighbours (with relaxed fallback so wide rows never dead-end), and moves focus with D-Pad / left stick.
- Controls inside an element with `data-nav-overlay="true"` take over navigation. Use this for modals, Stream Portal's "More" drawer, and the Start Control Center.
- Bindings:
  - A (0): confirm / click focused item (or click under Virtual Cursor)
  - B (1): back / exit app to Home / close overlay / exit Virtual Cursor / blur text input
  - LB (4) / RB (5): previous / next app
  - Y (3): quick search
  - View/Select (8): fullscreen toggle
  - Start (9): Control Center drawer
  - **Start (9) + Select (8)** simultaneous chord (145ms window + 320ms debounce) or **R3 (11)**: toggle Virtual Cursor without misfiring Start or Select alone
  - Right stick or left stick (when Virtual Cursor is on): smooth, velocity-damped non-linear analog cursor aiming
- Virtual Cursor settings (`AppSettings.virtualCursor`) persist `size` (`small` | `medium` | `large` | `tv-xl`), `glow` (`subtle` | `balanced` | `vivid`), and `style` (`console-ring` | `modern-pointer` | `precision-dot` | `luminous-halo`).
- Keyboard arrows mirror D-Pad. Escape mirrors B. Enter activates the focused button natively.
- Mouse and keyboard focus are mirrored into the same focus ref, so switching devices does not reset the selection.
- When a text input or textarea has focus, global gamepad shortcuts are paused. B blurs the field.
- Do not create separate controller layouts. One layout serves all input devices.
- `classicUiMode` disables animations, UI sounds, ambient audio, standalone app chrome, and the modern tile layout. Keep that toggle working.

## Design & Motion Guidelines (`.agents/skills/`)

Follow the principles in `.agents/skills/` (`UI-UX Pro Max`, `Animate by Emile Kowalski`, `Canvas Design by Anthropic`) for all UI work:
- **GPU-composited properties only:** Animate `transform` and `opacity` only—never `width`/`height`/`margin`/`padding`/`top`/`left`. Never use `transition: all` or `scale(0)` entrances (start from `scale(0.95–0.985)`).
- **Curves & timing:** Use `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` and keep UI transitions `140–240ms`. Gate pointer hover lift under `@media (hover: hover) and (pointer: fine)` and ship `reduceMotion` / `classicUiMode` support with every animation.
- **10-foot living-room craft:** Enforce `>= 44px` interactive targets (`.console-btn`), unified luminous `#F8FAFC` focus shading across all `[data-nav-item]` elements, translucent smoked-glass surfaces (`.glass-panel`, `.glass-pill`), and visual-first edge-to-edge covers with minimal text.

## Original Xbox (xemu)

- Install: GitHub `xemu-project/xemu` latest release, asset `xemu-<version>-windows-x86_64.zip`, extracted to `runtimes/xemu/` and `runtimes/xemu/xemu.toml`.
- ROM extensions: `.iso`, `.xiso.iso`, `.xiso`, `.cso`, `.cci`.
- Required files: `mcpx_1.0.bin` (boot ROM), flash BIOS (`.bin`), `xbox_hdd.qcow2`.
- Settings keys: `xboxMcpxPath`, `xboxBiosPath`, `xboxHddPath`.
- Launch: `xemu.exe -config_path <toml> -full-screen -dvd_path <game>`. The launcher rewrites the TOML first and returns to the Retro Vault when xemu exits.
- `xemu.toml` uses `[sys.files]`, `[display]` (`renderer = 'OPENGL'`), `[display.quality] surface_scale` (driven by `hardwareProfile`), `[display.window] fullscreen_on_startup`, and `[input]` / `[input.bindings]`.

## Coding rules

- TypeScript strict mode is on. `noUnusedLocals` and `noUnusedParameters` are on. Remove unused imports.
- Renderer imports shared types with `@shared/types` and defaults with `@shared/defaults`; main uses relative `../shared/...`.
- Use the existing glass classes (`glass-panel`, `glass-pill`), `.console-btn`, `.console-tile`, and CSS tokens in `index.css`. Do not hard-code a second theme or discordant neon borders.
- Use Framer Motion or CSS transitions for motion, always bypassed/simplified under `reduceMotion` and `classicUiMode`.
- Use `uiAudio` for all Foley/UI sounds. Do not add another audio engine.
- Keep controller and emulator config writes idempotent: preserve unrelated INI sections and comments.
- Validate downloaded executables before running them. Treat VC++ exit codes `0`, `1638`, and `3010` as success.
- Never commit `runtimes/`, `roms/`, `bios/`, `dist/`, `dist-electron/`, or `release/`.
- After changes, run `npm run build` (or `npx.cmd tsc --noEmit` + `npx.cmd tsc -p tsconfig.node.json --noEmit`). Report what you checked and what you could not run.
