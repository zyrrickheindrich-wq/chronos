#!/bin/bash

# Script d'installation automatique - Gestion Horaires
# Pour Mac/Linux - Installation complète en une seule étape

set -e  # Arrêter le script en cas d'erreur

echo "========================================"
echo " Installation - Gestion Horaires v1.0.0"
echo "========================================"
echo

# Vérifier si nous sommes dans le bon dossier
if [ ! -f "package.json" ] || [ ! -f "server/package.json" ]; then
    echo "  Erreur: Ce script doit être exécuté depuis la racine du projet"
    echo "  Contenu attendu: package.json et server/package.json"
    exit 1
fi

echo " 1/6 - Vérification des prérequis..."
echo

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo "  Erreur: Node.js n'est pas installé"
    echo "  Téléchargez Node.js: https://nodejs.org"
    exit 1
else
    NODE_VERSION=$(node --version)
    echo "  Node.js: $NODE_VERSION"
fi

# Vérifier PostgreSQL
if ! command -v psql &> /dev/null; then
    echo "  Attention: PostgreSQL n'est pas trouvé dans le PATH"
    echo "  Assurez-vous que PostgreSQL est installé"
else
    PG_VERSION=$(psql --version)
    echo "  PostgreSQL: $PG_VERSION"
fi

# Vérifier Git
if ! command -v git &> /dev/null; then
    echo "  Attention: Git n'est pas installé"
else
    GIT_VERSION=$(git --version)
    echo "  Git: $GIT_VERSION"
fi

echo
echo " 2/6 - Configuration de l'environnement..."
echo

# Créer les fichiers .env s'ils n'existent pas
if [ ! -f "server/.env" ]; then
    if [ -f "server/.env.example" ]; then
        cp "server/.env.example" "server/.env"
        echo "  server/.env créé à partir de .env.example"
    else
        echo "  Création de server/.env par défaut..."
        cat > "server/.env" << EOF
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
EOF
    fi
    echo "  IMPORTANT: Éditez server/.env avec vos identifiants PostgreSQL"
fi

if [ ! -f ".env" ]; then
    cat > ".env" << EOF
# Configuration frontend
REACT_APP_API_URL=http://localhost:3001
REACT_APP_ENV=development
EOF
    echo "  .env frontend créé"
fi

echo
echo " 3/6 - Installation des dépendances frontend..."
echo

# Nettoyer node_modules si nécessaire
if [ -d "node_modules" ]; then
    echo "  Nettoyage des dépendances frontend existantes..."
    rm -rf "node_modules"
fi

echo "  npm install (frontend)..."
npm install --silent

echo
echo "  4/6 - Installation des dépendances backend..."
echo

cd server

# Nettoyer node_modules si nécessaire
if [ -d "node_modules" ]; then
    echo "  Nettoyage des dépendances backend existantes..."
    rm -rf "node_modules"
fi

echo "  npm install (backend)..."
npm install --silent

cd ..

echo
echo "  5/6 - Migration de la base de données..."
echo

cd server
if npm run db:check &> /dev/null; then
    echo "  Migration de la base de données..."
    npm run migrate
    echo "  Base de données migrée"
else
    echo "  Attention: Vérifiez votre configuration PostgreSQL dans .env"
    echo "  Exécutez manuellement: cd server && npm run migrate"
fi
cd ..

echo
echo "  6/6 - Vérification finale..."
echo

# Vérifier les installations
CHECKS=""

if [ -d "node_modules" ]; then
    CHECKS="$CHECKS Frontend: OK"
else
    CHECKS="$CHECKS Frontend: Échec"
fi

if [ -d "server/node_modules" ]; then
    CHECKS="$CHECKS | Backend: OK"
else
    CHECKS="$CHECKS | Backend: Échec"
fi

if [ -f "server/.env" ]; then
    CHECKS="$CHECKS | Configuration: OK"
else
    CHECKS="$CHECKS | Configuration: Échec"
fi

if [ -f "docs/doxygen/html/index.html" ]; then
    CHECKS="$CHECKS | Documentation: OK"
else
    CHECKS="$CHECKS | Documentation: Non générée"
fi

echo "  État de l'installation:"
echo "  $CHECKS"

echo
echo "========================================"
echo " Installation terminée !"
echo "========================================"
echo

echo "  Pour démarrer l'application:"
echo
echo "  Terminal 1 (Backend):"
echo "     cd server"
echo "     npm run dev"
echo
echo "  Terminal 2 (Frontend):"
echo "     npm start"
echo
echo "  Accès:"
echo "     Application: http://localhost:3000"
echo "     API: http://localhost:3001"
echo "     Documentation: docs/doxygen/html/index.html"
echo
echo "  Comptes par défaut:"
echo "     Admin: admin@lacite.ca / admin123"
echo "     RA: ra@lacite.ca / ra123"
echo
echo "  Documentation:"
echo "     Guide complet: README.md"
echo "     Vidéo: https://www.youtube.com/watch?v=QZh_xIUQR1M"
echo

echo "  Prêt à utiliser Gestion Horaires !"
echo
