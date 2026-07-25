#!/usr/bin/env pwsh

# Script simple de création du package d'installation Gestion Horaires

Write-Host " Création du package d'installation Gestion Horaires..." -ForegroundColor Cyan

# Variables
$ProjectName = "gestion-horaires"
$Version = "1.0.0"
$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$PackageName = "${ProjectName}-v${Version}-${Timestamp}"
$PackageDir = "packages"

# Nettoyer et créer le dossier de packages
if (Test-Path $PackageDir) {
    Remove-Item $PackageDir -Recurse -Force
}
New-Item -ItemType Directory -Path $PackageDir -Force | Out-Null

# Créer le dossier temporaire pour le package
$TempDir = "${PackageDir}\${PackageName}"
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

Write-Host " 1/4 - Copie des fichiers du projet..." -ForegroundColor Yellow

# Copier les fichiers principaux
Copy-Item -Path "package.json" -Destination $TempDir -Force
Copy-Item -Path "package-lock.json" -Destination $TempDir -Force
Copy-Item -Path "README.md" -Destination $TempDir -Force
Copy-Item -Path "README-DOWNLOAD.md" -Destination $TempDir -Force
Copy-Item -Path "install.bat" -Destination $TempDir -Force
Copy-Item -Path "install.sh" -Destination $TempDir -Force

# Copier les dossiers importants
Copy-Item -Path "src" -Destination "$TempDir\src" -Recurse -Force
Copy-Item -Path "server" -Destination "$TempDir\server" -Recurse -Force
Copy-Item -Path "docs" -Destination "$TempDir\docs" -Recurse -Force
Copy-Item -Path "scripts" -Destination "$TempDir\scripts" -Recurse -Force

Write-Host " 2/4 - Installation des dépendances..." -ForegroundColor Yellow

# Installer les dépendances frontend
Set-Location $TempDir
Write-Host "   Installation frontend (npm install)..." -ForegroundColor Gray
npm install --silent

# Installer les dépendances backend
Set-Location "server"
Write-Host "   Installation backend (npm install)..." -ForegroundColor Gray
npm install --silent

Set-Location ".."

Write-Host " 3/4 - Création des fichiers de configuration..." -ForegroundColor Yellow

# Créer le fichier d'installation
$InstallScript = @"
# Fichier d'installation - Gestion Horaires v${Version}
# ================================================

# Instructions d'installation rapides
echo " Installation de Gestion Horaires v${Version}"
echo " ======================================"

# 1. Configuration de la base de données
echo ""
echo " 1/4 - Configuration de la base de données"
echo "   - Créez une base de données PostgreSQL 'gestion_horaires'"
echo "   - Mettez à jour server/.env avec vos identifiants"
echo ""

# 2. Installation des dépendances
echo " 2/4 - Installation des dépendances"
echo "   Frontend: npm install"
echo "   Backend: cd server && npm install"
echo ""

# 3. Migration de la base de données
echo " 3/4 - Migration de la base de données"
echo "   cd server"
echo "   npm run migrate"
echo ""

# 4. Démarrage de l'application
echo " 4/4 - Démarrage de l'application"
echo "   Terminal 1 (Backend): cd server && npm run dev"
echo "   Terminal 2 (Frontend): npm start"
echo ""

echo "  Accès à l'application:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3001"
echo "   Documentation: docs/doxygen/html/index.html"
echo ""

# Comptes par défaut
echo "  Comptes par défaut:"
echo "   Admin: admin@lacite.ca / admin123"
echo "   RA: ra@lacite.ca / ra123"
echo ""

echo "  Documentation complète: README.md"
echo "  Vidéo de démonstration: https://www.youtube.com/watch?v=QZh_xIUQR1M"
"@

$InstallScript | Out-File -FilePath "INSTALL.txt" -Encoding UTF8

Write-Host " 4/4 - Création de l'archive ZIP..." -ForegroundColor Yellow

# Retourner au dossier racine
Set-Location ".."

# Créer le ZIP
Compress-Archive -Path "$TempDir\*" -DestinationPath "$PackageDir\${PackageName}.zip" -Force

# Nettoyer le dossier temporaire
Remove-Item $TempDir -Recurse -Force

# Afficher les informations
$ZipPath = "$PackageDir\${PackageName}.zip"
$ZipSize = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)

Write-Host ""
Write-Host " Package créé avec succès !" -ForegroundColor Green
Write-Host " =============================" -ForegroundColor Green
Write-Host " Fichier: $ZipPath" -ForegroundColor White
Write-Host " Taille: ${ZipSize} MB" -ForegroundColor White
Write-Host " Version: $Version" -ForegroundColor White
Write-Host ""

Write-Host " Contenu du package:" -ForegroundColor Cyan
Write-Host "  - Code source complet" -ForegroundColor Gray
Write-Host "  - Dépendances installées" -ForegroundColor Gray
Write-Host "  - Fichiers de configuration" -ForegroundColor Gray
Write-Host "  - Scripts d'installation" -ForegroundColor Gray
Write-Host "  - Documentation complète" -ForegroundColor Gray
Write-Host ""

Write-Host " Instructions pour l'utilisateur:" -ForegroundColor Yellow
Write-Host "  1. Envoyer le fichier ZIP" -ForegroundColor Gray
Write-Host "  2. Décompresser localement" -ForegroundColor Gray
Write-Host "  3. Double-cliquer sur install.bat (Windows)" -ForegroundColor Gray
Write-Host "  4. Suivre les instructions" -ForegroundColor Gray
Write-Host ""

# Ouvrir le dossier packages
explorer $PackageDir

Write-Host "  Package prêt à être distribué !" -ForegroundColor Green
