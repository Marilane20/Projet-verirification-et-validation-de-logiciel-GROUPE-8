
import { describe, expect, test } from 'vitest';
import { PactV3 } from '@pact-foundation/pact';
import path from 'node:path';

type DemandeEstimation = {
  depart: { lat: number; lon: number };
  arrivee: { lat: number; lon: number };
  attenteSec: number;
  heure: string;
};

type Estimation = {
  distanceM: number;
  montant: number;
  detail: {
    tranches: number;
    minutesAttente: number;
    nuit: boolean;
  };
};

/**
 * Client de la future application mobile.
 */
async function demanderEstimation(
  baseUrl: string,
  demande: DemandeEstimation
): Promise<Estimation> {

  const reponse = await fetch(
    `${baseUrl}/api/estimations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(demande),
    }
  );

  if (reponse.status !== 200) {
    throw new Error(
      `Estimation refusée : HTTP ${reponse.status}`
    );
  }

  return await reponse.json() as Estimation;
}


describe('LOT 4 - Contrat Pact estimation', () => {

  test(
    'PACT-01 | EF-TAR-01 à 09 : estimation nominale',
    async () => {

      const pact = new PactV3({
        consumer: 'BendSkinGoMobile',
        provider: 'BendSkinGoAPI',
        dir: path.resolve(
          process.cwd(),
          'tests/contrat/pacts'
        ),
      });

      const demande: DemandeEstimation = {
        depart: {
          lat: 4.0511,
          lon: 9.7679,
        },
        arrivee: {
          lat: 4.0521,
          lon: 9.7679,
        },
        attenteSec: 0,
        heure: '2026-11-23T10:00:00+01:00',
      };

      const attendu: Estimation = {
        distanceM: 139,
        montant: 500,
        detail: {
          tranches: 0,
          minutesAttente: 0,
          nuit: false,
        },
      };

      pact
        .uponReceiving(
          'une demande valide d estimation du tarif'
        )
        .withRequest({
          method: 'POST',
          path: '/api/estimations',
          headers: {
            'Content-Type': 'application/json',
          },
          body: demande,
        })
        .willRespondWith({
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
          body: attendu,
        });

      await pact.executeTest(async mockServer => {

        const estimation =
          await demanderEstimation(
            mockServer.url,
            demande
          );

        expect(estimation.distanceM).toBe(139);
        expect(estimation.montant).toBe(500);

        expect(estimation.detail.tranches)
          .toBe(0);

        expect(estimation.detail.minutesAttente)
          .toBe(0);

        expect(estimation.detail.nuit)
          .toBe(false);

      });

    },
    60000
  );

});
