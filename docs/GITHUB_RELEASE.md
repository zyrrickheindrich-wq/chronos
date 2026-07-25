# GitHub Release - Gestion Horaires

##  Création d'une Release avec Package Téléchargeable

###  Étapes pour créer la release

#### 1. Créer un token GitHub

1. Allez sur https://github.com/settings/tokens
2. Cliquez sur "Generate new token (classic)"
3. Cochez les scopes :
   - `repo` (Full control of private repositories)
   - `public_repo` (Access public repositories)
4. Copiez le token généré

#### 2. Exécuter le script de création

```powershell
# Avec token
./scripts/create-github-release.ps1 -Token "votre_token_github"

# En mode draft (pour vérification)
./scripts/create-github-release.ps1 -Token "votre_token_github" -Draft
```

#### 3. Vérifier la release

Le script va :
- Créer une nouvelle release sur GitHub
- Uploader le package ZIP (88.68 MB)
- Ouvrir la page de release dans votre navigateur
- Afficher les liens de téléchargement

###  Contenu de la Release

####  Package ZIP
- **Nom**: `gestion-horaires-v1.0.0-20260417-114611.zip`
- **Taille**: 88.68 MB
- **Contenu**: Code source + dépendances + scripts d'installation

####  Description automatique
La release inclut automatiquement :
- Instructions de téléchargement
- Guide d'installation
- Prérequis système
- Comptes par défaut
- Liens vers la documentation
- Vidéo de démonstration

###  Utilisation pour les utilisateurs finaux

####  Instructions simplifiées

1. **Télécharger** : Allez sur https://github.com/gais06000/projet-exercice-git/releases/latest
2. **Télécharger** le fichier ZIP (bouton vert)
3. **Décompresser** le fichier ZIP
4. **Double-cliquer** sur `install.bat` (Windows)
5. **Suivre** les instructions

####  Installation automatique

Le script `install.bat` va :
- Vérifier les prérequis (Node.js, PostgreSQL)
- Installer les dépendances
- Configurer les fichiers .env
- Créer la base de données
- Démarrer l'application

###  Avantages de la GitHub Release

####  Pour les utilisateurs
- **Téléchargement direct** depuis GitHub
- **Version stable** et testée
- **Installation 1-clic**
- **Documentation intégrée**

####  Pour les développeurs
- **Versioning** automatique
- **Distribution** facilitée
- **Suivi** des téléchargements
- **Rollback** possible

###  Maintenance

####  Nouvelle version

Pour créer une nouvelle version :

1. Mettez à jour le numéro de version dans les scripts
2. Recréez le package : `./scripts/create-simple-package.ps1`
3. Créez la release : `./scripts/create-github-release.ps1 -Token "token"`

####  Mise à jour du package

Pour mettre à jour le package existant :

1. Modifiez le code ou les scripts
2. Recréez le package
3. Supprimez l'ancienne release
4. Créez une nouvelle release

###  Dépannage

####  Erreurs communes

**Token invalide**
- Vérifiez que le token a les bons scopes
- Générez un nouveau token si nécessaire

**Package trop volumineux**
- GitHub limite les fichiers à 100 MB
- Le package actuel fait 88.68 MB (OK)

**Upload échoué**
- Vérifiez votre connexion internet
- Réessayez avec le même token

####  Support

- **Documentation**: `README-DOWNLOAD.md`
- **Issues**: https://github.com/gais06000/projet-exercice-git/issues
- **Vidéo**: https://www.youtube.com/watch?v=QZh_xIUQR1M

---

**La GitHub Ready est la meilleure façon de distribuer votre projet !**
