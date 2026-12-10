# ANO-07 — Accès non autorisé à la course d'un autre passager

## 1. Identification

| Rubrique | Valeur |
|---|---|
| Identifiant | ANO-07 |
| Projet | BendSkin Go |
| Groupe | G08 |
| Lot | Lot 4 — API et intégration |
| Fonctionnalités | F2 — Authentification ; F5 — Cycle de vie des courses |
| Date de détection | 09/12/2026 |
| Responsable | Kamga |
| Catégorie | Sécurité — Contrôle d'accès |
| Statut | Confirmée et reproductible |
| Sévérité proposée | Critique |
| Priorité proposée | Haute |

## 2. Exigences violées

Référence : cahier des charges BendSkin Go v1.0.

- EF-AUT-03, page 3 : un utilisateur dont le rôle ou la qualité de propriétaire est incorrect doit recevoir HTTP 403.
- EF-CYC-02, page 5 : la consultation d'une course est réservée au passager de la course, au chauffeur assigné et à l'administrateur. Tout autre utilisateur doit recevoir HTTP 403.
- ENF-SEC-01, page 6 : le contrôle d'accès doit être vérifié côté serveur pour chaque ressource, notamment afin d'empêcher l'accès à la course d'un autre utilisateur.

## 3. Environnement

| Élément | Valeur |
|---|---|
| Commit de référence (HEAD) | 1aaf64e |
| Branche | feat_lot4_kamga |
| Système | Windows |
| Node.js | 24.13.1 |
| npm | 11.8.0 |
| Vitest | 3.2.7 |
| Mode | API en processus |
| Stockage | Mémoire |
| TEST_MODE | 1 |
| Fuseau de test | UTC |

Les tests d'authentification ont été ajoutés localement après le commit de référence. La référence exacte de la version testée reste à vérifier avant la livraison.

## 4. Description du défaut

Un passager authentifié peut consulter une course appartenant à un autre passager.

L'API retourne HTTP 200 ainsi que les informations détaillées de la course, alors que le demandeur ne possède aucun droit d'accès à cette ressource.

Le comportement correspond à un défaut d'autorisation au niveau des objets, également appelé BOLA (Broken Object Level Authorization).

## 5. Préconditions et reproduction

Les données de démonstration sont réinitialisées avant chaque test.

Selon la section 5 du CDC, page 7 :

- Aïcha Mbarga possède la course payée crs-demo-1.
- Jean-Paul Essomba ne possède aucune course.

Étapes :

1. Réinitialiser les données de test.
2. Authentifier Jean-Paul avec le compte de démonstration correspondant.
3. Récupérer son jeton par la fonction jetonPassager(1).
4. Envoyer une requête GET /api/courses/crs-demo-1 avec ce jeton.
5. Vérifier le statut HTTP retourné.

Commande de reproduction :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "API-AUT-60"
```

Commande après marquage :

```powershell
npx vitest run tests/api/auth.api.test.ts -t "ANO-07"
```

## 6. Résultat attendu

Statut HTTP 403.

La réponse doit contenir un message d'erreur conforme au format générique des erreurs du CDC.

Les informations de la course ne doivent pas être communiquées au passager non autorisé.

## 7. Résultat observé

Statut HTTP 200.

Le journal de connexion identifie le demandeur par pas-2.

Le corps de la réponse identifie le propriétaire de la course par pas-1.

Extrait de la réponse observée :

```json
{
  "id": "crs-demo-1",
  "passagerId": "pas-1",
  "passagerNom": "Aïcha Mbarga",
  "chauffeurId": "chf-1",
  "chauffeurNom": "Paul Ngô",
  "depart": {
    "lat": 4.0511,
    "lon": 9.7679
  },
  "arrivee": {
    "lat": 4.0612,
    "lon": 9.7861
  },
  "etat": "PAYEE",
  "distanceM": 2600,
  "attenteSec": 0,
  "montant": 600,
  "commission": 90,
  "dernierPaiement": "OK",
  "operateur": "MTN",
  "note": 5,
  "commentaire": "Conduite prudente, merci !"
}
```


Cet extrait provient des données de démonstration. La réponse observée contient également les horaires de création, d'acceptation, de démarrage et de fin de la course, ainsi que les champs relatifs à l'annulation.

Message d'échec Vitest :

```text
AssertionError: expected 200 to be 403

Expected: 403
Received: 200
```

## 8. Comparaison avec les scénarios témoins

| Test | Scénario | Attendu | Observé | Verdict |
|---|---|---:|---:|---|
| API-AUT-57 | Consultation sans jeton | 401 | 401 | PASS |
| API-AUT-58 | Consultation avec jeton invalide | 401 | 401 | PASS |
| API-AUT-59 | Consultation par le propriétaire | 200 | 200 | PASS |
| API-AUT-60 | Consultation par un autre passager | 403 | 200 | FAIL |
| API-AUT-61 | Consultation par l'administrateur | 200 | 200 | PASS |

## 9. Oracle et techniques de test

Oracle : exigences EF-AUT-03, EF-CYC-02 et ENF-SEC-01 du CDC v1.0.

Mesure d'erreur : comparaison exacte du statut HTTP attendu et observé.

Tolérance : aucune différence de statut n'est autorisée.

Techniques utilisées :

- Table de décision des droits d'accès.
- Classes d'équivalence des utilisateurs autorisés et non autorisés.
- Test négatif de sécurité.
- Comparaison avec des scénarios témoins.
- Reproduction ciblée et observation du corps de réponse.

## 10. Test automatisé révélateur

Fichier : tests/api/auth.api.test.ts.

Identifiant : ANO-07 | API-AUT-60.

Le test doit être conservé en échec tant que le défaut n'est pas corrigé.

## 11. Reproductibilité

| Campagne | Heure | Résultat |
|---|---|---|
| Groupe E — Contrôle d'accès | 14:20:43 | 10 réussites, 1 échec, 50 tests filtrés |
| Reproduction isolée | 14:28:04 | 1 échec, 60 tests filtrés |

Date : 09/12/2026.

Les deux campagnes retournent HTTP 200 au lieu de HTTP 403. La reproduction isolée confirme également que les données de la course sont effectivement communiquées au passager non autorisé.

## 12. Impact

La confidentialité des données de la course est compromise dans le scénario testé.

Les informations effectivement exposées comprennent :

- Les noms et identifiants du passager et du chauffeur.
- Les coordonnées GPS de départ et d'arrivée.
- Les horaires de la course.
- Le montant et la commission.
- L'opérateur et le résultat du paiement.
- La note et le commentaire.

Dans un environnement de production, un défaut similaire pourrait entraîner la divulgation d'informations personnelles, géographiques et financières.

La sévérité critique et la priorité haute sont proposées en raison de l'impact démontré sur la confidentialité. Elles restent à valider avec la matrice des risques du lot 1.

## 13. Hypothèse de cause

Le contrôle d'accès pourrait vérifier la validité du jeton sans vérifier correctement l'appartenance de la course au passager authentifié.

Cette hypothèse n'est pas confirmée par une analyse de l'implémentation.

L'accès non autorisé en lecture est démontré. En revanche, la possibilité de modifier, d'annuler ou de payer une course appartenant à un autre utilisateur n'est pas établie.

Le défaut a été reproduit dans l'environnement de test en mémoire. Son comportement avec MongoDB et sur les autres routes reste à vérifier.

Aucune modification de src/ n'est nécessaire pour conserver le test révélateur.