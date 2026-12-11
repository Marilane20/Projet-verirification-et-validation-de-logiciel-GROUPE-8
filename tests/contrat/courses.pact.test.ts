
import { describe, expect, test } from 'vitest';
import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import path from 'node:path';

const { regex } = MatchersV3;

type CourseMobile = {
  id: string;
  etat: string;
};

/**
 * Client de la future application mobile.
 *
 * Consultation d'une course avec authentification.
 */
async function consulterCourse(
  baseUrl: string,
  id: string,
  jeton: string
): Promise<CourseMobile> {

  const reponse = await fetch(
    `${baseUrl}/api/courses/${id}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${jeton}`,
      },
    }
  );

  if (reponse.status !== 200) {
    throw new Error(
      `Consultation refusée : HTTP ${reponse.status}`
    );
  }

  return await reponse.json() as CourseMobile;
}


describe('LOT 4 - Contrat Pact consultation', () => {

  test(
    'PACT-02 | EF-CYC-02 : consultation par le propriétaire',
    async () => {

      const pact = new PactV3({
        consumer: 'BendSkinGoMobile',
        provider: 'BendSkinGoAPI',
        dir: path.resolve(
          process.cwd(),
          'tests/contrat/pacts'
        ),
      });

      const idCourse = 'crs-demo-1';

      // Jeton fictif réservé au serveur simulé.
      const jeton = 'jeton-pact-passager';

      pact
        .given(
          'Aicha Mbarga possede la course payee crs-demo-1'
        )
        .uponReceiving(
          'une consultation de course par son proprietaire'
        )
        .withRequest({
          method: 'GET',
          path: `/api/courses/${idCourse}`,
          headers: {
            Authorization: regex(
              '^Bearer .+$',
              `Bearer ${jeton}`
            ),
          },
        })
        .willRespondWith({
          status: 200,
          body: {
            id: 'crs-demo-1',
            etat: 'PAYEE',
          },
        });

      await pact.executeTest(async mockServer => {

        const course = await consulterCourse(
          mockServer.url,
          idCourse,
          jeton
        );

        expect(course.id).toBe('crs-demo-1');

        expect(course.etat).toBe('PAYEE');

      });

    },
    60000
  );

});
