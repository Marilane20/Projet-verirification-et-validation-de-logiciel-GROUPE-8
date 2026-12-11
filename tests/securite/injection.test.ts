import { beforeEach, describe, expect, test } from 'vitest';
import { api, jetonAdmin, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

describe('Prévention des injections', () => {
  test('EF-ADM-01 · risque non répertorié : refuse une recherche de plus de 50 caractères', async () => {
    const recherche = 'a'.repeat(51);
    const reponse = await api(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(recherche)}`,
      { jeton: await jetonAdmin() },
    );

    expect(reponse.statut).toBe(400);
  });

  test('EF-ADM-01 · risque non répertorié : traite q comme du texte littéral', async () => {
    const recherche = '{"$ne":null}';
    const reponse = await api(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(recherche)}`,
      { jeton: await jetonAdmin() },
    );

    expect(reponse.statut).toBe(200);
    expect(reponse.donnees).toEqual([]);
  });

  test('Injection JSON · risque non répertorié : rejette les opérateurs NoSQL sur les identifiants', async () => {
    const reponse = await api('POST', '/api/auth/connexion', {
      corps: {
        telephone: { $ne: null },
        motDePasse: { $ne: null },
      },
    });

    expect(reponse.statut).toBe(400);
  });
});
