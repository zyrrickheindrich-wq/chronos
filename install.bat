@echo off
REM ============================================================
REM Script d'installation - Gestion Horaires
REM Delegue a install.ps1 (PowerShell) qui fait tout proprement :
REM  - Demande le mot de passe postgres
REM  - Cree la base gestion_horaires
REM  - Configure server/.env avec le bon mot de passe
REM  - npm install (backend + frontend)
REM  - npm run migrate (tables + utilisateurs)
REM ============================================================

echo ========================================
echo  Installation - Gestion Horaires v1.0.0
echo ========================================
echo.

if not exist "install.ps1" (
    echo ERREUR: install.ps1 introuvable dans ce dossier.
    echo Assurez-vous d'executer ce script depuis la racine du projet.
    pause
    exit /b 1
)

powershell -ExecutionPolicy Bypass -NoProfile -File ".\install.ps1"
set INSTALL_EXIT=%errorlevel%

echo.
if %INSTALL_EXIT% equ 0 (
    echo Installation terminee avec succes !
) else (
    echo L'installation a rencontre une erreur ^(code %INSTALL_EXIT%^).
    echo Consultez les messages ci-dessus.
)
echo.
pause
exit /b %INSTALL_EXIT%

REM ============================================================
REM ANCIEN SCRIPT (desactive - contenait des bugs)
REM Conserve en reference seulement - n'est plus execute
REM ============================================================
goto :eof

echo ========================================
echo  Installation - Gestion Horaires v1.0.0
echo ========================================
echo.

REM Vérifier si nous sommes dans le bon dossier
if not exist "package.json" (
    echo   Erreur: Ce script doit etre execute depuis la racine du projet
    echo   Contenu attendu: package.json et server\package.json
    pause
    exit /b 1
)

echo   1/6 - Verification des prerequis...
echo.

REM Vérifier Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo   Erreur: Node.js n'est pas installe
    echo   Telechargez Node.js: https://nodejs.org
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
    echo   Node.js: %NODE_VERSION%
)

REM Vérifier PostgreSQL
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo   Attention: PostgreSQL n'est pas trouve dans le PATH
    echo   Assurez-vous que PostgreSQL est installe
) else (
    for /f "tokens=*" %%i in ('psql --version') do set PG_VERSION=%%i
    echo   PostgreSQL: %PG_VERSION%
)

REM Vérifier Git
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo   Attention: Git n'est pas installe
) else (
    for /f "tokens=*" %%i in ('git --version') do set GIT_VERSION=%%i
    echo   Git: %GIT_VERSION%
)

echo.
echo   2/6 - Configuration de l'environnement...
echo.

REM Créer les fichiers .env s'ils n'existent pas
if not exist "server\.env" (
    if exist "server\.env.example" (
        copy "server\.env.example" "server\.env" >nul
        echo   server\.env cree a partir de .env.example
    ) else (
        echo   Creation de server\.env par defaut...
        (
            echo # Configuration de la base de donnees
            echo DATABASE_URL=postgresql://gestion_user:votre_mot_de_passe@localhost:5432/gestion_horaires
            echo.
            echo # Configuration JWT
            echo JWT_SECRET=votre_cle_secrete_super_longue_et_securisee
            echo JWT_EXPIRES_IN=24h
            echo.
            echo # Configuration serveur
            echo PORT=3001
            echo CORS_ORIGIN=http://localhost:3000
            echo.
            echo # Configuration environnement
            echo NODE_ENV=development
        ) > "server\.env"
    )
    echo   IMPORTANT: Editez server\.env avec vos identifiants PostgreSQL
)

if not exist ".env" (
    (
        echo # Configuration frontend
        echo REACT_APP_API_URL=http://localhost:3001
        echo REACT_APP_ENV=development
    ) > ".env"
    echo   .env frontend cree
)

echo.
echo   3/6 - Installation des dependances frontend...
echo.

REM Nettoyer node_modules si nécessaire
if exist "node_modules" (
    echo   Nettoyage des dependances frontend existantes...
    rmdir /s /q "node_modules" >nul 2>&1
)

echo   npm install ^(frontend^)...
npm install --silent >nul 2>&1
if %errorlevel% neq 0 (
    echo   Erreur lors de l'installation frontend
    pause
    exit /b 1
) else (
    echo   Dependances frontend installees
)

echo.
echo   4/6 - Installation des dependances backend...
echo.

cd server

REM Nettoyer node_modules si nécessaire
if exist "node_modules" (
    echo   Nettoyage des dependances backend existantes...
    rmdir /s /q "node_modules" >nul 2>&1
)

echo   npm install ^(backend^)...
npm install --silent >nul 2>&1
if %errorlevel% neq 0 (
    cd ..
    echo   Erreur lors de l'installation backend
    pause
    exit /b 1
) else (
    echo   Dependances backend installees
)

cd ..

echo.
echo   5/6 - Migration de la base de donnees...
echo.

cd server
npm run db:check >nul 2>&1
if %errorlevel% equ 0 (
    echo   Migration de la base de donnees...
    npm run migrate >nul 2>&1
    if %errorlevel% equ 0 (
        echo   Base de donnees migree
    ) else (
        echo   Attention: Erreur lors de la migration
        echo   Verifiez votre configuration PostgreSQL dans .env
        echo   Executez manuellement: cd server ^&^& npm run migrate
    )
) else (
    echo   Attention: Verifiez votre configuration PostgreSQL dans .env
    echo   Executez manuellement: cd server ^&^& npm run migrate
)

cd ..

echo.
echo   6/6 - Verification finale...
echo.

REM Vérifier les installations
set "CHECKS="

if exist "node_modules" (
    set "CHECKS=%CHECKS%Frontend: OK"
) else (
    set "CHECKS=%CHECKS%Frontend: Echec"
)

if exist "server\node_modules" (
    set "CHECKS=%CHECKS% | Backend: OK"
) else (
    set "CHECKS=%CHECKS% | Backend: Echec"
)

if exist "server\.env" (
    set "CHECKS=%CHECKS% | Configuration: OK"
) else (
    set "CHECKS=%CHECKS% | Configuration: Echec"
)

if exist "docs\doxygen\html\index.html" (
    set "CHECKS=%CHECKS% | Documentation: OK"
) else (
    set "CHECKS=%CHECKS% | Documentation: Non generee"
)

echo   Etat de l'installation:
echo   %CHECKS%

echo.
echo ========================================
echo  Installation terminee !
echo ========================================
echo.

echo   Pour demarrer l'application:
echo.
echo   Terminal 1 ^(Backend^):
echo      cd server
echo      npm run dev
echo.
echo   Terminal 2 ^(Frontend^):
echo      npm start
echo.
echo   Acces:
echo      Application: http://localhost:3000
echo      API: http://localhost:3001
echo      Documentation: docs\doxygen\html\index.html
echo.
echo   Comptes par defaut:
echo      Admin: admin@lacite.ca / admin123
echo      RA: ra@lacite.ca / ra123
echo.
echo   Documentation:
echo      Guide complet: README.md
echo      Video: https://www.youtube.com/watch?v=QZh_xIUQR1M
echo.

echo   Pret a utiliser Gestion Horaires !
echo.

pause
