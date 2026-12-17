============================================================
  REECE'S PLAYER (v0.1.3) — CONSOLE SETUP & BIOS KIT
============================================================

QUICK START ON ANOTHER WINDOWS 10 / 11 PC (DOWNLOADED FROM GIT)
------------------------------------------------------------
1. Make sure you downloaded or cloned the full repository
   (including the parent "release\" folder containing
    "Reece's Player Setup 0.1.3.exe").
2. Optional — place any legal console BIOS or game files you own
   into the folders inside this "console setup\" directory:

     bios\atari\      Atari 2600 (Stella) — no external BIOS needed
     bios\ps1\        PlayStation 1 (DuckStation) — e.g. scph5501.bin
     bios\ps2\        PlayStation 2 (PCSX2) — e.g. SCPH-70012.bin / .mec / .nvm
     bios\gamecube\   GameCube / Wii (Dolphin) — optional IPL.bin
     bios\xbox\       Original Xbox (xemu) — mcpx_1.0.bin, flash BIOS .bin,
                                             xbox_hdd.qcow2

     roms\atari\      Atari 2600 ROMs (.a26, .bin, .rom, .zip)
     roms\ps1\        PS1 disc images (.chd, .bin/.cue, .pbp, .iso)
     roms\ps2\        PS2 disc images (.iso, .chd, .cso, .bin)
     roms\gamecube\   GameCube / Wii images (.rvz, .iso, .gcm, .wbfs)
     roms\xbox\       Original Xbox XISO images (.iso, .xiso.iso, .xiso, .cso, .cci)

     runtimes\        Optional pre-staged portable emulators, FFmpeg, mpv,
                      and gamecontrollerdb.txt (if empty, download inside
                      Reece's Player -> Retro Vault -> Engine & BIOS Setup)

3. Double-click:

      Setup-Reeces-Player.bat

   The Setup Wizard automatically locates "Reece's Player Setup 0.1.3.exe"
   in the parent "release\" folder (or in "installer\" if copied here),
   installs Reece's Player, creates your desktop/Start Menu shortcuts,
   seeds your Hardware Profile & folder paths, and copies any BIOS, ROMs,
   and runtimes you placed here!

4. After opening Reece's Player:
   - Go to Retro Vault -> Engine & BIOS Setup to install any remaining
     portable emulators (PCSX2, DuckStation, Dolphin, Stella, xemu),
     FFmpeg, mpv, or controller database updates with one click.

UNATTENDED / SILENT CLI INSTALL (OPTIONAL)
------------------------------------------------------------
  Setup-Reeces-Player.bat -Silent -HardwareProfile auto
