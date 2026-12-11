/**
 * Configuration Vitest du job ANOMALIES du pipeline — lot 10, etape 1.
 *
 * A QUOI SERT CE FICHIER
 * Il n'execute QUE les tests *.ano.test.ts, c'est-a-dire les tests qui
 * demontrent un defaut confirme de la version G08 et qui echouent donc
 * volontairement. C'est le fichier que lira le job « anomalies », celui
 * declare en continue-on-error: true.
 *
 * POURQUOI UN JOB SEPARE PLUTOT QUE SUPPRIMER CES TESTS
 * lot1.md ligne 221 : « Les tests revelant un defaut restent ACTIFS, EN
 * ECHEC, prefixes ANO- et executes dans un job CI distinct autorise a
 * echouer (lot 10) ». Actifs = executes et visibles, ni commentes ni
 * supprimes. Le critere de sortie CS-14 (lot1.md ligne 218) le complete :
 * « Tous les defauts confirmes documentes et relies aux tests ».
 * Un test ANO- ne signale pas une regression : il documente un defaut connu
 * que le TP interdit de corriger. Le role d'une porte bloquante est
 * d'arreter ce qui est NOUVEAU ; si elle restait rouge en permanence a cause
 * de defauts connus, le rouge ne serait plus un signal.
 *
 * passWithNoTests: true — POURQUOI C'EST INDISPENSABLE
 * Il n'existe encore aucun fichier *.ano.test.ts. Sans cette option, Vitest
 * sort en code 1 avec « No test files found » et le job serait rouge pour une
 * raison qui n'a rien a voir avec une anomalie : un faux signal.
 *
 * PAS DE SEUIL DE COUVERTURE ICI
 * Mesurer la couverture sur des tests qui echouent exprès n'a pas de sens, et
 * le seuil du critere CS-04 (lot1.md ligne 208) doit etre applique une seule
 * fois, dans le job bloquant (vitest.ci.config.ts).
 *
 * POURQUOI CE FICHIER EST AUTONOME ALORS QUE vitest.ci.config.ts UTILISE
 * mergeConfig : mergeConfig CONCATENE les tableaux. Un « include » fusionne
 * donnerait tests/unit/** + tests/api/** + **\/*.ano.test.ts, donc TOUS les
 * tests. Ici l'include doit etre REMPLACE, pas complete.
 * Regle a retenir : mergeConfig quand on ajoute, fichier autonome quand on
 * remplace.
 *
 * On reutilise quand meme test.env de la configuration de base au lieu de le
 * recopier : le depot ne doit contenir qu'UNE seule copie de la valeur de
 * JWT_SECRET utilisee par les tests (regle non negociable n0 7).
 * Le fuseau reste donc celui de vitest.config.ts, UTC, et n'est PAS pilotable
 * par FUSEAU_CI : la matrice de fuseaux sert a comparer deux executions
 * conformes, pas a rejouer des defauts connus.
 *
 * DETTE ASSUMEE, A LEVER A L'ETAPE 2 : des que le premier vrai test ANO-
 * existera, il faudra RETIRER passWithNoTests. A partir de ce moment-la,
 * « aucun fichier ANO- trouve » devient une anomalie en soi (un fichier mal
 * renomme disparaitrait du pipeline sans aucun message).
 *
 * Notion du cours : seance 9, pipeline d'integration continue — separation
 * des jobs selon ce qu'ils doivent bloquer.
 *
 * COMMANDE :
 *   npx vitest run --config vitest.ano.config.ts
 */
import { defineConfig } from 'vitest/config';
import configurationDeBase from './vitest.config';

export default defineConfig({
  resolve: configurationDeBase.resolve,
  esbuild: configurationDeBase.esbuild,
  test: {
    include: ['tests/**/*.ano.test.ts'],
    passWithNoTests: true,
  oxc: configurationDeBase.oxc,
  test: {
    include: ['tests/**/*.ano.test.ts'],
    environment: 'node',
    env: configurationDeBase.test?.env,
  },
});
