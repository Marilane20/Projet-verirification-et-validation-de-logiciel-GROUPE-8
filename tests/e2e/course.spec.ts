
import { expect, test } from '@playwright/test';

import { ConnexionPage } from './pages/ConnexionPage';
import { CommandePage } from './pages/CommandePage';
import { CoursePage } from './pages/CoursePage';

import {
  reinitialiser,
  configurerPasserelle,
} from './fixtures/environnement';

test.describe('E2E-02 — Commande et suivi', () => {

  test.beforeEach(async ({ request }) => {
    await reinitialiser(request);
    await configurerPasserelle(request);
  });

  test(
    'E2E-CRS-01 — Commander, suivre et payer une course',
    async ({ page, browser, baseURL }) => {

      // Parcours complet avec deux utilisateurs.
      test.setTimeout(120_000);

      const connexionPassager =
        new ConnexionPage(page);

      const commande =
        new CommandePage(page);

      const coursePassager =
        new CoursePage(page);

      // Session indépendante pour le chauffeur.
      const contexteChauffeur =
        await browser.newContext({ baseURL });

      try {
        const pageChauffeur =
          await contexteChauffeur.newPage();

        const connexionChauffeur =
          new ConnexionPage(pageChauffeur);

        const courseChauffeur =
          new CoursePage(pageChauffeur);

        let idCourse = '';

        // EF-AUT-02
        await test.step(
          'Connecter le passager Jean-Paul',
          async () => {
            await connexionPassager.ouvrir();

            await connexionPassager.connecter(
              '+237677000002',
              'motdepasse-demo'
            );

            await expect(
              connexionPassager.messageConnexion
            ).toHaveText('Connecté (passager)');
          }
        );

        // F5 : création -> DEMANDEE.
        await test.step(
          'Commander une nouvelle course',
          async () => {
            await commande.ouvrir();

            await commande.saisirCoordonnees(
              '4.0511',
              '9.7679',
              '4.0521',
              '9.7679'
            );

            await commande.commander();

            await expect(page).toHaveURL(
              /\/courses\/(?!nouvelle$)[^/]+$/
            );

            idCourse =
              new URL(page.url())
                .pathname.split('/').pop()!;

            await expect(
              coursePassager.etat
            ).toHaveText('DEMANDEE');
          }
        );

        // EF-ATT-01, EF-ATT-02 et EF-ATT-04.
        await test.step(
          'Attribuer un chauffeur à la course',
          async () => {
            await coursePassager.attribuer();

            await expect(
              coursePassager.etat
            ).toHaveText('ACCEPTEE');

            await expect(
              coursePassager.chauffeur
            ).toHaveText('Paul Ngô');
          }
        );

        // EF-AUT-02 et EF-CYC-02.
        await test.step(
          'Connecter le chauffeur Paul Ngô',
          async () => {
            await connexionChauffeur.ouvrir();

            await connexionChauffeur.connecter(
              '+237699000001',
              'motdepasse-demo'
            );

            await expect(
              connexionChauffeur.messageConnexion
            ).toHaveText('Connecté (chauffeur)');

            await courseChauffeur.ouvrir(idCourse);

            await expect(
              courseChauffeur.etat
            ).toHaveText('ACCEPTEE');
          }
        );

        // F5 : ACCEPTEE -> ARRIVEE.
        await test.step(
          'Le chauffeur signale son arrivée',
          async () => {
            await courseChauffeur.arriver();

            await expect(
              courseChauffeur.etat
            ).toHaveText('ARRIVEE');

            await coursePassager.actualiser();

            await expect(
              coursePassager.etat
            ).toHaveText('ARRIVEE');
          }
        );

        // F5 : ARRIVEE -> EN_COURS.
        await test.step(
          'Le chauffeur démarre la course',
          async () => {
            await courseChauffeur.demarrer();

            await expect(
              courseChauffeur.etat
            ).toHaveText('EN_COURS');

            await coursePassager.actualiser();

            await expect(
              coursePassager.etat
            ).toHaveText('EN_COURS');
          }
        );

        // EF-PAI-01, EF-PAI-02 et EF-TAR-07.
        await test.step(
          'Le chauffeur termine la course',
          async () => {
            await courseChauffeur.terminer();

            await expect(
              courseChauffeur.etat
            ).toHaveText('TERMINEE');

            await expect(
              courseChauffeur.montant
            ).toHaveText('500');

            await coursePassager.actualiser();

            await expect(
              coursePassager.etat
            ).toHaveText('TERMINEE');

            await expect(
              coursePassager.montant
            ).toHaveText('500');
          }
        );

        // EF-PAI-03 et EF-PAI-05.
        await test.step(
          'Le passager paie avec MTN MoMo',
          async () => {
            await coursePassager.payerMTN();

            await expect(
              coursePassager.etat
            ).toHaveText('PAYEE');

            await expect(
              coursePassager.montant
            ).toHaveText('500');
          }
        );

        // EF-CYC-02.
        await test.step(
          'Le chauffeur consulte la course payée',
          async () => {
            await courseChauffeur.actualiser();

            await expect(
              courseChauffeur.etat
            ).toHaveText('PAYEE');

            await expect(
              courseChauffeur.montant
            ).toHaveText('500');
          }
        );

      } finally {
        await contexteChauffeur.close();
      }
    }
  );

});
