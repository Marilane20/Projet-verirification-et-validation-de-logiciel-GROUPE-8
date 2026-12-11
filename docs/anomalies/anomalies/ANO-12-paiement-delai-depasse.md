# ANO-12 — Paiement accepté malgré la simulation d'un délai dépassé

## 1. Identification

| Champ | Valeur |
|---|---|
| Projet | BendSkin Go — G08 — Lot 4 |
| Identifiant | ANO-12 |
| Statut | Reproduite (2/2) |
| Date | 10 décembre 2026 |
| Sévérité proposée | Critique |
| Priorité proposée | Haute |
| Référence normative | CDC v1.0, §2.7 F7, EF-PAI-04 et EF-PAI-06 |
| Cas de conception | F5-V09 (lot 2) |
| Route | POST /api/courses/:id/payer |
| Test | tests/api/courses.api.test.ts — ANO-12 / API-CRS-50 |

## 2. Exigences et oracle

- EF-PAI-04 : attente de la réponse de la passerelle limitée à 5 000 ms.
- EF-PAI-06 : délai dépassé : HTTP 504, retour à TERMINEE, dernierPaiement = DELAI, aucune écriture enregistrée.

Oracle : CDC v1.0, indépendant de l'implémentation. Mesure discrète : 0 si conforme, 1 sinon. Tolérance : 0.

## 3. Environnement

Windows, PowerShell, Vitest 3.2.7, helper tests/helpers/api.ts (appels en processus), passerelle simulée. Commit testé : à renseigner ultérieurement. Fuseau serveur et configuration exacte de persistance : non relevés. Horodatages des journaux en UTC.

## 4. Reproduction

1. Réinitialiser les données par le helper de test.
2. Créer une course en tant que passager, attribuer un chauffeur, puis arriver, démarrer et terminer avec le chauffeur assigné.
3. Utiliser la trace [{lat:4.0511,lon:9.7679},{lat:4.0521,lon:9.7679}] et attenteSec=0 : distance 111 m, montant 500 FCFA.
4. Configurer POST /api/test/passerelle avec {"mode":"delai","latenceMs":6000}. La seconde exécution confirme HTTP 200 et un corps reprenant ces valeurs.
5. Appeler POST /api/courses/:id/payer avec le jeton du passager propriétaire et {"operateur":"ORANGE"}.
6. Vérifier HTTP 504, puis consulter la course pour vérifier TERMINEE et DELAI.

Commande :

```powershell
npx vitest run tests/api/courses.api.test.ts -t "API-CRS-50"
```

## 5. Résultats

| Propriété | Attendu | Observé |
|---|---|---|
| Statut HTTP | 504 | 200 |
| État dans la réponse de paiement | Retour à TERMINEE | PAYEE |
| Dernier paiement | DELAI | OK |
| Commission | Aucune nouvelle écriture | Champ commission = 75 FCFA |
| Écritures et débit | Aucune écriture ni débit accepté | Non vérifiés directement |

Première exécution : 10:20:57.509Z, course e1f08474-5e3d-4b8c-8953-18fb3de63627, journal paiement.ok, montant 500 FCFA, test 510 ms.

Seconde exécution : 10:31:44.899Z, course 62df1c16-09cb-48f5-b096-45abb4685f2f, journal paiement.ok, montant 500 FCFA, test 564 ms. Configuration renvoyée :

```json
{"mode":"delai","latenceMs":6000}
```

Assertion en échec (seconde exécution, ligne 1667) : `expected 200 to be 504`.

Verdict : FAIL, reproduit deux fois. Les assertions postérieures au contrôle du statut ne sont pas exécutées ; PAYEE, OK et 75 FCFA sont constatés dans le corps de la réponse, pas dans une consultation indépendante.

## 6. Impact et limites

Risque de validation indue d'un paiement en situation de délai dépassé, avec conséquences potentielles sur la cohérence financière. Sévérité critique proposée au regard de ce risque ; un débit effectif n'est pas démontré.

Technique : injection de défaillance via passerelle simulée et vérification des transitions d'états. La configuration est acceptée et renvoyée, mais son application effective n'est pas établie. La cause peut relever de la simulation ou du traitement du paiement ; aucune cause interne n'est affirmée. L'exigence temporelle en production n'est pas vérifiée par la seule durée totale du test.

Le test reste actif et doit échouer tant que le scénario n'est pas conforme. Aucune modification de src/.
