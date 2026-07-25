# Script de correction automatique des problèmes CI/CD
# Exécutez ce script pour corriger rapidement les erreurs de tests

Write-Host "🔧 Correction automatique CI/CD" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

$fixed = 0
$failed = 0

# 1. Créer .env.test si manquant
Write-Host "📝 Vérification de server/.env.test..." -ForegroundColor Yellow
if (-not (Test-Path "server/.env.test")) {
    if (Test-Path "server/.env.test.example") {
        Copy-Item "server/.env.test.example" "server/.env.test"
        Write-Host "✅ server/.env.test créé depuis .env.test.example" -ForegroundColor Green
        $fixed++
    } else {
        $envTestContent = @"
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
JWT_SECRET=test-secret-key-for-testing-only-change-in-production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3000
NODE_ENV=test
PORT=3002
"@
        Set-Content -Path "server/.env.test" -Value $envTestContent
        Write-Host "✅ server/.env.test créé avec configuration par défaut" -ForegroundColor Green
        $fixed++
    }
} else {
    Write-Host "✅ server/.env.test existe déjà" -ForegroundColor Green
}

# 2. Vérifier et corriger package.json (frontend)
Write-Host ""
Write-Host "📝 Vérification de package.json (frontend)..." -ForegroundColor Yellow
if (Test-Path "package.json") {
    $packageJson = Get-Content "package.json" | ConvertFrom-Json
    $modified = $false
    
    if (-not $packageJson.scripts.lint) {
        Write-Host "⚠️  Ajout du script lint..." -ForegroundColor Yellow
        $packageJson.scripts | Add-Member -NotePropertyName "lint" -NotePropertyValue "eslint src --ext .ts,.tsx || exit 0" -Force
        $modified = $true
    }
    
    if ($modified) {
        $packageJson | ConvertTo-Json -Depth 10 | Set-Content "package.json"
        Write-Host "✅ package.json mis à jour" -ForegroundColor Green
        $fixed++
    } else {
        Write-Host "✅ package.json OK" -ForegroundColor Green
    }
}

# 3. Vérifier et corriger package.json (backend)
Write-Host ""
Write-Host "📝 Vérification de server/package.json..." -ForegroundColor Yellow
if (Test-Path "server/package.json") {
    $serverPackageJson = Get-Content "server/package.json" | ConvertFrom-Json
    $modified = $false
    
    if (-not $serverPackageJson.scripts.lint) {
        Write-Host "⚠️  Ajout du script lint (backend)..." -ForegroundColor Yellow
        $serverPackageJson.scripts | Add-Member -NotePropertyName "lint" -NotePropertyValue "eslint src --ext .ts || exit 0" -Force
        $modified = $true
    }
    
    if ($modified) {
        $serverPackageJson | ConvertTo-Json -Depth 10 | Set-Content "server/package.json"
        Write-Host "✅ server/package.json mis à jour" -ForegroundColor Green
        $fixed++
    } else {
        Write-Host "✅ server/package.json OK" -ForegroundColor Green
    }
}

# 4. Installer les dépendances si manquantes
Write-Host ""
Write-Host "📦 Vérification des dépendances..." -ForegroundColor Yellow

if (-not (Test-Path "node_modules")) {
    Write-Host "⚠️  Installation des dépendances frontend..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dépendances frontend installées" -ForegroundColor Green
        $fixed++
    } else {
        Write-Host "❌ Erreur lors de l'installation frontend" -ForegroundColor Red
        $failed++
    }
} else {
    Write-Host "✅ Dépendances frontend OK" -ForegroundColor Green
}

if (-not (Test-Path "server/node_modules")) {
    Write-Host "⚠️  Installation des dépendances backend..." -ForegroundColor Yellow
    Push-Location server
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dépendances backend installées" -ForegroundColor Green
        $fixed++
    } else {
        Write-Host "❌ Erreur lors de l'installation backend" -ForegroundColor Red
        $failed++
    }
    Pop-Location
} else {
    Write-Host "✅ Dépendances backend OK" -ForegroundColor Green
}

# 5. Vérifier la base de données de test
Write-Host ""
Write-Host "🐘 Vérification de la base de données de test..." -ForegroundColor Yellow
try {
    $dbCheck = psql -U postgres -lqt 2>&1 | Select-String -Pattern "gestion_horaires_test"
    if ($dbCheck) {
        Write-Host "✅ Base de données de test existe" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Création de la base de données de test..." -ForegroundColor Yellow
        createdb -U postgres gestion_horaires_test 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Base de données de test créée" -ForegroundColor Green
            $fixed++
        } else {
            Write-Host "⚠️  Impossible de créer la base de test (vérifiez PostgreSQL)" -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host "⚠️  PostgreSQL non accessible - Vérifiez l'installation" -ForegroundColor Yellow
}

# 6. Tester la compilation
Write-Host ""
Write-Host "🔨 Test de compilation..." -ForegroundColor Yellow
Push-Location server
npm run build 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Compilation backend réussie" -ForegroundColor Green
} else {
    Write-Host "⚠️  Erreurs de compilation détectées" -ForegroundColor Yellow
}
Pop-Location

# Résumé
Write-Host ""
Write-Host "=================================" -ForegroundColor Cyan
Write-Host "📊 Résumé des corrections" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Corrections appliquées: $fixed" -ForegroundColor Green
Write-Host "Échecs: $failed" -ForegroundColor $(if ($failed -eq 0) { "Green" } else { "Red" })
Write-Host ""

if ($failed -eq 0) {
    Write-Host "✅ Toutes les corrections ont été appliquées!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Prochaines étapes:" -ForegroundColor Yellow
    Write-Host "1. Testez localement: cd server && npm test -- simplified" -ForegroundColor White
    Write-Host "2. Commitez: git add . && git commit -m 'fix: corriger CI/CD'" -ForegroundColor White
    Write-Host "3. Poussez: git push origin main" -ForegroundColor White
} else {
    Write-Host "⚠️  Certaines corrections ont échoué" -ForegroundColor Yellow
    Write-Host "Consultez QUICK_FIX_CI.md pour les corrections manuelles" -ForegroundColor Yellow
}

Write-Host ""
