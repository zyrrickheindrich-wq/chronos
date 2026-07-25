# Script PowerShell pour exécuter tous les tests
# Usage: .\scripts\run-all-tests.ps1

Write-Host "🧪 Exécution de tous les tests..." -ForegroundColor Cyan
Write-Host ""

$ErrorActionPreference = "Continue"
$backendFailed = $false
$frontendFailed = $false

# Tests Backend
Write-Host "📦 Tests Backend..." -ForegroundColor Yellow
Set-Location -Path "server"

Write-Host "Installation des dépendances..." -ForegroundColor Gray
npm install

Write-Host "Exécution des tests avec couverture..." -ForegroundColor Gray
npm run test:coverage

if ($LASTEXITCODE -ne 0) {
    $backendFailed = $true
    Write-Host "❌ Tests Backend échoués" -ForegroundColor Red
} else {
    Write-Host "✅ Tests Backend réussis" -ForegroundColor Green
}

Set-Location -Path ".."

Write-Host ""

# Tests Frontend
Write-Host "🎨 Tests Frontend..." -ForegroundColor Yellow

Write-Host "Installation des dépendances..." -ForegroundColor Gray
npm install

Write-Host "Exécution des tests avec couverture..." -ForegroundColor Gray
npm test -- --coverage --watchAll=false

if ($LASTEXITCODE -ne 0) {
    $frontendFailed = $true
    Write-Host "❌ Tests Frontend échoués" -ForegroundColor Red
} else {
    Write-Host "✅ Tests Frontend réussis" -ForegroundColor Green
}

Write-Host ""
Write-Host "═══════════════════════════════════════" -ForegroundColor Cyan

# Résumé
if ($backendFailed -or $frontendFailed) {
    Write-Host "❌ Certains tests ont échoué" -ForegroundColor Red
    if ($backendFailed) {
        Write-Host "   - Backend: ÉCHOUÉ" -ForegroundColor Red
    }
    if ($frontendFailed) {
        Write-Host "   - Frontend: ÉCHOUÉ" -ForegroundColor Red
    }
    exit 1
} else {
    Write-Host "✅ Tous les tests sont passés!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📊 Consultez les rapports de couverture:" -ForegroundColor Cyan
    Write-Host "   - Backend:  server/coverage/index.html" -ForegroundColor Gray
    Write-Host "   - Frontend: coverage/index.html" -ForegroundColor Gray
    exit 0
}
