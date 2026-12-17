ORIGINAL XBOX (XEMU) SYSTEM / BIOS FOLDER
============================================================
Original Xbox emulation via xemu REQUIRES 3 system files placed in this folder:

  1. mcpx_1.0.bin          MCPX Boot ROM dump
  2. <flash_bios>.bin      Modified Xbox Flash BIOS (e.g. Complex_4627v1.03.bin)
  3. xbox_hdd.qcow2        Pre-formatted Xbox hard disk image (.qcow2)

When you run Setup-Reeces-Player.bat, any files placed here are copied to:
  %APPDATA%\Reece's Player\runtimes\xemu\bios\
and automatically linked in xemu's configuration!

You can also import these 3 files anytime inside Reece's Player under:
  Retro Vault -> Engine & BIOS Setup -> Original Xbox System Files
