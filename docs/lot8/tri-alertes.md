# Tri des alertes — Lot 8, J2

Les contrôles ont été exécutés localement. Les rapports JSON associés se trouvent dans `docs/lot8/rapports/`.

| Outil / règle | Emplacement | Verdict | Justification | Suite donnée |
|---|---|---|---|---|
| ESLint `@next/next/no-html-link-for-pages` | `src/app/layout.tsx:11,13,14` | Problème réel, hors périmètre sécurité | Trois liens internes utilisent `<a>` au lieu du composant Next `Link`. | Pas de changement dans `src/`; à corriger séparément. |
| ESLint `@typescript-eslint/no-explicit-any` | `tests/helpers/api.ts:40,42` | Problème réel de typage | Deux paramètres utilisent `any`, ce qui affaiblit le contrôle de type. | Non modifié dans ce lot; remplacer par un type précis dans une correction dédiée. |
| ESLint — avertissements | `coverage/`, `src/domain/regles.ts`, `stryker.config.mjs`, `tests/perf/estimation.k6.js` | Style / dette technique | Deux directives ESLint inutilisées dans le rapport généré, une constante inutilisée et deux exports anonymes. | Aucune règle assouplie; rapport conservé pour traitement séparé. |
| Cycle de support ESLint | `package.json` | Contrainte de compatibilité | ESLint 9.39.5 est le dernier compatible avec le peer range d'`eslint-config-next@15.5.29`, mais npm le marque comme n'étant plus supporté. ESLint 10 n'est pas accepté par ce preset Next 15. | Garder les versions compatibles dans ce lot; une mise à niveau vers ESLint 10 nécessite d'abord une version compatible de Next et de son preset. |
| npm audit — `minimatch` via Stryker | `package-lock.json` | Risque modéré accepté temporairement | Trois avis modérés, aucun correctif disponible dans la chaîne `@stryker-mutator/core` / runner. Aucun avis élevé ou critique dans le rapport final. | Gate `npm audit --audit-level=high` satisfait; réévaluer lors d'une mise à jour de Stryker. |
| Semgrep `dockerfile.security.missing-user.missing-user` | `Dockerfile:14` | Vrai problème, non corrigé | Le conteneur ne définit pas `USER` et peut donc exécuter le processus en root. Trivy avait également signalé ce point. | Dockerfile laissé inchangé, conformément au périmètre demandé. Le gate Semgrep strict n'exclut plus cette règle et échoue tant que le point reste ouvert. |
| Semgrep `yaml.github-actions.security.github-actions-mutable-action-tag` | `.github/workflows/ci.yml` (12 occurrences) | Avertissement valide de chaîne d'approvisionnement | Les actions sont référencées par des tags mutables (`@v4`) plutôt que par des SHA immuables. | Non épinglées dans ce lot. Le scan strict les compte parmi les résultats bloquants; à traiter séparément avec des SHA vérifiés. |
| Semgrep `unsafe-formatstring` | `scripts/reset-demo.mjs:4` | Faux positif | L'appel transmet d'abord `r.status` (un nombre) à `console.log`; le texte de réponse n'est donc pas interprété comme chaîne de format. Confirmation dans `semgrep-current.json`. | Aucun changement; résultat INFO seulement. |
| Trivy `DS-0002` | `Dockerfile` | Vrai problème, non corrigé | Le scan complet courant confirme que l'image peut s'exécuter en root (sévérité HIGH), en accord avec Semgrep. Le premier téléchargement via `mirror.gcr.io` a expiré; la reprise via `ghcr.io/aquasecurity/trivy-db:2` a abouti. | Pas de modification du Dockerfile. Le rapport courant est `trivy-current.json`; le gate Trivy échoue sur cette configuration. |
| Trivy `DS-0026` | `Dockerfile` | Configuration à améliorer | Le rapport complet antérieur signale l'absence de `HEALTHCHECK` (faible). | Hors périmètre J2, non modifié. |
| Trivy — vulnérabilités des dépendances | `package-lock.json` | Aucun problème élevé ou critique observé | Le rapport complet courant ne contient pas de vulnérabilité HIGH/CRITICAL de dépendance; son unique finding HIGH est la configuration root du Dockerfile. Les rapports de dépendances antérieurs ne signalaient pas non plus de finding élevé ou critique. | Gate des vulnérabilités de dépendances satisfait; le gate Trivy complet reste rouge sur `DS-0002`. |
| OWASP ZAP | Application locale | Non exécuté | Le scan DAST de base n'a pas été lancé; le téléchargement de l'image ZAP a été interrompu. Le prompt le désigne comme premier élément à reporter si le temps manque. | Aucun résultat ZAP n'est revendiqué; à exécuter dans une séance dédiée. |

## Résultats finaux

- ESLint est installé et s'exécute, mais échoue sur 5 erreurs préexistantes et rapporte 5 avertissements. Le rapport est `eslint-final.json`.
- Le build Next compile le projet, puis échoue sur les trois erreurs `no-html-link-for-pages` de `src/app/layout.tsx`.
- L'exécution locale `npx vitest run --config vitest.ci.config.ts --coverage` passe les 33 tests réguliers, mais la couverture branches est de 59,18 %, sous le seuil de 80 %. Le seuil n'a pas été abaissé. Les 3 tests ANO échouent comme prévu et exposent deux défauts d'accès et le XSS stocké.
- `npm audit --audit-level=high` réussit : 0 vulnérabilité élevée ou critique, 3 modérées. `npm-audit-current.json` conserve le rapport JSON courant.
- Semgrep 1.188.0 trouve 14 résultats : 12 avertissements de tags d'actions mutables, l'alerte ERROR `USER` du Dockerfile et le résultat INFO faux positif de `reset-demo.mjs`. Le gate strict `--error` échoue; ne pas le présenter comme vert. Le rapport est `semgrep-current.json`.
- Le scan Trivy complet courant trouve un finding HIGH de configuration (`DS-0002`, exécution en root) et aucun finding HIGH/CRITICAL de dépendance. Le gate Trivy complet échoue sur `DS-0002`; le rapport est `trivy-current.json`.
- OWASP ZAP n'a pas été exécuté; aucun résultat DAST n'est revendiqué.
- Les rapports `npm-audit-current.json`, `semgrep-current.json` et `trivy-current.json` reflètent les scans de cette reprise; les rapports sans suffixe `current` ou `final` restent historiques.
- Les validations décrites ici sont locales; le push de cette mise à jour déclenchera une nouvelle exécution GitHub Actions.
