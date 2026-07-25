#!/usr/bin/env pwsh

# Script d'installation automatique - Gestion Horaires
# Détecte l'environnement et installe toutes les dépendances

param(
    [string]$ProjectPath = ".",
    [switch]$SkipDeps = $false,
    [switch]$DevMode = $false
)

Write-Host " Installation automatique - Gestion Horaires" -ForegroundColor Cyan
Write-Host " ===========================================" -ForegroundColor Cyan

# Vérifier si nous sommes dans le bon dossier
if (-not (Test-Path "package.json") -or -not (Test-Path "server/package.json")) {
    Write-Host " Erreur: Ce script doit être exécuté depuis la racine du projet" -ForegroundColor Red
    Write-Host "  Contenu attendu: package.json et server/package.json" -ForegroundColor Red
    exit 1
}

Write-Host " 1/6 - Vérification des prérequis..." -ForegroundColor Yellow

# Vérifier Node.js
try {
    $NodeVersion = node --version
    Write-Host "   Node.js: $NodeVersion  " -ForegroundColor Green
} catch {
    Write-Host "   Erreur: Node.js n'est pas installé" -ForegroundColor Red
    Write-Host "   Téléchargez Node.js: https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Vérifier PostgreSQL
try {
    $PgVersion = psql --version
    Write-Host "   PostgreSQL: $PgVersion  " -ForegroundColor Green
} catch {
    Write-Host "   Attention: PostgreSQL n'est pas trouvé dans le PATH" -ForegroundColor Yellow
    Write-Host "   Assurez-vous que PostgreSQL est installé" -ForegroundColor Yellow
}

# Vérifier Git
try {
    $GitVersion = git --version
    Write-Host "   Git: $GitVersion  " -ForegroundColor Green
} catch {
    Write-Host "   Attention: Git n'est pas installé" -ForegroundColor Yellow
}

Write-Host " 2/6 - Configuration de l'environnement..." -ForegroundColor Yellow

# Créer les fichiers .env s'ils n'existent pas
if (-not (Test-Path "server/.env")) {
    if (Test-Path "server/.env.example") {
        Copy-Item "server/.env.example" "server/.env"
        Write-Host "   server/.env créé à partir de .env.example" -ForegroundColor Green
    } else {
        Write-Host "   Création de server/.env par défaut..." -ForegroundColor Gray
        $EnvContent = @"
# Configuration de la base de données
DATABASE_URL=postgresql://gestion_user:votre_mot_de_passe@localhost:5432/gestion_horaires

# Configuration JWT
JWT_SECRET=votre_cle_secrete_super_longue_et_securisee
JWT_EXPIRES_IN=24h

# Configuration serveur
PORT=3001
CORS_ORIGIN=http://localhost:3000

# Configuration environnement
NODE_ENV=development
"@
        $EnvContent | Out-File -FilePath "server/.env" -Encoding UTF8
    }
    
    Write-Host "   IMPORTANT: Éditez server/.env avec vos identifiants PostgreSQL" -ForegroundColor Yellow
}

if (-not (Test-Path ".env")) {
    $FrontendEnv = @"
# Configuration frontend
REACT_APP_API_URL=http://localhost:3001
REACT_APP_ENV=development
"@
    $FrontendEnv | Out-File -FilePath ".env" -Encoding UTF8
    Write-Host "   .env frontend créé" -ForegroundColor Green
}

if (-not $SkipDeps) {
    Write-Host " 3/6 - Installation des dépendances frontend..." -ForegroundColor Yellow
    
    try {
        # Nettoyer node_modules si nécessaire
        if (Test-Path "node_modules") {
            Write-Host "   Nettoyage des dépendances frontend existantes..." -ForegroundColor Gray
            Remove-Item "node_modules" -Recurse -Force
        }
        
        Write-Host "   npm install (frontend)..." -ForegroundColor Gray
        npm install --silent
        Write-Host "   Dépendances frontend installées  " -ForegroundColor Green
    } catch {
        Write-Host "   Erreur lors de l'installation frontend: $_" -ForegroundColor Red
        exit 1
    }
    
    Write-Host " 4/6 - Installation des dépendances backend..." -ForegroundColor Yellow
    
    try {
        Set-Location "server"
        
        # Nettoyer node_modules si nécessaire
        if (Test-Location "node_modules") {
            Write-Host "   Nettoyage des dépendances backend existantes..." -ForegroundColor Gray
            Remove-Item "node_modules" -Recurse -Force
        }
        
        Write-Host "   npm install (backend)..." -ForegroundColor Gray
        npm install --silent
        Write-Host "   Dépendances backend installées  " -ForegroundColor Green
        
        Set-Location ".."
    } catch {
        Set-Location ".."
        Write-Host "   Erreur lors de l'installation backend: $_" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "   Installation des dépendances ignorée (-SkipDeps)" -ForegroundColor Yellow
}

Write-Host " 5/6 - Migration de la base de données..." -ForegroundColor Yellow

try {
    Set-Location "server"
    
    # Vérifier si la base de données est accessible
    $DbCheck = npm run db:check 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   Migration de la base de données..." -ForegroundColor Gray
        npm run migrate
        Write-Host "   Base de données migrée  " -ForegroundColor Green
    } else {
        Write-Host "   Attention: Vérifiez votre configuration PostgreSQL dans .env" -ForegroundColor Yellow
        Write-Host "   Exécutez manuellement: cd server && npm run migrate" -ForegroundColor Yellow
    }
    
    Set-Location ".."
} catch {
    Set-Location ".."
    Write-Host "   Erreur lors de la migration: $_" -ForegroundColor Yellow
    Write-Host "   Exécutez manuellement: cd server && npm run migrate" -ForegroundColor Yellow
}

Write-Host " 6/6 - Vérification finale..." -ForegroundColor Yellow

# Vérifier les installations
$Checks = @()

# Frontend
if (Test-Path "node_modules") {
    $Checks += "Frontend:  "
} else {
    $Checks += "Frontend: Échec"
}

# Backend
if (Test-Path "server/node_modules") {
    $Checks += "Backend:  "
} else {
    $Checks += "Backend: Échec"
}

# Environnement
if (Test-Path "server/.env") {
    $Checks += "Configuration:  "
} else {
    $Checks += "Configuration: Échec"
}

# Documentation
if (Test-Path "docs/doxygen/html/index.html") {
    $Checks += "Documentation:  "
} else {
    $Checks += "Documentation: Non générée"
}

Write-Host ""
Write-Host " État de l'installation:" -ForegroundColor Cyan
foreach ($Check in $Checks) {
    if ($Check.Contains(" ")) {
        Write-Host "   $Check" -ForegroundColor Green
    } else {
        Write-Host "   $Check" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host " Installation terminée !" -ForegroundColor Green
Write-Host " =====================" -ForegroundColor Green

Write-Host ""
Write-Host " Pour démarrer l'application:" -ForegroundColor Yellow
Write-Host "  Terminal 1 (Backend):" -ForegroundColor Gray
Write-Host "   cd server" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "  Terminal 2 (Frontend):" -ForegroundColor Gray
Write-Host "   npm start" -ForegroundColor White
Write-Host ""

Write-Host " Accès:" -ForegroundColor Yellow
Write-Host "  Application: http://localhost:3000" -ForegroundColor White
Write-Host "  API: http://localhost:3001" -ForegroundColor White
Write-Host "  Documentation: docs/doxygen/html/index.html" -ForegroundColor White
Write-Host ""

Write-Host " Comptes par défaut:" -ForegroundColor Yellow
Write-Host "  Admin: admin@lacite.ca / admin123" -ForegroundColor White
Write-Host "  RA: ra@lacite.ca / ra123" -ForegroundColor White
Write-Host ""

Write-Host " Documentation:" -ForegroundColor Yellow
Write-Host "  Guide complet: README.md" -ForegroundColor White
Write-Host "  Vidéo: https://www.youtube.com/watch?v=QZh_xIUQR1M" -ForegroundColor White
Write-Host ""

if ($DevMode) {
    Write-Host " Mode développement activé" -ForegroundColor Cyan
    Write-Host "  Tests: npm test" -ForegroundColor Gray
    Write-Host "  Linting: npm run lint" -ForegroundColor Gray
    Write-Host "  Build: npm run build" -ForegroundColor Gray
    Write-Host ""
}

Write-Host "  Prêt à utiliser Gestion Horaires !" -ForegroundColor Green
