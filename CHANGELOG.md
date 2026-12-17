# Changelog — Reece's Player

All notable changes to **Reece's Player** are documented in this file.

---

## [0.1.3] — 2026-12-17

### Desktop Mouse Visibility, In-App Back Behavior & Git Console Setup Kit (Latest Patch)
- **Desktop Mouse Visibility & 10-Second Inactivity Hide (`App.tsx`, `main.ts`, `preload.ts`, `types.ts`, `useGamepadNavigation.ts`, `SettingsPage.tsx`, `XboxGuideOverlay.tsx`):** Fixed desktop mouse cursor visibility so the OS cursor displays normally whenever not suppressed by Virtual Cursor (`L3 + R3`) or inactivity, raised the desktop mouse inactivity auto-hide timer from 2.5 seconds to **10 seconds (`10000ms`)**, synced host + `<webview>` cursor state cleanly (including window recreations and `physicalMouseMonitor` wakeups when moving over embedded webviews), and updated Settings/Guide copy to match 10 seconds.
- **Stop `B` Auto-Returning to Home When No Back Stack Remains (`App.tsx`, `ConsoleActionBar.tsx`, `useGamepadNavigation.ts`):** Removed the `activeTab !== 'home'` fallback to Home (and `'home'` tab-origin pop) in `handleBackAction` so pressing `B` / Back inside an app does nothing once no modal, overlay, submenu, or deeper back target remains, while keeping explicit sub-flows (`Engine Setup -> Retro Vault`, `Stream Portal` browser back, `Browser Games` / `Mobile Games` site exit) intact and only playing the Back Foley sound when a back step actually occurs.
- **Git-Tracked `release/` & `release/console setup/` BIOS Kit (`.gitignore`, `scripts/package-drive.ps1`, `scripts/installer-template/setup-wizard.ps1`, `release/console setup/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `README.md`):** Enabled Git tracking for `release/` (keeping unpacked >100 MB `release/win-unpacked/` ignored) and staged `release/console setup/` with dedicated emulator console BIOS folders (`atari`, `ps1`, `ps2`, `gamecube`, `xbox`), `roms/` subfolders, `runtimes/`, launcher scripts (`Setup-Reeces-Player.bat`, `setup-wizard.ps1`), and console-specific guides so cloning/downloading on another Windows PC runs setup cleanly out of the box.

### Unified Bottom Virtual Cursor & Guide Bar, Inline Onboarding & Clean Portal Fullscreen
- **Bottom-Docked Virtual Cursor & Xbox Guide Menu (`VirtualCursorOverlay.tsx`, `App.tsx`):** Moved the unified Xbox Guide + Virtual Cursor bar (`Xbox Guide`, `Fine 0.45x / Normal 1.0x / Rapid 1.6x`, `Keyboard`, `Exit Cursor`, and inline `XboxButtonGlyph` shortcut cues) cleanly to the bottom of the screen above the bottom action bar safe zone.
- **No Persistent "Guide & Cursor" Handle Tab (`VirtualCursorOverlay.tsx`):** Removed the lingering `"Guide & Cursor"` handle tab so after 7 seconds of idle the bar retracts completely out of sight (and reveals smoothly when moving the virtual cursor near the bottom edge).
- **Inline Menu Onboarding Helper (`VirtualCursorOverlay.tsx`):** Moved the one-time onboarding hint (`hasSeenCursorDrawerHint`) directly inside the menu panel itself instead of floating as a separate pill outside the bar.
- **Stream Portal Fullscreen Top-Bar Cleanup (`StreamPortalPage.tsx`):** Removed the redundant floating fullscreen top bar (`<-`, Search, `Sites`, Reload, Keyboard, `Cursor`, `Xbox Guide`) so fullscreen streaming stays completely unobstructed.
- **Unified Top Guide & Virtual Cursor Bar, One-Time Onboarding & 7s Auto-Retract:** Kept host/webview OS Windows cursor suppression (`cursor: none` across `<webview>` guests + 350ms settle grace + real mouse coordinate diffing) active for the entire Virtual Cursor session.

### Mobile Games Hub & Android PC Launcher Support
- **Full Mobile Games Hub (`MobileGamesPage.tsx`, `mobileLauncher.ts`, `SettingsPage.tsx`, `HomePage.tsx`, `XboxOneHomeDashboard.tsx`, `TileArtwork.tsx`):**
  - Added the **Mobile Games** top-bar tab, custom smartphone cover/emblem artwork, curated touch/mobile web portals (`Poki Touch`, `CrazyGames Mobile`, `itch.io Mobile Web`, `Coolmath Touch`), optional Android Pixel Mobile Touch User-Agent, and Wide / Phone / Tablet viewport framing with Arrows/WASD Controller Bridge, `L3 + R3` Virtual Cursor, and universal Xbox On-Screen Keyboard support.
  - Added Windows auto-detection and launching for **Google Play Games on PC**, **BlueStacks PC**, **LDPlayer**, and **ADB**, plus per-profile custom mobile game URL/shortcut/executable management inside both the Mobile Games hub and **Settings -> Mobile Games & Android** with automatic console music ducking and focus restoration.

### Fullscreen Chrome Visibility, Audio & Settings Polish
- **Top Navigation Bar Reliability (`App.tsx`, `ConsoleTopBar.tsx`, `index.css`, `defaults.ts`):** Fixed `ConsoleTopBar` disappearing on initial fullscreen launch, when leaving Settings, or in OS fullscreen across **4K Media**, **Stream Portal**, **Browser Games**, and **Mobile Games** by scoping top-bar hiding strictly to explicit in-page immersive fullscreen (`immersiveFullscreen`), raising `ConsoleTopBar` stacking order (`z-[55]`), and switching outer shell containers to `overflow: clip`.
- **Simple Minimal UI Mode Light & Dark (`SettingsPage.tsx`, `XboxGuideOverlay.tsx`, `DynamicBackground.tsx`, `index.css`):** Added persisted **Simple Minimal UI Mode** (`minimalUiMode`) with **Dark** (`#0d0f14` / `#161a22`) and **Light** (`#f3f5f8` / `#ffffff`) schemes that strip heavy glass blur, reflections, glow halos, and animated wallpapers for calm clarity.
- **Stop Music on Movie Start & Zero Setting-Change Skips (`uiAudio.ts`, `MediaPlayerPage.tsx`, `App.tsx`):** Silences console music immediately when opening or playing a local/mpv movie, and diffs external music signatures cleanly so changing unrelated display or controller settings never restarts or skips the active soundtrack.
- **Centered Settings Scrolling & Removal of Extra Top Banner (`SettingsPage.tsx`, `useGamepadNavigation.ts`, `index.css`):** Removed the extra top Settings sticky banner and added RAF-coalesced vertical centering (`data-scroll-center="true"`) with `42vh`/`36vh` bottom scroll clearance so bottom settings scroll cleanly into view without clipping.
- **v0.1.3 Version & Documentation Alignment:** Synced `0.1.3` across package manifests, main/renderer headers, installer wizard templates, `README.md`, `CHANGELOG.md`, `docs/EXTERNAL-DRIVE-SETUP.md`, and `AGENTS.md`.

---

## [0.1.2] — 2026-12-17

### Self-Update from Git & System Tools
- **Built-in "Update from Git" (`gitUpdater.ts`, `SettingsPage.tsx`, `main.ts`, `preload.ts`, `types.ts`, `defaults.ts`, `configStore.ts`):** Added a safe repository updater inside **Settings -> System & About** with folder browsing (`selectRepoFolder`), upstream `git fetch` update checks, uncommitted local change protection, live streaming terminal logs for `git pull --ff-only`, automatic dependency sync & bundle rebuild (`npm run build`), configurable options (auto-install changed deps, allow rebuild when up to date, relaunch after build), and `playSuccess()` / `.console-success-pulse` completion feedback.

### Overhaul Passes 1–3 — Unified Cursor, Input Glyphs, Xbox On-Screen Keyboard & Lower-Spec Tuning
- **Single-Cursor Controller & Mouse Handover (`useGamepadNavigation.ts`, `VirtualCursorOverlay.tsx`, `App.tsx`, `main.ts`):** Unified Virtual Cursor (`L3 + R3`) and the Windows OS pointer so activating Virtual Cursor hides the OS cursor cleanly and syncs coordinates to the last pointer position, while moving the physical mouse seamlessly hands back control without cursor fighting.
- **Dynamic Input-Device Prompts (`XboxButtonGlyph.tsx`, `ConsoleActionBar.tsx`, `ConsoleTopBar.tsx`, `useGamepadNavigation.ts`):** Tracks `'gamepad' | 'keyboard' | 'mouse'` in real time and updates on-screen button indicators automatically.
- **Default Fullscreen, Windowed/Borderless Modes & Guide-Only Exit (`main.ts`, `App.tsx`, `SettingsPage.tsx`, `XboxGuideOverlay.tsx`, `StreamPortalPage.tsx`, `BrowserGamesPage.tsx`):** Launches in true OS Fullscreen by default with non-exclusive **Borderless** and **Windowed** options, importance-sorted Appearance & Display settings, and strict **Xbox Guide-only** fullscreen exit (blocking accidental `B`/`Escape` exits).
- **Universal On-Screen Xbox Keyboard (`OnScreenKeyboard.tsx`, `useGamepadNavigation.ts`, `StreamPortalPage.tsx`, `BrowserGamesPage.tsx`):** Added an Xbox-style full QWERTY/symbols on-screen keyboard working across both shell text fields and embedded `<webview>` website inputs, plus persisted **On-Screen Keyboard** settings including **"Follow UI Default"** styling.
- **Animated Default User Avatars & Smart Menu Focus (`ProfileAvatar.tsx`, `ProfileSelectScreen.tsx`, `useGamepadNavigation.ts`):** Replaced plain letter circles with animated GPU-composited default avatars (frozen under `reduceMotion`), and automatically highlighted the first logical menu item whenever drawers, modals, or settings sub-menus open.
- **Lower-End Hardware Efficiency & Non-Clanky Feedback (`systemMonitor.ts`, `libraryManager.ts`, `mediaEngine.ts`, `emulatorManager.ts`, `main.ts`, `DynamicBackground.tsx`, `SolarSystemBackground.tsx`, `uiAudio.ts`, `ContentRail.tsx`, `index.css`):** Added coalesced tier-scaled telemetry polling, idle/blurred background & video wallpaper pausing, VC++ & `gamecontrollerdb.txt` caching, per-directory cached ROM cover scans, bounded LRU caches for `probe()` and seek thumbnails, per-channel Foley cooldowns & headroom attenuation, RAF-coalesced rail centering, and crossfaded toasts.

### Pass A — UI Polish, Sticky Action Bars & Origin-Aware Navigation
- **Reset Appearance Placement & Upgraded One-Click UI Profiles (`SettingsPage.tsx`, `defaults.ts`):** Moved **Reset Appearance** cleanly to the bottom of Appearance & Display, and upgraded all 6 One-Click UI Profiles to configure the complete customization suite (`surfaceMaterial`, `ps3GlassMode`, `topBarStyle`, `tileTitlesMode`, `uiScale`, `onScreenKeyboard`, `fullscreenSettings`, etc.) while preserving active `windowMode` and `reduceMotion`.
- **Fullscreen Top-Right Cleanup & Clamped Toasts (`ConsoleTopBar.tsx`, `TitleBar.tsx`, `App.tsx`, `index.css`):** Hid top-right Minimize/Maximize/Close buttons whenever `isFullscreen` is active, and fixed global toast safe-zone clamping (`max-w-[min(32rem,calc(100vw-2rem))]`) with clean text wrapping.
- **Origin-Aware Menus & Sticky Action Bars (`useGamepadNavigation.ts`, `App.tsx`, `XboxGuideOverlay.tsx`, `RetroVaultPage.tsx`, `MediaPlayerPage.tsx`, `StreamPortalPage.tsx`, `BrowserGamesPage.tsx`, `SettingsPage.tsx`):** Preserved trigger origin coordinates and sub-menu focus history on back navigation, and added `.console-sticky-bar` action strips across action-heavy pages.

### Pass B — Tactile Motion, Rotating Monkey Emblem & Emulator Loading Veil
- **Toggle Squash & Hold-to-Confirm Drain (`HoldConfirmButton.tsx`, `index.css`, `SettingsPage.tsx`, `XboxGuideOverlay.tsx`, `MediaPlayerPage.tsx`, `ProfileSelectScreen.tsx`):** Added `.console-toggle-squash` spring pulses on toggles and `HoldConfirmButton` (filling smoothly on Mouse/Keyboard/`A` hold and draining smoothly back to `0%` on early release) across all reset, delete, remove, flush, and clear actions.
- **Magnetic Virtual Cursor, Expandable Search & Rubber-Band Scroll (`VirtualCursorOverlay.tsx`, `useGamepadNavigation.ts`, `RetroVaultPage.tsx`, `index.css`):** Added clamped `translate3d` magnetic pull on hovered buttons plus click/glide ripple bubbles in cursor mode, expandable Retro Vault search with clear button, and damped hyperbolic rubber-band edge scrolling.
- **Success Chime, Blur Crossfade Icons, HD Monkey Crest & Emulator Loading Overlay (`uiAudio.ts`, `CrossfadeIcon.tsx`, `MonkeyEmblem.tsx`, `EmulatorLaunchOverlay.tsx`, `ConsoleTopBar.tsx`, `App.tsx`):** Added pure-432Hz `playSuccess()` + `.console-success-pulse`, `CrossfadeIcon` icon transitions, the slowly rotating HD vector `MonkeyEmblem` in the top corner, and the full-screen `EmulatorLaunchOverlay` transition during game boot.
- **v0.1.2 Version & Documentation Alignment:** Bumped and synced `0.1.2` / `v0.1.2` across `package.json`, `package-lock.json`, `emulatorManager.ts`, `libraryManager.ts`, `App.tsx`, `HomePage.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.1.1] — 2026-12-16

### Pass 1 — UI Edge Audit, Glassy Home Panels, Windowed 4K Media & Music Fade Slider
- **Global Scrollable Edge & Focus-Halo Clipping Fixes (`SettingsPage.tsx`, `ContentRail.tsx`, `XboxGuideOverlay.tsx`, `RetroVaultPage.tsx`, `MediaPlayerPage.tsx`, `index.css`):** Added generous inner breathing room (`px-3.5 py-3 -mx-3.5`, `py-5 px-5 -mx-5`) and layout-only containment across sticky sidebars, horizontal rails, track lists, and scrolling panels so focus halos and scale-pop never clip at any UI scale.
- **Restored Glassy Transparency on Home & Left-Aligned Action Buttons (`index.css`, `TileArtwork.tsx`, `HeroStage.tsx`, `ContentRail.tsx`):** Tuned `.glass-panel` / `HeroStage` translucent gradient scrims and `TileArtwork` surfaces so animated backgrounds shine through clearly, and moved Home rail action pills (`Explore Vault`, `Open 4K Player`, `Manage Sites`) cleanly inline beside each section heading.
- **Windowed 4K Media Default & Protected OS Fullscreen (`App.tsx`, `MediaPlayerPage.tsx`, `main.ts`):** Opened **4K Media** in windowed mode by default (`mediaFullscreen = false`, decoupled from `gameFullscreen`) and guarded OS-level fullscreen (`F11` / Guide) against accidental exits via `B` / `Escape` (consumed cleanly by active in-app overlays or sub-player fullscreen first).
- **Music Fade & Crossfade Duration Slider (`uiAudio.ts`, `SettingsPage.tsx`, `types.ts`, `defaults.ts`, `configStore.ts`, `App.tsx`):** Added persisted `musicFadeDurationSec` (`1.0s–6.0s`, default `3.5s`) controlling smooth song fade-in, cycling crossfade duration, and playback ducking recovery.

### Pass 2 — Interactive 3D Solar System Explorer & Astronomical Fact Guide
- **Astronomical Dataset (`solarSystemFacts.ts`):** Added real-world telemetry and 3 facts per celestial body across all 4 systems: **Sol** (Sun + Mercury–Neptune), **TRAPPIST-1** (M8V star + `b`–`h`), **Alpha Centauri** (A/B & Proxima + `Proxima d`, `b`, `c`), and **Kepler-186** (M1V star + `b`–`f`).
- **Interactive 3D Orbital Explorer (`SolarSystemExplorer.tsx`, `useGamepadNavigation.ts`):** Built a locked-60-FPS DPR-1 3D perspective canvas with dynamic starlight terminators, Z-sorted tilted planetary rings, luminous coronas, habitable-zone orbital bands, deep-space opening zoom-in, Left Stick / mouse drag 360° orbit, Right Stick / wheel zoom, `LB`/`RB` body cycling (`analogCameraMode`), speed controls (`0.25x`–`12x`), `Pure 3D View` HUD toggle, 4-system switcher + **Use as Background**, and **`Inspect <System>`** launcher pill anchored in the bottom-right corner of both Home views (`HomePage.tsx`, `XboxOneHomeDashboard.tsx`, `App.tsx`).

### Pass 3 — One-Click UI Profiles, Fine-Grained Customization Controls & v0.1.1 Release Sync
- **6 One-Click UI Profiles (`types.ts`, `defaults.ts`, `SettingsPage.tsx`, `XboxGuideOverlay.tsx`, `App.tsx`):** Added **PS3 Crystal Glass**, **Cosmic Observatory**, **OLED Pure Cinema**, **Xbox One Dashboard**, **Brushed Studio Matte**, and **Neon Prism Arcade** right at the top of **Appearance & Display** with live swatch previews, `"Active Match"` detection, and one-press coordinated application.
- **Panel Transparency, Corner Roundness & Glass Reflection Sheen (`index.css`, `HeroStage.tsx`, `configStore.ts`, `SettingsPage.tsx`, `App.tsx`):** Added persisted **Panel Transparency** (`panelOpacity: 25–95%`, driving `--console-panel-opacity` globally across Home, Guide, Settings, and every surface material), synchronized **Corner Roundness** (`sharp` / `console` / `soft`, overridden to `2px` in Xbox One UI Mode), and **Glass Reflection Sheen** (`off` / `subtle` / `crisp`) controlling top bevel and diagonal reflection strength.
- **v0.1.1 Version & Documentation Alignment:** Audited every customization control and synced `0.1.1` / `v0.1.1` across `package.json`, `package-lock.json`, `emulatorManager.ts`, `libraryManager.ts`, `App.tsx`, `HomePage.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.1.0] — 2026-12-16

### Pass 1 — Spatial Navigation Overhaul, Sticky Spacious Settings, Slider Fixes & Console Quick Setup
- **Nearest-Row Spatial Controller Navigation (`useGamepadNavigation.ts`):** Rebalanced `findNextFocus` so vertical row/band proximity takes precedence over strict X-axis alignment—stopping `Up` / `Down` from skipping nearby offset tiles or buttons.
- **Sticky Settings Sidebar, Spacious Rework & Quick Setup (`SettingsPage.tsx`, `XboxGuideOverlay.tsx`, `index.css`):** Anchored the Settings category rail (`position: sticky`), enlarged section headings and panel breathing room for 10-foot TV legibility, and added a 4-step **Console Quick Setup** wizard (Profile, ROM & Media Folders, Emulator & BIOS Status, Appearance Preview).
- **Working Sliders & Extra UI Customization (`DynamicBackground.tsx`, `App.tsx`, `types.ts`, `defaults.ts`, `configStore.ts`, `ContentRail.tsx`, `ConsoleTopBar.tsx`):** Wired **Background Brightness**, **Background Soft Blur**, and **Focus Glow Strength** sliders to live CSS/canvas filter variables across all background modes, and added persisted **Tile Density**, **Focus Scale Pop**, **Tile Titles Mode**, and **Top Bar Style** controls.

### Pass 2 — Realistic Solar Systems with Orbit Trackers, Xbox-Style Stream Portal & Subtle DRM Notice
- **Physically Shaded Planets & Scale / Orbit Trackers (`SolarSystemBackground.tsx`, `DynamicBackground.tsx`, `SettingsPage.tsx`):** Replaced flat curved planet arc strokes with layered radial illumination, gas-giant zone gradients, soft seeded cloud/terrain wisps, day/night terminators, Fresnel rims, Cassini-gapped rings, orbital paths, degree reticles, and an AU scale telemetry bar controlled by persisted `showSolarOrbitTrackers`.
- **Windowed Stream Portal & Xbox Built-In Browser Controls (`StreamPortalPage.tsx`, `useGamepadNavigation.ts`, `ConsoleActionBar.tsx`, `XboxGuideOverlay.tsx`, `App.tsx`):** Ensured Stream Portal always starts windowed (`streamFullscreen = false`) defaulting to **Custom Site #1** (`bookmarks[0]`). Bound `B` to **Browser Back** (`webview.goBack()` + `keepVirtualCursorOnBack`) without leaving Stream Portal or fullscreen, `Y` to in-page **Search**, and `Menu` to the **Sites & Controls** drawer, with clean fullscreen exit from the floating controls pill or top of Xbox Guide.
- **Compact Dismissible DRM Notice & External Browser Launch (`StreamPortalPage.tsx`, `main.ts`, `preload.ts`, `types.ts`):** Moved Widevine DRM guidance into a compact, permanently dismissible footer notice inside the Sites & Controls drawer with one-click **Open in External Browser (Full DRM)** (`stream:openExternalUrl`).

### Pass 3 — Retro Vault Get Games Downloader, Automatic Cover Fetcher, Catalogue & In-Game Xbox Guide
- **Glowing "Get Games" Direct-to-ROM Downloader (`RetroVaultPage.tsx`, `libraryManager.ts`, `main.ts`, `preload.ts`, `index.css`):** Added `.retro-get-games-btn` and a controller-navigable **Get Games Modal** (`data-nav-overlay="true"`) with console selector, destination folder display, strict `http://`/`https://` URL + redirect validation, filename sanitization, live progress bar with **Cancel Download**, and automatic ROM rescan on finish.
- **"Update Titles" Libretro Cover-Art Fetcher & Installed "Catalogue" (`RetroVaultPage.tsx`, `GameCard.tsx`, `libraryManager.ts`, `configStore.ts`, `pathSecurity.ts`):** Added automatic box-art matching from Libretro Thumbnails `Named_Boxarts` cached per-profile in `configStore.getCoversDir()`, preserved across `scanRoms()`, plus a dedicated **Catalogue** section with sort modes (`A–Z`, `Recently Played`, `Platform`), console filter pills, and card playtime badges.
- **Global Xbox Guide During Gameplay (`libraryManager.ts`, `main.ts`, `useGamepadNavigation.ts`, `XboxGuideOverlay.tsx`, `App.tsx`):** Tracked running emulator PIDs with `setBackgroundThrottling(false)`, global `Shift+Tab` / `Alt+Home` shortcuts, and background Xbox Guide button (`16`) polling (ignoring in-game pad inputs while unfocused), surfacing a top-of-Guide **Now Playing** card with **Resume Game**, **Minimize Game** (`SW_MINIMIZE`), and **Close Game Entirely** (`taskkill /T /F`).

### Pass 4 — Reworked Blended Console Music, 3 New Minecraft-Style Themes & v0.1.0 Release Sync
- **Warm Living-Room Reverb Bus & Dual-Deck Crossfades (`uiAudio.ts`):** Added a shared 2.6-second synthetic stereo `ConvolverNode` reverb + warm stereo delay bus and per-deck overlapping crossfade architecture (`~1.65s` smooth fade-out into reverb tails overlapping `~2.4s` fade-in) across track switches, music cycling, and audio ducking recovery—eliminating abrupt cuts or silent gaps.
- **3 New Pure-432Hz Minecraft-Style Soundtracks (`uiAudio.ts`, `types.ts`, `SettingsPage.tsx`):** Composed **Pixel Hearth** (slow rubato solo felt piano + bowed cello), **Cloudy Overworld** (uplifting Maj7 felt piano, wooden marimba echoes & sky strings), and **Lantern Valley** (twilight felt piano & acoustic harp duet with warm low cello & chimes), expanding `CYCLABLE_BUILT_IN_TRACKS` to all 10 musical console tracks alongside **432Hz Pure Sanctuary**.
- **v0.1.0 Version & Documentation Alignment:** Synced `0.1.0` / `v0.1.0` across `package.json`, `package-lock.json`, `emulatorManager.ts`, `App.tsx`, `HomePage.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.0.9] — 2026-12-16

### Pass 1 — Real-Mouse Webview Cursor, Strict Fullscreen Game Isolation, Text-Field Focus Trap Fix & Control Audit
- **Real-OS-Mouse Virtual Cursor Inside Webviews (`useGamepadNavigation.ts`, `StreamPortalPage.tsx`, `BrowserGamesPage.tsx`, `MediaPlayerPage.tsx`):** Dispatches native Electron `<webview>.sendInputEvent` events (`mouseMove` hover tracking, true `mouseDown`/`mouseUp` click-and-drag on `A`, `right` click on `X`, and `mouseWheel` scrolling at cursor coordinates via `Right Stick`) in both windowed and fullscreen modes.
- **Strict Fullscreen Game Isolation:** Locked out all competing UI controller shortcuts (`LB`, `RB`, `B`, `Y`, `Menu`, `View`, D-Pad/Stick nav & scroll) during fullscreen Browser Games sessions so only **Xbox Guide** and **`L3 + R3`** remain active, surfacing top-of-Guide **Games & Controls** and **Exit Game Fullscreen** shortcuts when opened over a game.
- **Text-Field Focus Trap Fix & Workflow Audit:** Made `<input>` and `<textarea>` controls cleanly steppable via D-Pad/Stick Up/Down without trapping navigation, entering active text-editing mode (`data-nav-editing="true"`) only on explicit `A` press or pointer click and exiting cleanly via `B`, `Enter`, or `Esc`.

### Pass 2 — Full-Screen Decluttered Settings Tab, Minimalist Tile Art, Console Depth & Non-Glass Surface Materials
- **Full-Screen Settings Tab & Top-Right Cleanup (`ConsoleTopBar.tsx`, `SettingsPage.tsx`, `App.tsx`):** Restored the spacious dedicated **Settings** tab (ordered strictly most → least important across 8 categories: Appearance & Display, Audio & Feedback, Controller & Virtual Cursor, Fullscreen & Window, Media/ROMs/BIOS, Connected Streaming Sites, Hardware & Performance, System & About) and removed the redundant top-right quick-settings icon so controls stay cleanly organized.
- **Minimalist Tile Artwork & Console Depth (`TileArtwork.tsx`, `index.css`, `ContentRail.tsx`, `GameCard.tsx`, `HeroStage.tsx`):** Rebuilt `TileArtwork.tsx` with clean, restrained dark-studio surfaces and crisp centered monograms, paired with multi-stop ambient/contact shadows, beveled top-edge highlights, and selectable **Shadow & Depth Intensity** + **Tile Border Style**.
- **6 Console Surface Materials (`types.ts`, `defaults.ts`, `configStore.ts`, `SettingsPage.tsx`):** Added **Matte Obsidian**, **Brushed Carbon**, **Ceramic Slate**, and **Pure OLED Contrast** non-glass architectural finishes alongside **PS3 Clear Glass** and **Smoked Studio Glass**.

### Pass 3 — Real Solar Systems Space Engine, Dynamic Moving Backgrounds, Xbox/PS5 Splash & Chime, Felt Piano & Music Cycling
- **High-Res Moving Space Background (`SolarSystemBackground.tsx`, `DynamicBackground.tsx`):** Added `'solar-system'` background engine with locked 60 FPS DPR-1 canvas rendering of **4 real astronomical solar systems** (**Sol**, **TRAPPIST-1**, **Alpha Centauri**, and **Kepler-186**), complete with glowing multi-layer stars, volumetric star coronas, sunlit shaded planets, atmospheric limb glow, and Saturn/exoplanet rings.
- **All Backgrounds Dynamic & Animated (`DynamicBackground.tsx`, `index.css`):** Added GPU-composited volumetric aura breathing and diagonal light-beam sweeps across all 6 Cyber & Sci-Fi wallpapers, custom image wallpapers, Retro Synthwave horizon glow, and Obsidian Minimal (frozen cleanly under `reduceMotion`, `instant`, and `paused`).
- **Xbox/PS5-Style Console Boot Splash & Startup Sound (`SplashScreen.tsx`, `uiAudio.ts`, `App.tsx`):** Upgraded the boot sequence (~2.72s, dark-to-light stage illumination, expanding energy pulse rings, diagonal light blades, anamorphic horizon flare, 3D split-prism emblem) paired with `playStartupSplashSound()` (warm 432Hz sub-bass bloom + Maj9 pad + crystalline harmonic tail) and `'splash'` music ducking.
- **Minecraft-Inspired Felt Piano, Poly-Synths, ~2.0s Fade-In & Cycling (`uiAudio.ts`, `SettingsPage.tsx`, `XboxGuideOverlay.tsx`):** Added 4 new pure-432Hz 8-bar compositions (**Blockworld Dawn** & **Quiet Meadow** felt piano, **Nebula Drift** & **Velvet Horizon** synths), smoothed music fade-in (~2.0s), and added persisted **Cycle Through All Menu Music** (~2.5-minute automatic crossfades across all 7 musical soundtracks + local tracks, skipping the continuous drone).

### Pass 4 — 1-to-1 Xbox One UI Mode & v0.0.9 Release Sync
- **1-to-1 Xbox One UI Mode (`XboxOneHomeDashboard.tsx`, `ConsoleTopBar.tsx`, `XboxGuideOverlay.tsx`, `SettingsPage.tsx`, `index.css`):** Added persisted `xboxOneUiMode` toggle in **Settings → Appearance & Display** (mutually exclusive with `classicUiMode`) enabling `[data-xbox-one-ui='true']`: sharp `2px` corners, flat `#171717`/`#1F1F1F` charcoal Metro surfaces, luminous `3px` emerald/accent outer focus borders with `1.03x` pop, Profile Avatar + Gamertag flat underlined top ribbon, the signature Xbox One Dashboard (**Active/Recent Hero Tile + 2×2 quick-launch grid** + sharp horizontal strips), and a 5-tab flat-row **Xbox One Guide**.
- **v0.0.9 Version & Documentation Alignment:** Bumped and synced all version strings across `package.json`, `package-lock.json`, `emulatorManager.ts`, `App.tsx`, `HomePage.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.0.8] — 2026-12-15

### Pass 1 — 60 FPS Performance Overhaul, Security Hardening, Multi-Profile System, Sleek Split-Prism Logo & Boot Flow
- **Silky-Smooth 60 FPS Performance Overhaul:** Removed stacked `backdrop-filter` blur from scrolling cards/tiles, isolated 2-second live telemetry and clock ticks into memoized leaf components (`useStaticHardwareStats` at root, `<ConsoleClock />` in top bar), converted Virtual Cursor movement to zero-render direct DOM subscriber transforms (`subscribeCursorMove`), capped canvas DPR to `1` with automatic visibility/fullscreen pausing in `DynamicBackground.tsx`, and added `content-visibility: auto` on off-screen `ContentRail` rows.
- **Network & Application Security Hardening:** Enforced strict `will-navigate` and `setWindowOpenHandler` protocol validation on main window and `<webview>` instances, added default-deny `setPermissionRequestHandler` / `setPermissionCheckHandler` shields (permitting only `fullscreen` and `pointerLock`), tightened `index.html` CSP (`frame-src 'none'`), validated IPC media arguments, and added strict loopback-only IP & `Host` validation on the localhost FFmpeg server (`mediaEngine.ts`).
- **Netflix-Style Multi-Profile System (Max 3 Isolated Profiles):** Added `profileManager.ts`, `ProfileSelectScreen.tsx`, `ProfileAvatar.tsx`, and `profiles:*` IPC endpoints storing each profile's settings (`reeces-player-data.json`), webview partition (`persist:profile_<id>`), and emulator saves (`userData/profiles/<id>/saves/`) in isolated directories, with live profile switching from the Xbox Guide.
- **Sleek Split-Prism Logo, Upgraded Splash & Fade-In Welcome Screen:** Designed a minimalist architectural split-prism monogram in `AppLogo.tsx` and regenerated matching `build/icon.ico`, `build/icon.png`, and `public/icon.png`. Upgraded `SplashScreen.tsx` with multi-stage light-blade & flare animations and added `WelcomeScreen.tsx` (`"Welcome back, <ProfileName>"`) after profile selection.

### Pass 2 — Centered Bumper-Only App Ribbon, Unified Xbox Guide Settings Hub, Optimized Fullscreen & Sequential Vertical Nav
- **Centered Bumper-Only App Ribbon (`ConsoleTopBar.tsx`):** Removed `Settings` from the top bar, converted the 5 core app labels (`Home`, `Retro Vault`, `4K Media`, `Stream Portal`, `Browser Games`) into strictly non-clickable `<span>` elements, made `LB` and `RB` bumper buttons cleanly mouse/cursor-clickable (outside D-Pad focus traps), and added dynamic active-pill centering so no tab ever clips or gets cut off.
- **All Settings Unified inside Xbox Guide Menu (`XboxGuideOverlay.tsx`, `SettingsPage.tsx`):** Replaced the standalone Settings tab in Console Mode with the full-height Xbox Guide hub ordered strictly from **most important to least important** (1. Quick Controls & Fullscreen, 2. Audio & Feedback, 3. Appearance & Display, 4. Controller & Virtual Cursor, 5. Media, ROMs & BIOS, 6. Connected Streaming Sites, 7. Hardware & Performance, 8. System, Power & About), preserving all deep-link `.settings-deep-link-burst` highlights and `B` sub-view back stepping.
- **Real OS-Level Fullscreen Mode & 4 Persisted Fullscreen Settings:** Added `AppSettings.fullscreenSettings` (`launchInFullscreen`, `autoHideCursor`, `hideBarsInFullscreen`, `keepScreenAwake`) wired to Electron `win.setFullScreen()`, `powerSaveBlocker.start('prevent-display-sleep')`, `2.5s` pointer auto-hide (`cursor-none`), and optional borderless top-edge hover reveal.
- **Strict Step-by-Step Vertical Navigation (`useGamepadNavigation.ts`):** Added `findSequentialVerticalFocus` for `[data-nav-sequential]` panels/menus so `Up` / `Down` steps cleanly row-by-row top-to-bottom without ever skipping offset buttons, toggles, or sliders.

### Pass 3 — Clear Reflective PS3 Glass, Cyber/Sci-Fi Wallpapers, High-Res Tile Art & Home Banner, Bold Icons & Multi-Instrument Music
- **True Clear Reflective PS3 Glass (`index.css`, `SettingsPage.tsx`):** Removed heavy frosted blur from `[data-ps3-glass='true']` in favor of razor-sharp transparent dark architectural glass, crisp specular top edges, diagonal crystal reflection sheen, `1px` bright glass rims, and intentional etched `.settings-panel-header` bars for crisp 4K TV headings.
- **6 Curated Offline Cyber & Sci-Fi Wallpapers (`cyberWallpapers.ts`, `DynamicBackground.tsx`):** Added **Neon Citadel**, **Orbital Station**, **Cyber Horizon**, **Deep Nebula Spire**, **Holographic Skyline**, and **Quantum Monolith** in a dedicated **Cyber & Sci-Fi Wallpapers** section inside **Xbox Guide → Appearance & Display** with live thumbnail previews and GPU-composited Ken Burns drift.
- **Sleek High-Res Tile Artwork & Home Top Banner (`TileArtwork.tsx`, `HeroStage.tsx`, `HomePage.tsx`):** Rebuilt all streaming portal, Browser Games, core console app, and 5 retro console visuals with sharp iconic brand-accurate emblems and dark studio lighting, and integrated `bannerMode` directly into Home's cross-fading `HeroStage` top banner.
- **Bold Console-Grade Icons:** Boosted global Lucide icon stroke weight (`2.25`) with sculpted depth shadows and luminous beveled `.settings-icon-badge` emblems across the top ribbon, Xbox Guide, and Settings panels.
- **Calm, Happy Multi-Instrument Songs & Open-Source Music Library (`uiAudio.ts`, `pathSecurity.ts`, `main.ts`):** Added an 8-bar looping 432Hz-tuned multi-instrument song engine with 4 soundtracks (**Morning Horizon**, **Starlight Lounge**, **Sunny Courtyard**, and **432Hz Pure Sanctuary**) plus a full **Open-Source & Local Music Library** (`library:pickMusicFiles`, `library:pickMusicFolder`, `local-media://` audio streaming for `.mp3`/`.ogg`/`.wav`/`.flac`/`.m4a`/`.opus`, track selector, Prev/Next, Shuffle, Loop, and automatic playback ducking to 0%).

### Pass 4 — Full Browser Games Graduation & v0.0.8 Release Sync
- **Browser Games Graduated Out of Beta (`BrowserGamesPage.tsx`, `useGamepadNavigation.ts`, `App.tsx`):** Removed all `BETA` labels/badges across the app, added `gamePassthrough` so active browser games receive clean controller input without fighting UI navigation (`Y` and `GUIDE` reclaim UI focus anytime), added a toggleable **Controller-to-Keyboard Gamepad Bridge** (**Arrows Bridge** & **WASD Bridge** alongside **Native Gamepad** and **`L3 + R3` Virtual Cursor**), paused `DynamicBackground` animations and ducked console music to 0% during gameplay, and enabled the `Y` Games & Controls drawer in both windowed and fullscreen modes.
- **v0.0.8 Version & Documentation Alignment:** Bumped and synced all version strings across `package.json`, `package-lock.json`, `emulatorManager.ts`, `App.tsx`, `HomePage.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.0.7] — 2026-12-15

### Pass 1 — Controller Input & Navigation Overhaul, Pure 432Hz Synth, Classy Foley & Audio & Feedback Settings
- **Analog Stick Overhaul & `L3 + R3` Cursor Toggle:** Rebound Virtual Cursor toggle to simultaneous **`L3 + R3`** thumbstick clicks (`220ms` chord window + `340ms` debounce + release latch), removing chord delay from `Menu` and `View`. Assigned **Left Stick** exclusively to damped Virtual Cursor aiming when active and **Right Stick** to smooth frame-rate-independent global scrolling across pages, rails, overlays, and `<webview>` surfaces (works whether Cursor is on or off). Updated all on-screen prompts to monochrome `L3 + R3` `XboxButtonGlyph` combos.
- **Precision Spatial Navigation & Per-Page Focus Persistence:** Replaced center-only spatial scoring with a 4-tier edge-gap, orthogonal-overlap, and container-affinity solver that strongly penalizes diagonal drift. Added per-page focus memory (`pageKey` + element fingerprinting) and pre-overlay focus restoration so returning to a view or re-rendering preserves the user's highlighted control instead of resetting focus.
- **Pure 432Hz-Only Ambient Synth:** Retuned every single voice, sub-bass octave, crystalline shimmer, and mood progression in `uiAudio.ts` strictly to `midiTo432Hz(midi) = 432 * Math.pow(2, (midi - 69) / 12)` with zero 440Hz tones and zero off-432Hz detune, keeping multi-source auto-ducking intact.
- **Classy PS5/Xbox UI Click & Foley Sounds:** Redesigned `playNavHorizontal`, `playNavVertical`, `playConfirm`, `playBack`, `playTabSwitch`, `playToast`, and `playError`, plus added a 3-voice velvet `playMenuOpen` swell for Xbox Guide and Control Center opens.
- **Audio & Feedback Settings Overhaul:** Renamed the audio section to **Audio & Feedback**, added optimistic synchronous audio updates with race-safe IPC persistence, gamepad audio-context unlock (`uiAudio.unlock()`), always-audible `uiAudio.previewMood()` buttons, Classic UI mute notice, and expanded cue audition buttons synced 100% across Settings, Xbox Guide, and Control Center.

### Pass 2 — Isolated Settings Panels, Working Sliders, Dynamic Accent Themes, PS3 Full Glass, Deep-Link Burst Glow & Custom App Icon
- **100% Working Console Sliders (`ConsoleSlider.tsx`):** Replaced raw range inputs across Settings, Xbox Guide, and Control Center with custom accent-filled `.console-slider` controls supporting mouse drag/click, keyboard arrows, and gamepad D-Pad Left/Right with exact live formatted value badges.
- **Isolated Per-Heading Settings Panels with Icons:** Refactored all 7 Settings sub-pages so every single heading/setting group lives inside its own dedicated `<SectionPanel>` glass card paired with an accent-tinted `.settings-icon-badge` Lucide icon.
- **11 Accent Themes Tinting Glass Globally:** Expanded `ThemeAccent` to **8 static palettes** (`Console Ice`, `PlayStation Cobalt`, `Xbox Emerald`, `Crimson Cinema`, `Amber Gold`, `Violet Pulse`, `Rose Quartz`, `Arctic Mint`) plus **3 Dynamic Cycling Gradient Themes** (`Dynamic Aurora`, `Dynamic Prism`, `Dynamic Sunset`) using CSS Houdini `@property` animations (paused in `reduceMotion` / `instant`) that tint `.glass-panel`, borders, pills, sliders, and focus halos globally.
- **PS3 Full Glass & Reflections Mode:** Added persisted `ps3GlassMode` toggle in **Settings → Appearance & Themes** enabling PS3 XMB-inspired liquid crystal transparency, diagonal specular glass reflections, and bright top-edge bevel highlights.
- **Deep-Link Burst-Glow Highlight:** Wired Settings links across 4K Media, Stream Portal, Home, and Top Bar to jump directly to the exact Settings sub-page and panel (`targetSettingId`), smoothly scroll, focus its primary control, and play a `1.45s` `.settings-deep-link-burst` luminous highlight.
- **Custom Multi-Size App Icon:** Added `scripts/generate-icon.mjs` generating `build/icon.ico` (`16/32/48/64/128/256px`), `build/icon.png` (`512x512`), and `public/icon.png` (`256x256`), wired into `package.json` (`build.win.icon` & NSIS icons), `BrowserWindow.icon` in `main.ts`, and `index.html`.
- **Friendly Everyday Wording:** Renamed `"Plain-English Performance Expectations..."` to **"Performance Expectations for this PC"** and refreshed headings/descriptions across Settings, `systemMonitor.ts`, and Home into friendly everyday language.

### Pass 3 — Collapsible Centered Stream Portal, Bespoke Non-Game Tile Cover Art, Browser Games (Beta) & v0.0.7 Sync
- **Stream Portal Collapsible Menu & Centered Viewport:** Collapsed Stream Portal tabs and controls into a glassy **Sites & Controls** slide-over drawer (`data-nav-overlay="true"`, opens via compact top-left pill or `Y`, closes with `B`), centering and maximizing the active streaming viewport without permanent browser chrome.
- **Bespoke Console Cover Art (`TileArtwork.tsx`):** Added rich layered vector console cover art (with subtle GPU kinetic motion frozen under `reduceMotion`) for all non-game tiles: Quick App Hubs, all 5 Retro Console Stations (PS2, PS1, GameCube, Atari 2600, Original Xbox), 4K Cinema Actions, Streaming Portals, and Browser Game Portals across Home, `ContentRail`, `RetroVaultPage`, `StreamPortalPage`, and `BrowserGamesPage`.
- **New "Browser Games (Beta)" Portal (`BrowserGamesPage.tsx`):** Added top-level **Browser Games** (`BETA`) tab right after Stream Portal in `ConsoleTopBar` (included in `LB`/`RB` cycling), `XboxGuideOverlay`, and Home Quick Apps, featuring an initial launcher grid and collapsible **Games & Controls** drawer for the **Top 5 Free Browser Game Sites** (**Poki**, **CrazyGames**, **itch.io Web Games**, **Armor Games**, **Coolmath Games**), full-bleed `persist:streamportal` webview with Ad Shield, `L3 + R3` Virtual Cursor hints, Fullscreen toggle, and automatic 432Hz ambient synth ducking (`uiAudio.setDuckReason('browser-games', true)`).
- **v0.0.7 Version & Docs Alignment:** Bumped and synchronized all version references across `package.json`, `package-lock.json`, `emulatorManager.ts`, `App.tsx`, `scripts/installer-template/`, `docs/EXTERNAL-DRIVE-SETUP.md`, `AGENTS.md`, `README.md`, and `CHANGELOG.md`.

---

## [0.0.6] — 2026-12-15

### Pass 1 — Animated Splash, Monochrome Xbox Glyphs, Persistent Top Nav & Xbox Guide Menu
- Added `SplashScreen.tsx`: custom vector Reece's Player emblem with animated spring assembly, luminous light sweep, kinetic staggered wordmark reveal, ambient bloom dissolve (~2.2s), instant skip via gamepad/keyboard/click, and `400ms` fade under `reduceMotion` (toggleable in Settings).
- Added `XboxButtonGlyph.tsx` & `XboxGlyphCombo`: pure white (`#FFFFFF` / `#F8FAFC`) sculpted monochrome Xbox button glyphs (`A`, `B`, `X`, `Y`, `LB`, `RB`, `LT`, `RT`, `MENU`, `VIEW`, `GUIDE`, `L3`, `R3`, `DPAD`) with subtle dark shadow depth—replacing all plain-text `[A]`/`[B]`/`[START]` brackets globally across the entire app.
- Made `ConsoleTopBar.tsx` persistent across all 5 top-level pages (`Home`, `Retro Vault`, `4K Media`, `Stream Portal`, `Settings`) with clear active-tab highlighting, removed `Setup` from the top bar, and made `LB`/`RB` bumper indicators strictly non-interactive visual helpers (`pointer-events-none`, `aria-hidden="true"`, excluded from `data-nav-item`).
- Redesigned `ConsoleActionBar.tsx` for spacious 10-foot legibility using monochrome `XboxButtonGlyph` prompts grouped into context actions and global shortcuts.
- Added global `XboxGuideOverlay.tsx` bound to the **Xbox Guide button** (Gamepad button 16), keyboard `Home` / `Shift+Tab`, and a top-bar Guide trigger, providing focus-trapped quick app switching, live ambient synth/Foley controls, Virtual Cursor/Fullscreen toggles, hardware tier readout, and window/exit actions.

### Pass 2 — Animated Full-App Home Hub, Retro Vault Setup Guidance & PS5 Generative Ambient Synth
- Overhauled `HomePage.tsx`, `HeroStage.tsx`, and `ContentRail.tsx` into a rich, full-app animated console hub featuring a reactive spotlight Hero Stage and 5 dense, purposeful rails (**Quick Apps & Hubs**, **Continue Playing & Watching** with smart empty-state quick actions, **Retro Consoles & Games**, **4K Cinema & Local Media**, and **Connected Streaming Portals**) with GPU-composited staggered entrances and focus-reactive transitions.
- Added a prominent internal **Engine & BIOS Setup** button with missing-setup status badge inside `RetroVaultPage.tsx`, plus high-contrast 10-foot **Unconfigured Console Callout Panels** whenever a filtered console station is missing its emulator binary, PS1/PS2 BIOS, or Original Xbox system files—with one-click targeting into `EngineSetupPage.tsx`.
- Replaced the static background drone in `uiAudio.ts` with a multi-voice **PS5-style generative Web Audio ambient synthesizer** (warm detuned low-pass pad chords, sub-bass foundation, soft crystalline overtones, LFO filter sweep, subtle stereo space, and per-screen harmonic mood shifts).
- Added automatic multi-reason **PS5-style playback ducking** (`uiAudio.setDuckReason`) that smoothly fades the ambient synth to 0% whenever 4K local video playback, Dedicated Web Media, Stream Portal, or a retro emulator is active, and smoothly fades it back in upon return.

### Pass 3 — Sectioned Settings, Deep Customization, 8 Background Engines & Dynamic Hardware Auto-Optimization
- Rebuilt `SettingsPage.tsx` into a console-native **7-section category hub** (**Appearance & Customization**, **Hardware & Performance**, **Audio & Ambient Synth**, **Controller & Virtual Cursor**, **Media, ROMs & BIOS**, **Connected Streaming Sites**, and **System & About**) with animated transitions and clean `B` navigation back to the category list or Home.
- Added live-applied, persisted customization options across `index.css`, `App.tsx`, and `configStore.ts`: **6 Accent Palettes** (`Console Ice`, `PlayStation Cobalt`, `Xbox Emerald`, `Crimson Cinema`, `Amber Gold`, `Violet Pulse`), **Focus Glow Intensity**, **Tile Corner Style**, **Glass Surface Opacity/Blur**, **UI Scale / TV Distance**, **Animation Intensity**, **Weather Widget toggle**, **12h / 24h Clock format**, **Startup Splash toggle**, and one-click **Reset Appearance to Defaults**.
- Expanded `DynamicBackground.tsx` to **8 GPU-scaled background engines** with live preview cards: **Silk Ribbons**, **Deep Space Starfield**, **Retro Synthwave Grid**, **Aurora Borealis**, **Floating Bokeh**, **Geometric Mesh / Constellations**, **Obsidian Minimal**, and **Custom Wallpaper**—all scaling automatically with the hardware tier and freezing cleanly under `reduceMotion`.
- Replaced hardcoded hardware assumptions with **Dynamic Hardware Auto-Optimization** (`systemMonitor.ts`, `configStore.ts`, `emulatorManager.ts`, `mediaEngine.ts`): scores real CPU cores/clock, GPU vendor/VRAM, and system RAM (`auto` mode by default, with manual override support) and displays a **Detected System Hardware Card**, **Auto-Selected Optimizations**, and a **Plain-English Expected Performance Report** in **Settings → Hardware & Performance**.

### Pass 4 — Dedicated Web Media, Packaging Hygiene & End-User Documentation
- Added a persisted `mediaWebSite` setting (`enabled`, `title`, `url`, `preferTvUserAgent`) and a console-native **Local 4K Library / Web Media** mode switcher inside `MediaPlayerPage.tsx`: renders full-bleed `<webview partition="persist:streamportal">` with **zero browser chrome**, Smart TV UA support, Fullscreen HUD, Virtual Cursor support, automatic PS5 synth ducking, a 10-foot empty state jumping directly to **Settings → Media, ROMs & BIOS**, and a live configuration card in Settings.
- Relocated USB installer template sources from root `external-drive/` into `scripts/installer-template/` and removed the confusing root `external-drive/` directory.
- Hardened `scripts/package-drive.ps1` to automatically purge old/stale `*Setup*.exe` and `.blockmap` files in `release/` and cleanly rebuild `release/external-drive/installer/` so only the single latest Setup `.exe` remains.
- Added an explicit **Release & Version-Bumping Checklist** in `AGENTS.md`, aligned all code/script/doc version strings to `v0.0.6`, and rewrote `README.md` as a polished, plain-English showcase for everyday end users.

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
