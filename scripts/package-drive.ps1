<#
.SYNOPSIS
  Builds Reece's Player (NSIS installer) and stages a clean external/USB drive bundle.

.DESCRIPTION
  Produces a self-contained folder (default: release\external-drive\) containing:
    - Setup-Reeces-Player.bat (double-click launcher)
    - setup-wizard.ps1        (guided Windows setup wizard)
    - README.txt              (end-user instructions)
    - installer\*.exe         (packaged Windows NSIS installer)
    - payload\                (clean runtimes/bios/roms structure, optionally pre-populated)
    - bundle-manifest.json    (bundle metadata)

  Never copies .git, node_modules, src, dist, dist-electron, runtimes\_downloads, or temp caches.

.PARAMETER OutputDir
  Destination folder for the staged drive bundle (default: release\external-drive).
.PARAMETER SkipBuild
  Reuse an already-built NSIS installer in release\ instead of running 'npm run package'.
.PARAMETER IncludeRuntimes
  Stage portable runtimes from .\runtimes\ into payload\runtimes\ (excluding downloads/caches/logs).
.PARAMETER IncludeBios
  Stage BIOS files from .\bios\ into payload\bios\.
.PARAMETER IncludeRoms
  Stage ROM library from .\roms\ into payload\roms\.
.PARAMETER IncludeAllPayload
  Shorthand for -IncludeRuntimes -IncludeBios -IncludeRoms.
#>
[CmdletBinding()]
param(
  [string]$OutputDir,
  [switch]$SkipBuild,
  [switch]$IncludeRuntimes,
  [switch]$IncludeBios,
  [switch]$IncludeRoms,
  [switch]$IncludeAllPayload
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Path $PSScriptRoot -Parent
$ReleaseDir = Join-Path $ProjectRoot 'release'
$TemplateDir = Join-Path $PSScriptRoot 'installer-template'

if (-not $OutputDir) {
  $OutputDir = Join-Path $ReleaseDir 'external-drive'
}

if ($IncludeAllPayload) {
  $IncludeRuntimes = $true
  $IncludeBios = $true
  $IncludeRoms = $true
}

$pkgJsonPath = Join-Path $ProjectRoot 'package.json'
$pkg = Get-Content -LiteralPath $pkgJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json
$appVersion = $pkg.version

Write-Host "=== Reece's Player v$appVersion — External Drive Bundle Packager ===" -ForegroundColor Cyan

# 1. Clean stale versioned Setup EXEs & build app/NSIS installer unless -SkipBuild was passed
if (-not $SkipBuild) {
  if (Test-Path -LiteralPath $ReleaseDir) {
    $staleArtifacts = @(Get-ChildItem -LiteralPath $ReleaseDir -File -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -like '*Setup*.exe' -or $_.Name -like '*Setup*.exe.blockmap' })
    if ($staleArtifacts.Count -gt 0) {
      Write-Host "[0/4] Cleaning $($staleArtifacts.Count) old Setup artifact(s) from release\..." -ForegroundColor DarkGray
      foreach ($oldFile in $staleArtifacts) {
        Remove-Item -LiteralPath $oldFile.FullName -Force -ErrorAction SilentlyContinue
      }
    }
  }

  Write-Host '[1/4] Building app and Windows NSIS installer (npm.cmd run package)...' -ForegroundColor Yellow
  Push-Location $ProjectRoot
  try {
    & npm.cmd run package
    if ($LASTEXITCODE -ne 0) {
      throw "npm.cmd run package failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }
} else {
  Write-Host '[1/4] Skipping build (-SkipBuild); reusing latest NSIS installer in release\...' -ForegroundColor DarkGray
}

# 2. Locate packaged NSIS installer .exe (and prune any older Setup EXEs in release\)
if (-not (Test-Path -LiteralPath $ReleaseDir)) {
  throw "Release directory '$ReleaseDir' not found. Run without -SkipBuild to build the NSIS installer."
}

$setupCandidates = @(Get-ChildItem -LiteralPath $ReleaseDir -Filter '*.exe' -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -notmatch '^Uninstall' } |
  Sort-Object LastWriteTime -Descending)

$installerExe = $setupCandidates | Select-Object -First 1

if (-not $installerExe) {
  throw "No NSIS setup .exe found in '$ReleaseDir'. Run 'npm.cmd run package' first."
}

# Ensure only the single latest Setup .exe (and its matching .blockmap) remain in release\
$olderSetupExes = @($setupCandidates | Select-Object -Skip 1)
if ($olderSetupExes.Count -gt 0) {
  Write-Host "  - Pruning $($olderSetupExes.Count) stale Setup EXE(s) from release\..." -ForegroundColor DarkGray
  foreach ($oldExe in $olderSetupExes) {
    Remove-Item -LiteralPath $oldExe.FullName -Force -ErrorAction SilentlyContinue
    $oldBlockmap = "$($oldExe.FullName).blockmap"
    if (Test-Path -LiteralPath $oldBlockmap) {
      Remove-Item -LiteralPath $oldBlockmap -Force -ErrorAction SilentlyContinue
    }
  }
}

Write-Host "[2/4] Found NSIS installer: $($installerExe.Name)" -ForegroundColor Green

# 3. Clean & stage drive bundle directory
Write-Host "[3/4] Staging drive bundle at $OutputDir..." -ForegroundColor Yellow
if (Test-Path -LiteralPath $OutputDir) {
  Remove-Item -LiteralPath $OutputDir -Recurse -Force
}

$stageInstallerDir = Join-Path $OutputDir 'installer'
$stagePayloadDir = Join-Path $OutputDir 'payload'
$stageRuntimesDir = Join-Path $stagePayloadDir 'runtimes'
$stageBiosDir = Join-Path $stagePayloadDir 'bios'
$stageRomsDir = Join-Path $stagePayloadDir 'roms'

foreach ($d in @(
  $OutputDir,
  $stageInstallerDir,
  $stageRuntimesDir,
  $stageBiosDir,
  (Join-Path $stageBiosDir 'atari'),
  (Join-Path $stageBiosDir 'ps1'),
  (Join-Path $stageBiosDir 'ps2'),
  (Join-Path $stageBiosDir 'gamecube'),
  (Join-Path $stageBiosDir 'xbox'),
  (Join-Path $stageRomsDir 'ps2'),
  (Join-Path $stageRomsDir 'ps1'),
  (Join-Path $stageRomsDir 'gamecube'),
  (Join-Path $stageRomsDir 'atari'),
  (Join-Path $stageRomsDir 'xbox')
)) {
  New-Item -ItemType Directory -Path $d -Force | Out-Null
}

# Copy launcher, wizard, and end-user README
foreach ($fileName in @('Setup-Reeces-Player.bat', 'setup-wizard.ps1', 'README.txt')) {
  $src = Join-Path $TemplateDir $fileName
  if (-not (Test-Path -LiteralPath $src)) {
    throw "Missing template file: $src"
  }
  Copy-Item -LiteralPath $src -Destination (Join-Path $OutputDir $fileName) -Force
}

# Copy packaged NSIS installer
Copy-Item -LiteralPath $installerExe.FullName -Destination (Join-Path $stageInstallerDir $installerExe.Name) -Force

function Copy-CleanPayload {
  param(
    [string]$Source,
    [string]$Destination,
    [string[]]$ExcludeDirs = @(),
    [string[]]$ExcludeFiles = @()
  )
  if (-not (Test-Path -LiteralPath $Source)) {
    Write-Warning "Payload source not found, skipping: $Source"
    return
  }
  New-Item -ItemType Directory -Path $Destination -Force | Out-Null

  $argsList = @(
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
    $argsList += '/XD'
    $argsList += $ExcludeDirs
  }
  if ($ExcludeFiles.Count -gt 0) {
    $argsList += '/XF'
    $argsList += $ExcludeFiles
  }

  & robocopy.exe @argsList | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "Robocopy failed staging '$Source' -> '$Destination' (exit code $LASTEXITCODE)."
  }
}

# Optional payload staging
if ($IncludeRuntimes) {
  Write-Host '  + Staging portable runtimes (excluding downloads, caches, logs, saves)...'
  Copy-CleanPayload `
    -Source (Join-Path $ProjectRoot 'runtimes') `
    -Destination $stageRuntimesDir `
    -ExcludeDirs @('_downloads', 'cache', 'logs', 'sstates', 'snaps', 'videos', "Portable mode managed by Reece's Player") `
    -ExcludeFiles @('xemu.toml', '*.log', '*.tmp')
} else {
  Set-Content -LiteralPath (Join-Path $stageRuntimesDir 'PLACE_FILES_HERE.txt') -Value "Optional: Place portable emulator/FFmpeg/mpv runtime folders here, or re-run with -IncludeRuntimes." -Encoding UTF8
}

if ($IncludeBios) {
  Write-Host '  + Staging BIOS files...'
  Copy-CleanPayload `
    -Source (Join-Path $ProjectRoot 'bios') `
    -Destination $stageBiosDir
} else {
  Set-Content -LiteralPath (Join-Path $stageBiosDir 'PLACE_FILES_HERE.txt') -Value "Optional: Place ps1\ and ps2_bios\ BIOS files here, or re-run with -IncludeBios." -Encoding UTF8
}

if ($IncludeRoms) {
  Write-Host '  + Staging ROM library...'
  Copy-CleanPayload `
    -Source (Join-Path $ProjectRoot 'roms') `
    -Destination $stageRomsDir
} else {
  Set-Content -LiteralPath (Join-Path $stageRomsDir 'PLACE_FILES_HERE.txt') -Value "Optional: Drop ROMs into ps2\, ps1\, gamecube\, atari\, or xbox\, or re-run with -IncludeRoms." -Encoding UTF8
}

# 4. Write bundle manifest & summary
Write-Host '[4/4] Writing bundle-manifest.json...' -ForegroundColor Yellow

function Measure-BundleFiles([string]$Dir) {
  $items = @(Get-ChildItem -LiteralPath $Dir -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne 'PLACE_FILES_HERE.txt' })
  $bytes = 0L
  foreach ($item in $items) { $bytes += $item.Length }
  return [PSCustomObject]@{
    files = $items.Count
    sizeMB = [math]::Round($bytes / 1MB, 1)
  }
}

$manifest = [ordered]@{
  product = "Reece's Player"
  version = $appVersion
  builtAt = (Get-Date).ToUniversalTime().ToString('o')
  installer = $installerExe.Name
  payload = [ordered]@{
    runtimes = Measure-BundleFiles $stageRuntimesDir
    bios = Measure-BundleFiles $stageBiosDir
    roms = Measure-BundleFiles $stageRomsDir
  }
}

$manifestPath = Join-Path $OutputDir 'bundle-manifest.json'
[System.IO.File]::WriteAllText(
  $manifestPath,
  ($manifest | ConvertTo-Json -Depth 6),
  [System.Text.UTF8Encoding]::new($false)
)

$totalStats = Measure-BundleFiles $OutputDir

# 5. Keep release/console setup/ synced with launcher & all 5 console BIOS folders
$ConsoleSetupDir = Join-Path (Join-Path $ProjectRoot 'release') 'console setup'
foreach ($dirPath in @(
  $ConsoleSetupDir,
  (Join-Path $ConsoleSetupDir 'bios\atari'),
  (Join-Path $ConsoleSetupDir 'bios\ps1'),
  (Join-Path $ConsoleSetupDir 'bios\ps2'),
  (Join-Path $ConsoleSetupDir 'bios\gamecube'),
  (Join-Path $ConsoleSetupDir 'bios\xbox'),
  (Join-Path $ConsoleSetupDir 'roms\atari'),
  (Join-Path $ConsoleSetupDir 'roms\ps1'),
  (Join-Path $ConsoleSetupDir 'roms\ps2'),
  (Join-Path $ConsoleSetupDir 'roms\gamecube'),
  (Join-Path $ConsoleSetupDir 'roms\xbox'),
  (Join-Path $ConsoleSetupDir 'runtimes')
)) {
  New-Item -ItemType Directory -Path $dirPath -Force | Out-Null
}
foreach ($fileName in @('Setup-Reeces-Player.bat', 'setup-wizard.ps1')) {
  Copy-Item -LiteralPath (Join-Path $TemplateDir $fileName) -Destination (Join-Path $ConsoleSetupDir $fileName) -Force
}

Write-Host ''
Write-Host "External drive bundle ready!" -ForegroundColor Green
Write-Host "  Location : $OutputDir"
Write-Host "  Installer: $($installerExe.Name)"
Write-Host "  Size     : $($totalStats.sizeMB) MB ($($totalStats.files) files)"
Write-Host ''
Write-Host "Next step: Copy the contents of '$OutputDir' onto your USB/external drive and double-click Setup-Reeces-Player.bat on the target PC." -ForegroundColor Cyan
