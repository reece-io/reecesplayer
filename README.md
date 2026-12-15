# Reece's Player

**Turn any Windows PC into a 4K living-room gaming & entertainment console—controlled right from the couch.**

Reece's Player (`v0.0.6`) brings your retro games, 4K local movies, favorite web media site, and Smart TV streaming portals together inside one clean, full-screen 10-foot interface designed for Xbox/PlayStation controllers, keyboards, and mice alike. Whether you are running an older compact living-room PC or a high-end 4K gaming rig, Reece's Player automatically detects your hardware and tunes itself for smooth performance.

---

## What It Does

### Retro Gaming Vault
Play five classic console eras from one organized, cover-art-first game shelf:
- **Supported Consoles:** Atari 2600, PlayStation 1, PlayStation 2, GameCube / Wii, and Original Xbox.
- **One-Click Engine & BIOS Setup:** Open **Engine & BIOS Setup** right inside the Retro Vault to download portable emulators automatically, import PlayStation BIOS folders or Original Xbox system files (`mcpx_1.0.bin`, Flash BIOS, `xbox_hdd.qcow2`), and sync your controller layout.
- **Helpful Console Guidance:** If a console station isn't configured yet, the Vault tells you exactly what is missing and jumps you straight to its setup card with one press.
- **Keep Your Library Tidy:** Use **Flush Missing ROMs** in Settings to clear out deleted or moved game files from your Home screen and Retro Vault in one click.

### 4K Local Cinema & Dedicated Web Media
A dedicated living-room movie player for both your local collection and your favorite web media platform:
- **Local 4K Library:** Play local 4K movies and shows straight from your drive with automatic hardware-accelerated transcoding (NVIDIA NVENC, AMD AMF, or Intel Quick Sync, with smooth software fallback when needed).
- **Subtitles & External HDR:** Full support for `.srt`, `.vtt`, and `.ass` subtitles, keyboard/controller seeking, saved playback speed, optional one-click launch in **mpv** for HDR tone-mapping, and a **Clean** button to clear your loaded media queue instantly.
- **Dedicated Web Media (Zero Browser Chrome):** Switch to the **Web Media** tab inside 4K Media Player to open any personal media site you configure in Settings (**Settings → Media, ROMs & BIOS**). It runs full-screen with no address bar or browser clutter, includes Smart TV User-Agent mode and Ad Shield, and automatically pauses ambient menu music while you watch.

### Stream Portal
Launch your favorite streaming sites like real TV apps—no tiny desktop address bars:
- **5-Tile TV Topbar + "More" Drawer:** Your top 5 pinned streaming sites sit cleanly across the top, with any additional saved sites tucked into a controller-friendly **More** overlay.
- **Smart TV Mode & Ad Shield:** Uses living-room TV layouts (such as YouTube TV) and filters intrusive ad popups while still allowing normal account sign-in windows.
- **Easy Site Management:** Add, edit, reorder, pin, or remove streaming sites from **Settings → Connected Streaming Sites**.
- **Note on DRM-Protected Services:** Because Reece's Player runs on an open-source Electron build without proprietary Google Widevine DRM modules, DRM-locked streaming services (such as Netflix, Prime Video, or Disney+) may display a protected-content error; Stream Portal surfaces a clear notice when you visit those sites.

### True 10-Foot Console Experience
Built from the ground up to feel like a modern living-room console from the moment it turns on:
- **Animated Startup Splash:** Launches with a smooth, playful animated logo reveal (skippable instantly with any button, or toggleable in Settings).
- **Monochrome Xbox Prompts & Global Guide Menu:** Clean white console button glyphs throughout the interface, a persistent 5-tab top bar with `LB` / `RB` switching, and a global **Xbox Guide Menu** (press the **Xbox Guide** button, `Home`, or `Shift+Tab` from anywhere) for instant app switching, audio controls, and power actions.
- **PS5-Style Generative Ambient Synth:** Subtle, evolving harmonic background music that shifts gently by screen and **automatically fades to 0%** whenever a movie plays, Web Media or Stream Portal is open, or a retro game launches—then smoothly returns when you come back to the menu.
- **Deep Customization:** Choose from **8 animated background engines** (Silk Ribbons, Deep Space Starfield, Retro Synthwave Grid, Aurora Borealis, Floating Bokeh, Geometric Mesh, Obsidian Minimal, or your own Custom Wallpaper), **6 accent palettes**, adjustable glass frost, tile corner styles, TV text scaling, clock format, and weather widget toggle.
- **Damped Virtual Cursor:** Press **`View + Menu`** together (or **`R3`**) at any time to toggle a smooth, precision-damped analog pointer for web pages or tricky menus—with 4 cursor styles, 4 sizes, and 3 glow levels in Settings.

### Smart Hardware Auto-Optimization
No guesswork required—Reece's Player inspects your actual **CPU, GPU, VRAM, and RAM** on startup and automatically tunes emulator scaling, video transcoding, glass blur, and background animation density to match your PC. Open **Settings → Hardware & Performance** to see your detected hardware, active optimizations, and a plain-English report explaining what performance to expect across the UI, 4K media, and every retro console (with manual overrides always available if you want them).

---

## Under the Hood

| Component | Role in Reece's Player |
| --- | --- |
| **Electron & React** | Full-screen Windows 10/11 console shell and 60 FPS GPU-composited living-room UI |
| **FFmpeg & hls.js** | Local 4K video probing, subtitle extraction, and hardware/software live transcoding |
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

# 4. Build Windows NSIS installer into release\
npm.cmd run package

# 5. Build & stage a clean USB/External Drive bundle into release\external-drive\
npm.cmd run package:drive

# (Optional) Same as above, also staging portable runtimes\ and bios\
npm.cmd run package:drive:full
```

> **Note for contributors:** See [AGENTS.md](AGENTS.md) for architecture notes, emulator quirks, IPC contracts, and the version-bumping checklist.
