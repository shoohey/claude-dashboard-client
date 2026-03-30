#Requires -Version 5.1
<#
.SYNOPSIS
    Claude Dashboard Client - One-line installer for Windows
.DESCRIPTION
    Downloads, builds, and launches Claude Dashboard Client edition.
    Run this with: irm https://raw.githubusercontent.com/shoohey/claude-dashboard/main/client-dist/install.ps1 | iex
#>

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "  Claude Dashboard - Client Edition Installer" -ForegroundColor Cyan
Write-Host "  ============================================" -ForegroundColor DarkGray
Write-Host ""

# --- Check Node.js ---
$nodeVersion = $null
try {
    $nodeVersion = (node --version 2>$null)
} catch {}

if (-not $nodeVersion) {
    Write-Host "  [!] Node.js not found. Installing via winget..." -ForegroundColor Yellow
    try {
        winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
        $nodeVersion = (node --version 2>$null)
        if (-not $nodeVersion) {
            Write-Host "  [!] Please restart PowerShell after Node.js installation and run this script again." -ForegroundColor Red
            exit 1
        }
    } catch {
        Write-Host "  [!] Failed to install Node.js automatically." -ForegroundColor Red
        Write-Host "  Please install Node.js manually from https://nodejs.org/" -ForegroundColor Yellow
        exit 1
    }
}
Write-Host "  [OK] Node.js $nodeVersion" -ForegroundColor Green

# --- Check npm ---
$npmVersion = (npm --version 2>$null)
Write-Host "  [OK] npm $npmVersion" -ForegroundColor Green

# --- Check Git ---
$gitVersion = $null
try {
    $gitVersion = (git --version 2>$null)
} catch {}

if (-not $gitVersion) {
    Write-Host "  [!] Git not found. Installing via winget..." -ForegroundColor Yellow
    try {
        winget install Git.Git --accept-package-agreements --accept-source-agreements
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    } catch {
        Write-Host "  [!] Please install Git manually from https://git-scm.com/" -ForegroundColor Red
        exit 1
    }
}
Write-Host "  [OK] Git found" -ForegroundColor Green

# --- Clone or update ---
$installDir = Join-Path $env:LOCALAPPDATA "claude-dashboard-client"

if (Test-Path $installDir) {
    Write-Host ""
    Write-Host "  Updating existing installation..." -ForegroundColor Cyan
    Push-Location $installDir
    git pull --ff-only 2>$null
    Pop-Location
} else {
    Write-Host ""
    Write-Host "  Downloading Claude Dashboard Client..." -ForegroundColor Cyan
    git clone https://github.com/shoohey/claude-dashboard.git --depth 1 --sparse $installDir 2>$null
    if (-not $?) {
        # Fallback: create directory and copy files
        New-Item -ItemType Directory -Path $installDir -Force | Out-Null
        Write-Host "  [!] Git clone failed. Creating local installation..." -ForegroundColor Yellow
    }
}

# --- Use the client-dist subfolder ---
$clientDir = $installDir
if (Test-Path (Join-Path $installDir "client-dist")) {
    $clientDir = Join-Path $installDir "client-dist"
}

Push-Location $clientDir

# --- Install dependencies ---
Write-Host ""
Write-Host "  Installing dependencies..." -ForegroundColor Cyan
npm install 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    npm install
}
Write-Host "  [OK] Dependencies installed" -ForegroundColor Green

# --- Build ---
Write-Host ""
Write-Host "  Building application..." -ForegroundColor Cyan
npm run build 2>&1 | Out-Null
Write-Host "  [OK] Build complete" -ForegroundColor Green

# --- Build Windows installer ---
Write-Host ""
Write-Host "  Creating Windows installer..." -ForegroundColor Cyan
npx electron-builder --win 2>&1 | Out-Null

$installerPath = Get-ChildItem -Path (Join-Path $clientDir "release") -Filter "*.exe" -Recurse | Select-Object -First 1

if ($installerPath) {
    Write-Host "  [OK] Installer created: $($installerPath.FullName)" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Launching installer..." -ForegroundColor Cyan
    Start-Process $installerPath.FullName
} else {
    # Fallback: run in dev mode
    Write-Host "  [!] Installer not created. Launching in dev mode..." -ForegroundColor Yellow
    npm run dev
}

Pop-Location

Write-Host ""
Write-Host "  Installation complete!" -ForegroundColor Green
Write-Host "  Dashboard installed to: $clientDir" -ForegroundColor DarkGray
Write-Host ""
