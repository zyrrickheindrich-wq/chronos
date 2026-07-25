# Script de diagnostic CI/CD
# Vérifie la configuration et identifie les problèmes avant de pousser sur GitHub

Write-Host "🔍 Diagnostic CI/CD - Gestion d'Horaires" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

$errors = 0
$warnings = 0

# 1. Vérifier Node.js
Write-Host "📦 Vérification de Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js installé: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js n'est pas installé" -ForegroundColor Red
    $errors++
}

# 2. Vérifier npm
Write-Host ""
Write-Host "📦 Vérification de npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✅ npm installé: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm n'est pas installé" -ForegroundColor Red
    $errors++
}

# 3. Vérifier PostgreSQL
Write-Host ""
Write-Host "🐘 Vérification de PostgreSQL..." -ForegroundColor Yellow
try {
    $pgVersion = psql --version
    Write-Host "✅ PostgreSQL installé: $pgVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠️  PostgreSQL n'est pas dans le PATH" -ForegroundColor Yellow
    $warnings++
}

# 4. Vérifier les dépendances frontend
Write-Host ""
Write-Host "📚 Vérification des dépendances frontend..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Write-Host "✅ node_modules existe" -ForegroundColor Green
} else {
    Write-Host "❌ node_modules manquant - Exécutez: npm install" -ForegroundColor Red
    $errors++
}

if (Test-Path "package.json") {
    $packageJson = Get-Content "package.json" | ConvertFrom-Json
    if ($packageJson.scripts.test) {
        Write-Host "✅ Script test défini" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Script test manquant dans package.json" -ForegroundColor Yellow
        $warnings++
    }
    
    if ($packageJson.scripts.lint) {
        Write-Host "✅ Script lint défini" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Script lint manquant - Ajoutez: 'lint': 'eslint src --ext .ts,.tsx'" -ForegroundColor Yellow
        $warnings++
    }
}

# 5. Vérifier les dépendances backend
Write-Host ""
Write-Host "📚 Vérification des dépendances backend..." -ForegroundColor Yellow
if (Test-Path "server/node_modules") {
    Write-Host "✅ server/node_modules existe" -ForegroundColor Green
} else {
    Write-Host "❌ server/node_modules manquant - Exécutez: cd server && npm install" -ForegroundColor Red
    $errors++
}

if (Test-Path "server/package.json") {
    $serverPackageJson = Get-Content "server/package.json" | ConvertFrom-Json
    if ($serverPackageJson.scripts.test) {
        Write-Host "✅ Script test défini (backend)" -ForegroundColor Green
    } else {
        Write-Host "❌ Script test manquant dans server/package.json" -ForegroundColor Red
        $errors++
    }
    
    if ($serverPackageJson.scripts.migrate) {
        Write-Host "✅ Script migrate défini" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Script migrate manquant" -ForegroundColor Yellow
        $warnings++
    }
}

# 6. Vérifier les fichiers d'environnement
Write-Host ""
Write-Host "🔐 Vérification des fichiers d'environnement..." -ForegroundColor Yellow
if (Test-Path "server/.env") {
    Write-Host "✅ server/.env existe" -ForegroundColor Green
} else {
    Write-Host "⚠️  server/.env manquant - Copiez .env.example" -ForegroundColor Yellow
    $warnings++
}

if (Test-Path "server/.env.test") {
    Write-Host "✅ server/.env.test existe" -ForegroundColor Green
} else {
    Write-Host "❌ server/.env.test manquant - Requis pour les tests" -ForegroundColor Red
    $errors++
}

# 7. Vérifier le workflow GitHub Actions
Write-Host ""
Write-Host "🔄 Vérification du workflow CI/CD..." -ForegroundColor Yellow
if (Test-Path ".github/workflows/ci.yml") {
    Write-Host "✅ Workflow CI/CD configuré" -ForegroundColor Green
} else {
    Write-Host "❌ Workflow CI/CD manquant" -ForegroundColor Red
    $errors++
}

# 8. Tester la compilation TypeScript
Write-Host ""
Write-Host "🔨 Test de compilation TypeScript (backend)..." -ForegroundColor Yellow
Push-Location server
try {
    $buildResult = npm run build 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Build backend réussi" -ForegroundColor Green
    } else {
        Write-Host "❌ Build backend échoué" -ForegroundColor Red
        $errors++
    }
} catch {
    Write-Host "❌ Erreur lors du build backend" -ForegroundColor Red
    $errors++
}
Pop-Location

# 9. Résumé
Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "📊 Résumé du diagnostic" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Erreurs: $errors" -ForegroundColor $(if ($errors -eq 0) { "Green" } else { "Red" })
Write-Host "Avertissements: $warnings" -ForegroundColor $(if ($warnings -eq 0) { "Green" } else { "Yellow" })
Write-Host ""

if ($errors -eq 0 -and $warnings -eq 0) {
    Write-Host "✅ Tout est configuré correctement!" -ForegroundColor Green
    Write-Host "Vous pouvez pousser sur GitHub en toute sécurité." -ForegroundColor Green
} elseif ($errors -eq 0) {
    Write-Host "⚠️  Configuration OK avec quelques avertissements" -ForegroundColor Yellow
    Write-Host "Corrigez les avertissements pour une configuration optimale." -ForegroundColor Yellow
} else {
    Write-Host "❌ Des erreurs doivent être corrigées avant de pousser" -ForegroundColor Red
    Write-Host ""
    Write-Host "Actions recommandées:" -ForegroundColor Yellow
    Write-Host "1. Installez les dépendances: npm install && cd server && npm install" -ForegroundColor White
    Write-Host "2. Créez server/.env.test avec la configuration de test" -ForegroundColor White
    Write-Host "3. Vérifiez que PostgreSQL est installé et accessible" -ForegroundColor White
    Write-Host "4. Consultez docs/CI_CD_SETUP.md pour plus de détails" -ForegroundColor White
}

Write-Host ""
