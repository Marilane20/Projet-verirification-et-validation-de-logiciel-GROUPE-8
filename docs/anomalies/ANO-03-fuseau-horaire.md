# ANO-03 — Décalage de la période tarifaire nocturne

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

- EF-TAR-06 (principale) : majoration de 30 % à partir de 22 h incluses et avant 6 h, heure de Douala.
- ENF-HOR-01 (§3, p. 6) : toutes les règles horaires utilisent l’heure de Douala, indépendamment du fuseau serveur.
- EF-TAR-07 et 09 : montant arrondi et indicateur nuit conformes.

Corps commun : `{"depart":{"lat":4.05,"lon":9.76},"arrivee":{"lat":4.07,"lon":9.76},"attenteSec":0,"heure":"2026-11-23T22:00:00+01:00"}`. Pour le matin : `2026-11-24T06:00:00+01:00`. Pour 69–74, latitude de départ = 4.05+(numéro−69)*0.001, latitude d’arrivée = départ+0.02, longitude 9.76.

```powershell
npm run test:api -- -t "API-EST-55"
npm run test:api -- -t "API-EST-61"
npm run test:api -- -t "Diagnostic du fuseau horaire"
```

## 3. Reproduction

Route publique `POST /api/estimations`, sans jeton. Tests dans `tests/api/estimation.api.test.ts`, avec `tests/helpers/api.ts` et réinitialisation avant chaque test.

Distance 2780 m, 4 tranches, attente nulle : 600 FCFA le jour ; 600 × 1,30 = 780, arrondi à 800 FCFA la nuit. Tolérance : 0 FCFA, égalité stricte du booléen nuit.

## 4. Résultats attendus et obtenus

**Tableau 1 — Écarts reproduits**

| Test | Heure locale | Nuit attendue / obtenue | FCFA attendus / obtenus |
|---|---|---|---|
| 55 | 22:00:00 | true / false | 800 / 600 |
| 56 | 22:00:01 | true / false | 800 / 600 |
| 61 | 06:00:00 | false / true | 600 / 800 |
| 62 | 06:00:01 | false / true | 600 / 800 |
| 65 | 22:00:00 (21:00Z) | true / false | 800 / 600 |
| 67 | 06:00:00 (05:00Z) | false / true | 600 / 800 |
| 68 | 22:00:00 | true / false | 800 / 600 |
| 69 | 22:30:00 | true / false | 800 / 600 |
| 70 | 22:59:59 | true / false | 800 / 600 |
| 72 | 06:30:00 | false / true | 600 / 800 |
| 73 | 06:59:59 | false / true | 600 / 800 |

HTTP 200, distance 2780, tranches 4, attente 0. Les tests 71 (23 h) et 74 (7 h) réussissent. Pour 68, la première assertion échoue ; la seconde assertion n’est pas atteinte. Aucune divergence entre deux représentations du même instant n’est démontrée par ce test.

## 5. Tests associés et preuve de reproductibilité

- `ANO-03 | API-EST-55`
- `ANO-03 | API-EST-56`
- `ANO-03 | API-EST-61`
- `ANO-03 | API-EST-62`
- `ANO-03 | API-EST-65`
- `ANO-03 | API-EST-67`
- `ANO-03 | API-EST-68`
- `ANO-03 | API-EST-69`
- `ANO-03 | API-EST-70`
- `ANO-03 | API-EST-72`
- `ANO-03 | API-EST-73`

09/12/2026 : groupe E à 10:10:53 (7 échecs, 8 réussites) ; 55 isolé à 10:16:24 (échec) ; 61 isolé à 10:16:41 (échec) ; diagnostic à 10:17:13 (4 échecs, 2 réussites). Après marquage : 11 échecs, 63 filtrés à 10:33:06.

## 6. Technique de détection

Valeurs limites temporelles, classes d’équivalence, représentations ISO 8601, reproduction isolée et diagnostic à trajets distincts.

## 7. Impact, sévérité et priorité

Sévérité majeure, priorité haute proposées : sous-estimation de 200 FCFA à 22 h et surestimation de 200 FCFA à 6 h dans les cas étudiés.

La classification reste à valider avec la matrice des risques du lot 1. Le débit réel n'a pas été vérifié dans cette campagne d'estimation.

## 8. Hypothèse de cause et limites

Les frontières observées sont compatibles avec une période effective 23 h–7 h à Douala, possiblement liée à l’utilisation d’UTC sans conversion. Cause technique non confirmée.



Les assertions de conformité restent inchangées ; les tests révélateurs portent le préfixe `ANO-03`. Aucune correction de `src/` n'est proposée ici. Les rapports suivent l'annexe A de l'énoncé du projet INF563.
