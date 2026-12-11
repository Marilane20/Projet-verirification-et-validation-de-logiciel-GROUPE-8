
import { expect } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

/**
 * CDC v1.0, section 4.1.
 * Remet les donnees de demonstration.
 */
export async function reinitialiser(
  request: APIRequestContext
): Promise<void> {
  const reponse = await request.post('/api/test/reset');

  expect(
    reponse.ok(),
    'La reinitialisation doit reussir'
  ).toBeTruthy();
}

/**
 * Configure la passerelle simulee
 * pour un paiement nominal.
 */
export async function configurerPasserelle(
  request: APIRequestContext
): Promise<void> {
  const reponse = await request.post(
    '/api/test/passerelle',
    {
      data: {
        mode: 'ok',
        latenceMs: 0,
      },
    }
  );

  expect(
    reponse.ok(),
    'La configuration de la passerelle doit reussir'
  ).toBeTruthy();
}
