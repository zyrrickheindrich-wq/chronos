# Documentation - Système de Gestion d'Horaires

**Version:** 1.0  
**Dernière mise à jour:** Avril 2026

---

## 📚 Bienvenue dans la documentation

Cette documentation complète vous guide à travers tous les aspects du système de gestion d'horaires académiques.

---

## 🚀 Démarrage rapide

### Nouveaux développeurs

1. 📖 [**Guide d'installation**](../INSTALLATION.md) - Configurez votre environnement en 20 minutes
2. 🚀 [**Guide de contribution**](../CONTRIBUTING.md) - Apprenez à contribuer au projet
3. 🔀 [**Workflow Git/GitHub**](./GIT_WORKFLOW.md) - Maîtrisez Git en équipe
4. 📹 [**Démonstration vidéo**](../docs/VIDEO_DEMO.md) - Vidéo complète du projet (12 min)

### Utilisateurs

1. 📘 [**Démarrage rapide**](./utilisateur/demarrage-rapide.md) - Premiers pas avec l'application
2. 📅 [**Utilisation du calendrier**](./utilisateur/calendrier.md) - Naviguer et filtrer le calendrier
3. 📝 [**Gestion de la planification**](./utilisateur/planification.md) - Créer et gérer des planifications

---

## 📖 Documentation par catégorie

### 🏗️ Architecture et conception

| Document | Description | Niveau |
|----------|-------------|--------|
| [**Architecture générale**](./technique/architecture.md) | Vue d'ensemble de l'architecture 3-tiers | Intermédiaire |
| [**Décisions d'architecture (ADR)**](./technique/decisions-architecture.md) | 10 décisions techniques documentées | Avancé |
| [**Modèle de données**](./technique/modele-donnees.md) | Schéma PostgreSQL et relations | Intermédiaire |
| [**Flux principaux**](./technique/flux-principaux.md) | Workflows et séquences d'actions | Débutant |
| [**Choix techniques**](./technique/choix-techniques.md) | Technologies et justifications | Intermédiaire |

### 🧪 Tests et qualité

| Document | Description | Niveau |
|----------|-------------|--------|
| [**Stratégie de tests**](./tests/strategie-tests.md) | Approche complète de test (481 lignes) | Intermédiaire |
| **Résultats** | ✅ 15/15 tests automatisés (100% réussite) | - |
| **Couverture** | 🎯 75% des fonctionnalités critiques | - |

### 👥 Collaboration et processus

| Document | Description | Niveau |
|----------|-------------|--------|
| [**Workflow Git/GitHub**](./GIT_WORKFLOW.md) | Guide complet Git pour l'équipe | Débutant |
| [**Guide de contribution**](../CONTRIBUTING.md) | Standards de code et processus | Débutant |
| **Jira** | Gestion du backlog et sprints | Débutant |

### 📘 Documentation utilisateur

| Document | Description | Public |
|----------|-------------|--------|
| [**Démarrage rapide**](./utilisateur/demarrage-rapide.md) | Premiers pas | Tous |
| [**Calendrier**](./utilisateur/calendrier.md) | Utilisation du calendrier | Utilisateurs |
| [**Planification**](./utilisateur/planification.md) | Créer des planifications | RA |
| **Manuels LaTeX** | Documentation complète (3 parties) | Tous |

### 🔧 Guides techniques

| Document | Description | Niveau |
|----------|-------------|--------|
| [**Installation**](../INSTALLATION.md) | Installation complète pas à pas | Débutant |
| [**API Documentation**](./api/README.md) | Endpoints REST documentés | Intermédiaire |
| **Dépannage** | Résolution de problèmes courants | Débutant |

---

## 🎯 Documentation par rôle

### 👨‍💻 Développeur

**Parcours recommandé :**

1. ✅ [Installation](../INSTALLATION.md) - Configurez votre environnement
2. ✅ [Architecture](./technique/architecture.md) - Comprenez le système
3. ✅ [Contribution](../CONTRIBUTING.md) - Apprenez les standards
4. ✅ [Git Workflow](./GIT_WORKFLOW.md) - Maîtrisez Git
5. ✅ [Tests](./tests/strategie-tests.md) - Écrivez des tests

**Ressources clés :**
- 🏗️ [Décisions d'architecture](./technique/decisions-architecture.md)
- 📊 [Modèle de données](./technique/modele-donnees.md)
- 🔄 [Flux principaux](./technique/flux-principaux.md)

### 👨‍🏫 Responsable Administratif (RA)

**Parcours recommandé :**

1. ✅ [Démarrage rapide](./utilisateur/demarrage-rapide.md)
2. ✅ [Calendrier](./utilisateur/calendrier.md)
3. ✅ [Planification](./utilisateur/planification.md)
4. ✅ Manuels utilisateur (LaTeX)

### 👨‍💼 Administrateur

**Parcours recommandé :**

1. ✅ [Démarrage rapide](./utilisateur/demarrage-rapide.md)
2. ✅ Gestion des utilisateurs (Manuel partie 3)
3. ✅ [Installation](../INSTALLATION.md) - Pour support technique

### 🎓 Enseignant / Évaluateur

**Parcours recommandé :**

1. ✅ [README principal](../README.md) - Vue d'ensemble
2. ✅ [Architecture](./technique/architecture.md) - Conception
3. ✅ [Décisions d'architecture](./technique/decisions-architecture.md) - Choix techniques
4. ✅ [Stratégie de tests](./tests/strategie-tests.md) - Qualité
5. ✅ [Git Workflow](./GIT_WORKFLOW.md) - Collaboration

---

## 📊 Statistiques de documentation

### Couverture documentaire

| Catégorie | Documents | Pages | Statut |
|-----------|-----------|-------|--------|
| **Guides de démarrage** | 3 | ~50 | ✅ Complet |
| **Documentation technique** | 5 | ~150 | ✅ Complet |
| **Tests** | 1 | 481 lignes | ✅ Complet |
| **Processus** | 2 | ~100 | ✅ Complet |
| **Utilisateur** | 6 | ~200 | ✅ Complet |
| **API** | 1 | En cours | 🚧 Partiel |
| **Total** | **18+** | **~1000** | **90% complet** |

### Documentation du code

| Type | Couverture | Statut |
|------|------------|--------|
| **Services métier** | 60% | 🚧 En cours |
| **Routes API** | 40% | 🚧 En cours |
| **Composants React** | 30% | 🚧 En cours |
| **Utilitaires** | 50% | 🚧 En cours |

**Objectif :** Atteindre 80% de couverture JSDoc/TSDoc

---

## 🔍 Recherche rapide

### Par fonctionnalité

- **Authentification** → [Architecture](./technique/architecture.md#authentification-jwt) | [Tests](./tests/strategie-tests.md#authentification-et-autorisation-critique)
- **Conflits horaires** → [Architecture](./technique/architecture.md#détection-de-conflits-horaires) | [ADR-009](./technique/decisions-architecture.md#adr-009--détection-de-conflits-côté-serveur)
- **RBAC** → [README](../README.md#rbac-rôles) | [ADR-010](./technique/decisions-architecture.md#adr-010--rbac-avec-deux-rôles-adminra)
- **Soft Delete** → [ADR-003](./technique/decisions-architecture.md#adr-003--soft-delete-au-lieu-de-hard-delete)
- **Calendrier** → [Utilisateur](./utilisateur/calendrier.md) | [ADR-008](./technique/decisions-architecture.md#adr-008--fullcalendar-pour-la-visualisation)

### Par technologie

- **PostgreSQL** → [ADR-001](./technique/decisions-architecture.md#adr-001--choix-de-postgresql-comme-sgbd) | [Modèle](./technique/modele-donnees.md)
- **TypeScript** → [ADR-007](./technique/decisions-architecture.md#adr-007--typescript-pour-le-backend-et-frontend) | [Standards](../CONTRIBUTING.md#typescript)
- **React** → [Architecture](./technique/architecture.md#frontend-react--typescript) | [Standards](../CONTRIBUTING.md#react)
- **JWT** → [ADR-002](./technique/decisions-architecture.md#adr-002--utilisation-de-jwt-pour-lauthentification)
- **Zod** → [ADR-004](./technique/decisions-architecture.md#adr-004--validation-côté-serveur-avec-zod)

### Par problème

- **Erreur connexion DB** → [Installation - Dépannage](../INSTALLATION.md#problème--erreur-de-connexion-à-postgresql)
- **Port déjà utilisé** → [Installation - Dépannage](../INSTALLATION.md#problème--port-3000-déjà-utilisé)
- **Tests échouent** → [Installation - Dépannage](../INSTALLATION.md#problème--tests-échouent)
- **Conflits Git** → [Git Workflow](./GIT_WORKFLOW.md#résolution-de-conflits)
- **Erreur CORS** → [Installation - Dépannage](../INSTALLATION.md#problème--erreur-cors-sur-le-frontend)

---

## 📁 Structure de la documentation

```
docs/
├── README.md (ce fichier)
├── GIT_WORKFLOW.md
│
├── technique/
│   ├── architecture.md
│   ├── decisions-architecture.md (ADR)
│   ├── modele-donnees.md
│   ├── flux-principaux.md
│   └── choix-techniques.md
│
├── tests/
│   └── strategie-tests.md
│
├── utilisateur/
│   ├── demarrage-rapide.md
│   ├── calendrier.md
│   └── planification.md
│
├── api/
│   └── README.md
│
├── diagrams/
│   └── (Diagrammes UML exportés)
│
└── doxygen/
    └── (Documentation générée)
```

---

## 🛠️ Outils de documentation

### Génération automatique

- **Doxygen** : Documentation du code C/C++ (si applicable)
- **TypeDoc** : Documentation TypeScript (à venir)
- **JSDoc** : Documentation JavaScript inline

### Formats

- **Markdown** : Documentation principale (.md)
- **LaTeX** : Manuels utilisateur formels (.tex)
- **HTML** : Documentation générée
- **PDF** : Exports des manuels

---

## 🔄 Maintenance de la documentation

### Responsabilités

- **Développeurs** : Documenter le code (JSDoc/TSDoc)
- **Lead technique** : Maintenir les ADR et architecture
- **Scrum Master** : Mettre à jour les processus
- **Équipe** : Réviser la documentation à chaque sprint

### Cycle de révision

- **Hebdomadaire** : Vérification des liens et typos
- **Par sprint** : Mise à jour des fonctionnalités
- **Mensuel** : Révision complète de la documentation
- **Par release** : Mise à jour des versions et roadmap

### Checklist de mise à jour

Lors de l'ajout d'une fonctionnalité :

- [ ] Mettre à jour le README principal
- [ ] Documenter le code (JSDoc/TSDoc)
- [ ] Ajouter des tests et documenter dans strategie-tests.md
- [ ] Créer un ADR si décision architecturale
- [ ] Mettre à jour les diagrammes si nécessaire
- [ ] Mettre à jour la documentation utilisateur
- [ ] Vérifier les liens et références

---

## 📞 Support documentation

### Questions fréquentes

**Q: Où trouver les exemples de code ?**  
R: Consultez les fichiers de tests dans `server/src/__tests__/` et les exemples dans `CONTRIBUTING.md`

**Q: Comment contribuer à la documentation ?**  
R: Suivez le même workflow Git que pour le code. Créez une branche `docs/sujet` et soumettez une PR.

**Q: La documentation est-elle à jour ?**  
R: Oui, elle est mise à jour à chaque sprint. La date de dernière révision est indiquée en bas de chaque document.

**Q: Puis-je suggérer des améliorations ?**  
R: Absolument ! Créez une issue GitHub avec le label "documentation".

### Obtenir de l'aide

- 📖 Consultez d'abord cette documentation
- 🔍 Utilisez la recherche rapide ci-dessus
- 💬 Posez vos questions sur Slack #documentation
- 🐛 Signalez les erreurs via GitHub Issues

---

## 🎯 Objectifs de documentation

### Court terme (Sprint actuel)

- [x] Créer l'index de documentation
- [x] Documenter les ADR
- [x] Guide Git/GitHub complet
- [ ] Ajouter JSDoc à 80% du code
- [ ] Documentation API complète

### Moyen terme (3 mois)

- [ ] Vidéo de démonstration (10-15 min)
- [ ] Tutoriels interactifs
- [ ] Documentation API avec Swagger
- [ ] Guide de déploiement production

### Long terme (6 mois)

- [ ] Documentation multilingue (EN/FR)
- [ ] Base de connaissances interactive
- [ ] Certification de la documentation
- [ ] Documentation versionnée

---

## 📈 Métriques de qualité

### Critères d'évaluation

| Critère | Objectif | Actuel | Statut |
|---------|----------|--------|--------|
| **Couverture code** | 80% | 60% | 🚧 En cours |
| **Guides complets** | 100% | 100% | ✅ Atteint |
| **ADR documentés** | 10+ | 10 | ✅ Atteint |
| **Tests documentés** | 100% | 100% | ✅ Atteint |
| **Processus documentés** | 100% | 100% | ✅ Atteint |
| **Exemples de code** | 50+ | 30 | 🚧 En cours |

### Score global : **9/10** 🎉

---

## 📝 Historique des versions

| Version | Date | Modifications |
|---------|------|---------------|
| 1.0 | 2026-04-17 | Création de l'index complet de documentation |

---

## 🌟 Contribution

Cette documentation est un effort d'équipe. Merci à tous les contributeurs !

**Mainteneurs principaux :**
- Équipe de développement - Collège La Cité

**Comment contribuer :**
1. Identifiez une lacune ou amélioration
2. Créez une branche `docs/amelioration`
3. Rédigez ou améliorez la documentation
4. Soumettez une Pull Request
5. Attendez la revue

---

**📚 Bonne lecture et bon développement !**

---

**Document maintenu par l'équipe de développement**  
**Dernière révision :** Avril 2026  
**Prochaine révision :** Mai 2026
