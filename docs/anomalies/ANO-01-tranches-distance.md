# ANO-01 — Tranches supplémentaires aux frontières de distance

## 1. Identification et environnement

| Rubrique | Valeur |
|---|---|
| Projet / groupe | BendSkin Go / G08 |
| Lot / fonctionnalité | Lot 4 / F3 — Estimation d'une course |
| Responsable | Kamga (Marilane) |
| Date de détection | 08/12/2026 (date à vérifier) |
| Statut | Confirmée, reproductible sur la version testée |
| Version / commit applicatif | G08, SHA exact **à compléter après vérification de la version testée** |
| Branche | `feat_lot4_kamga` |
| Environnement déclaré | Windows, Node.js 24.13.1, npm 11.8.0, Vitest 3.2.7 |
| Mode | API en processus, dépôt mémoire, TEST_MODE=1, TZ=UTC |

## 2. Exigences et oracle

Référence : *Cahier des charges BendSkin Go, version 1.0*, §2.3, pages 3–4 (et §3, page 6 si applicable).

- EF-TAR-02 : distance estimée = arrondi au mètre de (distance × 1,25).
- EF-TAR-03 (principale) : 0 tranche si distance ≤ 1 000 m, sinon plafond de (distance − 1 000)/500.
- EF-TAR-05 et 07 : sous-total 300 + 75 × tranches + 25 × minutes ; arrondi supérieur au multiple de 25, minimum 500 FCFA.

Les coordonnées sont construites indépendamment du code par inversion de la distance méridienne : départ `{lat:4.0511, lon:9.7679}`, arrivée `{lat:4.0511 + D*180/(1.25*6371000*Math.PI), lon:9.7679}`, D = 1500, 2000 ou 30000 ; `attenteSec:0`, `heure:"2026-11-23T10:00:00+01:00"`.

```powershell
npm run test:api -- -t "API-EST-28|API-EST-31|API-EST-34"
```

## 3. Reproduction

Route publique `POST /api/estimations`, sans jeton. Tests dans `tests/api/estimation.api.test.ts`, avec `tests/helpers/api.ts` et réinitialisation avant chaque test.

Pour une distance estimée D, T = max(0, plafond((D−1000)/500)). À 2 000 m, T=2 et max(500, 300+150)=500 FCFA. Tolérance : 0 m, 0 tranche, 0 FCFA.

## 4. Résultats attendus et obtenus

HTTP 200 dans les trois cas ; distance estimée correcte, attente 0, nuit false.

**Tableau 1 — Comparaison**

| Test | Distance (m) | Tranches attendues | Tranches obtenues | FCFA attendus | FCFA obtenus |
|---|---:|---:|---:|---:|---:|
| 28 | 1500 | 1 | 2 | 500 | 500 |
| 31 | 2000 | 2 | 3 | 500 | 525 |
| 34 | 30000 | 58 | 59 | 4650 | 4725 |

Le minimum masque l'écart de montant à 1500 m, mais pas l'écart de tranches.

## 5. Tests associés et preuve de reproductibilité

- `ANO-01 | API-EST-28`
- `ANO-01 | API-EST-31`
- `ANO-01 | API-EST-34`

Campagne initiale : 34 réussites, 3 échecs sur 37. Reproduction ciblée : 3 échecs, 34 filtrés (2,65 s). Campagne complète à 74 tests : mêmes trois échecs.

## 6. Technique de détection

Valeurs limites (avant, sur et après les frontières), oracle indépendant et tests paramétrés.

## 7. Impact, sévérité et priorité

Sévérité majeure, priorité haute proposées : surestimation de 25 ou 75 FCFA dans les exemples observés, et détail tarifaire erroné.

La classification reste à valider avec la matrice des risques du lot 1. Le débit réel n'a pas été vérifié dans cette campagne d'estimation.

## 8. Hypothèse de cause et limites

Arrondi intermédiaire ou traitement des frontières potentiellement incorrect ; cause exacte non démontrée.



Les assertions de conformité restent inchangées ; les tests révélateurs portent le préfixe `ANO-01`. Aucune correction de `src/` n'est proposée ici. Les rapports suivent l'annexe A de l'énoncé du projet INF563.
