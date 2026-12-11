
import { expect, test } from '@playwright/test';

import { AdminPage } from './pages/AdminPage';
import { ConnexionPage } from './pages/ConnexionPage';

import {
  reinitialiser
} from './fixtures/environnement';

test.describe('E2E-05 — Back-office', () => {

  test.beforeEach(async ({ request }) => {
    await reinitialiser(request);
  });

  test(
    'E2E-ADM-01 — Consulter, filtrer et rechercher les courses',
    async ({ page }) => {

      test.setTimeout(120_000);

      const connexion =
        new ConnexionPage(page);

      const admin =
        new AdminPage(page);

      // EF-AUT-02 : authentification.
      await test.step(
        'Se connecter en tant qu’administrateur',
        async () => {

          await connexion.ouvrir();

          await connexion.connecter(
            '+237600000000',
            'admin-bendskin-2026'
          );

          await expect(
            connexion.messageConnexion
          ).toHaveText('Connecté (admin)');
        }
      );

      await test.step(
        'Accéder au back-office',
        async () => {

          await admin.ouvrir();

          await expect(
            admin.tableCourses
          ).toBeVisible();

          await expect(
            admin.stats
          ).toBeVisible();

          await expect(
            admin.erreurAdmin
          ).not.toBeVisible();

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          const ligne =
            admin.lignesCourses.first();

          await expect(
            ligne.getByRole('cell')
          ).toHaveText([
            'crs-demo',
            'PAYEE',
            'Aïcha Mbarga',
            'Paul Ngô',
            '600',
          ]);
        }
      );

      // EF-ADM-02 : statistiques sur les courses PAYEE.
      await test.step(
        'Vérifier les statistiques financières',
        async () => {

          await expect.soft(
            admin.statNb
          ).toHaveText('1');

          await expect.soft(
            admin.statCA
          ).toHaveText('600');

          await expect.soft(
            admin.statCommissions
          ).toHaveText('90');
        }
      );

      // EF-ADM-01 : filtrage par état.
      await test.step(
        'Filtrer les courses DEMANDEE',
        async () => {

          await admin.filtrerParStatut(
            'DEMANDEE'
          );

          await expect(
            admin.lignesCourses
          ).toHaveCount(0);
        }
      );

      await test.step(
        'Filtrer les courses PAYEE',
        async () => {

          await admin.filtrerParStatut(
            'PAYEE'
          );

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          await expect(
            admin.lignesCourses.first()
              .getByRole('cell').nth(1)
          ).toHaveText('PAYEE');
        }
      );

      // EF-ADM-01 : recherche par nom.
      await test.step(
        'Rechercher le passager mbarga',
        async () => {

          // Contrôle négatif avant la recherche.
          await admin.rechercher(
            'inexistantxyz'
          );

          await expect(
            admin.lignesCourses
          ).toHaveCount(0);

          await admin.rechercher('mbarga');

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          await expect(
            admin.lignesCourses.first()
              .getByRole('cell').nth(2)
          ).toHaveText('Aïcha Mbarga');
        }
      );

      // EF-ADM-01 : insensibilité à la casse.
      await test.step(
        'Rechercher le même nom en majuscules',
        async () => {

          await admin.rechercher(
            'inexistantxyz'
          );

          await expect(
            admin.lignesCourses
          ).toHaveCount(0);

          await admin.rechercher('MBARGA');

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          await expect(
            admin.lignesCourses.first()
              .getByRole('cell').nth(2)
          ).toHaveText('Aïcha Mbarga');
        }
      );

      await test.step(
        'Rechercher un nom inexistant',
        async () => {

          await admin.rechercher(
            'inexistantxyz'
          );

          await expect(
            admin.lignesCourses
          ).toHaveCount(0);
        }
      );

      await test.step(
        'Effacer les filtres et retrouver les courses',
        async () => {

          await admin.rechercher('');

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          await admin.filtrerParStatut('');

          await expect(
            admin.lignesCourses
          ).toHaveCount(1);

          await expect(
            admin.erreurAdmin
          ).not.toBeVisible();
        }
      );
    }
  );

});
