# CEFORE-RUSI — Frontend Angular

Application Angular 18 (composants autonomes, Angular Material, Chart.js) connectée à l'API `cefore-rusi-backend`.

```bash
npm install
npm start          # développement : http://localhost:4200, API sur http://localhost:8080 (src/environments/environment.ts)
npm run build      # production : dist/cefore-rusi-frontend/browser (API servie sous /api par nginx, voir nginx.conf)
```

## Structure

```
src/app/
  core/          api (ApiService), auth (JWT, gardes), context (entité / exercices), interceptors, errors (journalisation),
                 metadata (256 ressources générées + actions métier), services (dialogues, options, actions, thème)
  shared/        composants réutilisables (en-tête, cartes KPI, sélecteur de clé étrangère, formulaires dynamiques,
                 tableaux), pipes (montants, dates), directive *appPerm, graphiques
  layout/        coque (menu par module, sélecteurs de contexte, notifications, profil)
  features/      auth, dashboard, crud (liste / fiche / formulaire génériques pour toutes les tables),
                 comptabilite (saisie, états, états financiers, lettrage, clôtures, imports), budget, tresorerie,
                 paie, rh, stocks, patrimoine, declarations, projets, previsions, workflow, ged, notifications, admin, profil
```

Les menus, boutons et écrans s'affichent selon les permissions de l'utilisateur (`TABLE_ACTION`) ; l'API les vérifie également.
