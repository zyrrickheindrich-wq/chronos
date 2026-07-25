# ❌ Erreur : Invalid environment variables (process.exit(1))

**Erreur complète :**
```
process.exit called with "1"

  87 |   // eslint-disable-next-line no-console
  88 |   console.error('[env] Invalid environment variables:', parsed.error.flatten().fieldErrors);
> 89 |   process.exit(1);
     |           ^
  90 | }

  at src/env.ts:89:11
Error: Process completed with exit code 1.
```

---

## 🎯 Cause du problème

Le fichier `server/src/env.ts` valide les variables d'environnement avec Zod avant de démarrer l'application. Si une variable requise est manquante ou invalide, l'application s'arrête immédiatement.

### Variables d'environnement REQUISES

Le schéma Zod dans `env.ts` requiert **5 variables obligatoires** :

1. **`DATABASE_URL`** - URL PostgreSQL (minimum 1 caractère)
2. **`JWT_SECRET`** - Clé secrète JWT (**minimum 16 caractères**)
3. **`JWT_EXPIRES_IN`** - Durée de validité JWT (défaut: 24h)
4. **`CORS_ORIGIN`** - Origine CORS autorisée (défaut: http://localhost:3000)
5. **`PORT`** - Port du serveur (défaut: 4000)

---

## ✅ Solution immédiate

### Option 1 : Utiliser le fichier corrigé (RECOMMANDÉ)

Le fichier `server/.env.test` a été mis à jour avec toutes les variables requises. Vérifiez son contenu :

```bash
cat server/.env.test
```

Devrait contenir :
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
JWT_SECRET=test-secret-key-for-testing-only-change-in-production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3000
NODE_ENV=test
PORT=3002
```

### Option 2 : Créer manuellement le fichier

Si le fichier n'existe pas ou est incomplet :

```bash
cd server
```

Créez `server/.env.test` avec ce contenu exact :

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
JWT_SECRET=test-secret-key-for-testing-only-change-in-production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3000
NODE_ENV=test
PORT=3002
```

**⚠️ IMPORTANT :** Le `JWT_SECRET` doit faire **au moins 16 caractères** !

---

## 🧪 Tester la correction

### 1. Vérifier que le fichier est correct

```bash
cd server
cat .env.test
```

### 2. Relancer les tests

```bash
npm test -- simplified
```

**Résultat attendu :**
```
✅ Tests démarrent sans erreur de validation
✅ Variables d'environnement chargées correctement
```

---

## 🔍 Diagnostic détaillé

### Vérifier quelle variable est manquante

Si l'erreur persiste, regardez le message d'erreur complet. Il affiche les champs invalides :

```
[env] Invalid environment variables: {
  JWT_SECRET: [ 'String must contain at least 16 character(s)' ],
  DATABASE_URL: [ 'Required' ]
}
```

Cela vous indique exactement quelle(s) variable(s) pose(nt) problème.

### Variables par défaut

Certaines variables ont des valeurs par défaut dans `env.ts` :

| Variable | Valeur par défaut | Requis ? |
|----------|-------------------|----------|
| `PORT` | 4000 | Non (optionnel) |
| `CORS_ORIGIN` | http://localhost:3000 | Non (optionnel) |
| `JWT_EXPIRES_IN` | 24h | Non (optionnel) |
| `JWT_SECRET` | - | **OUI** (min 16 caractères) |
| `DATABASE_URL` | - | **OUI** (min 1 caractère) |

---

## 🛠️ Corrections pour différents environnements

### Pour les tests locaux (`server/.env.test`)

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
JWT_SECRET=test-secret-key-for-testing-only-change-in-production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3000
NODE_ENV=test
PORT=3002
```

### Pour le développement (`server/.env`)

```env
DATABASE_URL=postgresql://postgres:votre_mot_de_passe@localhost:5432/gestion_horaires
JWT_SECRET=votre-secret-jwt-minimum-16-caracteres-production
JWT_EXPIRES_IN=24h
CORS_ORIGIN=http://localhost:3001
NODE_ENV=development
PORT=3000
```

### Pour CI/CD (GitHub Actions)

Le workflow `.github/workflows/ci.yml` crée automatiquement le fichier `.env.test` avec toutes les variables requises.

---

## 🚨 Erreurs courantes

### Erreur 1 : JWT_SECRET trop court

```
JWT_SECRET: [ 'String must contain at least 16 character(s)' ]
```

**Solution :** Utilisez un secret d'au moins 16 caractères :
```env
JWT_SECRET=test-secret-key-for-testing-only-change-in-production
```

### Erreur 2 : DATABASE_URL manquant

```
DATABASE_URL: [ 'Required' ]
```

**Solution :** Ajoutez l'URL PostgreSQL :
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestion_horaires_test
```

### Erreur 3 : Fichier .env.test non chargé

Si dotenv ne charge pas le fichier, vérifiez :
- Le fichier est bien nommé `.env.test` (avec le point au début)
- Le fichier est dans le dossier `server/`
- Pas d'espaces dans les noms de variables

---

## 📋 Checklist de vérification

- [ ] Le fichier `server/.env.test` existe
- [ ] `DATABASE_URL` est défini et non vide
- [ ] `JWT_SECRET` fait au moins 16 caractères
- [ ] `JWT_EXPIRES_IN` est défini (ou utilise la valeur par défaut)
- [ ] `CORS_ORIGIN` est défini (ou utilise la valeur par défaut)
- [ ] `PORT` est défini (ou utilise la valeur par défaut)
- [ ] Pas d'espaces autour du signe `=`
- [ ] Pas de guillemets autour des valeurs

---

## 🔧 Script de vérification automatique

Exécutez ce script pour vérifier votre configuration :

```bash
cd server

# Vérifier que le fichier existe
if [ -f .env.test ]; then
  echo "✅ .env.test existe"
  
  # Vérifier les variables requises
  if grep -q "DATABASE_URL=" .env.test; then
    echo "✅ DATABASE_URL défini"
  else
    echo "❌ DATABASE_URL manquant"
  fi
  
  if grep -q "JWT_SECRET=" .env.test; then
    SECRET=$(grep "JWT_SECRET=" .env.test | cut -d'=' -f2)
    if [ ${#SECRET} -ge 16 ]; then
      echo "✅ JWT_SECRET valide (${#SECRET} caractères)"
    else
      echo "❌ JWT_SECRET trop court (${#SECRET} caractères, minimum 16)"
    fi
  else
    echo "❌ JWT_SECRET manquant"
  fi
else
  echo "❌ .env.test n'existe pas"
fi
```

---

## 🎯 Résumé

**Problème :** Variables d'environnement invalides ou manquantes  
**Fichier concerné :** `server/.env.test`  
**Variables critiques :** `DATABASE_URL` et `JWT_SECRET` (min 16 caractères)  
**Solution :** Utiliser le fichier `.env.test` corrigé ou le créer manuellement

**Temps de résolution : 1-2 minutes**

---

## 📚 Ressources

- [`server/src/env.ts`](../server/src/env.ts) - Schéma de validation
- [`server/.env.test.example`](../server/.env.test.example) - Template
- [`QUICK_FIX_CI.md`](../QUICK_FIX_CI.md) - Guide de correction rapide
- [Documentation Zod](https://zod.dev/) - Validation de schémas

---

**Document créé le :** 17 avril 2026  
**Dernière mise à jour :** 17 avril 2026
