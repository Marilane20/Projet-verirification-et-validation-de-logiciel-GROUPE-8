# ANO-08 — Acceptation de plaques d’immatriculation invalides

## 1. Identification

| Rubrique | Valeur |
|---|---|
| Projet | BendSkin Go — INF563 — Groupe 08 |
| Fonctionnalité | F1 — Inscription d’un chauffeur |
| Route | `POST /api/chauffeurs` |
| Statut | Reproduite, non corrigée dans la version testée |
| Date de reproduction | 10/12/2026 |
| Risque associé | RIS-14 — Inscription d’un chauffeur invalide |
| Sévérité proposée | Majeure |
| Priorité proposée | Moyenne |

## 2. Exigences violées et oracle

Source normative : cahier des charges BendSkin Go v1.0, §2.1, F1.

- **EF-CHF-05** : plaque composée de deux lettres majuscules, une espace, trois ou quatre chiffres, une espace et deux lettres majuscules ; longueur maximale de 12 caractères.
- **EF-CHF-09** : une donnée invalide doit entraîner un statut 400 et un corps contenant `erreur` et `erreurs`, avec le champ invalide identifié.

Oracle : conformité au CDC, indépendamment du comportement de l’implémentation. Mesure d’erreur O1 : 0 si conforme, 1 sinon ; tolérance : 0.

## 3. Environnement

| Élément | Valeur |
|---|---|
| Système | Windows, PowerShell |
| Outil | Vitest 3.2.7 |
| Niveau | API en processus, via `tests/helpers/api.ts` |
| Stockage | Mémoire, selon la configuration de campagne |
| Mode | TEST_MODE=1, selon la configuration de campagne |
| Fuseau configuré | UTC |
| Version du CDC | 1.0 |
| Commit applicatif exact | À renseigner avec `git rev-parse HEAD` sur la version effectivement testée |

## 4. Reproduction

Réinitialiser les données de démonstration avant chaque cas (`reinitialiser()`). Utiliser la requête suivante avec l’horloge `X-Test-Now: 2026-11-23T10:00:00+01:00` :

```json
{
  "nom": "Paul Ngo",
  "telephone": "+237688123456",
  "motDePasse": "motdepasse1",
  "permis": "LT1234567",
  "plaque": "L 123 AB",
  "dateNaissance": "1990-05-15",
  "anneeMoto": 2022,
  "position": {"lat": 4.0511, "lon": 9.7679}
}
```

Envoyer ce corps à `POST /api/chauffeurs`, sans authentification. Réinitialiser les données puis répéter avec `plaque: "LT123 AB"`. Le nom ASCII valide sert à isoler la validation de plaque du défaut ANO-05.

Commande ciblée :

```powershell
npx vitest run tests/api/chauffeurs.api.test.ts -t "ANO-08"
```

## 5. Résultats attendus et observés

| Test | Cas lot 2 | Entrée | Attendu | Observé le 10/12/2026 |
|---|---|---|---|---|
| API-CHF-69 | F1-L09 | `L 123 AB` | 400 + erreur sur `plaque` | 201, `{"id":"84028b7f-8347-477a-9e80-ee25f3053836"}` |
| API-CHF-73 | F1-L13 | `LT123 AB` | 400 + erreur sur `plaque` | 201, `{"id":"9c78eb6a-1ce9-4cae-9684-cde44af1b36b"}` |

Les deux réponses contiennent un identifiant de création et les journaux de la campagne indiquent `chauffeur.inscrit`. Les deux tests échouent sur l’assertion du statut HTTP.

## 6. Tests automatisés révélateurs

Fichier : `tests/api/chauffeurs.api.test.ts`.

- `ANO-08 | API-CHF-69` — F1-L09 — une seule lettre au début.
- `ANO-08 | API-CHF-73` — F1-L13 — un espace manquant.

Preuve : sortie Vitest de la campagne `-t "ANO-"` du 10/12/2026, contenant les deux échecs. Les tests doivent rester actifs et attendre 400.

## 7. Impact et analyse

L’API accepte des plaques qui ne respectent pas le format obligatoire. Cela compromet la qualité des données d’identification des chauffeurs et peut gêner les vérifications ultérieures. La sévérité majeure et la priorité moyenne sont proposées au regard de RIS-14 (criticité 12, moyenne, lot 1) ; elles restent à valider par le groupe. Aucun incident réel de sécurité ni effet financier n’est démontré.

Technique de détection : classes d’équivalence invalides et analyse de limites de format, en variant un seul champ ; traçabilité F1-L09 et F1-L13 du lot 2.

Hypothèse de cause : validation de format trop permissive. Les deux manifestations sont regroupées sous ANO-08 car elles concernent la même règle et le même champ ; leur cause technique commune n’est pas démontrée.

## 8. Critère de résolution

Les deux tests doivent réussir sur une version conforme, avec statut 400 et erreur de validation sur `plaque`, sans modifier les oracles. La vérification sur version corrigée reste à effectuer.
