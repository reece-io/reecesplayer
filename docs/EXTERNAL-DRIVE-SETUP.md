# External Drive Installer & Setup Wizard — Reece's Player (v0.1.3)

This workflow packages **Reece's Player v0.1.3** into a self-contained folder for a USB flash drive or external HDD/SSD so you can plug it into any Windows 10/11 PC and install by double-clicking **`Setup-Reeces-Player.bat`**.

The installer template sources live in **`scripts/installer-template/`** (never copy that folder directly—always use the built output in **`release/external-drive/`**).

---

## 1. Building the External Drive Bundle

Run from the repository root (`F:\Coding Projects\Reece'sPlayer`). In PowerShell, use `npm.cmd` if `npm.ps1` is blocked by execution policy.

### Minimal Bundle (Installer + Setup Wizard + Empty Payload Structure)
```powershell
npm.cmd run package:drive
```
This automatically cleans out any old/stale `*Setup*.exe` and `.blockmap` files in `release\`, runs `npm.cmd run package` (TypeScript check, main build, Vite build, and Windows NSIS installer), and stages a clean bundle in:
```text
release\external-drive\
```

### Full Offline Bundle (Includes Portable Runtimes + BIOS Files)
```powershell
npm.cmd run package:drive:full
```
Stages the latest NSIS installer plus clean copies of `runtimes\` (PCSX2, DuckStation, Dolphin, Stella, xemu, FFmpeg, mpv, `gamecontrollerdb.txt` — automatically excluding `_downloads\`, caches, logs, and dev `xemu.toml`) and `bios\`.

### Custom Staging Flags (`scripts/package-drive.ps1`)
```powershell
# Include everything (runtimes + BIOS + ROMs)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/package-drive.ps1 -IncludeAllPayload

# Re-stage the drive bundle without rebuilding the NSIS installer (still prunes older Setup EXEs)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/package-drive.ps1 -SkipBuild -IncludeRuntimes -IncludeBios

# Stage directly onto a mounted USB drive (e.g. E:\ReecesPlayer)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/package-drive.ps1 -OutputDir "E:\ReecesPlayer" -IncludeRuntimes -IncludeBios
```

---

## 2. Drive Bundle Layout (`release\external-drive\`)

```text
<USB Drive>\ReecesPlayer\
├── Setup-Reeces-Player.bat          # Double-click this on any Windows PC
├── setup-wizard.ps1                 # Guided WinForms setup wizard
├── README.txt                       # End-user quick-start guide
├── bundle-manifest.json             # Version & staged payload summary
├── installer\
│   └── Reece's Player Setup 0.1.3.exe
└── payload\                         # Optional pre-staged folders
    ├── runtimes\                    # Copied to %APPDATA%\Reece's Player\runtimes\
    ├── bios\                        # Copied to <InstallDir>\bios\
    └── roms\                        # Copied to <InstallDir>\roms\
        ├── ps2\
        ├── ps1\
        ├── gamecube\
        ├── atari\
        └── xbox\
```

> **Note:** Build artifacts (`dist\`, `dist-electron\`, `node_modules\`, `.git\`, `runtimes\_downloads\`) are never copied into the drive bundle. Unpacked binaries (`release\win-unpacked\`) stay gitignored while `release\console setup\` and the NSIS installer kit in `release\` are tracked for easy PC-to-PC setup, and `scripts/package-drive.ps1` always refreshes `release\external-drive\` and `release\console setup\` cleanly while pruning older `*Setup*.exe` versions.

---

## 3. Staging Optional Payloads Manually

If you built the minimal bundle (`npm.cmd run package:drive`), you can still drop files directly onto the USB drive at any time before plugging it into the target PC:

* **`payload\runtimes\`** — Copy portable emulator folders (`pcsx2`, `duckstation`, `dolphin`, `stella`, `xemu`, `ffmpeg`, `mpv`) and `gamecontrollerdb.txt`. To pre-stage Original Xbox system files, place `mcpx_1.0.bin`, your Flash BIOS `.bin`, and `xbox_hdd.qcow2` inside `payload\runtimes\xemu\bios\`.
* **`payload\bios\`** — Place PS2 BIOS files in `payload\bios\ps2_bios\` (or `ps2\`) and PS1 BIOS files in `payload\bios\ps1\`.
* **`payload\roms\`** — Drop ROMs into `ps2\`, `ps1\`, `gamecube\`, `atari\` (Atari 2600), and `xbox\`.

The setup wizard inspects `payload\` automatically at startup and enables copy checkboxes only for folders that contain files.

---

## 4. Installing on a Target Windows PC

1. Plug the external/USB drive into the target Windows 10/11 PC (any drive letter works).
2. Open the bundle folder and double-click **`Setup-Reeces-Player.bat`**.
   * The launcher resolves its own folder via `%~dp0` and starts PowerShell with `-NoProfile -ExecutionPolicy Bypass -STA`, avoiding PowerShell script execution policy errors.
3. In the Setup Wizard:
   * **Target Installation Folder:** Defaults to `%LOCALAPPDATA%\Programs\Reece's Player` (user-writable, no admin UAC needed) or pick any custom folder via **Browse...**.
   * **Initial Hardware Profile:** Defaults to **`auto`** (Auto-Optimize — dynamically detects CPU, GPU, VRAM & RAM on launch), or choose a manual override (`low-spec`, `balanced-1030`, `high-end`).
   * **Pre-Staged Drive Payloads:** Choose which detected payload folders (`runtimes`, `bios`, `roms`) to copy.
   * **Shortcuts & Launch Options:** Toggle Desktop/Start Menu shortcuts, silent vs. interactive NSIS install, and auto-launch on completion.
4. Click **Install Reece's Player**.

The wizard installs the app, copies selected payloads cleanly via `robocopy`, seeds `%APPDATA%\Reece's Player\reeces-player-data.json` (preserving any existing user data if upgrading), creates shortcuts, and launches Reece's Player.

---

## 5. Unattended / Scripted CLI Mode

`Setup-Reeces-Player.bat` forwards command-line flags directly to `setup-wizard.ps1`:

```powershell
# Silent install with dynamic Auto-Optimization (recommended)
.\Setup-Reeces-Player.bat -Silent -HardwareProfile auto

# Custom target folder, manual high-end override, skip copying ROMs, do not launch after install
.\Setup-Reeces-Player.bat -Silent -InstallDir "D:\Games\ReecesPlayer" -HardwareProfile high-end -ApplyUiPreset -SkipRoms -NoLaunch
```

Available flags: `-Silent`, `-InstallDir <path>`, `-HardwareProfile <auto|low-spec|balanced-1030|high-end>`, `-ApplyUiPreset`, `-SkipRuntimes`, `-SkipBios`, `-SkipRoms`, `-NoDesktopShortcut`, `-NoStartMenuShortcut`, `-InteractiveInstaller`, `-NoLaunch`.
