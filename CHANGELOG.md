# Changelog — Reece's Player

All notable changes to **Reece's Player** are documented in this file.

---

## [0.0.5] — 2026-12-15

### Standalone Console App-Launch Experience & 10-Foot UI Scale
- Added `ConsoleAppChrome` (`src/renderer/components/ConsoleAppChrome.tsx`) so opening Retro Vault, 4K Media Player, Stream Portal, Engine Setup, or System Settings feels like launching a standalone full-screen console app with a consistent top-left **`Home (B)`** exit badge and dedicated app identity chrome.
- Added GPU-composited app-launch zoom/fade transitions (`200ms`, `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`) and a brief `220ms` app-identity launch splash sheen (bypassed in `reduceMotion` / `classicUiMode`).
- Added reusable `AnimatedHeading` (`src/renderer/components/AnimatedHeading.tsx`) for damped, GPU-composited hero, app, and section heading reveals.
- Scaled typography, tiles, and `.console-btn` targets (`min-height: 44px`) for effortless across-the-room 4K TV readability, and upgraded the global `[data-nav-item]` focus ring with layered console shading, specular rim, soft outer glow, and damped Z-axis lift.

### Modern Console Game Covers
- Redesigned Home game tiles (`ContentRail.tsx`, `HomePage.tsx`) and `GameCard.tsx` into full-bleed, edge-to-edge PS5 / Xbox Series X style covers with refined bottom gradient scrims, translucent platform pills, sculptural titles, and crisp focus elevation.

### Controller Navigation & Virtual Cursor Overhaul
- Verified **100% `data-nav-item` coverage** across every interactive button, input, select, and textarea in `src/renderer/`.
- Added simultaneous **`Start + Select` (Back/View) chord** (`145ms` chord window + `320ms` debounce) to toggle Virtual Cursor without falsely triggering Control Center (`Start`) or Fullscreen (`Select`), while keeping `R3` as an alternate toggle and adding a live **Virtual Cursor Active** HUD pill + toast notification.
- Reworked analog Virtual Cursor physics with radial deadzone, non-linear precision curve (`Math.pow(normMag, 1.85)`), delta-time normalization, and exponential velocity damping for smooth, controlled TV aiming.
- Added persisted **Virtual Cursor Customization** in System Settings (`AppSettings.virtualCursor`):
  - **Size:** `Small` (24px), `Medium` (32px), `Large` (42px), `TV XL` (54px)
  - **Shading & Glow:** `Subtle`, `Balanced`, `Vivid`
  - **Style:** `Console Ring`, `Modern Pointer`, `Precision Dot`, `Luminous Halo` (GPU-composited via `translate3d`)

### Console-Native Stream Portal & Settings URL Manager
- Removed the large Stream Portal header banner and browser URL address bar from `StreamPortalPage.tsx`.
- Replaced browser chrome with a **5-Tile Saved Sites Topbar** plus a **"More (+N sites)"** tile opening a glassy `data-nav-overlay="true"` drawer (fully D-Pad navigable, closes cleanly via `B` / `Esc` without exiting Stream Portal).
- Added a full **Connected Streaming Sites** section in `SettingsPage.tsx` (add, inline edit, pin to #1 / reorder to choose Topbar `#1–#5`, toggle Smart TV UA, toggle Home visibility, and remove) and fixed `ConfigStore` bookmark normalization so custom ordering and deletions persist across restarts.

### Library & Media Queue Maintenance
- Added **`library:flushMissingRoms`** IPC action (`LibraryManager.flushMissingRoms()`) and a controller-accessible **Flush Missing ROMs** button with inline 2-step confirmation and toast feedback in System Settings to clear deleted/moved ROMs from both Home and Retro Vault.
- Added **`library:clearMedia`** IPC action (`LibraryManager.clearMediaLibrary()`) and a controller-accessible **Clean** button in `MediaPlayerPage.tsx` that stops playback, destroys HLS sessions, revokes subtitle object URLs, unducks UI audio, and clears the persisted media queue.

---

## [0.0.4] — 2026-12-15

### PS5 / Netflix TV 10-Foot Console UI Overhaul
- Introduced the dark obsidian & layered smoked-glass design system (`#07090E` canvas, translucent `.glass-panel` / `.glass-pill` surfaces with 1px specular top edges, TV safe-zone spacing, and hardware-profile-aware backdrop blur).
- Replaced desktop sidebar navigation in default console mode with `ConsoleTopBar` (LB/RB bumper switching + compact living-room status cluster) and a context-aware `ConsoleActionBar` footer while keeping `classicUiMode` fully functional.
- Built `HeroStage` and horizontally-scrolling `ContentRail` components (`2:3`, `16:9`, and `1:1` tile rails) and redesigned `HomePage` around a full-bleed hero spotlight + categorized rails.
- Added PS5-style `ControlCenterDrawer` quick overlay (`Start` button) with focus trapping, live telemetry, audio/ambient controls, hardware profile cycling, and system shortcuts.
- Upgraded `uiAudio` into a layered Web Audio Console Foley engine (`playNavHorizontal`, `playNavVertical`, `playTabSwitch`, `playConfirm`, `playBack`, `playToast`, `playError`).
- Upgraded `DynamicBackground` to GPU-composited PS5 silk light ribbons with per-tab parallax/tinting, live Home ambient tinting, hardware profile scaling, and immediate freeze under `reduceMotion` / `classicUiMode`.
- Unified focus rings and removed discordant neon/cyan glows across all views.

---

## [0.0.3] — 2026-12-15

### Foundation, Hardware Profiles & BIOS Setup
- Added `src/shared/defaults.ts` consolidating default `AppSettings` and `HARDWARE_PROFILES` (`low-spec`, `balanced-1030` tuned for Ryzen 5 1600 + GT 1030 2 GB VRAM, and `high-end`).
- Fixed Quick Menu vs. Quick Search controller binding mismatch, added `data-nav-item` to window controls, and enforced `classicUiMode` / `reduceMotion` across Framer Motion animations.
- Wired PS1 (DuckStation) and PS2 (PCSX2) project `bios/` path configuration cleanly without breaking portable installs.

### 4K Media Player Hardening
- Stabilized keyboard shortcut listeners in `MediaPlayerPage.tsx` and added `←` / `→` (±10s) seeking alongside `Space` play/pause.
- Fixed subtitle track reset on media switch and preserved `playbackRate` across transcode/stream reloads.
- Extended `srtToVtt.ts` to convert `.ass` subtitles (dialogue lines, ASS timestamps, override tag stripping, `\N` breaks) alongside `.srt` and `.vtt`.
- Wired `preferExternalMpv` in Settings with fallback feedback and added hardware-accelerated FFmpeg encoder detection (`nvenc`, `amf`, `qsv`) with software fallback in `mediaEngine.ts`.

### Retro Gaming Station Completion
- Implemented real Stella (Atari 2600) controller configuration and aligned Atari 2600 ROM scanning/labels cleanly.
- Deduplicated Xbox system file setup and SDL controller sync UI into `XboxSystemFilesCard.tsx` and `ControllerProfileSyncButton.tsx`, wired `emulators:applyXboxConfig`, and cleaned legacy runtime artifacts.

### Stream Portal & Security Hardening
- Fixed `StreamPortalPage` URL snap-back bug so Home deep-links work while allowing free portal navigation afterward.
- Added Smart TV User-Agent switching (YouTube TV), refined `setWindowOpenHandler` popup handling (distinguishing ad popups from OAuth sign-in windows and same-site navigation), and added Widevine DRM notices.
- Added `src/main/pathSecurity.ts` to harden `local-media://` and localhost FFmpeg endpoints against path traversal and overly permissive cross-origin access.
- Configured `asarUnpack` for `7zip-bin` and `signAndEditExecutable: false` in `package.json`, tightened CSP in `index.html`, and documented weather/Dolphin fallbacks.

### External Drive Installer & Setup Wizard
- Created `external-drive/Setup-Reeces-Player.bat`, `external-drive/setup-wizard.ps1`, `scripts/package-drive.ps1` (`npm run package:drive` / `package:drive:full`), and `docs/EXTERNAL-DRIVE-SETUP.md`.

---

## [0.0.2] — Earlier Iteration
- Added Original Xbox (`xemu`) portable runtime installer, `xemu.toml` generator, and 3-file system readiness checks (`mcpx_1.0.bin`, Flash BIOS, `xbox_hdd.qcow2`).
- Added FFmpeg/mpv universal media runtime downloads, localhost FFmpeg live streaming server, seek thumbnails, and embedded subtitle extraction.
- Added Stream Portal `persist:streamportal` session, Ad Shield request filter, and borderless fullscreen mode.

---

## [0.0.1] — Initial Prototype
- Initial Electron + React + TypeScript desktop hub with PCSX2, DuckStation, Dolphin, and Stella scanning/launchers, `local-media://` HTML5 playback, weather/telemetry status bar, and early XInput gamepad navigation.
