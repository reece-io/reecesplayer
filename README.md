# Reece's Player

**Turn any Windows PC into a silky-smooth 60 FPS 4K living-room gaming & entertainment console—controlled right from the couch.**

Reece's Player (`v0.0.8`) brings your retro games, 4K local movies, favorite web media site, Smart TV streaming portals, and controller-ready browser games together inside one sleek, full-screen 10-foot console interface built for Xbox/PlayStation controllers, keyboards, and mice alike. With Netflix-style multi-user profiles, automatic hardware optimization, clear reflective PS3 glass, calm multi-instrument console soundtracks, and all settings unified inside the Xbox Guide, Reece's Player feels like a dedicated living-room console from the moment you launch it.

---

## What It Does

### Netflix-Style Multi-Profile Console (Up to 3 Isolated Profiles)
Share one living-room PC without mixing up themes, logins, or game saves:
- **"Who's Playing?" Profile Picker & Welcome Screen:** Create up to **3 user profiles** with custom avatars or built-in console emblems, greeted by a smooth fade-in `"Welcome back, <Name>"` screen.
- **Complete Per-Profile Isolation:** Each profile stores its own settings, themes, wallpapers, streaming sites, media history, isolated web login/cookie partition, and dedicated save folder—switch anytime right from the Xbox Guide.

### Retro Gaming Vault
Play five classic console eras from one organized, cover-art-first game shelf:
- **Supported Consoles:** Atari 2600, PlayStation 1, PlayStation 2, GameCube / Wii, and Original Xbox.
- **One-Click Engine & BIOS Setup:** Open **Engine & BIOS Setup** right inside the Retro Vault to download portable emulators automatically, import PlayStation BIOS folders or Original Xbox system files (`mcpx_1.0.bin`, Flash BIOS, `xbox_hdd.qcow2`), and keep your controller bindings synced.
- **Helpful Console Guidance:** If a console station isn't set up yet, the Vault shows a styled console banner explaining exactly what is missing and jumps you straight to its setup card with one press.
- **Keep Your Library Tidy:** Use **Flush Missing ROMs** in **Xbox Guide → Media, ROMs & BIOS** to clear deleted or moved games from both Home and Retro Vault in one click.

### 4K Local Cinema & Dedicated Web Media
A dedicated living-room cinema for both your local movie collection and your favorite web media platform:
- **Local 4K Library:** Play local 4K movies and shows straight from your drive with automatic hardware-accelerated video conversion (NVIDIA NVENC, AMD AMF, or Intel Quick Sync, with smooth software fallback when needed).
- **Subtitles & External HDR:** Full support for `.srt`, `.vtt`, and `.ass` subtitles, keyboard/controller seeking, saved playback speed, optional one-click launch in **mpv** for 4K HDR tone-mapping, and a **Clean** button to clear your loaded video queue instantly.
- **Dedicated Web Media (Zero Browser Chrome):** Switch to the **Web Media** tab inside 4K Media to open any personal media website you link in **Xbox Guide → Media, ROMs & BIOS**. It runs full-screen with zero browser bars, supports Smart TV layout mode and popup protection, and automatically pauses menu music while you watch.

### Stream Portal (Collapsible Menu & Centered Cinema View)
Watch your favorite streaming sites without bulky desktop browser clutter:
- **Centered, Distraction-Free Display:** All site tabs and controls tuck neatly into a collapsible **Sites & Controls** drawer (open anytime with **`Y`** or the compact top-left pill; close with **`B`**), giving the active streaming site center stage.
- **Smart TV Layout & Ad Shield:** Uses living-room TV layouts (such as YouTube TV) and blocks intrusive ad popups while allowing normal account sign-ins.
- **Easy Site Management:** Jump directly from the Portal Menu to **Xbox Guide → Connected Streaming Sites** (highlighted with a burst glow) to add, edit, reorder, pin, or remove sites.
- **Note on DRM-Protected Services:** Because Reece's Player runs on an open-source Electron build without proprietary Google Widevine modules, DRM-locked streaming services (such as Netflix, Prime Video, or Disney+) may display a protected-content error; Stream Portal surfaces a clear notice when visiting those sites.

### Browser Games (Full Controller Support)
Play thousands of free instant-play web games right from the couch—graduated into a full living-room gaming portal:
- **Top 5 Free Browser Game Sites Built In:** **Poki**, **CrazyGames**, **itch.io Web Games**, **Armor Games**, and **Coolmath Games**—each with sleek high-res console artwork and a collapsible **Games & Controls** menu (`Y`).
- **3 Controller Play Modes:**
  - **Controller-to-Keyboard Bridge (Arrows or WASD):** Translates your Xbox controller directly into crisp keyboard controls (D-Pad/Left Stick → Arrows or WASD, `A` → Space, `X` → `Z`/`E`, `B` → `Esc`, `RT` → Enter) so keyboard-only web games play effortlessly from the couch.
  - **Native Gamepad:** Passes HTML5 Gamepad API input directly to modern WebGL games without fighting the app UI.
  - **Virtual Cursor (`L3 + R3`):** Smooth analog mouse cursor for point-and-click web games.
- **Optimized Fullscreen Gameplay:** Automatically pauses background animations and fades menu music to 0% while you play, with one-click fullscreen and Ad Shield built in.

### True 60 FPS 10-Foot Console Experience
Crafted to look, sound, and feel like a real flagship console from startup to shutdown:
- **Centered Bumper-Only App Ribbon & Unified Xbox Guide:** Switch core apps cleanly with **`LB` / `RB`** (on controller or mouse), while pressing the **Xbox Guide** button (`Home` / `Shift+Tab` / top-left crest) opens **all Settings & Quick Controls** ordered from most important to least important—with strict step-by-step vertical navigation so you can never skip a setting.
- **Real Optimized Fullscreen Mode:** True OS-level fullscreen (`F11` / Guide) with 4 persisted fullscreen options: **Launch in Fullscreen Automatically**, **Auto-Hide Mouse Cursor**, **Hide Top & Bottom Bars**, and **Keep Screen Awake** (Windows display-sleep prevention).
- **Clear Reflective PS3 Glass & Cyber/Sci-Fi Wallpapers:** Enable **PS3 Clear Reflective Glass** for razor-sharp transparent architectural glass with crisp diagonal reflections and etched panel headers (no heavy frosted blur), pair it with **6 offline 4K-sharp Cyber & Sci-Fi Wallpapers** or **7 animated background engines**, **11 accent themes** (8 static + 3 dynamic cycling), bold console icons, and sleek editorial artwork integrated right into the Home top banner.
- **Calm, Happy Multi-Instrument Soundtracks & Open-Source Music Library:** Enjoy **4 built-in 432Hz-tuned multi-instrument songs** (*Morning Horizon*, *Starlight Lounge*, *Sunny Courtyard*, and *432Hz Pure Sanctuary*)—or load your own royalty-free/open-source MP3, OGG, WAV, or FLAC tracks and folders—all paired with classy PS5/Xbox UI clicks and automatic playback ducking to 0%.
- **Hardened App & Network Security:** Locked main-window navigation, webview permission shields (blocking camera, mic, geolocation, USB, and notifications by default), loopback-validated local media streaming, and isolated per-profile browser sessions.

### Smart Hardware Auto-Optimization
Reece's Player inspects your actual **CPU, GPU, video memory, and RAM** on startup and tunes itself automatically for locked 60 FPS performance. Open **Xbox Guide → Hardware & Performance** to see your detected hardware, active optimizations, and **Performance Expectations for this PC** across menus, 4K movies, and every retro console (with manual profile overrides always available).

---

## Under the Hood

| Component | Role in Reece's Player |
| --- | --- |
| **Electron & React** | Full-screen Windows 10/11 console shell and 60 FPS GPU-composited living-room UI |
| **FFmpeg & hls.js** | Local 4K video probing, subtitle extraction, and hardware/software live conversion |
| **mpv** *(optional portable runtime)* | External high-bitrate 4K & HDR playback |
| **PCSX2** *(portable)* | PlayStation 2 emulation |
| **DuckStation** *(portable)* | PlayStation 1 emulation |
| **Dolphin** *(portable)* | GameCube & Wii emulation |
| **Stella** *(portable)* | Atari 2600 emulation |
| **xemu** *(portable)* | Original Xbox emulation |

---

## How to Install & Run

### For Everyday Users (External Drive / Plug-and-Play Setup Wizard)
The easiest way to install Reece's Player on any Windows 10 or 11 living-room PC is with the USB / External Drive bundle:

1. **Plug in your USB / external drive** containing the Reece's Player installer bundle and open its folder.
2. **Double-click `Setup-Reeces-Player.bat`** — the guided setup wizard opens automatically (works from any drive letter, no terminal commands needed).
3. **Follow the prompts** to pick your install folder, keep **Auto-Optimize** enabled (recommended), optionally copy any pre-staged emulators, BIOS files, or ROMs from the drive, and click **Install Reece's Player**.

For full details on pre-staging emulators, BIOS files, ROMs, or running unattended installs, see the [External Drive Setup Guide](docs/EXTERNAL-DRIVE-SETUP.md).

---

### For Developers (Build from Source)

**Requirements:** Windows 10/11 (x64) and Node.js 18+.

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Run in development mode (Vite + TypeScript watch + Electron)
npm.cmd run dev

# 3. Type-check & build production bundles
npm.cmd run build

# 4. Build Windows NSIS installer (with custom build/icon.ico) into release\
npm.cmd run package

# 5. Build & stage a clean USB/External Drive bundle into release\external-drive\
npm.cmd run package:drive

# (Optional) Same as above, also staging portable runtimes\ and bios\
npm.cmd run package:drive:full
```

> **Note for contributors:** See [AGENTS.md](AGENTS.md) for architecture notes, emulator quirks, IPC contracts, and the version-bumping checklist.
