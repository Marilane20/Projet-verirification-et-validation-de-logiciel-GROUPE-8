
import { expect, test } from '@playwright/test';

import {
  InscriptionChauffeurPage
} from './pages/InscriptionChauffeurPage';

import {
  ConnexionPage
} from './pages/ConnexionPage';

import {
  reinitialiser
} from './fixtures/environnement';

test.describe('E2E-03 — Inscription chauffeur', () => {

  test.beforeEach(async ({ request }) => {
    await reinitialiser(request);
  });

  test(
    'E2E-CHF-01 — Inscription avec erreurs puis correction',
    async ({ page }) => {

      test.setTimeout(90_000);

      const inscription =
        new InscriptionChauffeurPage(page);

      const connexion =
        new ConnexionPage(page);

      const donneesValides = {
        nom: 'Daniel Kamga',
        telephone: '+237699123456',
        motDePasse: 'TestMoto2026',
        permis: 'AB1234567',
        plaque: 'LT 123 AB',
        dateNaissance: '1995-06-15',
        anneeMoto: '2023',
      };

      await test.step(
        'Ouvrir la page d’inscription chauffeur',
        async () => {
          await inscription.ouvrir();
        }
      );

      // EF-CHF-01, EF-CHF-02, EF-CHF-03.
      await test.step(
        'Remplir le formulaire avec trois saisies invalides',
        async () => {

          await inscription.remplir({
            ...donneesValides,
            nom: '1Paul',
            telephone: '123456',
            motDePasse: 'abc',
          });
        }
      );

      // EF-CHF-09 : rejet des donnees invalides.
      await test.step(
        'Soumettre et vérifier le rejet',
        async () => {

          await inscription.inscrire();

          await expect(
            inscription.inscriptionErreur
          ).toBeVisible();

          await expect(
            inscription.inscriptionOK
          ).not.toBeVisible();

          await expect.soft(
            inscription.erreurNom
          ).toBeVisible();

          await expect.soft(
            inscription.erreurTelephone
          ).toBeVisible();

          await expect.soft(
            inscription.erreurMotDePasse
          ).toBeVisible();
        }
      );

      await test.step(
        'Corriger les trois champs invalides',
        async () => {

          await inscription.corrigerIdentifiants(
            donneesValides.nom,
            donneesValides.telephone,
            donneesValides.motDePasse
          );
        }
      );

      // EF-CHF-11 : inscription reussie.
      await test.step(
        'Soumettre le formulaire corrigé',
        async () => {

          await inscription.inscrire();

          await expect(
            inscription.inscriptionOK
          ).toBeVisible();

          await expect(
            inscription.inscriptionErreur
          ).not.toBeVisible();

          await expect(
            inscription.erreurNom
          ).not.toBeVisible();

          await expect(
            inscription.erreurTelephone
          ).not.toBeVisible();

          await expect(
            inscription.erreurMotDePasse
          ).not.toBeVisible();
        }
      );

      // EF-AUT-02 : authentification du nouveau chauffeur.
      await test.step(
        'Se connecter avec le nouveau compte chauffeur',
        async () => {

          await connexion.ouvrir();

          await connexion.connecter(
            donneesValides.telephone,
            donneesValides.motDePasse
          );

          await expect(
            connexion.messageConnexion
          ).toHaveText('Connecté (chauffeur)');
        }
      );
    }
  );

});
