# ANO-13 — Réattribution d'un chauffeur après trois annulations

## Identification
- Projet : BendSkin Go — G08 — INF563, lot 4.
- Statut : reproduite, 2/2.
- Référentiel : CDC v1.0, F6-R5 (p. 5), EF-ATT-01 (p. 4), EF-CHF-11 (état initial).
- Sévérité proposée : majeure ; priorité proposée : haute. La règle disciplinaire ne protège pas effectivement les nouvelles attributions.
- Environnement : Windows, PowerShell, Vitest 3.2.7, API en processus via tests/helpers/api.ts, données réinitialisées avant chaque test, mode mémoire de test. Fuseau de référence Douala UTC+1 ; fuseau effectif du processus non vérifié. Commit : à renseigner.

## Reproduction
1. Inscrire un nouveau chauffeur valide à la position (48.8566, 2.3522), puis l'authentifier.
2. Créer une course avec ce point de départ, l'attribuer et vérifier que le chauffeur inscrit est sélectionné et que la course est ACCEPTEE.
3. Annuler avec le jeton du chauffeur assigné. Vérifier HTTP 200, état ANNULEE et frais 0.
4. Répéter les étapes 2 et 3 pour trois courses distinctes, sans réinitialisation intermédiaire. Vérifier la disponibilité après les deux premières annulations.
5. Consulter le chauffeur après la troisième annulation.
6. Créer une quatrième course au même départ et demander son attribution.

## Oracle
F6-R5 : chaque annulation par le chauffeur en ACCEPTEE ou ARRIVEE ajoute un avertissement ; suspension à trois avertissements. EF-ATT-01 : seuls les chauffeurs disponibles, non suspendus et satisfaisant les autres conditions sont éligibles.
Attendu : le quatrième appel ne doit jamais attribuer le chauffeur contrôlé ; 409 et DEMANDEE si aucun autre chauffeur éligible, ou 200 avec un autre chauffeur éligible. Tolérance : zéro réattribution du chauffeur contrôlé.

## Résultats observés
- 10/12/2026, 13:01:12 (heure affichée par Vitest) : chauffeur b0cc62c8-5665-4048-96cd-d8091574a836 réattribué, assertion ligne 2880 en échec.
- 10/12/2026, 13:14:40 (heure affichée par Vitest) : chauffeur 0b48a0fa-b2f4-40fe-8bf9-b20feb91fecc. Après trois annulations, GET chauffeur : disponible=false, nbCourses=0, note=null. Attribution suivante : HTTP 200, course 76817a6b-b507-4fe4-bab9-5f3c8249be3c, état ACCEPTEE, même chauffeur. Assertion ligne 2894 en échec. Journal applicatif : 12:14:43.489Z pour l'acceptation.

## Test automatisé
- Fichier : `tests/api/courses.api.test.ts`.
- Nom proposé : `ANO-13 | API-CRS-79 | F6-R5 et EF-ATT-01 : exclusion après trois annulations`.
- Commande : `npx vitest run tests/api/courses.api.test.ts -t "API-CRS-79"`.
- Assertion révélatrice : `expect(r.donnees.chauffeurId).not.toBe(nouveau.id)`.
- Technique : séquences de transitions, frontière de trois avertissements, oracle fonctionnel.

## Limites et lien avec ANO-10
Le compteur d'avertissements et le champ suspendu ne sont pas observables dans la réponse publique. L'indisponibilité est directement observée ; la violation d'EF-ATT-01 est certaine dans le scénario testé. La cause interne et la valeur exacte du compteur restent à établir. ANO-10 présente également une attribution à un chauffeur indisponible ; ANO-13 est une manifestation distincte dans le scénario disciplinaire, pas la preuve d'une cause racine indépendante. Conserver le test actif et ses assertions normatives.
