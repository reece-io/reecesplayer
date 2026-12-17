<#
.SYNOPSIS
  Guided external-drive installer & setup wizard for Reece's Player (v0.1.3).

.DESCRIPTION
  Runs from any drive letter or folder using $PSScriptRoot. Launches the packaged
  NSIS installer, optionally copies pre-staged payload folders (runtimes, bios, roms),
  seeds initial Hardware Profile & path settings, creates shortcuts, and optionally
  launches Reece's Player on completion.

.PARAMETER Silent
  Runs unattended without showing the WinForms GUI.
.PARAMETER InstallDir
  Target installation directory (default: %LOCALAPPDATA%\Programs\Reece's Player).
.PARAMETER HardwareProfile
  Initial hardware profile: auto, low-spec, balanced-1030, or high-end.
.PARAMETER ApplyUiPreset
  Also apply the chosen hardware profile's recommended UI blur & animation intensity.
.PARAMETER SkipRuntimes
  Do not copy payload\runtimes even if present on the drive.
.PARAMETER SkipBios
  Do not copy payload\bios even if present on the drive.
.PARAMETER SkipRoms
  Do not copy payload\roms even if present on the drive.
.PARAMETER NoDesktopShortcut
  Skip creating a Desktop shortcut.
.PARAMETER NoStartMenuShortcut
  Skip creating a Start Menu shortcut.
.PARAMETER InteractiveInstaller
  Show the NSIS installer UI instead of installing silently.
.PARAMETER NoLaunch
  Do not launch Reece's Player after installation completes.
#>
[CmdletBinding()]
param(
  [switch]$Silent,
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA "Programs\Reece's Player"),
  [ValidateSet('auto', 'low-spec', 'balanced-1030', 'high-end')]
  [string]$HardwareProfile = 'auto',
  [switch]$ApplyUiPreset,
  [switch]$SkipRuntimes,
  [switch]$SkipBios,
  [switch]$SkipRoms,
  [switch]$NoDesktopShortcut,
  [switch]$NoStartMenuShortcut,
  [switch]$InteractiveInstaller,
  [switch]$NoLaunch
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$DriveRoot = $PSScriptRoot
$ParentRoot = Split-Path -Path $DriveRoot -Parent
$InstallerDir = Join-Path $DriveRoot 'installer'
$PayloadDir = Join-Path $DriveRoot 'payload'
$SourceRuntimesDir = if (Test-Path -LiteralPath (Join-Path $PayloadDir 'runtimes')) {
  Join-Path $PayloadDir 'runtimes'
} else {
  Join-Path $DriveRoot 'runtimes'
}
$SourceBiosDir = if (Test-Path -LiteralPath (Join-Path $PayloadDir 'bios')) {
  Join-Path $PayloadDir 'bios'
} else {
  Join-Path $DriveRoot 'bios'
}
$SourceRomsDir = if (Test-Path -LiteralPath (Join-Path $PayloadDir 'roms')) {
  Join-Path $PayloadDir 'roms'
} else {
  Join-Path $DriveRoot 'roms'
}
$UserDataDir = Join-Path $env:APPDATA "Reece's Player"

$ProfileMeta = @{
  'auto' = @{
    Label = 'Auto-Optimize — Recommended (detects CPU, GPU, VRAM & RAM on first launch)'
    Blur = 14
    AnimationIntensity = 'full'
  }
  'low-spec' = @{
    Label = 'Low-Spec / iGPU (4-8 GB RAM, 1x Xbox scale, reduced motion)'
    Blur = 8
    AnimationIntensity = 'reduced'
  }
  'balanced-1030' = @{
    Label = 'Balanced Living-Room (2-4 GB VRAM dGPU, 1x Xbox scale, CRF 20)'
    Blur = 14
    AnimationIntensity = 'full'
  }
  'high-end' = @{
    Label = 'High-End 4K (Modern dGPU 6 GB+ VRAM, 2x Xbox scale, CRF 18)'
    Blur = 18
    AnimationIntensity = 'full'
  }
}

function Find-InstallerExe {
  $searchDirs = @(
    $InstallerDir,
    $DriveRoot,
    $ParentRoot,
    (Join-Path $ParentRoot 'external-drive\installer')
  )
  foreach ($dir in $searchDirs) {
    if (-not $dir -or -not (Test-Path -LiteralPath $dir)) { continue }
    $candidates = Get-ChildItem -LiteralPath $dir -Filter '*Setup*.exe' -File -ErrorAction SilentlyContinue |
      Sort-Object LastWriteTime -Descending
    if ($candidates) {
      return $candidates[0].FullName
    }
    $fallbackExe = Get-ChildItem -LiteralPath $dir -Filter '*.exe' -File -ErrorAction SilentlyContinue |
      Sort-Object LastWriteTime -Descending
    if ($fallbackExe) {
      return $fallbackExe[0].FullName
    }
  }
  return $null
}

function Get-FolderStats {
  param([string]$FolderPath)
  if (-not (Test-Path -LiteralPath $FolderPath)) {
    return [PSCustomObject]@{ Exists = $false; FileCount = 0; SizeMB = 0 }
  }
  $files = @(Get-ChildItem -LiteralPath $FolderPath -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object {
      $_.Name -ne '.gitkeep' -and
      $_.Name -ne 'PLACE_FILES_HERE.txt' -and
      $_.Name -ne 'PLACE_ROMS_HERE.txt' -and
      $_.Name -ne 'README.txt'
    })
  $bytes = 0L
  foreach ($f in $files) { $bytes += $f.Length }
  return [PSCustomObject]@{
    Exists = ($files.Count -gt 0)
    FileCount = $files.Count
    SizeMB = [math]::Round($bytes / 1MB, 1)
  }
}

function Get-DetectedHardwareSummary {
  try {
    $cpu = (Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Name)
    $gpus = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name)
    $gpu = ($gpus | Where-Object { $_ -and $_ -notmatch 'Microsoft Basic' } | Select-Object -First 1)
    if (-not $gpu) { $gpu = $gpus | Select-Object -First 1 }
    $cpuText = if ($cpu) { $cpu.Trim() } else { 'Unknown CPU' }
    $gpuText = if ($gpu) { $gpu.Trim() } else { 'Unknown GPU' }
    return "$cpuText  |  $gpuText"
  } catch {
    return 'Windows PC (hardware auto-detection unavailable)'
  }
}

function Copy-PayloadDirectory {
  param(
    [string]$Source,
    [string]$Destination,
    [string[]]$ExcludeDirs = @('_downloads', 'cache', 'logs', "Portable mode managed by Reece's Player"),
    [string[]]$ExcludeFiles = @('.gitkeep', 'PLACE_FILES_HERE.txt', 'PLACE_ROMS_HERE.txt', 'README.txt')
  )
  if (-not (Test-Path -LiteralPath $Source)) { return }
  New-Item -ItemType Directory -Path $Destination -Force | Out-Null

  $roboArgs = @(
    $Source,
    $Destination,
    '/E',
    '/R:1',
    '/W:1',
    '/NFL',
    '/NDL',
    '/NJH',
    '/NJS',
    '/NP'
  )
  if ($ExcludeDirs.Count -gt 0) {
    $roboArgs += '/XD'
    $roboArgs += $ExcludeDirs
  }
  if ($ExcludeFiles.Count -gt 0) {
    $roboArgs += '/XF'
    $roboArgs += $ExcludeFiles
  }

  & robocopy.exe @roboArgs | Out-Null
  $code = $LASTEXITCODE
  # Robocopy exit codes 0-7 indicate success (copied/skipped/extra files); >= 8 indicates failure.
  if ($code -ge 8) {
    throw "Robocopy failed copying '$Source' to '$Destination' (exit code $code)."
  }
}

function Resolve-InstalledExe {
  param([string]$TargetDir)
  $candidates = @(
    (Join-Path $TargetDir "Reece's Player.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\reeces-player\Reece's Player.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\Reece's Player\Reece's Player.exe"),
    (Join-Path $env:ProgramFiles "Reece's Player\Reece's Player.exe")
  )
  foreach ($c in $candidates) {
    if (Test-Path -LiteralPath $c) { return $c }
  }
  if (Test-Path -LiteralPath $TargetDir) {
    $found = Get-ChildItem -LiteralPath $TargetDir -Filter '*.exe' -File -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -notmatch 'Uninstall' } |
      Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  return $null
}

function New-AppShortcut {
  param(
    [string]$ShortcutPath,
    [string]$TargetExe,
    [string]$WorkingDir
  )
  $parent = Split-Path -Path $ShortcutPath -Parent
  if ($parent -and -not (Test-Path -LiteralPath $parent)) {
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
  }
  $shell = New-Object -ComObject WScript.Shell
  $lnk = $shell.CreateShortcut($ShortcutPath)
  $lnk.TargetPath = $TargetExe
  $lnk.WorkingDirectory = $WorkingDir
  $lnk.Description = "Reece's Player — 4K Retro Gaming & Multimedia Hub"
  $lnk.IconLocation = "$TargetExe,0"
  $lnk.Save()
}

function Seed-AppConfig {
  param(
    [string]$AppInstallDir,
    [string]$SelectedProfile,
    [bool]$ApplyUiSettings
  )
  New-Item -ItemType Directory -Path $UserDataDir -Force | Out-Null
  $configPath = Join-Path $UserDataDir 'reeces-player-data.json'

  $data = @{}
  if (Test-Path -LiteralPath $configPath) {
    try {
      $existingRaw = Get-Content -LiteralPath $configPath -Raw -Encoding UTF8
      $parsed = $existingRaw | ConvertFrom-Json
      if ($parsed) {
        foreach ($prop in $parsed.PSObject.Properties) {
          $data[$prop.Name] = $prop.Value
        }
      }
    } catch {
      # If existing JSON is unreadable, start a clean settings seed
      $data = @{}
    }
  }

  $settings = @{}
  if ($data.ContainsKey('settings') -and $data['settings']) {
    foreach ($prop in $data['settings'].PSObject.Properties) {
      $settings[$prop.Name] = $prop.Value
    }
  }

  $romsRoot = Join-Path $AppInstallDir 'roms'
  $biosRoot = Join-Path $AppInstallDir 'bios'
  $ps2Bios = if (Test-Path -LiteralPath (Join-Path $biosRoot 'ps2_bios')) {
    Join-Path $biosRoot 'ps2_bios'
  } else {
    Join-Path $biosRoot 'ps2'
  }
  $ps1Bios = if (Test-Path -LiteralPath (Join-Path $biosRoot 'ps1_bios')) {
    Join-Path $biosRoot 'ps1_bios'
  } else {
    Join-Path $biosRoot 'ps1'
  }

  $settings['hardwareProfile'] = $SelectedProfile
  $settings['ps1BiosDir'] = $ps1Bios
  $settings['ps2BiosDir'] = $ps2Bios
  $settings['romDirectories'] = @{
    ps2 = (Join-Path $romsRoot 'ps2')
    ps1 = (Join-Path $romsRoot 'ps1')
    gamecube = (Join-Path $romsRoot 'gamecube')
    atari = (Join-Path $romsRoot 'atari')
    xbox = (Join-Path $romsRoot 'xbox')
  }

  $xboxBiosDir = Join-Path $UserDataDir 'runtimes\xemu\bios'
  if (Test-Path -LiteralPath $xboxBiosDir) {
    $mcpx = Get-ChildItem -LiteralPath $xboxBiosDir -Filter '*mcpx*' -File -ErrorAction SilentlyContinue | Select-Object -First 1
    $flash = Get-ChildItem -LiteralPath $xboxBiosDir -Filter '*.bin' -File -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -notmatch 'mcpx' } | Select-Object -First 1
    $hdd = Get-ChildItem -LiteralPath $xboxBiosDir -Filter '*.qcow2' -File -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($mcpx) { $settings['xboxMcpxPath'] = $mcpx.FullName }
    if ($flash) { $settings['xboxBiosPath'] = $flash.FullName }
    if ($hdd) { $settings['xboxHddPath'] = $hdd.FullName }
  }

  if ($ApplyUiSettings -and $SelectedProfile -ne 'auto' -and $ProfileMeta.ContainsKey($SelectedProfile)) {
    $settings['backgroundBlur'] = $ProfileMeta[$SelectedProfile].Blur
    $settings['animationIntensity'] = $ProfileMeta[$SelectedProfile].AnimationIntensity
  }

  $data['settings'] = $settings
  $json = $data | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText($configPath, $json, [System.Text.UTF8Encoding]::new($false))
  return $configPath
}

function Invoke-Installation {
  param(
    [hashtable]$Options,
    [scriptblock]$ReportProgress
  )

  $installerExe = Find-InstallerExe
  if (-not $installerExe) {
    throw "No installer .exe found in '$InstallerDir'. Run 'npm.cmd run package:drive' first to build the drive bundle."
  }

  $targetDir = $Options.InstallDir.Trim().TrimEnd('\')
  if (-not $targetDir) {
    throw 'Please choose a valid installation directory.'
  }

  & $ReportProgress 10 "Running Reece's Player installer..."
  if ($Options.InteractiveInstaller) {
    $proc = Start-Process -FilePath $installerExe -Wait -PassThru
  } else {
    # NSIS requires /D=<dir> to be the final unquoted argument even when paths contain spaces.
    $argString = "/S /D=$targetDir"
    $proc = Start-Process -FilePath $installerExe -ArgumentList $argString -Wait -PassThru
  }

  if ($proc.ExitCode -ne 0) {
    throw "Installer exited with code $($proc.ExitCode)."
  }

  $installedExe = Resolve-InstalledExe -TargetDir $targetDir
  if (-not $installedExe) {
    throw "Installation finished, but Reece's Player.exe could not be located in '$targetDir'."
  }
  $resolvedInstallDir = Split-Path -Path $installedExe -Parent
  & $ReportProgress 35 "Installed app at $resolvedInstallDir"

  # Ensure standard roms/ and all 5 console bios/ folders exist in the install directory
  foreach ($sub in @('roms\ps2', 'roms\ps1', 'roms\gamecube', 'roms\atari', 'roms\xbox', 'bios\atari', 'bios\ps1', 'bios\ps2', 'bios\gamecube', 'bios\xbox')) {
    New-Item -ItemType Directory -Path (Join-Path $resolvedInstallDir $sub) -Force | Out-Null
  }

  if ($Options.CopyRuntimes) {
    if ((Get-FolderStats $SourceRuntimesDir).Exists) {
      $dstRuntimes = Join-Path $UserDataDir 'runtimes'
      & $ReportProgress 50 "Copying pre-staged portable runtimes to $dstRuntimes..."
      Copy-PayloadDirectory -Source $SourceRuntimesDir -Destination $dstRuntimes
      # Remove drive-specific xemu.toml so Reece's Player writes fresh target-PC paths on first boot
      $copiedXemuToml = Join-Path $dstRuntimes 'xemu\xemu.toml'
      if (Test-Path -LiteralPath $copiedXemuToml) {
        Remove-Item -LiteralPath $copiedXemuToml -Force -ErrorAction SilentlyContinue
      }
    }
  }

  if ($Options.CopyBios) {
    if ((Get-FolderStats $SourceBiosDir).Exists) {
      $dstBios = Join-Path $resolvedInstallDir 'bios'
      & $ReportProgress 65 "Copying pre-staged BIOS files to $dstBios..."
      Copy-PayloadDirectory -Source $SourceBiosDir -Destination $dstBios
      # Also mirror Xbox system files into runtimes\xemu\bios so xemu detects them immediately
      $xboxSrc = Join-Path $SourceBiosDir 'xbox'
      if ((Get-FolderStats $xboxSrc).Exists) {
        Copy-PayloadDirectory -Source $xboxSrc -Destination (Join-Path $UserDataDir 'runtimes\xemu\bios')
      }
    }
  }

  if ($Options.CopyRoms) {
    if ((Get-FolderStats $SourceRomsDir).Exists) {
      $dstRoms = Join-Path $resolvedInstallDir 'roms'
      & $ReportProgress 78 "Copying pre-staged ROM library to $dstRoms (this may take a while)..."
      Copy-PayloadDirectory -Source $SourceRomsDir -Destination $dstRoms
    }
  }

  & $ReportProgress 88 "Seeding Hardware Profile ($($Options.HardwareProfile)) and directory paths..."
  $configFile = Seed-AppConfig `
    -AppInstallDir $resolvedInstallDir `
    -SelectedProfile $Options.HardwareProfile `
    -ApplyUiSettings ([bool]$Options.ApplyUiPreset)

  & $ReportProgress 94 'Creating shortcuts...'
  if ($Options.CreateDesktopShortcut) {
    $desktop = [Environment]::GetFolderPath('Desktop')
    if ($desktop) {
      New-AppShortcut `
        -ShortcutPath (Join-Path $desktop "Reece's Player.lnk") `
        -TargetExe $installedExe `
        -WorkingDir $resolvedInstallDir
    }
  }
  if ($Options.CreateStartMenuShortcut) {
    $startMenu = Join-Path ([Environment]::GetFolderPath('Programs')) "Reece's Player"
    New-AppShortcut `
      -ShortcutPath (Join-Path $startMenu "Reece's Player.lnk") `
      -TargetExe $installedExe `
      -WorkingDir $resolvedInstallDir
  }

  & $ReportProgress 100 "Setup complete! Config seeded at $configFile"

  if ($Options.LaunchAfterInstall) {
    Start-Process -FilePath $installedExe -WorkingDirectory $resolvedInstallDir
  }

  return $installedExe
}

# --- Unattended / Silent CLI Mode ---
if ($Silent) {
  $cliOptions = @{
    InstallDir = $InstallDir
    HardwareProfile = $HardwareProfile
    ApplyUiPreset = [bool]$ApplyUiPreset
    CopyRuntimes = (-not $SkipRuntimes)
    CopyBios = (-not $SkipBios)
    CopyRoms = (-not $SkipRoms)
    CreateDesktopShortcut = (-not $NoDesktopShortcut)
    CreateStartMenuShortcut = (-not $NoStartMenuShortcut)
    InteractiveInstaller = [bool]$InteractiveInstaller
    LaunchAfterInstall = (-not $NoLaunch)
  }

  Write-Host "Reece's Player v0.1.3 External Drive Setup (Silent Mode)" -ForegroundColor Cyan
  Write-Host "Source Drive: $DriveRoot"
  Invoke-Installation -Options $cliOptions -ReportProgress {
    param($pct, $msg)
    Write-Host ("[{0,3}%] {1}" -f $pct, $msg)
  } | Out-Null
  exit 0
}

# --- Guided Windows Forms Setup Wizard ---
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$installerPath = Find-InstallerExe
$runtimesStats = Get-FolderStats $SourceRuntimesDir
$biosStats = Get-FolderStats $SourceBiosDir
$romsStats = Get-FolderStats $SourceRomsDir
$hwSummary = Get-DetectedHardwareSummary

$bgDark = [System.Drawing.Color]::FromArgb(14, 19, 32)
$panelDark = [System.Drawing.Color]::FromArgb(22, 30, 48)
$textMain = [System.Drawing.Color]::FromArgb(241, 245, 249)
$textMuted = [System.Drawing.Color]::FromArgb(148, 163, 184)
$accentCyan = [System.Drawing.Color]::FromArgb(34, 211, 238)
$accentDark = [System.Drawing.Color]::FromArgb(8, 15, 28)

$form = New-Object System.Windows.Forms.Form
$form.Text = "Reece's Player v0.1.3 — External Drive Setup Wizard"
$form.Size = New-Object System.Drawing.Size(660, 710)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.BackColor = $bgDark
$form.ForeColor = $textMain
$form.Font = New-Object System.Drawing.Font('Segoe UI', 9.5)

$titleLbl = New-Object System.Windows.Forms.Label
$titleLbl.Text = "REECE'S PLAYER — LIVING-ROOM SETUP WIZARD"
$titleLbl.Font = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)
$titleLbl.ForeColor = $accentCyan
$titleLbl.Location = New-Object System.Drawing.Point(20, 16)
$titleLbl.Size = New-Object System.Drawing.Size(600, 28)
$form.Controls.Add($titleLbl)

$subLbl = New-Object System.Windows.Forms.Label
$subLbl.Text = "Source: $DriveRoot`r`nDetected PC: $hwSummary"
$subLbl.ForeColor = $textMuted
$subLbl.Font = New-Object System.Drawing.Font('Segoe UI', 8.5)
$subLbl.Location = New-Object System.Drawing.Point(20, 46)
$subLbl.Size = New-Object System.Drawing.Size(605, 34)
$form.Controls.Add($subLbl)

# 1. Install Location
$dirGroup = New-Object System.Windows.Forms.GroupBox
$dirGroup.Text = '1. Target Installation Folder'
$dirGroup.ForeColor = $accentCyan
$dirGroup.BackColor = $panelDark
$dirGroup.Location = New-Object System.Drawing.Point(20, 88)
$dirGroup.Size = New-Object System.Drawing.Size(605, 74)
$form.Controls.Add($dirGroup)

$dirBox = New-Object System.Windows.Forms.TextBox
$dirBox.Text = $InstallDir
$dirBox.Location = New-Object System.Drawing.Point(14, 28)
$dirBox.Size = New-Object System.Drawing.Size(480, 26)
$dirBox.BackColor = $bgDark
$dirBox.ForeColor = $textMain
$dirGroup.Controls.Add($dirBox)

$browseBtn = New-Object System.Windows.Forms.Button
$browseBtn.Text = 'Browse...'
$browseBtn.Location = New-Object System.Drawing.Point(504, 26)
$browseBtn.Size = New-Object System.Drawing.Size(86, 28)
$browseBtn.BackColor = $bgDark
$browseBtn.ForeColor = $textMain
$browseBtn.FlatStyle = 'Flat'
$browseBtn.Add_Click({
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  $dlg.Description = "Select installation folder for Reece's Player"
  $dlg.SelectedPath = $dirBox.Text
  if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    $dirBox.Text = $dlg.SelectedPath
  }
})
$dirGroup.Controls.Add($browseBtn)

# 2. Hardware Profile
$hwGroup = New-Object System.Windows.Forms.GroupBox
$hwGroup.Text = '2. Initial Hardware & Performance Profile'
$hwGroup.ForeColor = $accentCyan
$hwGroup.BackColor = $panelDark
$hwGroup.Location = New-Object System.Drawing.Point(20, 172)
$hwGroup.Size = New-Object System.Drawing.Size(605, 160)
$form.Controls.Add($hwGroup)

$rbAuto = New-Object System.Windows.Forms.RadioButton
$rbAuto.Text = $ProfileMeta['auto'].Label
$rbAuto.ForeColor = $textMain
$rbAuto.Location = New-Object System.Drawing.Point(14, 24)
$rbAuto.Size = New-Object System.Drawing.Size(575, 22)
$rbAuto.Checked = ($HardwareProfile -eq 'auto')
$hwGroup.Controls.Add($rbAuto)

$rbBalanced = New-Object System.Windows.Forms.RadioButton
$rbBalanced.Text = $ProfileMeta['balanced-1030'].Label
$rbBalanced.ForeColor = $textMain
$rbBalanced.Location = New-Object System.Drawing.Point(14, 50)
$rbBalanced.Size = New-Object System.Drawing.Size(575, 22)
$rbBalanced.Checked = ($HardwareProfile -eq 'balanced-1030')
$hwGroup.Controls.Add($rbBalanced)

$rbLow = New-Object System.Windows.Forms.RadioButton
$rbLow.Text = $ProfileMeta['low-spec'].Label
$rbLow.ForeColor = $textMain
$rbLow.Location = New-Object System.Drawing.Point(14, 76)
$rbLow.Size = New-Object System.Drawing.Size(575, 22)
$rbLow.Checked = ($HardwareProfile -eq 'low-spec')
$hwGroup.Controls.Add($rbLow)

$rbHigh = New-Object System.Windows.Forms.RadioButton
$rbHigh.Text = $ProfileMeta['high-end'].Label
$rbHigh.ForeColor = $textMain
$rbHigh.Location = New-Object System.Drawing.Point(14, 102)
$rbHigh.Size = New-Object System.Drawing.Size(575, 22)
$rbHigh.Checked = ($HardwareProfile -eq 'high-end')
$hwGroup.Controls.Add($rbHigh)

$chkUiPreset = New-Object System.Windows.Forms.CheckBox
$chkUiPreset.Text = 'Apply recommended UI blur & animation intensity for manual profile overrides'
$chkUiPreset.ForeColor = $textMuted
$chkUiPreset.Location = New-Object System.Drawing.Point(14, 130)
$chkUiPreset.Size = New-Object System.Drawing.Size(575, 22)
$chkUiPreset.Checked = $true
$hwGroup.Controls.Add($chkUiPreset)

# 3. Pre-Staged Drive Payloads
$payGroup = New-Object System.Windows.Forms.GroupBox
$payGroup.Text = '3. Pre-Staged Drive Payloads (Optional)'
$payGroup.ForeColor = $accentCyan
$payGroup.BackColor = $panelDark
$payGroup.Location = New-Object System.Drawing.Point(20, 342)
$payGroup.Size = New-Object System.Drawing.Size(605, 110)
$form.Controls.Add($payGroup)

$chkRuntimes = New-Object System.Windows.Forms.CheckBox
$chkRuntimes.Location = New-Object System.Drawing.Point(14, 24)
$chkRuntimes.Size = New-Object System.Drawing.Size(575, 24)
if ($runtimesStats.Exists) {
  $chkRuntimes.Text = "Copy Portable Runtimes (emulators, FFmpeg, mpv) — $($runtimesStats.FileCount) files, $($runtimesStats.SizeMB) MB"
  $chkRuntimes.ForeColor = $textMain
  $chkRuntimes.Checked = (-not $SkipRuntimes)
} else {
  $chkRuntimes.Text = 'Portable Runtimes (not pre-staged — download inside Engine Setup later)'
  $chkRuntimes.ForeColor = $textMuted
  $chkRuntimes.Enabled = $false
}
$payGroup.Controls.Add($chkRuntimes)

$chkBios = New-Object System.Windows.Forms.CheckBox
$chkBios.Location = New-Object System.Drawing.Point(14, 52)
$chkBios.Size = New-Object System.Drawing.Size(575, 24)
if ($biosStats.Exists) {
  $chkBios.Text = "Copy BIOS Files (atari, ps1, ps2, gamecube, xbox) — $($biosStats.FileCount) files, $($biosStats.SizeMB) MB"
  $chkBios.ForeColor = $textMain
  $chkBios.Checked = (-not $SkipBios)
} else {
  $chkBios.Text = 'BIOS Files (drop into bios\atari, ps1, ps2, gamecube, xbox if needed)'
  $chkBios.ForeColor = $textMuted
  $chkBios.Enabled = $false
}
$payGroup.Controls.Add($chkBios)

$chkRoms = New-Object System.Windows.Forms.CheckBox
$chkRoms.Location = New-Object System.Drawing.Point(14, 80)
$chkRoms.Size = New-Object System.Drawing.Size(575, 24)
if ($romsStats.Exists) {
  $chkRoms.Text = "Copy ROM Library — $($romsStats.FileCount) files, $($romsStats.SizeMB) MB"
  $chkRoms.ForeColor = $textMain
  $chkRoms.Checked = (-not $SkipRoms)
} else {
  $chkRoms.Text = 'ROM Library (not pre-staged — add inside roms\ or configure in Retro Vault)'
  $chkRoms.ForeColor = $textMuted
  $chkRoms.Enabled = $false
}
$payGroup.Controls.Add($chkRoms)

# 4. Shortcuts & Finish Options
$optGroup = New-Object System.Windows.Forms.GroupBox
$optGroup.Text = '4. Shortcuts & Launch Options'
$optGroup.ForeColor = $accentCyan
$optGroup.BackColor = $panelDark
$optGroup.Location = New-Object System.Drawing.Point(20, 462)
$optGroup.Size = New-Object System.Drawing.Size(605, 86)
$form.Controls.Add($optGroup)

$chkDesktop = New-Object System.Windows.Forms.CheckBox
$chkDesktop.Text = 'Create Desktop shortcut'
$chkDesktop.ForeColor = $textMain
$chkDesktop.Location = New-Object System.Drawing.Point(14, 24)
$chkDesktop.Size = New-Object System.Drawing.Size(270, 24)
$chkDesktop.Checked = (-not $NoDesktopShortcut)
$optGroup.Controls.Add($chkDesktop)

$chkStartMenu = New-Object System.Windows.Forms.CheckBox
$chkStartMenu.Text = 'Create Start Menu shortcut'
$chkStartMenu.ForeColor = $textMain
$chkStartMenu.Location = New-Object System.Drawing.Point(300, 24)
$chkStartMenu.Size = New-Object System.Drawing.Size(280, 24)
$chkStartMenu.Checked = (-not $NoStartMenuShortcut)
$optGroup.Controls.Add($chkStartMenu)

$chkSilentNsis = New-Object System.Windows.Forms.CheckBox
$chkSilentNsis.Text = 'Run NSIS installer silently (recommended)'
$chkSilentNsis.ForeColor = $textMain
$chkSilentNsis.Location = New-Object System.Drawing.Point(14, 52)
$chkSilentNsis.Size = New-Object System.Drawing.Size(280, 24)
$chkSilentNsis.Checked = (-not $InteractiveInstaller)
$optGroup.Controls.Add($chkSilentNsis)

$chkLaunch = New-Object System.Windows.Forms.CheckBox
$chkLaunch.Text = "Launch Reece's Player when finished"
$chkLaunch.ForeColor = $textMain
$chkLaunch.Location = New-Object System.Drawing.Point(300, 52)
$chkLaunch.Size = New-Object System.Drawing.Size(280, 24)
$chkLaunch.Checked = (-not $NoLaunch)
$optGroup.Controls.Add($chkLaunch)

# Progress & Status
$statusLbl = New-Object System.Windows.Forms.Label
$statusLbl.Text = if ($installerPath) {
  "Ready. Installer found: $(Split-Path $installerPath -Leaf)"
} else {
  "Installer missing in '$InstallerDir'. Run 'npm.cmd run package:drive' first."
}
$statusLbl.ForeColor = if ($installerPath) { $textMuted } else { [System.Drawing.Color]::FromArgb(251, 191, 36) }
$statusLbl.Location = New-Object System.Drawing.Point(20, 560)
$statusLbl.Size = New-Object System.Drawing.Size(605, 22)
$form.Controls.Add($statusLbl)

$progressBar = New-Object System.Windows.Forms.ProgressBar
$progressBar.Location = New-Object System.Drawing.Point(20, 586)
$progressBar.Size = New-Object System.Drawing.Size(605, 18)
$progressBar.Minimum = 0
$progressBar.Maximum = 100
$form.Controls.Add($progressBar)

$installBtn = New-Object System.Windows.Forms.Button
$installBtn.Text = "Install Reece's Player"
$installBtn.Font = New-Object System.Drawing.Font('Segoe UI', 10, [System.Drawing.FontStyle]::Bold)
$installBtn.Location = New-Object System.Drawing.Point(360, 618)
$installBtn.Size = New-Object System.Drawing.Size(175, 36)
$installBtn.BackColor = $accentCyan
$installBtn.ForeColor = $accentDark
$installBtn.FlatStyle = 'Flat'
$installBtn.Enabled = [bool]$installerPath
$form.Controls.Add($installBtn)

$closeBtn = New-Object System.Windows.Forms.Button
$closeBtn.Text = 'Close'
$closeBtn.Location = New-Object System.Drawing.Point(545, 618)
$closeBtn.Size = New-Object System.Drawing.Size(80, 36)
$closeBtn.BackColor = $panelDark
$closeBtn.ForeColor = $textMain
$closeBtn.FlatStyle = 'Flat'
$closeBtn.Add_Click({ $form.Close() })
$form.Controls.Add($closeBtn)

$installBtn.Add_Click({
  $installBtn.Enabled = $false
  $browseBtn.Enabled = $false
  $closeBtn.Enabled = $false

  $selectedProfile = if ($rbAuto.Checked) {
    'auto'
  } elseif ($rbLow.Checked) {
    'low-spec'
  } elseif ($rbHigh.Checked) {
    'high-end'
  } else {
    'balanced-1030'
  }

  $opts = @{
    InstallDir = $dirBox.Text
    HardwareProfile = $selectedProfile
    ApplyUiPreset = $chkUiPreset.Checked
    CopyRuntimes = ($chkRuntimes.Enabled -and $chkRuntimes.Checked)
    CopyBios = ($chkBios.Enabled -and $chkBios.Checked)
    CopyRoms = ($chkRoms.Enabled -and $chkRoms.Checked)
    CreateDesktopShortcut = $chkDesktop.Checked
    CreateStartMenuShortcut = $chkStartMenu.Checked
    InteractiveInstaller = (-not $chkSilentNsis.Checked)
    LaunchAfterInstall = $chkLaunch.Checked
  }

  try {
    $exe = Invoke-Installation -Options $opts -ReportProgress {
      param($pct, $msg)
      $progressBar.Value = [Math]::Max(0, [Math]::Min(100, [int]$pct))
      $statusLbl.ForeColor = $textMain
      $statusLbl.Text = $msg
      [System.Windows.Forms.Application]::DoEvents()
    }
    [System.Windows.Forms.MessageBox]::Show(
      "Reece's Player was installed successfully!`r`n`r`nExecutable: $exe`r`nHardware Profile: $selectedProfile",
      "Setup Complete",
      [System.Windows.Forms.MessageBoxButtons]::OK,
      [System.Windows.Forms.MessageBoxIcon]::Information
    ) | Out-Null
    $form.Close()
  } catch {
    $errMsg = $_.Exception.Message
    $statusLbl.ForeColor = [System.Drawing.Color]::FromArgb(251, 113, 133)
    $statusLbl.Text = "Error: $errMsg"
    [System.Windows.Forms.MessageBox]::Show(
      "Setup failed:`r`n`r`n$errMsg",
      "Setup Error",
      [System.Windows.Forms.MessageBoxButtons]::OK,
      [System.Windows.Forms.MessageBoxIcon]::Error
    ) | Out-Null
    $installBtn.Enabled = $true
    $browseBtn.Enabled = $true
    $closeBtn.Enabled = $true
  }
})

[void]$form.ShowDialog()
