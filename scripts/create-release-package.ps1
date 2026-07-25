# Script de création du package de release pour GitHub
# Crée un ZIP du code source avec scripts d'installation

param(
    [string]$Version = "1.0.0"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

$PackageName = "gestion-horaires-v$Version"
$PackageDir = "packages"
$TempDir = "$PackageDir\$PackageName"
$ZipPath = "$PackageDir\$PackageName.zip"

Write-Host ""
Write-Host "Création du package Gestion Horaires v$Version" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

# Nettoyer
if (Test-Path $PackageDir) { Remove-Item $PackageDir -Recurse -Force }
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

Write-Host ""
Write-Host "[1/3] Copie des fichiers..." -ForegroundColor Yellow

# Fichiers racine
$RootFiles = @(
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "postcss.config.js",
    "tailwind.config.js",
    "README.md",
    "README-DOWNLOAD.md",
    "INSTALLATION.md",
    "CONTRIBUTING.md",
    "install.bat",
    "install.ps1",
    "install.sh",
    ".gitignore"
)

foreach ($file in $RootFiles) {
    if (Test-Path $file) {
        Copy-Item -Path $file -Destination $TempDir -Force
    }
}

# Dossiers (sans node_modules ni coverage)
$Dirs = @(
    @{Src = "src"; Dst = "$TempDir\src"},
    @{Src = "public"; Dst = "$TempDir\public"},
    @{Src = "server\src"; Dst = "$TempDir\server\src"},
    @{Src = "server\migrations"; Dst = "$TempDir\server\migrations"},
    @{Src = "server\docs"; Dst = "$TempDir\server\docs"},
    @{Src = "server\__tests__"; Dst = "$TempDir\server\__tests__"},
    @{Src = "docs"; Dst = "$TempDir\docs"},
    @{Src = "scripts"; Dst = "$TempDir\scripts"},
    @{Src = ".github"; Dst = "$TempDir\.github"}
)

foreach ($d in $Dirs) {
    if (Test-Path $d.Src) {
        Copy-Item -Path $d.Src -Destination $d.Dst -Recurse -Force
    }
}

# Fichiers server individuels
$ServerFiles = @(
    "server\package.json",
    "server\package-lock.json",
    "server\tsconfig.json",
    "server\jest.config.cjs",
    "server\Doxyfile",
    "server\.env.example",
    "server\.env.test.example"
)

foreach ($file in $ServerFiles) {
    if (Test-Path $file) {
        Copy-Item -Path $file -Destination "$TempDir\server" -Force
    }
}

Write-Host "      Fichiers copies" -ForegroundColor Gray

Write-Host ""
Write-Host "[2/3] Creation du README d'installation..." -ForegroundColor Yellow

$InstallReadme = @"
# Gestion Horaires v$Version - Installation

## Prerequis

- Node.js 18+
- PostgreSQL 14+
- npm 10+

IMPORTANT : Notez le mot de passe de l'utilisateur ``postgres`` que vous choisissez lors de l'installation de PostgreSQL. Vous en aurez besoin.

## Installation rapide (Windows)

1. Decompressez ce ZIP
2. Double-cliquez sur ``install.bat``
3. Entrez le mot de passe postgres quand demande
4. Le script cree la base, configure .env, installe tout

## Installation manuelle

### 1. Creer la base de donnees

``````bash
createdb -U postgres gestion_horaires
``````

### 2. Backend

``````bash
cd server
copy .env.example .env
# Editer .env : mettre votre mot de passe postgres dans DATABASE_URL
npm install
npm run migrate
npm run dev
``````

### 3. Frontend (depuis la racine du projet, dans un autre terminal)

``````bash
npm install
npm start
``````

## Comptes par defaut (crees par npm run migrate)

| Role | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@collegecite.ca | password |
| RA (Responsable) | ra@collegecite.ca | password |

IMPORTANT : Changez ces mots de passe apres la premiere connexion.

## Acces

- Frontend : http://localhost:3000
- Backend API : http://localhost:4000
- Documentation Doxygen : server/docs/doxygen/html/index.html

## Documentation complete

Voir ``README.md``

## Video de demonstration

https://www.youtube.com/watch?v=QZh_xIUQR1M
"@

$InstallReadme | Out-File -FilePath "$TempDir\INSTALL.md" -Encoding UTF8

Write-Host "      INSTALL.md cree" -ForegroundColor Gray

Write-Host ""
Write-Host "[3/3] Creation du ZIP..." -ForegroundColor Yellow

Compress-Archive -Path "$TempDir\*" -DestinationPath $ZipPath -Force

# Nettoyer le dossier temporaire
Remove-Item $TempDir -Recurse -Force

$ZipSize = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)

Write-Host "      ZIP cree ($ZipSize MB)" -ForegroundColor Gray
Write-Host ""
Write-Host "==============================================" -ForegroundColor Green
Write-Host "Package cree avec succes !" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Fichier : $ZipPath"
Write-Host "Taille  : $ZipSize MB"
Write-Host ""
Write-Host "Prochaines etapes :"
Write-Host "  1. Aller sur https://github.com/gais06000/projet-exercice-git/releases"
Write-Host "  2. Cliquer 'Create a new release'"
Write-Host "  3. Tag : v$Version"
Write-Host "  4. Titre : Gestion Horaires v$Version"
Write-Host "  5. Glisser-deposer le ZIP dans 'Attach binaries'"
Write-Host "  6. Publier"
Write-Host ""
