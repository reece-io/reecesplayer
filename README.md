# Reece's Player (`v0.0.5`)

A 10-foot living-room console OS and 4K multimedia hub for Windows 10/11, engineered for smooth 60 FPS couch navigation on a **Ryzen 5 1600 + GT 1030 (2 GB VRAM)** baseline while scaling gracefully to low-spec iGPUs and high-end 4K rigs.

Built with **Electron 33**, **React 18**, **TypeScript 5**, **Tailwind CSS 3**, and **Framer Motion**, Reece's Player unifies five retro console emulators, a universal local 4K video engine, and a controller-friendly Smart TV streaming hub inside a single obsidian-and-glass console shell.

---

## Key Features

### Standalone Console Shell & 10-Foot Living-Room UI
* **Full-Screen App-Launch Experience:** Launching Retro Vault, 4K Media Player, Stream Portal, Engine Setup, or System Settings swaps the Home hub bar for a dedicated `ConsoleAppChrome` header with a consistent **`Home (B)`** exit badge, GPU-composited launch transition, and brief app-identity splash sheen (bypassed in `reduceMotion` / `classicUiMode`).
* **Full-Bleed Dynamic Hero & Modern Console Covers:** Edge-to-edge PS5 / Xbox Series X style game cover tiles on Home (`HeroStage`, `ContentRail`, `GameCard`) with subtle platform pills, sculptural typography, and live ambient background color tinting on focus.
* **PS5-Inspired Dynamic Background:** GPU-composited (`transform: translate3d`) drifting light ribbons that automatically scale layer count and blur complexity across Hardware Profiles (`low-spec`, `balanced-1030`, `high-end`) and freeze immediately under `Animations: Reduced` or `Classic UI Mode`.
* **Animated Headings & Layered Foley Audio:** Reusable `AnimatedHeading` reveals using GPU-only `transform`/`opacity` with `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, paired with synthesized Web Audio console foley (`uiAudio`: directional nav ticks/thuds, tab sweeps, confirm chimes, back sweeps, and optional ambient pad).
* **Control Center Drawer (`Start`):** Slide-over PS5-style quick panel with live CPU/RAM/controller telemetry, UI Foley/Ambient toggles, volume slider, instant Hardware Profile cycling, Fullscreen, Virtual Cursor, and **Exit App to Home**.
* **Classic UI Revert Mode:** One-click toggle in System Settings restores the lightweight sidebar layout and disables animations, dynamic background motion, and UI audio.

### Retro Gaming Vault (5 Consoles)
Portable, automated runtime management (`./runtimes/`) with automatic `gamecontrollerdb.txt` sync, portable controller profile injection, and BIOS configuration:

| Console | Emulator | Supported Extensions | Notes |
| --- | --- | --- | --- |
| **PlayStation 2** | PCSX2 | `.iso`, `.chd`, `.bin`, `.cue`, `.cso`, `.gz` | Uses `bios/ps2_bios` or `bios/ps2`; empty `portable.txt` |
| **PlayStation 1** | DuckStation | `.chd`, `.cue`, `.bin`, `.iso`, `.pbp`, `.m3u` | Writes `[Pad1]` + `[Controller1]`; uses `bios/ps1` |
| **GameCube / Wii** | Dolphin | `.rvz`, `.gcz`, `.iso`, `.ciso`, `.wia`, `.wbfs`, `.dol` | Auto-resolves stable GitHub release tags |
| **Atari 2600** | Stella | `.a26`, `.bin`, `.rom`, `.zip` | Real Stella input profile configuration (2600 only) |
| **Original Xbox** | xemu | `.iso`, `.xiso`, `.cso`, `.cci` | Manages `xemu.toml` + `mcpx_1.0.bin`, Flash BIOS, `xbox_hdd.qcow2` |

* **Flush Missing ROMs:** One-click library cleanup in System Settings (`library:flushMissingRoms`) scans indexed titles against disk and clears deleted/moved ROMs from both Home and Retro Vault.

### 4K Local Media Player
* **Hardened `local-media://` Protocol & Localhost FFmpeg Server:** Streams local MP4/MKV/AVI/MOV/WMV/FLV/WebM/TS/M3U8 files with HTTP byte-range seeking, path-authorization security (`pathSecurity.ts`), and strict localhost origin checks.
* **Hardware-Accelerated Transcoding:** Supports `h264_nvenc`, `hevc_nvenc`, `h264_amf`, and `h264_qsv` when available, with automatic fallback to hardware-profile-tuned software encoding (`ultrafast`/`veryfast`).
* **Subtitles, Tracks & Seek Previews:** Multi-audio track switching, embedded + external `.srt`, `.vtt`, and `.ass` subtitle conversion (`srtToVtt.ts`), hover seek thumbnails, persistent playback speed across reloads, and `Space` / `←` `→` (±10s) keyboard shortcuts.
* **External Native `mpv` HDR:** Optional `preferExternalMpv` setting in System Settings launches local 4K/HDR files directly in portable `mpv` (`hwdec=auto`) with graceful built-in fallback.
* **Clean Queue Button:** Stops active playback, destroys HLS sessions, revokes subtitle blob URLs, unducks UI audio, and clears the persisted media queue (`library:clearMedia`).

### Console-Native Stream Portal
* **5-Tile App Topbar + "More" Overlay (No Browser Chrome):** Reclaims full screen real estate with up to 5 pinned site tiles directly in the topbar and a D-Pad navigable **"More"** overlay (`data-nav-overlay="true"`, closes cleanly via `B` / `Esc`) for additional saved sites.
* **Settings URL Manager:** Add, inline-edit, reorder/pin (controlling Topbar `#1–#5` vs. `More Drawer`), toggle Smart TV User-Agent, toggle Home visibility, and remove connected streaming sites in **System Settings → Connected Streaming Sites**.
* **Smart TV User-Agent & Ad/Popup Shield:** Automatically applies a Tizen Smart TV user-agent for TV portals (such as YouTube TV), blocks ad/tracker popups while allowing OAuth sign-in popups and same-site links, and displays a clear **Widevine DRM Notice** on DRM-protected services (Netflix, Prime Video, Disney+, etc., noting that standard Electron builds do not bundle Widevine CDM).

### Unified Controller Navigation & Virtual Cursor
100% of interactive controls across every view carry `data-nav-item` and share a single layered luminous focus ring (`#F8FAFC`) with spatial D-Pad / Left Stick navigation:

| Controller Input | Keyboard Equivalent | Action |
| --- | --- | --- |
| **D-Pad / Left Stick** | `Arrow Keys` | Spatial 2D focus navigation (`←`/`→` adjusts sliders & selects) |
| **A / Cross** | `Enter` | Confirm / Launch / Click |
| **B / Circle** | `Escape` | Exit App to Home / Close Overlay / Exit Virtual Cursor / Blur Input |
| **LB / RB** | — | Switch App / Hub |
| **Y / Triangle** | — | Quick Search (Retro Vault filter) |
| **Start / Options** | — | Toggle Control Center Drawer |
| **Select / View / Back** | `F11` | Toggle Fullscreen |
| **Start + Select** (or **R3**) | — | Toggle **Virtual Cursor** (debounced chord, does not misfire Start) |
| **Stick + A / LT / RT** *(Cursor ON)* | Mouse | Damped non-linear analog cursor aiming, click, and scroll |

* **Virtual Cursor Customization (System Settings):** Choose **Size** (`Small`, `Medium`, `Large`, `TV XL`), **Shading & Glow** (`Subtle`, `Balanced`, `Vivid`), and **Style** (`Console Ring`, `Modern Pointer`, `Precision Dot`, `Luminous Halo`).

---

## Hardware Profiles

| Profile | Target Hardware | xemu Scale | FFmpeg Preset / CRF | Glass Blur / Motion |
| --- | --- | --- | --- | --- |
| `low-spec` | Integrated GPU · 4–8 GB RAM | `1x` | `ultrafast` · CRF 24 | Low blur (6px) · Static BG |
| `balanced-1030` *(Default)* | **Ryzen 5 1600 + GT 1030 (2 GB VRAM)** | `1x` | `ultrafast` · CRF 20 | Balanced (14px) · 2 GPU ribbons |
| `high-end` | Modern dGPU (6 GB+ VRAM) · 16 GB+ RAM | `2x` | `veryfast` · CRF 18 | Full (22px) · 3 GPU ribbons |

---

## Tech Stack

* **Desktop Runtime:** Electron 33 (`contextIsolation: true`, `nodeIntegration: false`)
* **Frontend:** React 18, TypeScript 5 (strict mode), Vite 7, Tailwind CSS 3, Framer Motion 11, Lucide React
* **Media & System:** `hls.js`, `systeminformation`, `7zip-bin`, portable FFmpeg / FFprobe / mpv
* **Packaging:** `electron-builder` (Windows NSIS) + custom PowerShell External Drive Setup Wizard

---

## Directory Structure

```text
src/
  main/
    main.ts                    Electron lifecycle, IPC handlers, local-media:// protocol, Ad Shield
    preload.ts                 contextBridge API (window.electronAPI)
    configStore.ts             JSON persistence, path helpers, hardware profile & bookmark storage
    emulatorManager.ts         Portable emulator/runtime downloads, VC++, BIOS & controller profiles
    libraryManager.ts          ROM/media scanning, flushMissingRoms, clearMediaLibrary, game launch
    mediaEngine.ts             Localhost FFmpeg transcode server, hardware encoders, probe, mpv
    pathSecurity.ts            Authorized media path validation & traversal protection
    systemMonitor.ts           CPU/RAM/GPU/OS telemetry
  shared/
    types.ts                   Shared domain models & ElectronAPI IPC contract
    defaults.ts                Consolidated AppSettings defaults & Hardware Profile presets
  renderer/
    App.tsx                    Console shell, app-launch transitions, focus routing, toasts, cursor HUD
    index.css                  Obsidian/smoked-glass tokens, easing curves, 10-foot focus ring, keyframes
    components/                ConsoleTopBar, ConsoleAppChrome, ConsoleActionBar, ControlCenterDrawer,
                               HeroStage, ContentRail, GameCard, AnimatedHeading, DynamicBackground,
                               VirtualCursorOverlay, XboxSystemFilesCard, ControllerProfileSyncButton,
                               TitleBar, TopStatusBar, SidebarDock (Classic UI)
    pages/                     HomePage, RetroVaultPage, MediaPlayerPage, StreamPortalPage,
                               EngineSetupPage, SettingsPage
    hooks/                     useGamepadNavigation, useSystemStats, useWeather
    utils/                     uiAudio (Web Audio Foley), coverArt, srtToVtt (.srt/.vtt/.ass)
external-drive/                Double-click USB installer launcher (.bat) & WinForms setup wizard (.ps1)
scripts/
  package-drive.ps1            Repeatable external-drive bundle packager
docs/
  EXTERNAL-DRIVE-SETUP.md      Complete USB / external-drive packaging & deployment guide
```

Runtime folders (gitignored, created locally): `runtimes/`, `roms/`, `bios/`, `dist/`, `dist-electron/`, `release/`.

---

## Local Development & Build Commands

> On Windows PowerShell where `npm.ps1` may be restricted by execution policy, use `npm.cmd` and `npx.cmd`.

```powershell
# Install dependencies
npm.cmd install

# Start Vite + TypeScript main watch + Electron in dev mode
npm.cmd run dev

# Type-check renderer & main/preload and build production bundles
npm.cmd run build

# Build and launch Electron once
npm.cmd run electron:start

# Build Windows NSIS installer into release/
npm.cmd run package
```

### Type-Check Only
```powershell
npx.cmd tsc --noEmit
npx.cmd tsc -p tsconfig.node.json --noEmit
```

---

## External Drive / USB Installer Workflow

Package Reece's Player into a self-contained USB folder that installs on any Windows 10/11 PC by double-clicking **`Setup-Reeces-Player.bat`** (works from any drive letter, bypasses PowerShell execution policy, seeds your chosen Hardware Profile, and copies optional pre-staged runtimes/BIOS/ROMs):

```powershell
# Minimal bundle (NSIS installer + setup wizard + empty payload structure)
npm.cmd run package:drive

# Full offline bundle (includes staged portable runtimes + BIOS files)
npm.cmd run package:drive:full
```

See [docs/EXTERNAL-DRIVE-SETUP.md](docs/EXTERNAL-DRIVE-SETUP.md) for full staging flags, folder layout, and unattended CLI install options.

---

## License

MIT
