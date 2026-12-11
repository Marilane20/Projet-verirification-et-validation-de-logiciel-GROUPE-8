# ANO-09 — Acceptation d’un chauffeur avant son 21e anniversaire

## 1. Identification

| Rubrique | Valeur |
|---|---|
| Projet | BendSkin Go — INF563 — Groupe 08 |
| Fonctionnalité | F1 — Inscription d’un chauffeur |
| Route | `POST /api/chauffeurs` |
| Statut | Reproduite, non corrigée dans la version testée |
| Date de reproduction | 10/12/2026 |
| Risque associé | RIS-14 — Inscription d’un chauffeur invalide ; RIS-13 exploré lors des rejeux temporels |
| Sévérité proposée | Majeure |
| Priorité proposée | Haute |

## 2. Exigences violées et oracle

Source normative : cahier des charges BendSkin Go v1.0, §2.1, F1.

- **EF-CHF-06** : âge minimal de 21 ans révolus à la date d’inscription à Douala. Le CDC donne explicitement l’exemple d’une personne née le 24/11/2005 qui n’a pas 21 ans le 23/11/2026.
- **EF-CHF-09** : statut 400 et corps d’erreur identifiant le champ invalide.
- **ENF-HOR-01** : exigence associée aux essais temporels ; les règles de date et d’heure utilisent l’heure de Douala indépendamment du fuseau du serveur. Une violation distincte de cette exigence n’est pas démontrée par les rejeux.

Oracle : date civile de Douala (UTC+1), âge révolu calculé selon le CDC. Mesure d’erreur O1 : 0 si conforme, 1 sinon ; tolérance : 0.

## 3. Environnement

| Élément | Valeur |
|---|---|
| Système | Windows, PowerShell |
| Outil | Vitest 3.2.7 |
| Niveau | API en processus, via `tests/helpers/api.ts` |
| Stockage | Mémoire, selon la configuration de campagne |
| Mode | TEST_MODE=1, selon la configuration de campagne |
| Fuseaux configurés | UTC, Africa/Douala, America/New_York (groupe L) |
| Version du CDC | 1.0 |
| Commit applicatif exact | À renseigner avec `git rev-parse HEAD` sur la version effectivement testée |

## 4. Reproduction

Réinitialiser les données de démonstration avant chaque cas (`reinitialiser()`). Envoyer à `POST /api/chauffeurs`, sans authentification, le corps suivant :

```json
{
  "nom": "Paul Ngo",
  "telephone": "+237688123456",
  "motDePasse": "motdepasse1",
  "permis": "LT1234567",
  "plaque": "LT 123 AB",
  "dateNaissance": "2005-11-24",
  "anneeMoto": 2022,
  "position": {"lat": 4.0511, "lon": 9.7679}
}
```

Injecter l’horloge par `X-Test-Now` : `2026-11-23T10:00:00+01:00` puis, dans un essai indépendant, `2026-11-23T22:59:59Z` (23 novembre à 23 h 59 min 59 s à Douala). Le chauffeur est encore âgé de 20 ans révolus dans les deux cas.

Commande ciblée :

```powershell
npx vitest run tests/api/chauffeurs.api.test.ts -t "ANO-09"
```

## 5. Résultats attendus et observés

| Test | Cas | Horloge injectée | Attendu | Observé le 10/12/2026 |
|---|---|---|---|---|
| API-CHF-81 | F1-D03 | 2026-11-23T10:00:00+01:00 | 400 + erreur `dateNaissance` | 201, `{"id":"3ab83245-5e23-4701-a277-6acd24983f92"}` |
| API-CHF-92 | Diagnostic | 2026-11-23T10:00:00+01:00 | 400 + erreur `dateNaissance` | 201, `{"id":"43f8a3cc-c975-4fc4-a5ef-d9222ff0f522"}` |
| API-CHF-133 | F1-H01 | 2026-11-23T22:59:59Z | 400 + erreur `dateNaissance` | 201, `{"id":"99b98a87-4456-47d3-8450-3e29faa1b13e"}` |

Les trois tests échouent sur le statut HTTP. Les journaux indiquent `chauffeur.inscrit`.

### Essais complémentaires

| Test témoin | Résultat attendu | Résultat obtenu |
|---|---|---|
| API-CHF-93 — jour du 21e anniversaire | 201 | 201 (PASS) |
| API-CHF-94 — veille du 20e anniversaire | 400 | 400 (PASS) |
| API-CHF-134 — minuit du 21e anniversaire à Douala | 201 | 201 (PASS) |

Le groupe L a été rejoué sous les trois valeurs de `TZ` : CHF-133 échoue dans chaque configuration (400 attendu, 201 obtenu) et CHF-134 à CHF-138 réussissent. Le défaut d’âge est donc reproduit dans les trois configurations testées, sans variation observée des verdicts.

## 6. Tests automatisés révélateurs

Fichier : `tests/api/chauffeurs.api.test.ts`.

- `ANO-09 | API-CHF-81` — F1-D03 — veille du 21e anniversaire.
- `ANO-09 | API-CHF-92` — diagnostic — veille du 21e anniversaire.
- `ANO-09 | API-CHF-133` — F1-H01 — une seconde avant les 21 ans.

Preuves : sorties Vitest du 10/12/2026 (groupe L dans trois fuseaux et campagne ciblée `-t "ANO-"`). Les trois tests restent actifs, avec 400 attendu. CHF-81 et CHF-92 reproduisent le même scénario ; ils ne constituent pas deux anomalies distinctes.

## 7. Impact et analyse

Un chauffeur ne satisfaisant pas à l’âge minimal contractuel peut être inscrit. Cette non-conformité porte sur une condition d’admission explicite. La sévérité majeure et la priorité haute sont proposées pour cet impact métier, sous réserve de validation par le groupe. Aucun dommage réel ni violation légale indépendante du CDC n’est établi.

Technique de détection : classes d’équivalence, valeurs limites d’âge et frontières de minuit, contrôle de l’horloge, rejeux selon le fuseau du serveur. Traçabilité : F1-D03 et F1-H01 du lot 2.

Hypothèse de cause : comparaison des seules années civiles sans prise en compte du mois et du jour. Cette hypothèse est compatible avec les résultats, mais n’est pas confirmée par une analyse du code. Les essais ne démontrent pas un défaut distinct de fuseau horaire.

## 8. Critère de résolution

Les trois tests révélateurs doivent réussir sur une version conforme, avec statut 400 et erreur sur `dateNaissance`. Les tests témoins du jour anniversaire doivent continuer à réussir avec statut 201. La vérification sur version corrigée reste à effectuer.
