# ANO-02 — Facturation incorrecte des minutes d’attente

## 1. Identification et environnement

| Rubrique | Valeur |
|---|---|
| Projet / groupe | BendSkin Go / G08 |
| Lot / fonctionnalité | Lot 4 / F3 — Estimation d'une course |
| Responsable | Kamga (Marilane) |
| Date de détection | 09/12/2026 |
| Statut | Confirmée, reproductible sur la version testée |
| Version / commit applicatif | G08, SHA exact **à compléter après vérification de la version testée** |
| Branche | `feat_lot4_kamga` |
| Environnement déclaré | Windows, Node.js 24.13.1, npm 11.8.0, Vitest 3.2.7 |
| Mode | API en processus, dépôt mémoire, TEST_MODE=1, TZ=UTC |

## 2. Exigences et oracle

Référence : *Cahier des charges BendSkin Go, version 1.0*, §2.3, pages 3–4 (et §3, page 6 si applicable).

- EF-TAR-04 (principale) : 0 minute jusqu'à 180 s incluses, sinon plafond((attente−180)/60).
- EF-TAR-05 : 25 FCFA par minute facturable.
- EF-TAR-07 : arrondi supérieur et minimum 500 FCFA.

Corps commun : `{"depart":{"lat":4.05,"lon":9.76},"arrivee":{"lat":4.07,"lon":9.76},"heure":"2026-11-23T10:00:00+01:00","attenteSec":240}`. Faire varier attenteSec.

```powershell
npm run test:api -- -t "API-EST-41"
npm run test:api -- -t "API-EST-44"
npm run test:api -- -t "API-EST-49"
npm run test:api -- -t "API-EST-50"
```

## 3. Reproduction

Route publique `POST /api/estimations`, sans jeton. Tests dans `tests/api/estimation.api.test.ts`, avec `tests/helpers/api.ts` et réinitialisation avant chaque test.

Trajet de 2780 m, 4 tranches, jour. Montant de base 600 FCFA ; à 240 s, 1 minute facturable, soit 625 FCFA. Tolérance nulle sur minutes, distance et montant.

## 4. Résultats attendus et obtenus

**Tableau 1 — Campagne groupée**

| Test | Attente (s) | Minutes attendues / obtenues | FCFA attendus / obtenus |
|---|---:|---|---|
| 40 | 179 | 0 / 176 | 600 / 5000 |
| 41 | 180 | 0 / 176 | 600 / 5000 |
| 42 | 181 | 1 / 178 | 625 / 5050 |
| 43 | 239 | 1 / 178 | 625 / 5050 |
| 44 | 240 | 1 / 178 | 625 / 5050 |
| 45 | 241 | 2 / 238 | 650 / 6550 |
| 46 | 299 | 2 / 238 | 650 / 6550 |
| 47 | 300 | 2 / 238 | 650 / 6550 |
| 48 | 301 | 3 / 298 | 675 / 8050 |
| 49 | 600 | 7 / 597 | 775 / 15525 |
| 50 | 3600 | 57 / 3597 | 2025 / 90525 |

**Tableau 2 — Reproductions isolées**

| Test | Attente (s) | Minutes attendues / obtenues | FCFA attendus / obtenus | Surcoût |
|---|---:|---|---|---:|
| 41 | 180 | 0 / 177 | 600 / 5025 | 4425 |
| 44 | 240 | 1 / 237 | 625 / 6525 | 5900 |
| 49 | 600 | 7 / 597 | 775 / 15525 | 14750 |
| 50 | 3600 | 57 / 3597 | 2025 / 90525 | 88500 |

HTTP 200, distance 2780 m, 4 tranches et nuit false dans les cas ci-dessus. Les tests 38 et 39 (0 et 1 s) réussissent.

## 5. Tests associés et preuve de reproductibilité

`ANO-02 | API-EST-40` à `ANO-02 | API-EST-50` (11 tests).

Campagne de 50 tests : 36 réussites, 14 échecs dont 11 liés à ANO-02. Quatre reproductions isolées échouent le 09/12/2026 entre 09:38 et 09:40. Les tests métamorphiques 51–53 réussissent, sans prouver la conformité complète du cache.

## 6. Technique de détection

Classes d’équivalence, valeurs limites autour de 180 s et des minutes suivantes, oracle indépendant, reproductions isolées.

## 7. Impact, sévérité et priorité

Sévérité critique et priorité haute proposées : surestimation potentiellement très importante, jusqu’à 88 500 FCFA d’écart dans les essais.

La classification reste à valider avec la matrice des risques du lot 1. Le débit réel n'a pas été vérifié dans cette campagne d'estimation.

## 8. Hypothèse de cause et limites

Les essais isolés sont compatibles avec un calcul de type max(0, attenteSec−3), donc une confusion secondes/minutes. Ce n’est pas une preuve de l’implémentation. Les différences entre exécutions groupées et isolées peuvent être liées au cache ; aucune anomalie indépendante du cache n’est établie.



Les assertions de conformité restent inchangées ; les tests révélateurs portent le préfixe `ANO-02`. Aucune correction de `src/` n'est proposée ici. Les rapports suivent l'annexe A de l'énoncé du projet INF563.
