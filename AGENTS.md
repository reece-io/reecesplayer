# AGENTS.md — Reece's Player

Context for future sessions. Read this before changing code.

## What this app is

Reece's Player is a Windows 10/11 10-foot living-room console OS and 4K multimedia hub for retro gaming, local 4K cinema, dedicated web media, TV streaming portals, and instant-play browser games. It is an Electron app with a React renderer and dynamic hardware auto-optimization (`auto` mode by default, scoring actual CPU, GPU, VRAM, and RAM into `low-spec`, `balanced-1030`, `mid-range`, or `high-end` tiers while allowing manual overrides).

Supported retro consoles: PlayStation 2 (PCSX2), PlayStation 1 (DuckStation), GameCube/Wii (Dolphin), Atari 2600 (Stella), and Original Xbox (xemu).

- **Version:** 0.1.3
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
| `npm run package` | Build, then `electron-builder --win` (NSIS with custom `build/icon.ico`) into `release/`. |
| `npm run package:drive` | Clean stale Setup EXEs in `release/`, build NSIS installer, and stage USB/external-drive wizard bundle into `release/external-drive/`. |
| `npm run package:drive:full` | Same as above, also staging portable `runtimes/` and `bios/`. |

There is no test suite. Use `npm run build` (or `npx.cmd tsc --noEmit` + `npx.cmd tsc -p tsconfig.node.json --noEmit` in restricted sandboxes) as the check for code changes.

## Folder structure

```text
build/
  icon.ico               Multi-resolution Windows icon (16/32/48/64/128/256px) for NSIS, EXE & BrowserWindow
  icon.png               512x512 master app emblem
public/
  icon.png               256x256 favicon for renderer
src/
  main/
    main.ts              Electron lifecycle, BrowserWindow (with custom icon), powerSaveBlocker fullscreen, IPC handlers, local-media protocol, ad block, permission shields
    preload.ts           contextBridge API (window.electronAPI)
    profileManager.ts    Netflix-style multi-profile manager (max 3 isolated profiles, partitions & saves dirs)
    configStore.ts       JSON persistence, default settings, per-profile storage switch, fullscreenSettings, musicLibrary, surfaceMaterial, solarSystemId, xboxOneUiMode
    emulatorManager.ts   Downloads, extracts, launches emulators; VC++, BIOS, controller profiles, dynamic hardware tier
    libraryManager.ts    ROM/media scanning, flushMissingRoms, clearMediaLibrary, emulator launch
    mediaEngine.ts       FFmpeg stream server (loopback-hardened, NVENC/AMF/QSV + SW fallback), probe & thumbnail LRU caches, subtitles, mpv
    pathSecurity.ts      Authorized local media/audio/stream path validation & traversal protection
    systemMonitor.ts     Live CPU/RAM/GPU/VRAM/OS telemetry (coalesced + tier-scaled cadence) & dynamic hardware scoring
    gitUpdater.ts        Safe local Git updater (dirty-tree guard, git fetch/pull, live logs, deps/build & relaunch)
    mobileLauncher.ts    Windows Android/mobile PC launcher auto-detection (Google Play Games, BlueStacks, LDPlayer, ADB) & safe launch helper
  shared/
    types.ts             All shared types (NavTab, 11 ThemeAccent palettes, SurfaceMaterial, SolarSystemId, CyberWallpaperId, FullscreenSettings, MusicLibrarySettings, UserProfile)
    defaults.ts          Consolidated createBaseAppSettings(), DEFAULT_FULLSCREEN_SETTINGS, DEFAULT_MUSIC_LIBRARY_SETTINGS, HARDWARE_PROFILES
  renderer/
    App.tsx              Console shell, 3-stage boot (Splash -> Profile Select -> Welcome -> Home), unified Xbox Guide Settings hub, music ducking, fullscreen auto-hide cursor/bars
    components/
      AppLogo.tsx                    Sleek minimalist split-prism geometric console crest
      SplashScreen.tsx               Xbox Series X / PS5 kinetic boot choreography (~2.7s) + startup boot chime (skip anytime, reduceMotion 400ms fade)
      ProfileSelectScreen.tsx        Netflix-style "Who's Playing?" multi-profile picker (max 3 profiles, add/edit/avatar/delete)
      ProfileAvatar.tsx              Profile avatar renderer (6 crisp presets + custom image)
      WelcomeScreen.tsx              Sleek fade-in "Welcome back, <ProfileName>" greeting screen (~1.3s, skippable)
      XboxButtonGlyph.tsx            Global monochrome white Xbox button glyphs & XboxGlyphCombo (NO colored face buttons)
      XboxGuideOverlay.tsx           Unified Xbox Guide & Settings hub + authentic tabbed Xbox One Guide mode (Button 16, Home, Shift+Tab)
      XboxOneHomeDashboard.tsx       1-to-1 Xbox One Dashboard (Hero + 2x2 quick app grid + sharp 2px horizontal strips)
      ConsoleTopBar.tsx              Centered bumper-only 7-app ribbon + flat Metro Xbox One header with Profile & Gamertag (z-[55] layered cleanly above content)
      ConsoleAppChrome.tsx           Standalone full-screen app chrome with consistent Home (B) exit
      ConsoleActionBar.tsx           Spacious 10-foot context-aware bottom action bar using XboxButtonGlyph (L3 + R3 Cursor)
      ConsoleSlider.tsx              Custom 10-foot range slider with live accent fill track, mouse/keyboard/D-Pad support
      HoldConfirmButton.tsx          Hold-to-confirm button with smooth animated drain for delete/reset actions
      CrossfadeIcon.tsx              Opacity + soft-blur icon crossfade helper (opacity-only under reduceMotion)
      MonkeyEmblem.tsx               Slowly rotating HD vector monkey top-corner crest
      OnScreenKeyboard.tsx           Universal Xbox-style keyboard supporting shell inputs and embedded webviews ("Follow UI Default")
      EmulatorLaunchOverlay.tsx      Full-screen loading overlay shown while launching emulators & BIOS
      TileArtwork.tsx                Minimalist high-res dark studio console cover art & iconic brand emblems (supports bannerMode for HeroStage)
      ControlCenterDrawer.tsx        PS5-style Start slide-over drawer (telemetry, audio, profile, exit)
      AnimatedHeading.tsx            Reusable GPU-composited heading reveal (hero/app/section)
      HeroStage.tsx                  Full-bleed dynamic editorial spotlight stage on Home (integrates TileArtwork bannerMode)
      ContentRail.tsx                Dense horizontally-scrolling rails (2:3, 16:9, 1:1) with content-visibility: auto
      GameCard.tsx                   Full-bleed PS5/Xbox-style edge-to-edge console game cover
      SolarSystemBackground.tsx      High-res 60 FPS moving space engine with 4 real astronomical solar systems (Sol, TRAPPIST-1, Alpha Centauri, Kepler-186)
      SolarSystemExplorer.tsx        Interactive 3D perspective orbital explorer + astronomical fact guide (Sol, TRAPPIST-1, Alpha Centauri, Kepler-186)
      DynamicBackground.tsx          8 GPU-scaled engines + 6 animated Cyber/Sci-Fi wallpapers + Custom Wallpaper (DPR capped at 1, auto-paused)
      VirtualCursorOverlay.tsx       Zero-render GPU translate3d virtual cursor + bottom Xbox Guide/Cursor bar with 7s auto-hide, bottom-edge cursor reveal & inline first-time helper
      XboxSystemFilesCard.tsx        Shared Xbox system-file status/import/apply card
      ControllerProfileSyncButton.tsx Shared SDL GameControllerDB + emulator profile sync button
      TitleBar.tsx, TopStatusBar.tsx, SidebarDock.tsx (preserved for classicUiMode)
    pages/
      HomePage.tsx           Full-app animated hub (HeroStage with high-res banners + Quick Apps, Continue, Retro Consoles, 4K Cinema, Streaming Portals)
      RetroVaultPage.tsx     Retro vault with internal Engine & BIOS Setup button and unconfigured-console TileArtwork setup callouts
      MediaPlayerPage.tsx    4K Local Library (FFmpeg/mpv/subtitles/Clean) + Dedicated Web Media (zero browser chrome)
      StreamPortalPage.tsx   Centered maximized viewport + collapsible Sites & Controls overlay (Y), Smart TV Layout, Ad Shield, Widevine notice
      BrowserGamesPage.tsx   Full Browser Games portal (Top 5 free web game sites) with Native Gamepad, Arrows/WASD Controller Bridge, L3+R3 Cursor & fullscreen Y menu
      MobileGamesPage.tsx    Mobile Games hub (Touch/Mobile Web portals, Pixel Mobile UA, Phone/Tablet framing, Google Play Games/BlueStacks/LDPlayer/ADB launcher & per-profile shortcuts)
      EngineSetupPage.tsx    Portable emulator/FFmpeg/mpv downloader, BIOS/Xbox setup, targeted console jump
      SettingsPage.tsx       Full-screen decluttered 9-section Settings tab & Xbox Guide sub-pages (ordered most->least important) with burst-glow deep links, minimal Dark/Light UI mode & centered scroll clearance
    hooks/               useGamepadNavigation (real-OS webview mouse cursor, strict fullscreen game isolation, non-trapping text inputs, L3+R3 cursor, Right Stick scroll, analogCameraMode), useSystemStats, useWeather
    data/                solarSystemFacts.ts (astronomical metrics & facts for Sol, TRAPPIST-1, Alpha Centauri, Kepler-186)
    utils/               uiAudio (10 432Hz songs + Pure Sanctuary incl. 5 Minecraft-style piano themes + shared reverb + configurable 1.0–6.0s fades), cyberWallpapers, coverArt, srtToVtt
    index.css            Console surface materials (matte, carbon, ceramic, OLED, PS3 clear glass, smoked), 1-to-1 Xbox One UI tokens, 11 palettes, custom sliders, burst-glow keyframes
scripts/
  package-drive.ps1      External-drive packager (auto-cleans stale Setup EXEs in release/ and stages release/external-drive/)
  generate-icon.mjs      Zero-dependency generator for build/icon.ico, build/icon.png & public/icon.png
  installer-template/    Source templates for USB bundle (Setup-Reeces-Player.bat, setup-wizard.ps1, README.txt)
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
  - `library:downloadRom(platform, url)` / `library:cancelRomDownload()` — downloads direct `http://`/`https://` ROM files into the selected platform's ROM directory with filename sanitization, redirect checks, atomic `.part` writes, live `library:romDownloadProgress` events, and automatic rescan.
  - `library:updateGameCovers()` — queries Libretro Thumbnails `Named_Boxarts` per console, caches `.png`/`.jpg` covers under `configStore.getCoversDir()`, and streams `library:coverUpdateProgress`.
  - `game:getRunning` / `game:resumeRunning` / `game:minimizeRunning` / `game:closeRunning` / `game:focusAppForGuide` / `game:clearGuideTopmost` — tracks live emulator PIDs and supports global Xbox Guide (`16` / `Shift+Tab` / `Alt+Home`) overlay controls during gameplay (`Resume`, `Minimize`, `Close`).
  - `stream:openExternalUrl(url)` — opens a validated `http:`/`https:` URL in the user's default OS browser.
- Hardware optimization handler:
  - `system:getHardwareReport()` — returns `HardwareOptimizationReport` (detected CPU/GPU/VRAM/RAM/OS, effective tier, auto-tuned parameters, and performance expectations).
- Xbox system files: `emulators:importXboxSystemFile(kind)` opens a picker, copies the file into `runtimes/xemu/bios/`, and saves the path in settings. `emulators:applyXboxConfig(connectedIds)` rewrites `xemu.toml`. `emulators:getStatuses()` also returns `xbox: XboxSystemStatus` (exe + 3 file readiness).
- Push events use `webContents.send` and preload subscription helpers that return an unsubscribe function:
  - `system:telemetry`
  - `emulators:progress`
  - `stream:blockedCount`
  - `window:maximized`, `window:fullscreen`, `window:exitFullscreenShortcut`
  - `game:started`, `game:exited`, `game:globalGuideTrigger`, `library:romDownloadProgress`, `library:coverUpdateProgress`
- When you add an IPC method, update all three places: `src/shared/types.ts` (`ElectronAPI`), `src/main/preload.ts`, and `src/main/main.ts`.
- The `local-media://` protocol and localhost FFmpeg server validate requested file paths via `src/main/pathSecurity.ts`.
- Stream Portal, Browser Games (Beta), and 4K Player's Dedicated Web Media share the `persist:streamportal` session (Ad Shield, OAuth sign-in popups, Smart TV layout switching).

## Input architecture

- `useGamepadNavigation` is the single input layer for mouse, keyboard, and controllers.
- **100% coverage rule:** Every interactive `<button>`, `<input>`, `<select>`, and `<textarea>` must have `data-nav-item`. Purely visual bumper badges (`LB`/`RB` in `ConsoleTopBar.tsx`) MUST remain non-interactive `<span>` elements (`pointer-events-none`, `aria-hidden="true"`, NO `data-nav-item`).
- **4-tier spatial navigation & per-page focus memory:** `findNextFocus` scores edge gaps, orthogonal overlap, and logical container affinity to avoid diagonal jumps, while `pageKey` + element fingerprinting preserve and restore the user's highlighted control across page entries, re-renders, and overlay closes.
- Controls inside an element with `data-nav-overlay="true"` take over navigation (modals, Stream Portal menu, Browser Games menu, Xbox Guide Menu, Start Control Center).
- Bindings:
  - A (0): confirm / click focused item (or click under Virtual Cursor)
  - B (1): back / exit sub-page / exit app to Home / close overlay / exit Virtual Cursor / blur text input
  - LB (4) / RB (5): previous / next top-level app tab (`Home`, `Retro Vault`, `4K Media`, `Stream Portal`, `Browser Games`, `Settings`)
  - Y (3): context quick action (Sites & Controls menu in Stream Portal, Games & Controls menu in Browser Games, Quick Search elsewhere)
  - View/Select (8): fullscreen toggle (immediate)
  - Menu/Start (9): Control Center drawer (immediate)
  - **Guide (16)** or keyboard `Home` / `Shift+Tab`: global Xbox Guide Main Menu overlay
  - **L3 (10) + R3 (11)** simultaneous thumbstick-click chord (`220ms` window + `340ms` debounce + full-release latch): toggle Virtual Cursor
  - **Left Stick:** velocity-damped non-linear Virtual Cursor aiming when Virtual Cursor is ON; spatial focus navigation when OFF
  - **Right Stick:** smooth frame-rate-independent global page / rail / overlay / webview scrolling (vertical & horizontal, works whether Virtual Cursor is ON or OFF)
- Virtual Cursor settings (`AppSettings.virtualCursor`) persist `size` (`small` | `medium` | `large` | `tv-xl`), `glow` (`subtle` | `balanced` | `vivid`), and `style` (`console-ring` | `modern-pointer` | `precision-dot` | `luminous-halo`).
- Keyboard arrows mirror D-Pad. Escape mirrors B. Enter activates the focused button natively.
- When a text input or textarea has focus, global gamepad shortcuts are paused. B blurs the field.
- `classicUiMode` disables animations, UI sounds, ambient audio, standalone app chrome, and the modern tile layout. Keep that toggle working.

## Design, Motion & Audio Guidelines (`.agents/skills/`)

Follow the principles in `.agents/skills/` (`UI-UX Pro Max`, `Animate by Emile Kowalski`, `Canvas Design by Anthropic`) for all UI work:
- **GPU-composited properties only:** Animate `transform` and `opacity` only—never `width`/`height`/`margin`/`padding`/`top`/`left`. Never use `transition: all` or `scale(0)` entrances (start from `scale(0.95–0.985)`).
- **Curves & timing:** Use `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` and keep UI transitions `140–240ms`. Gate pointer hover lift under `@media (hover: hover) and (pointer: fine)` and ship `reduceMotion` / `classicUiMode` support with every animation.
- **Monochrome Xbox glyphs:** Always render controller hints via `XboxButtonGlyph` / `XboxGlyphCombo` in pure white (`#FFFFFF` / `#F8FAFC`) with sculpted dark shadow depth—never colored face buttons or plain-text `[A]`/`[B]` brackets.
- **10-foot living-room craft:** Enforce `>= 44px` interactive targets (`.console-btn`), unified luminous focus shading driven by CSS tokens in `index.css`, accent-tinted smoked glass / optional PS3 Full Glass & Reflections (`data-ps3-glass="true"`), isolated per-heading Settings panels with `.settings-icon-badge` icons, and bespoke `TileArtwork` covers on all non-game tiles.
- **Pure 432Hz ambient synth & classy Foley (`uiAudio.ts`):** Every single ambient synth pitch uses `midiTo432Hz(midi) = 432 * Math.pow(2, (midi - 69) / 12)` with zero 440Hz or off-432Hz detune. Use `uiAudio.setDuckReason(reason, active)` whenever video playback, dedicated web media, Stream Portal, Browser Games, or an emulator runs so the synth smoothly fades to 0% and recovers cleanly afterward.

## Original Xbox (xemu)

- Install: GitHub `xemu-project/xemu` latest release, asset `xemu-<version>-windows-x86_64.zip`, extracted to `runtimes/xemu/` and `runtimes/xemu/xemu.toml`.
- ROM extensions: `.iso`, `.xiso.iso`, `.xiso`, `.cso`, `.cci`.
- Required files: `mcpx_1.0.bin` (boot ROM), flash BIOS (`.bin`), `xbox_hdd.qcow2`.
- Settings keys: `xboxMcpxPath`, `xboxBiosPath`, `xboxHddPath`.
- Launch: `xemu.exe -config_path <toml> -full-screen -dvd_path <game>`. The launcher rewrites the TOML first and returns to the Retro Vault when xemu exits.
- `xemu.toml` uses `[sys.files]`, `[display]` (`renderer = 'OPENGL'`), `[display.quality] surface_scale` (driven by resolved hardware tier), `[display.window] fullscreen_on_startup`, and `[input]` / `[input.bindings]`.

## Mandatory Release, Versioning & Git Push Checklist (Enforced Every Update)

**STRICT RULE FOR EVERY UPDATE BEFORE PUSHING TO GIT:** Whenever Reece's Player changes meaningfully or bumps to a new version (e.g. `0.1.3` -> `0.1.4`), you **MUST** complete every item below together before pushing to Git:

1. `package.json` — bump `"version"`
2. `package-lock.json` — bump BOTH root `"version"` AND `"packages": { "": { "version": ... } }`
3. Main & Renderer version strings & User-Agents:
   - `src/main/emulatorManager.ts` (`ReecesPlayer-Hub/<version>`)
   - `src/main/libraryManager.ts` (`DOWNLOAD_USER_AGENT`)
   - Visible UI version strings & comments (`src/renderer/App.tsx`, `src/renderer/pages/HomePage.tsx`, etc. — verify via repository scan for the previous version string)
4. Installer template headers & titles:
   - `scripts/installer-template/setup-wizard.ps1`
   - `scripts/installer-template/README.txt`
5. User-facing Documentation & Changelog (keep in sync with every change):
   - `CHANGELOG.md` — add a clear new top version section summarizing all changes
   - `README.md` — update version and plain-language feature/install documentation for everyday users
   - `docs/EXTERNAL-DRIVE-SETUP.md` — update version header and Setup `.exe` filename
   - `AGENTS.md` — update `- **Version:**` and any architectural/component changes
6. Verification & Packaging hygiene:
   - Run `npx.cmd tsc --noEmit` and `npx.cmd tsc -p tsconfig.node.json --noEmit` (0 errors) and verify `data-nav-item` coverage.
   - Check `git status` so no build artifacts (`dist/`, `dist-electron/`, `release/`) or stray temp files are left staged/unintended.
   - When packaging installers, run `npm.cmd run package:drive` (or `package:drive:full`) so `scripts/package-drive.ps1` purges older `*Setup*.exe` / `.blockmap` files cleanly.

### Git Commit Messages

**STRICT RULE FOR EVERY GIT COMMIT:** Always write a clear, descriptive conventional commit title (for example, `fix(ui): remove extra settings banner, stop music on movie play, and add minimal light/dark mode`) paired with a concise multi-line body summarizing what changed and why. Never commit with vague one-word titles like `update`, `fix`, or `changes`.

## Coding rules

- TypeScript strict mode is on. `noUnusedLocals` and `noUnusedParameters` are on. Remove unused imports.
- Renderer imports shared types with `@shared/types` and defaults with `@shared/defaults`; main uses relative `../shared/...`.
- Use the existing glass classes (`glass-panel`, `glass-pill`), `.console-btn`, `.console-tile`, `ConsoleSlider`, `TileArtwork`, and CSS tokens in `index.css`. Do not hard-code a second theme or discordant neon borders.
- Use Framer Motion or CSS transitions for motion, always bypassed/simplified under `reduceMotion` and `classicUiMode`.
- Use `uiAudio` for all Foley/UI sounds and pure 432Hz ambient pads. Do not add another audio engine.
- Keep controller and emulator config writes idempotent: preserve unrelated INI sections and comments.
- Validate downloaded executables before running them. Treat VC++ exit codes `0`, `1638`, and `3010` as success.
- Never commit `runtimes/`, `roms/`, `bios/`, `dist/`, `dist-electron/`, or `release/`.
- After changes, run `npm run build` (or `npx.cmd tsc --noEmit` + `npx.cmd tsc -p tsconfig.node.json --noEmit`). Report what you checked and what you could not run.
