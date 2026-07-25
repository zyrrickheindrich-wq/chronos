# Installation de Swagger pour la documentation API

## 1. Installer les dépendances

```bash
cd server
npm install --save swagger-jsdoc swagger-ui-express
npm install --save-dev @types/swagger-jsdoc @types/swagger-ui-express
```

## 2. Intégrer Swagger dans app.ts

Ajoutez ces lignes dans `server/src/app.ts` :

```typescript
import { setupSwagger } from './swagger';

// ... après la configuration des routes ...

// Documentation Swagger (en développement uniquement)
if (process.env.NODE_ENV !== 'production') {
  setupSwagger(app);
}
```

## 3. Accéder à la documentation

Une fois le serveur démarré :

- **Interface Swagger UI** : http://localhost:3000/api-docs
- **Spec JSON** : http://localhost:3000/api-docs.json

## 4. Tester les endpoints

L'interface Swagger UI permet de :
- ✅ Voir tous les endpoints disponibles
- ✅ Tester les requêtes directement
- ✅ Voir les schémas de données
- ✅ S'authentifier avec un token JWT

## 5. Commandes utiles

```bash
# Démarrer le serveur avec Swagger
npm run dev

# Générer la documentation en JSON
curl http://localhost:3000/api-docs.json > api-docs.json
```
