/**
 * Configuration Vitest du job BLOQUANT du pipeline — lot 10, etape 1.
 *
 * POURQUOI UN DEUXIEME FICHIER ?
 *  - vitest.config.ts doit continuer a inclure TOUS les tests, ANO- compris :
 *    c'est cette configuration que la notation automatique utilise.
 *  - Un test ANO- echoue PAR CONSTRUCTION sur la version G08. lot1.md,
 *    ligne 221 : " Les tests revelant un defaut restent actifs, EN ECHEC,
 *    prefixes ANO- et executes dans un job CI distinct autorise a echouer
 *    (lot 10) ". S'ils tournaient dans le job bloquant, le pipeline serait
 *    rouge en permanence et les seuils ne voudraient plus rien dire.
 *
 * CE FICHIER NE FAIT QUE TROIS CHOSES, a partir de la configuration de base :
 *
 *  1. il RETIRE les fichiers d'anomalies (*.ano.test.ts / ANO-*.test.ts) ;
 *
 *  2. il AJOUTE le seuil de couverture de branches, qui fait ECHOUER la
 *     commande si la couverture descend sous ce chiffre (porte de qualite).
 *     SEUIL : 80 % de branches. Ce chiffre n'est pas choisi ici, il vient du
 *     critere de sortie CS-04 du lot 1 (lot1.md ligne 208) :
 *     " CS-04 | Couverture des branches | >= 80 % (proposition) ".
 *     ATTENTION : ce seuil n'est evalue que si la couverture est collectee,
 *     c'est-a-dire avec le drapeau --coverage (coverage.enabled vaut false par
 *     defaut). Le drapeau est donc OBLIGATOIRE dans le workflow ; verifie :
 *     sans lui, la commande sort en 0 sans rien controler.
 *
 *  3. il REND LE FUSEAU HORAIRE PILOTABLE DEPUIS L'EXTERIEUR, via la
 *     variable FUSEAU_CI.
 *
 *     L'etape 1 demande les tests " sous TZ=UTC et TZ=Africa/Douala ".
 *     Deux obstacles mesures, pas supposes :
 *
 *     a) test.env de Vitest ECRASE process.env. Avec le TZ: 'UTC' en dur de
 *        vitest.config.ts, lancer le shell en TZ=Africa/Douala ne changeait
 *        RIEN : fuseau resolu = UTC dans les deux cas, 12h UTC vue comme 12h
 *        au lieu de 13h. La matrice du pipeline aurait execute deux fois le
 *        meme test dans le meme fuseau.
 *
 *     b) POURQUOI FUSEAU_CI ET PAS TZ : sur Windows, la couche MSYS de Git
 *        Bash consomme la variable TZ pour regler le fuseau du processus et
 *        la RETIRE de l'environnement visible par le code. Mesure :
 *          TZ=Africa/Douala node -p "process.env.TZ"        -> undefined
 *          TZ=Africa/Douala node -p "...getHours()"         -> 13h
 *          FUSEAU_CI=Africa/Douala node -p "...FUSEAU_CI"   -> Africa/Douala
 *        Une configuration qui lirait process.env.TZ serait donc muette sur
 *        le poste de developpement. Avec une variable a nous, le comportement
 *        est IDENTIQUE sur Windows et sur le runner Ubuntu, donc verifiable
 *        localement avant de pousser.
 *
 *     Defaut sans la variable : UTC, pour que les executions locales restent
 *     reproductibles (regle 6 : " fuseau fixe ").
 *
 * Notion du cours : seance 9, pipeline d'integration continue - porte de
 * qualite : un seuil non tenu fait echouer la construction.
 * Criteres de sortie servis : CS-04 (couverture des branches) et le critere
 * des tests ANO- (lot1.md ligne 221).
 *
 * COMMANDES :
 *   npx vitest run --config vitest.ci.config.ts --coverage
 *   FUSEAU_CI=Africa/Douala npx vitest run --config vitest.ci.config.ts --coverage
 *
 * POUR VERIFIER QUE LE SEUIL MORD VRAIMENT (sans toucher a src/) :
 *   passer branches: 80 a branches: 100, relancer : la commande doit echouer
 *   sur " ERROR: Coverage for branches ... does not meet global threshold ".
 *   Puis remettre 80.
 */
import path from 'node:path';
import { defaultExclude, defineConfig } from 'vitest/config';

/*
 * Configuration autonome (et non mergeConfig) : avec mergeConfig, Vitest
 * CONCATENE les tableaux include/exclude. La configuration de base inclut
 * tous les fichiers de tests, donc les tests d'integration (qui exigent un
 * serveur sur localhost:3000) etaient malgre tout executes dans le job
 * bloquant.
 */
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  oxc: { jsx: 'react-jsx' },
  test: {
    // Lot 10 blocking suite: unit + API tests only (anomalies excluded).
    include: ['tests/unit/**/*.test.ts', 'tests/api/**/*.test.ts'],
    exclude: [
      ...defaultExclude,
      '**/ANO-*.test.ts',
      '**/ANO-*.test.tsx',
      '**/*.ano.test.ts',
      '**/*.ano.test.tsx',
    ],
    // Keep confirmed anomalies out of the blocking suite by ANO- prefix only.
    testNamePattern: /^(?!.*ANO-).*$/,
    environment: 'node',
    env: {
      TEST_MODE: '1',
      TZ: process.env.FUSEAU_CI ?? 'UTC',
      PASSERELLE_TIMEOUT_MS: '200',
      JWT_SECRET: 'secret-de-test-tres-long-0123456789abcdef',
    },
    coverage: {
      provider: 'v8',
      include: ['src/domain/**', 'src/services/**'],
      reporter: ['text', 'html'],
      thresholds: {
        branches: 80,
      },
    },
  },
});
