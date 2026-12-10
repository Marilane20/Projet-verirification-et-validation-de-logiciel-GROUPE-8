# Rapport de performance — Lot 7

## Résultats k6

| Exigence | Données | Résultat | Verdict |
|---|---:|---:|---|
| ENF-PERF-01 — estimations | 20 VU, 1 min | p95 99,91 ms; erreurs 0 % | Conforme |
| ENF-PERF-02 — statistiques | 10 000 courses, 20 VU, 1 min | p95 7,84 s; erreurs 0 % | Non conforme au seuil de 500 ms |
| EF-ADM-03 — statistiques | 1 000 courses, 20 VU, 1 min | p95 1,05 s; erreurs 0 % | Non conforme au seuil de 500 ms |

Les deux mesures de statistiques ont vérifié le nombre de courses attendu dans chaque réponse. La base principale conserve ses 10 000 courses; la mesure à 1 000 a utilisé une instance MongoDB isolée.

## Critère d’endurance préenregistré

**Date de définition : 2026-12-09, avant le lancement de l’endurance.**

- Exigence : CS-11 / ENF-PERF-03; risque couvert : RIS-19, croissance continue de la mémoire.
- Charge prévue : 20 VU constants pendant 30 minutes sur `POST /api/estimations`, avec coordonnées générées de façon déterministe.
- Mesure : RSS du processus Node (PID 1 du conteneur applicatif), lu dans `/proc/1/status` toutes les 30 secondes, soit 61 relevés de t=0 à t=30 min.
- **Critère de réussite : la pente de régression linéaire des 61 mesures RSS doit être ≤ 0,5 MiB/min.** Cette limite correspond à une hausse de tendance d’au plus 15 MiB sur 30 minutes.
- Un redémarrage du processus ou un OOM invalide également l’essai.

Ce critère est fixé avant l’essai; il ne sera pas ajusté en fonction du résultat observé.

## Vérification indépendante par la loi de Little

Avec `L = λ × W`, où `λ` est le débit moyen de requêtes et `W` leur durée moyenne :

| Mesure | λ (req/s) | W (s) | L estimé |
|---|---:|---:|---:|
| Estimations | 340,28 | 0,05841 | 19,88 requêtes |
| Statistiques, 10 000 courses | 2,884 | 6,65 | 19,18 requêtes |
| Statistiques, 1 000 courses | 25,118 | 0,7905 | 19,86 requêtes |

Les valeurs sont proches des 20 VU configurés. C’est un contrôle de cohérence des débits et latences observés, pas une preuve que le seuil de performance est satisfait.

## Analyse d’endurance

Essai effectué sur 30 minutes avec 20 VU vers l’instance non profilée reliée à MongoDB et contenant 10 000 courses. Les 61 relevés RSS couvrent t=0 à t=30 min.

| Indicateur | Résultat | Verdict |
|---|---:|---|
| Requêtes k6 | 821 354 (456,30 req/s) | — |
| Latence moyenne / p95 | 43,61 ms / 97,92 ms | Conforme à p95 < 300 ms |
| Requêtes en échec | 0 % | Conforme à < 1 % |
| RSS au début / à la fin | 379,988 / 1 398,621 MiB | Hausse de 1 018,633 MiB |
| Pente RSS (régression sur les 61 relevés) | 35,353 MiB/min | **Non conforme** à ≤ 0,5 MiB/min |
| Redémarrages / OOM | 0 / non | Pas d’invalidation pour arrêt ou OOM |

Le critère fixé avant l’essai n’est pas respecté. La hausse de RSS est importante même si la charge k6 respecte ses seuils de latence et d’erreurs. Le CSV complet est conservé dans `memoire-endurance.csv`.

Contrôle indépendant par la loi de Little pour cette charge : `L = λ × W = 456,30 × 0,04361 ≈ 19,90` requêtes, cohérent avec les 20 VU. Cela vérifie la cohérence du débit et de la latence moyenne; cela ne change pas le verdict mémoire.

## Profil CPU

Le profil a été capturé dans une instance distincte, pendant un essai diagnostique de 1 minute à 5 VU sur `/api/admin/stats` avec 10 000 courses. Les réponses et le nombre de courses étaient corrects, mais p95 était de 4,04 s pour 0 % d’échecs : le seuil de 500 ms n’est pas atteint. Ce run à 5 VU sert au profilage, pas au résultat normatif à 20 VU.

Le fichier [`CPU.20261209.103822.1.0.001.cpuprofile`](./CPU.20261209.103822.1.0.001.cpuprofile) contient 93 659 échantillons sur environ 115,16 s, incluant le démarrage de l’application et l’essai. Dans la vue flame chart de Chrome DevTools, la largeur d’une pile représente le temps échantillonné dans cette fonction et ses appels; la hauteur montre l’imbrication des appels. Les principaux échantillons propres sont `sansId` (14,1 %), la désérialisation BSON (`deserializeObject`, 12,5 %) et le ramasse-miettes (8,9 %); 44,2 % des échantillons sont inactifs. Le chemin de `statistiques` matérialise puis parcourt les courses, ce qui est une piste cohérente avec ces mesures, pas une preuve suffisante pour attribuer à lui seul toute la lenteur.

Le profil comprend le démarrage et le trafic de diagnostic; il n’est donc pas présenté comme une mesure CPU isolée de régime stable. Aucun fichier de `src/` n’a été modifié.
