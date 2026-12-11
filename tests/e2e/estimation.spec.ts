
import { expect, test } from '@playwright/test';
import { EstimationPage } from './pages/EstimationPage';

test.describe('E2E-01 — Estimation publique', () => {

  test(
    'E2E-EST-01 — Un visiteur obtient une estimation conforme au CDC',
    async ({ page }) => {

      const estimation = new EstimationPage(page);

      await test.step('Ouvrir la page publique', async () => {
        await estimation.ouvrir();
      });

      await test.step('Renseigner les coordonnées', async () => {
        await estimation.saisirCoordonnees(
          '4.0511',
          '9.7679',
          '4.0521',
          '9.7679',
          '0'
        );
      });

      await test.step('Demander une estimation', async () => {
        await estimation.estimer();
      });

      await test.step('Vérifier le résultat selon le CDC', async () => {

        await expect(
          estimation.resultatEstimation
        ).toBeVisible();

        // EF-TAR-01 et EF-TAR-02
        await expect.soft(
          estimation.distance
        ).toHaveText('139');

        // EF-TAR-03 à EF-TAR-07
        await expect.soft(
          estimation.montant
        ).toHaveText('500');

        await expect(
          estimation.erreurEstimation
        ).not.toBeVisible();
      });
    }
  );

});
