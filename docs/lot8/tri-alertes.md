# Tri des alertes — Lot 8, J2

Les contrôles ont été exécutés localement. Les rapports sont conservés dans `docs/lot8/rapports/`. Les constats ci-dessous sont séparés entre problèmes confirmés, faux positifs confirmés et alertes informatives/contextuelles. Une alerte sans preuve suffisante n'est pas déclarée « faux positif ».

## Vrais problèmes ou durcissements à traiter

| Outil / règle | Emplacement | Constat et preuve | Suite donnée |
|---|---|---|---|
| ESLint `@next/next/no-html-link-for-pages` | `src/app/layout.tsx:11,13,14` | Trois liens internes utilisent `<a>` au lieu du composant Next `Link`. Problème réel, hors périmètre sécurité. | Pas de changement dans `src/`; à corriger séparément. |
| ESLint `@typescript-eslint/no-explicit-any` | `tests/helpers/api.ts:40,42` | Deux paramètres utilisent `any`, ce qui affaiblit le contrôle de type. | Non modifié dans ce lot; remplacer par un type précis dans une correction dédiée. |
| Semgrep `dockerfile.security.missing-user.missing-user` et Trivy `DS-0002` | `Dockerfile:14` | Même problème relevé par deux outils : aucun `USER` n'est défini, donc le conteneur peut s'exécuter en root. Trivy classe le finding HIGH. | Vrai problème non corrigé; le gate Trivy complet échoue. Le Dockerfile reste inchangé dans ce lot. |
| Semgrep `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml` (12 occurrences) | Les actions sont référencées par des tags mutables (`@v4`) plutôt que par des SHA immuables; risque de chaîne d'approvisionnement valide. | Non épinglées dans ce lot; à traiter avec des SHA vérifiés. |
| Trivy `DS-0026` | `Dockerfile` | Le rapport antérieur signale l'absence de `HEALTHCHECK` (faible). | Amélioration de configuration non faite dans ce lot. |
| ZAP — Content Security Policy absente | Pages publiques (5 réponses) | Risque moyen, confiance élevée : aucune CSP observée. C'est un manque de défense en profondeur; cela ne prouve pas une XSS exploitable. | Définir une CSP compatible avec Next.js et les ressources utilisées, puis retester. |
| ZAP — protection anti-clickjacking absente | Pages publiques (5 réponses) | Risque moyen, confiance moyenne : ni `X-Frame-Options` ni `frame-ancestors` observé. | Choisir et appliquer une politique de framing adaptée. |
| ZAP — `X-Content-Type-Options` absent | Pages et ressources (5 réponses) | Risque faible, confiance moyenne : `nosniff` absent. | Vérifier les types MIME puis ajouter l'en-tête. |
| ZAP — en-tête `X-Powered-By` | Réponses Next.js (5 réponses) | Risque faible, confiance moyenne : l'en-tête divulgue `Next.js`, ce qui facilite le fingerprinting; ce n'est pas à lui seul une vulnérabilité exploitable. | Le supprimer si possible dans la configuration Next.js. |
| ZAP — COEP, COOP, CORP et Permissions-Policy absents | Pages et ressources explorées | Les en-têtes sont effectivement absents; ZAP les classe en risque faible. Leur nécessité et leurs valeurs dépendent des fonctionnalités et intégrations de l'application. | À évaluer avant activation pour éviter de casser des ressources ou parcours légitimes. |

## Faux positifs confirmés

| Outil / règle | Emplacement | Pourquoi c'est un faux positif | Suite donnée |
|---|---|---|---|
| Semgrep `unsafe-formatstring` | `scripts/reset-demo.mjs:4` | L'appel transmet `r.status`, une valeur numérique, à `console.log`; le corps de réponse n'est pas utilisé comme chaîne de format. Vérifié dans `semgrep-current.json` et dans le code. | Aucun changement; résultat INFO. |

**ZAP : aucun faux positif confirmé dans ce scan.** L'absence des en-têtes est bien observable; certaines alertes sont des recommandations de durcissement à évaluer, pas la preuve d'une exploitation.

## Alertes informatives ou dépendantes du contexte

| Outil / règle | Observation | Qualification |
|---|---|---|
| ZAP — contenu cacheable | Des pages publiques et ressources statiques sont cacheables. | Comportement potentiellement attendu pour du contenu public/statique. Ce n'est pas déclaré faux positif tant que les réponses et leurs en-têtes de cache n'ont pas été vérifiés avec des données authentifiées/personnalisées. |
| ZAP — contenu non cacheable | `robots.txt` et `sitemap.xml` renvoient 404 avec `no-store`. | Alerte informative sur des réponses 404; aucun défaut de sécurité démontré. |
| ESLint — avertissements | `coverage/`, `src/domain/regles.ts`, `stryker.config.mjs`, `tests/perf/estimation.k6.js` | Style/dette technique : directives inutilisées, constante inutilisée et exports anonymes. Pas de faux positif sécurité établi. |
| Cycle de support ESLint | `package.json` | ESLint 9.39.5 est le dernier compatible avec le peer range d'`eslint-config-next@15.5.29`, mais npm le marque comme n'étant plus supporté; ESLint 10 n'est pas accepté par ce preset Next 15. | Contrainte de compatibilité, à réévaluer lors d'une mise à niveau coordonnée de Next et de son preset. |
| npm audit — `minimatch` via Stryker | `package-lock.json` | Trois avis modérés, aucun avis élevé ou critique dans le rapport courant; npm indique qu'aucun correctif n'est disponible dans cette chaîne. Ce sont des avis réels, acceptés temporairement, pas des faux positifs. | `npm audit --audit-level=high` passe; réévaluer lors d'une mise à jour de Stryker. |
| Trivy — dépendances | `package-lock.json` | Aucune vulnérabilité HIGH/CRITICAL de dépendance observée dans le rapport courant. | Gate des vulnérabilités de dépendances satisfait; le gate Trivy complet reste rouge à cause du conteneur root. |

## Résultats finaux

- ESLint est installé et s'exécute, mais échoue sur 5 erreurs préexistantes et rapporte 5 avertissements. Le rapport est `eslint-final.json`.
- Le build Next compile le projet, puis échoue sur les trois erreurs `no-html-link-for-pages` de `src/app/layout.tsx`.
- L'exécution locale `npx vitest run --config vitest.ci.config.ts --coverage` passe les 33 tests réguliers, mais la couverture branches est de 59,18 %, sous le seuil de 80 %. Le seuil n'a pas été abaissé. Les 3 tests ANO échouent comme prévu et exposent deux défauts d'accès et le XSS stocké.
- `npm audit --audit-level=high` réussit : 0 vulnérabilité élevée ou critique, 3 modérées. `npm-audit-current.json` conserve le rapport JSON courant.
- Semgrep 1.188.0 trouve 14 résultats : 12 avertissements de tags d'actions mutables, l'alerte ERROR `USER` du Dockerfile et le résultat INFO faux positif de `reset-demo.mjs`. Le gate strict `--error` échoue; ne pas le présenter comme vert. Le rapport est `semgrep-current.json`.
- Le scan Trivy complet courant trouve un finding HIGH de configuration (`DS-0002`, exécution en root) et aucun finding HIGH/CRITICAL de dépendance. Le gate Trivy complet échoue sur `DS-0002`; le rapport est `trivy-current.json`.
- OWASP ZAP baseline 2.17.1 a exploré 30 URL de l'application locale sans authentification. Il n'a remonté aucun résultat FAIL; le rapport JSON contient 10 groupes d'alertes (2 risques moyens, 6 faibles et 2 informatifs), détaillés dans `zap-baseline-current.json` et `zap-baseline-current.html`. Le code de sortie 2 correspond aux avertissements, pas à une interruption du scan.
- Le scan ZAP était un baseline passif, pas un scan actif ni une campagne authentifiée. Il ne valide donc pas les parcours protégés ni ne réfute le test ANO XSS stocké.
- Le rapport ZAP et sa configuration générée sont conservés dans `zap-baseline-current.json`, `zap-baseline-current.html` et `zap.yaml`.
- Les rapports `npm-audit-current.json`, `semgrep-current.json` et `trivy-current.json` reflètent les scans de cette reprise; les rapports sans suffixe `current` ou `final` restent historiques.
- Les validations décrites ici sont locales; le push de cette mise à jour déclenchera une nouvelle exécution GitHub Actions.
