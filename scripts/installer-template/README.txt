============================================================
  REECE'S PLAYER (v0.1.3) — EXTERNAL DRIVE INSTALLER BUNDLE
============================================================

HOW TO INSTALL ON ANY WINDOWS 10 / 11 PC
------------------------------------------------------------
1. Plug this USB / external drive into the target Windows PC.
2. Open this folder on the drive.
3. Double-click:

      Setup-Reeces-Player.bat

   (Works from any drive letter and bypasses PowerShell
    script execution policy automatically.)

4. In the Setup Wizard:
   - Choose the target install directory
     (default: %LOCALAPPDATA%\Programs\Reece's Player).
   - Pick your Hardware Profile:
       * Auto-Optimize (Recommended — detects CPU, GPU, VRAM
         & RAM automatically on launch)
       * Balanced Living-Room (mid/entry dGPU 2-4 GB VRAM)
       * Low-Spec / iGPU
       * High-End 4K (modern dGPU 6 GB+ VRAM)
   - Choose which pre-staged payload folders to copy
     (portable runtimes, BIOS files, ROMs).
   - Click "Install Reece's Player".

OPTIONAL PAYLOAD FOLDERS ON THIS DRIVE
------------------------------------------------------------
  payload\runtimes\   Portable emulators, FFmpeg, mpv,
                      gamecontrollerdb.txt, xemu\bios\
  payload\bios\       PlayStation BIOS files (ps1\, ps2_bios\)
  payload\roms\       ROM folders (ps2\, ps1\, gamecube\,
                      atari\, xbox\)

If a payload folder is empty, you can download emulators and
FFmpeg/mpv later inside the app under Retro Vault ->
"Engine & BIOS Setup".

UNATTENDED / SILENT CLI INSTALL (OPTIONAL)
------------------------------------------------------------
  Setup-Reeces-Player.bat -Silent -HardwareProfile auto
