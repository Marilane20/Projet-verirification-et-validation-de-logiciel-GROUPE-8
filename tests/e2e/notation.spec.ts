
import { expect, test } from '@playwright/test';

import { CoursePage } from './pages/CoursePage';

import {
  ProfilChauffeurPage
} from './pages/ProfilChauffeurPage';

import {
  reinitialiser,
  configurerPasserelle
} from './fixtures/environnement';

import {
  preparerCoursePayee
} from './fixtures/course-payee';

test.describe('E2E-04 — Notation et avis', () => {

  test.beforeEach(async ({ request }) => {
    await reinitialiser(request);
    await configurerPasserelle(request);
  });

  test(
    'E2E-NOT-01 — Noter une course et consulter son avis',
    async ({ page, browser, baseURL }) => {

      test.setTimeout(120_000);

      const course = new CoursePage(page);

      const profil =
        new ProfilChauffeurPage(page);

      const commentaire =
        'Très bonne course, merci au chauffeur !';

      let idCourse = '';

      // EF-NOT-02 : note moyenne initiale.
      await test.step(
        'Consulter la note initiale du chauffeur',
        async () => {

          await profil.ouvrir('chf-1');

          await expect(
            profil.nom
          ).toHaveText('Paul Ngô');

          await expect(
            profil.noteMoyenne
          ).toHaveText('4.6');
        }
      );

      await test.step(
        'Préparer une nouvelle course payée',
        async () => {

          idCourse = await preparerCoursePayee(
            page,
            browser,
            baseURL
          );
        }
      );

      // EF-NOT-01 : course PAYEE et note valide.
      await test.step(
        'Attribuer une note de 4 et un commentaire',
        async () => {

          await course.ouvrir(idCourse);

          await expect(
            course.etat
          ).toHaveText('PAYEE');

          await expect(
            course.boutonNoter
          ).toBeVisible();

          await course.noter(
            4,
            commentaire
          );

          await expect(
            course.messageAction
          ).toHaveText('« noter » effectué');

          await expect(
            course.etat
          ).toHaveText('PAYEE');

          await expect(
            course.boutonNoter
          ).not.toBeVisible();
        }
      );

      // Consultation publique sans authentification.
      await test.step(
        'Consulter les avis du chauffeur',
        async () => {

          const contexteVisiteur =
            await browser.newContext({ baseURL });

          try {

            const pageVisiteur =
              await contexteVisiteur.newPage();

            const profilPublic =
              new ProfilChauffeurPage(pageVisiteur);

            await profilPublic.ouvrir('chf-1');

            await expect(
              profilPublic.nom
            ).toHaveText('Paul Ngô');

            // EF-NOT-02 : nouvelle moyenne.
            await expect.soft(
              profilPublic.noteMoyenne
            ).toHaveText('4.5');

            // EF-NOT-03 : commentaire visible.
            const avis =
              profilPublic.avisAvecCommentaire(
                commentaire
              );

            await expect(avis).toHaveCount(1);

            await expect(avis).toBeVisible();

            await expect(avis).toContainText(
              '★★★★'
            );

            await expect(avis).toContainText(
              commentaire
            );

          } finally {
            await contexteVisiteur.close();
          }
        }
      );

    }
  );

});
