# ============================================================
# Script d'installation automatique - Gestion Horaires
# Usage : clic droit sur le fichier > Executer avec PowerShell
#         OU dans PowerShell : .\install.ps1
# ============================================================

$ErrorActionPreference = "Stop"

function Write-Step {
    param($msg)
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host " $msg" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
}

function Write-OK {
    param($msg)
    Write-Host "[OK] $msg" -ForegroundColor Green
}

function Write-Err {
    param($msg)
    Write-Host "[ERREUR] $msg" -ForegroundColor Red
}

# Aller dans le repertoire du script
Set-Location $PSScriptRoot

Write-Step "INSTALLATION GESTION HORAIRES"
Write-Host "Ce script va :"
Write-Host "  1. Verifier Node.js et PostgreSQL"
Write-Host "  2. Creer la base de donnees 'gestion_horaires'"
Write-Host "  3. Configurer le fichier server/.env"
Write-Host "  4. Installer les dependances (backend + frontend)"
Write-Host "  5. Creer les tables et les utilisateurs par defaut"
Write-Host ""

# ---------- 1. Verification des prerequis ----------
Write-Step "1. Verification des prerequis"

try {
    $nodeVersion = node --version
    Write-OK "Node.js detecte : $nodeVersion"
} catch {
    Write-Err "Node.js n'est pas installe. Telechargez-le sur https://nodejs.org/"
    exit 1
}

# Chercher PostgreSQL
$pgBin = $null
$pgVersions = @("17", "16", "15", "14", "13")
foreach ($v in $pgVersions) {
    $path = "C:\Program Files\PostgreSQL\$v\bin"
    if (Test-Path $path) {
        $pgBin = $path
        Write-OK "PostgreSQL $v detecte : $pgBin"
        break
    }
}

if (-not $pgBin) {
    # Essayer dans le PATH
    try {
        $null = Get-Command psql -ErrorAction Stop
        $pgBin = ""
        Write-OK "PostgreSQL detecte dans le PATH"
    } catch {
        Write-Err "PostgreSQL n'est pas installe. Telechargez-le sur https://www.postgresql.org/download/"
        exit 1
    }
}

$createdb = if ($pgBin) { "$pgBin\createdb.exe" } else { "createdb" }
$psql = if ($pgBin) { "$pgBin\psql.exe" } else { "psql" }

# ---------- 2. Mot de passe postgres ----------
Write-Step "2. Mot de passe PostgreSQL"
Write-Host "Entrez le mot de passe de l'utilisateur 'postgres'"
Write-Host "(celui choisi lors de l'installation de PostgreSQL)"
$securePass = Read-Host "Mot de passe postgres" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePass)
$pgPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
$env:PGPASSWORD = $pgPassword

# Tester la connexion
Write-Host "Verification du mot de passe..."
$testResult = & $psql -U postgres -c "SELECT 1" -d postgres 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Err "Mot de passe incorrect ou PostgreSQL inaccessible."
    Write-Host $testResult
    exit 1
}
Write-OK "Connexion PostgreSQL reussie"

# ---------- 3. Creation de la base ----------
Write-Step "3. Creation de la base 'gestion_horaires'"

# Verifier si la base existe deja
$exists = & $psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='gestion_horaires'" -d postgres 2>$null
if ($exists -eq "1") {
    Write-Host "La base 'gestion_horaires' existe deja." -ForegroundColor Yellow
    $rep = Read-Host "La supprimer et recreer ? (o/N)"
    if ($rep -eq "o" -or $rep -eq "O") {
        & $psql -U postgres -c "DROP DATABASE gestion_horaires;" -d postgres | Out-Null
        & $createdb -U postgres gestion_horaires
        Write-OK "Base recree"
    } else {
        Write-OK "Base conservee"
    }
} else {
    & $createdb -U postgres gestion_horaires
    if ($LASTEXITCODE -ne 0) { Write-Err "Echec creation base"; exit 1 }
    Write-OK "Base 'gestion_horaires' creee"
}

# ---------- 4. Configuration du .env ----------
Write-Step "4. Configuration de server/.env"

$envPath = Join-Path $PSScriptRoot "server\.env"
$envExample = Join-Path $PSScriptRoot "server\.env.example"

if (-not (Test-Path $envExample)) {
    Write-Err "Fichier server\.env.example introuvable"
    exit 1
}

$envContent = Get-Content $envExample -Raw
$envContent = $envContent -replace "DATABASE_URL=.*", "DATABASE_URL=postgres://postgres:$pgPassword@localhost:5432/gestion_horaires"

# Generer un JWT_SECRET aleatoire de 48 caracteres (minimum requis : 16)
$bytes = New-Object byte[] 36
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$jwtSecret = [Convert]::ToBase64String($bytes) -replace "[+/=]", ""
$envContent = $envContent -replace "JWT_SECRET=.*", "JWT_SECRET=$jwtSecret"

Set-Content -Path $envPath -Value $envContent -NoNewline
Write-OK "Fichier server\.env cree avec mot de passe et JWT_SECRET aleatoire"

# Fichier .env frontend (racine) pour pointer vers le backend
$frontendEnvPath = Join-Path $PSScriptRoot ".env"
"REACT_APP_API_URL=http://localhost:4000" | Set-Content -Path $frontendEnvPath -NoNewline
Write-OK "Fichier .env frontend cree (API_URL=http://localhost:4000)"

# ---------- 5. Installation des dependances backend ----------
Write-Step "5. Installation des dependances backend"
Set-Location (Join-Path $PSScriptRoot "server")
npm install
if ($LASTEXITCODE -ne 0) { Write-Err "Echec npm install (backend)"; exit 1 }
Write-OK "Dependances backend installees"

# ---------- 6. Migrations ----------
Write-Step "6. Application des migrations (creation des tables + utilisateurs)"
npm run migrate
if ($LASTEXITCODE -ne 0) { Write-Err "Echec des migrations"; exit 1 }
Write-OK "Migrations appliquees, utilisateurs crees"

# ---------- 7. Installation des dependances frontend ----------
Write-Step "7. Installation des dependances frontend"
Set-Location $PSScriptRoot
npm install
if ($LASTEXITCODE -ne 0) { Write-Err "Echec npm install (frontend)"; exit 1 }
Write-OK "Dependances frontend installees"

# ---------- FINI ----------
Write-Step "INSTALLATION TERMINEE !"
Write-Host ""
Write-Host "Pour lancer l'application :" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Terminal 1 (Backend) :" -ForegroundColor White
Write-Host "    cd server" -ForegroundColor Gray
Write-Host "    npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "  Terminal 2 (Frontend) :" -ForegroundColor White
Write-Host "    npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "Ouvrez ensuite : http://localhost:3000" -ForegroundColor Green
Write-Host ""
Write-Host "Comptes par defaut :" -ForegroundColor Yellow
Write-Host "  Admin : admin@collegecite.ca / password" -ForegroundColor White
Write-Host "  Prof  : prof@collegecite.ca  / password" -ForegroundColor White
Write-Host ""

# Nettoyer le mot de passe
Remove-Item env:PGPASSWORD -ErrorAction SilentlyContinue
