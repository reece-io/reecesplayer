# Reece's Player

**Turn any Windows PC into a 4K living-room gaming & entertainment console—controlled right from the couch.**

Reece's Player (`v0.0.7`) brings your retro games, 4K local movies, favorite web media site, Smart TV streaming portals, and instant-play browser games together inside one sleek, full-screen 10-foot console interface built for Xbox/PlayStation controllers, keyboards, and mice alike. Whether you are using an older living-room PC or a high-end 4K gaming rig, Reece's Player automatically detects your hardware and tunes itself for smooth performance.

---

## What It Does

### Retro Gaming Vault
Play five classic console eras from one organized, cover-art-first game shelf:
- **Supported Consoles:** Atari 2600, PlayStation 1, PlayStation 2, GameCube / Wii, and Original Xbox.
- **One-Click Engine & BIOS Setup:** Open **Engine & BIOS Setup** right inside the Retro Vault to download portable emulators automatically, import PlayStation BIOS folders or Original Xbox system files (`mcpx_1.0.bin`, Flash BIOS, `xbox_hdd.qcow2`), and keep your controller bindings synced.
- **Helpful Console Guidance:** If a console station isn't set up yet, the Vault shows a styled console banner explaining exactly what is missing and jumps you straight to its setup card with one press.
- **Keep Your Library Tidy:** Use **Flush Missing ROMs** in Settings to clear deleted or moved games from both Home and Retro Vault in one click.

### 4K Local Cinema & Dedicated Web Media
A dedicated living-room cinema for both your local movie collection and your favorite web media platform:
- **Local 4K Library:** Play local 4K movies and shows straight from your drive with automatic hardware-accelerated video conversion (NVIDIA NVENC, AMD AMF, or Intel Quick Sync, with smooth software fallback when needed).
- **Subtitles & External HDR:** Full support for `.srt`, `.vtt`, and `.ass` subtitles, keyboard/controller seeking, saved playback speed, optional one-click launch in **mpv** for 4K HDR tone-mapping, and a **Clean** button to clear your loaded video queue instantly.
- **Dedicated Web Media (Zero Browser Chrome):** Switch to the **Web Media** tab inside 4K Media to open any personal media website you link in **Settings → Media, ROMs & BIOS**. It runs full-screen with zero browser bars, supports Smart TV layout mode and popup protection, and automatically pauses menu ambiance while you watch.

### Stream Portal (Collapsible Menu & Centered Cinema View)
Watch your favorite streaming sites without bulky desktop browser clutter:
- **Centered, Distraction-Free Display:** All site tabs and controls tuck neatly into a collapsible **Sites & Controls** drawer (open anytime with **`Y`** or the compact top-left pill; close with **`B`**), giving the active streaming site center stage.
- **Smart TV Layout & Ad Shield:** Uses living-room TV layouts (such as YouTube TV) and blocks intrusive ad popups while allowing normal account sign-ins.
- **Easy Site Management:** Jump directly from the Portal Menu to **Settings → Connected Streaming Sites** (highlighted with a burst glow) to add, edit, reorder, pin, or remove sites.
- **Note on DRM-Protected Services:** Because Reece's Player runs on an open-source Electron build without proprietary Google Widevine modules, DRM-locked streaming services (such as Netflix, Prime Video, or Disney+) may display a protected-content error; Stream Portal surfaces a clear notice when visiting those sites.

### Browser Games (Beta)
Jump straight into thousands of free instant-play web games right from the living room:
- **Top 5 Free Browser Game Sites Built In:** **Poki**, **CrazyGames**, **itch.io Web Games**, **Armor Games**, and **Coolmath Games**—each with custom console artwork and a clean collapsible **Games & Controls** menu (`Y`) so your game stays front-and-center.
- **Ready for Mouse & Controller Web Games:** Protected by Ad Shield with saved progress, fullscreen mode, automatic menu-music muting while playing, and instant **`L3 + R3`** Virtual Cursor for mouse-driven web games.

### True 10-Foot Console Experience
Crafted to look, sound, and feel like a real living-room console from startup to shutdown:
- **Precision Controller Navigation & Sticks:** Click **`L3 + R3`** together anytime to toggle the smooth, velocity-damped **Virtual Cursor** controlled by the **Left Stick**; use the **Right Stick** anywhere in the app to smoothly scroll pages, rails, and menus (whether the cursor is on or off). Directional focus accurately follows rows and panels and remembers where you left off on every page.
- **Animated Splash, Monochrome Xbox Prompts & Global Guide:** Launches with an animated logo reveal and custom Windows app icon, uses pure white monochrome Xbox button glyphs everywhere, and opens a global **Xbox Guide Menu** (press the **Xbox Guide** button, `Home`, or `Shift+Tab`) from anywhere.
- **Pure 432Hz Ambient Synth & Classy Console Sounds:** Gentle evolving background chords tuned strictly to **432Hz** (with automatic fade-out whenever movies, streams, browser games, or retro games run) paired with modern woody-glass click, confirm, back, and menu-swell feedback sounds—all synced live under **Settings → Audio & Feedback**.
- **Deep Customization & PS3 Full Glass Mode:** Choose from **8 curated static color themes + 3 Dynamic Cycling Gradient Themes** that tint glass panels and controls globally, turn on **PS3 Full Glass & Reflections** for crystal liquid-glass sheen and bevel highlights, pick from **8 animated background engines**, customize rich **bespoke tile artwork**, and enjoy isolated icon-badged Settings panels with deep-link burst-glow highlights.

### Smart Hardware Auto-Optimization
Reece's Player inspects your actual **CPU, GPU, video memory, and RAM** on startup and tunes itself automatically for smooth performance. Open **Settings → Hardware & Performance** to see your detected hardware, active optimizations, and **Performance Expectations for this PC** across menus, 4K movies, and every retro console (with manual profile overrides always available).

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
