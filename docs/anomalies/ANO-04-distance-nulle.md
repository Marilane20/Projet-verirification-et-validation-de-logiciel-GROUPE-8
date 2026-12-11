# ANO-04 — Estimation non numérique pour certaines coordonnées identiques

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

- EF-TAR-01 (principale) : distance orthodromique nulle pour deux points identiques.
- EF-TAR-02, 03 : distance estimée et tranches calculées ; zéro tranche pour D ≤ 1000 m.
- EF-TAR-05, 06, 07 et 09 : calcul du montant et détails de réponse.

```json
{"depart":{"lat":4.08,"lon":9.78},"arrivee":{"lat":4.08,"lon":9.78},"attenteSec":0,"heure":"2026-11-25T23:30:00+01:00"}
```

```powershell
npm run test:api -- -t "API-EST-75"
npm run test:api -- -t "Diagnostic de la distance nulle"
```

## 3. Reproduction

Route publique `POST /api/estimations`, sans jeton. Tests dans `tests/api/estimation.api.test.ts`, avec `tests/helpers/api.ts` et réinitialisation avant chaque test.

D=0, T=0, attente=0, sous-total=300. La nuit : 390 après majoration, 400 après arrondi, puis minimum 500 FCFA. Le jour : minimum 500 également. Tolérance : 0 m, 0 tranche, 0 FCFA ; null n’est pas une valeur numérique et l’erreur absolue n’est pas calculable.

## 4. Résultats attendus et obtenus

**Tableau 1 — API-EST-75 isolé**

| Champ | Attendu | Obtenu |
|---|---|---|
| HTTP | 200 | 200 |
| distanceM | 0 | null |
| montant | 500 | null |
| detail.tranches | 0 | null |
| detail.minutesAttente | 0 | 0 |
| detail.nuit | true | true |

**Tableau 2 — Plan factoriel, 26/11/2026**

| Test | Point (lat, lon) | Heure locale | Attendu | Observé |
|---|---|---|---|---|
| 82 | 4.0511, 9.7679 | 10:00 | 0 m, 500 FCFA | Conforme |
| 83 | 4.0511, 9.7679 | 23:30 | 0 m, 500 FCFA | Conforme |
| 84 | 4.08, 9.78 | 10:00 | 0 m, 500 FCFA | null pour distance, montant, tranches (diff représentatif) |
| 85 | 4.08, 9.78 | 23:30 | 0 m, 500 FCFA | Échec ; diff regroupé avec 84 |

Vitest a regroupé les deux derniers échecs ; le détail individuel de 85 n’est pas isolé dans le journal fourni. Le défaut est constaté aux deux périodes pour le point B, mais ne touche pas tous les points identiques.

## 5. Tests associés et preuve de reproductibilité

- `ANO-04 | API-EST-75`
- `ANO-04 | API-EST-84`
- `ANO-04 | API-EST-85`

09/12/2026 : groupe F à 10:38:22 (6 réussites, 1 échec) ; 75 isolé à 10:55:18 (1 échec, 3,36 s) ; diagnostic à 10:55:46 (2 réussites, 2 échecs, 3,72 s). Après marquage, l’étudiante confirme 3 échecs et 82 filtrés.

## 6. Technique de détection

Valeurs limites, classes d’équivalence, plan factoriel 2×2, oracle indépendant, reproduction isolée.

## 7. Impact, sévérité et priorité

Sévérité majeure et priorité haute proposées : estimation inexploitable malgré HTTP 200.

La classification reste à valider avec la matrice des risques du lot 1. Le débit réel n'a pas été vérifié dans cette campagne d'estimation.

## 8. Hypothèse de cause et limites

Une valeur NaN, par exemple issue d’une imprécision numérique, pourrait être sérialisée en null puis refléter une propagation du défaut. Cette cause n’est pas établie.

**Clarification métier :** une estimation à 0 m est-elle pertinente au prix minimum ? Le CDC ne prévoit pas d’exception. Cette interrogation de validation des exigences ne justifie pas de changer l’oracle à 0 FCFA. L’estimation n’est pas un débit.

Les assertions de conformité restent inchangées ; les tests révélateurs portent le préfixe `ANO-04`. Aucune correction de `src/` n'est proposée ici. Les rapports suivent l'annexe A de l'énoncé du projet INF563.
