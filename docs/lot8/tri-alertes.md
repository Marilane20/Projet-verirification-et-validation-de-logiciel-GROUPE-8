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
| Semgrep `unsafe-formatstring` | `scripts/reset-demo.mjs:4` | Faux positif | L'appel transmet d'abord `r.status` (un nombre) à `console.log`; le texte de réponse n'est pas interprété comme chaîne de format. | Aucun changement; résultat INFO seulement. |
| Trivy `DS-0002` | `Dockerfile` | Vrai problème, non corrigé | Le résultat complet antérieur signale l'exécution potentielle en root; il concorde avec Semgrep. | Pas de modification du Dockerfile. Le rapport complet n'a pas pu être rafraîchi : le téléchargement de la base Trivy est resté bloqué. |
| Trivy `DS-0026` | `Dockerfile` | Configuration à améliorer | Le rapport complet antérieur signale l'absence de `HEALTHCHECK` (faible). | Hors périmètre J2, non modifié. |
| Trivy — vulnérabilités des dépendances | `package-lock.json` | Aucun problème élevé ou critique | Le rapport final de dépendances ne contient aucune vulnérabilité. Les anciens avis PostCSS du premier scan ont été éliminés par la mise à jour PostCSS déjà appliquée. | Gate des dépendances satisfait. |
| OWASP ZAP | Application locale | Non exécuté | Le scan DAST de base n'a pas été lancé pendant cette séance. | À exécuter séparément; aucun résultat ZAP n'est revendiqué. |

## Résultats finaux

- ESLint est installé et s'exécute, mais échoue sur 5 erreurs préexistantes et rapporte 5 avertissements. Le rapport est `eslint-final.json`.
- Le build Next compile le projet, puis échoue sur les trois erreurs `no-html-link-for-pages` de `src/app/layout.tsx`.
- Les tests CI passent (32 tests), mais la couverture branches est de 57,55 %, sous le seuil bloquant de 80 %. Le seuil n'a pas été abaissé.
- `npm audit --audit-level=high` réussit : 0 vulnérabilité élevée ou critique, 3 modérées.
- Le scan Semgrep complet trouve le problème `USER` du Dockerfile. Le gate strict n'a plus d'exception et échoue sur cette alerte réelle; ne pas le présenter comme vert.
- Le scan Trivy des dépendances réussit sans vulnérabilité élevée ou critique. Le scan Trivy complet n'a pas été rafraîchi, son téléchargement de base étant bloqué.
- Les fichiers `trivy.json` et `semgrep.json` contiennent les résultats historiques; les rapports suffixés `-final` contiennent les résultats finaux disponibles pour cette séance.
