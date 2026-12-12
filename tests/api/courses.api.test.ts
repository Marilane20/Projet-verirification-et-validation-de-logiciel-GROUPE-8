
import { beforeEach, describe, expect, test } from 'vitest';

import {
  api,
  reinitialiser,
  jetonPassager,
  jetonChauffeur,
  jetonAdmin,
} from '../helpers/api';

beforeEach(reinitialiser);

const trajetValide = {
  depart: {
    lat: 4.0511,
    lon: 9.7679,
  },
  arrivee: {
    lat: 4.0611,
    lon: 9.7779,
  },
};

/**
 * LOT 4 - Tests API des courses.
 *
 * Groupe A : création d'une course.
 * Route : POST /api/courses.
 * Références : F5, EF-AUT-03, CDC section 4.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Création d’une course', () => {

  test('API-CRS-01 | F5 : création par un passager', async () => {

    const jeton = await jetonPassager();

    const r = await api('POST', '/api/courses', {
      jeton,
      corps: trajetValide,
    });

    expect(
      r.statut,
      `Réponse API : ${JSON.stringify(r.donnees)}`
    ).toBe(201);

    expect(r.donnees).toHaveProperty('id');
    expect(r.donnees).toHaveProperty('etat', 'DEMANDEE');

  });

  test('API-CRS-02 | EF-AUT-03 : création sans jeton', async () => {

    const r = await api('POST', '/api/courses', {
      corps: trajetValide,
    });

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-03 | EF-AUT-03 : création avec jeton invalide', async () => {

    const r = await api('POST', '/api/courses', {
      jeton: 'jeton-invalide',
      corps: trajetValide,
    });

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-04 | F5 : création interdite au chauffeur', async () => {
  const jeton = await jetonChauffeur('chf-1');

    const r = await api('POST', '/api/courses', {
      jeton,
      corps: trajetValide,
    });

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-05 | F5 : création interdite à l’administrateur', async () => {

    const jeton = await jetonAdmin();

    const r = await api('POST', '/api/courses', {
      jeton,
      corps: trajetValide,
    });

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });

});


type ReponseCourse = {
  id: string;
  etat: string;
  chauffeurId: string | null;
  accepteeLe: string | null;
};

async function creerCourse(
  jeton: string,
  trajet = trajetValide
): Promise<string> {

  const r = await api<ReponseCourse>(
    'POST',
    '/api/courses',
    {
      jeton,
      corps: trajet,
    }
  );

  expect(
    r.statut,
    JSON.stringify(r.donnees)
  ).toBe(201);

  const id = r.donnees.id;

  if (typeof id !== 'string' || id.length === 0) {
    throw new Error('Identifiant de course absent');
  }

  return id;
}

/**
 * LOT 4 - Groupe B : attribution du chauffeur.
 *
 * Références : EF-ATT-01 à EF-ATT-04,
 * EF-AUT-03 et F5.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Table de décision.
 * - Transitions d'états.
 * - Contrôle des droits d'accès.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Attribution du chauffeur', () => {

  test('API-CRS-06 | EF-ATT-01, 02 et 04 : attribution nominale', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(200);

    const course = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(course.statut).toBe(200);
    expect(course.donnees.etat).toBe('ACCEPTEE');
    expect(course.donnees.chauffeurId).toBe('chf-1');

    expect(course.donnees.accepteeLe)
      .toEqual(expect.any(String));

    const chauffeur = await api(
      'GET',
      '/api/chauffeurs/chf-1'
    );

    expect(chauffeur.statut).toBe(200);

    expect(chauffeur.donnees)
      .toHaveProperty('disponible', false);

  });

  test('API-CRS-07 | EF-AUT-03 : attribution sans jeton', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'POST',
      `/api/courses/${id}/attribuer`
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-08 | F4 : attribution interdite au chauffeur', async () => {

    const passager = await jetonPassager();
    const id = await creerCourse(passager);

    const jeton = await jetonChauffeur('chf-1');

    const r = await api(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton }
    );

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-09 | F5 : refuse une deuxième attribution', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const premiere = await api(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton }
    );

    expect(premiere.statut).toBe(200);

    const seconde = await api(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton }
    );

    expect(
      seconde.statut,
      JSON.stringify(seconde.donnees)
    ).toBe(409);

    expect(seconde.donnees)
      .toHaveProperty('erreur');

  });


  test(
    'ANO-15 | API-CRS-10 | EF-ATT-01 : respect du rayon maximal d’attribution',
    async () => {

      const positions = [
        { lat: 48.8566, lon: 2.3522 },   // Paris
        { lat: 3.8480, lon: 11.5021 },   // Yaoundé
        { lat: 51.5074, lon: -0.1278 },  // Londres
        { lat: 40.7128, lon: -74.0060 }, // New York
        { lat: 35.6762, lon: 139.6503 }, // Tokyo
      ];

      const attributions = new Map<string, number>();

      for (let i = 0; i < positions.length; i++) {

        await reinitialiser();

        const jeton = await jetonPassager();

        const depart = positions[i];

        const id = await creerCourse(jeton, {
          depart,
          arrivee: {
            lat: depart.lat + 0.001,
            lon: depart.lon,
          },
        });

        const r = await api<ReponseCourse>(
          'POST',
          `/api/courses/${id}/attribuer`,
          { jeton }
        );

        console.log(
          'Point de départ :',
          depart,
          'Statut :',
          r.statut,
          'Réponse :',
          JSON.stringify(r.donnees)
        );

        expect([200, 409]).toContain(r.statut);

        if (r.statut === 409) {

          expect(r.donnees)
            .toHaveProperty('erreur');

          const course = await api<ReponseCourse>(
            'GET',
            `/api/courses/${id}`,
            { jeton }
          );

          expect(course.statut).toBe(200);
          expect(course.donnees.etat).toBe('DEMANDEE');

          continue;
        }

        const chauffeurId = r.donnees.chauffeurId;

        if (typeof chauffeurId !== 'string') {
          throw new Error('Identifiant chauffeur absent');
        }

        expect(
          attributions.has(chauffeurId),
          `Chauffeur ${chauffeurId} attribué à deux points géographiquement incompatibles`
        ).toBe(false);

        attributions.set(chauffeurId, i);

      }

    },
    15000
  );

});

/**
 * Diagnostic complémentaire F4.
 * Références : EF-ATT-01, EF-ATT-02.
 * Oracle : CDC v1.0.
 * Tolérance : 0.
 */

test('API-CRS-11 | EF-ATT-02 : privilégie le chauffeur situé au départ', async () => {

  const position = {
    lat: 48.8566,
    lon: 2.3522,
  };

  const creation = await api<{ id: string }>(
    'POST',
    '/api/chauffeurs',
    {
      maintenant: '2026-11-23T10:00:00+01:00',
      corps: {
        nom: 'Paul Test',
        telephone: '+237688123456',
        motDePasse: 'motdepasse1',
        permis: 'LT1234567',
        plaque: 'LT 123 AB',
        dateNaissance: '1990-05-15',
        anneeMoto: 2022,
        position,
      },
    }
  );

  expect(creation.statut).toBe(201);

  const chauffeurId = creation.donnees.id;

  expect(chauffeurId).toEqual(expect.any(String));

  const jeton = await jetonPassager();

  const id = await creerCourse(jeton, {
    depart: position,
    arrivee: {
      lat: 48.8666,
      lon: 2.3622,
    },
  });

  const r = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/attribuer`,
    { jeton }
  );

  expect(
    r.statut,
    JSON.stringify(r.donnees)
  ).toBe(200);

  expect(r.donnees.etat).toBe('ACCEPTEE');

  expect(
    r.donnees.chauffeurId,
    JSON.stringify(r.donnees)
  ).toBe(chauffeurId);

});

test('ANO-10 | API-CRS-12 | EF-ATT-01 et 03 : refuse une attribution sans chauffeur disponible', async () => {

  const jeton = await jetonPassager();

  const chauffeursAttribues = new Set<string>();

  // Le CDC prévoit quatre chauffeurs de démonstration,
  // dont Martin Fotso est non éligible.
  for (let i = 0; i < 4; i++) {

    const id = await creerCourse(jeton);

    const r = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton }
    );

    console.log(
      'Attribution %d :',
      i + 1,
      r.statut,
      JSON.stringify(r.donnees)
    );

    if (r.statut === 409) {

      const course = await api<ReponseCourse>(
        'GET',
        `/api/courses/${id}`,
        { jeton }
      );

      expect(course.statut).toBe(200);
      expect(course.donnees.etat).toBe('DEMANDEE');

      return;
    }

    expect(r.statut).toBe(200);

    const chauffeurId = r.donnees.chauffeurId;

    if (typeof chauffeurId !== 'string') {
      throw new Error('Identifiant chauffeur absent');
    }

    expect(chauffeurId).not.toBe('chf-2');

    expect(
      chauffeursAttribues.has(chauffeurId),
      `Chauffeur attribué deux fois : ${chauffeurId}`
    ).toBe(false);

    chauffeursAttribues.add(chauffeurId);

    const chauffeur = await api(
      'GET',
      `/api/chauffeurs/${chauffeurId}`
    );

    expect(chauffeur.statut).toBe(200);
    expect(chauffeur.donnees)
      .toHaveProperty('disponible', false);

  }

  throw new Error(
    'Aucun refus après quatre demandes : violation EF-ATT-01 ou EF-ATT-03'
  );

});


/**
 * LOT 4 - Groupe C : consultation d'une course.
 *
 * Route : GET /api/courses/:id.
 * Références : EF-CYC-02 et EF-AUT-03.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Contrôle des droits d'accès.
 * - Vérification du contenu des réponses.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */

describe('LOT 4 - Consultation et droits d’accès des courses', () => {

  test('API-CRS-13 | EF-CYC-02 : consultation par le propriétaire', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(r.statut).toBe(200);
    expect(r.donnees.id).toBe(id);
    expect(r.donnees.etat).toBe('DEMANDEE');

  });

  test('API-CRS-14 | EF-CYC-02 : consultation par le chauffeur assigné', async () => {

    const passager = await jetonPassager();
    const id = await creerCourse(passager);

    const attribution = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton: passager }
    );

    expect(attribution.statut).toBe(200);

    const chauffeurId = attribution.donnees.chauffeurId;

    if (typeof chauffeurId !== 'string') {
      throw new Error('Chauffeur assigné absent');
    }

    const jeton = await jetonChauffeur(chauffeurId);

    const r = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(r.statut).toBe(200);
    expect(r.donnees.id).toBe(id);
    expect(r.donnees.etat).toBe('ACCEPTEE');
    expect(r.donnees.chauffeurId).toBe(chauffeurId);

  });

  test('API-CRS-15 | EF-CYC-02 : consultation par administrateur', async () => {

    const passager = await jetonPassager();
    const id = await creerCourse(passager);

    const jeton = await jetonAdmin();

    const r = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(r.statut).toBe(200);
    expect(r.donnees.id).toBe(id);
    expect(r.donnees.etat).toBe('DEMANDEE');

  });

  test('ANO-07 | API-CRS-16 | EF-CYC-02: refuse la consultation par un autre passager', async () => {

    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);

    // Jean-Paul Essomba : autre passager de démonstration.
    const connexion = await api<{ token: string }>(
      'POST',
      '/api/auth/connexion',
      {
        corps: {
          telephone: '+237677000002',
          motDePasse: 'motdepasse-demo',
        },
      }
    );

    expect(connexion.statut).toBe(200);

    const jeton = connexion.donnees.token;

    expect(jeton).toEqual(expect.any(String));

    const r = await api(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(403);

    expect(r.donnees).toHaveProperty('erreur');

  });

  test('ANO-07 | API-CRS-17 | EF-CYC-02 : refuse un chauffeur non assigné', async () => {

    const passager = await jetonPassager();
    const id = await creerCourse(passager);

    const attribution = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton: passager }
    );

    expect(attribution.statut).toBe(200);

    const autreChauffeur =
      attribution.donnees.chauffeurId === 'chf-2'
        ? 'chf-1'
        : 'chf-2';

    const jeton = await jetonChauffeur(autreChauffeur);

    const r = await api(
      'GET',
      `/api/courses/${id}`,
      { jeton }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(403);

    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-18 | EF-AUT-03 : consultation sans jeton', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'GET',
      `/api/courses/${id}`
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-19 | EF-AUT-03 : consultation avec jeton invalide', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'GET',
      `/api/courses/${id}`,
      {
        jeton: 'jeton-invalide',
      }
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });

  test('API-CRS-20 | EF-CYC-02 : consultation d’une course inexistante', async () => {

    const jeton = await jetonAdmin();

    const r = await api(
      'GET',
      '/api/courses/00000000-0000-4000-8000-000000000000',
      { jeton }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(404);

    expect(r.donnees).toHaveProperty('erreur');

  });

});


/**
 * LOT 4 - Groupe D : transitions du cycle de vie.
 *
 * Références : F5, EF-AUT-03,
 * EF-PAI-01 et EF-PAI-02.
 *
 * Techniques :
 * - Transitions d'états.
 * - Classes d'équivalence.
 * - Contrôle des droits d'accès.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */

const traceValide = [
  { lat: 4.0511, lon: 9.7679 },
  { lat: 4.0521, lon: 9.7679 },
];

const finValide = {
  trace: traceValide,
  attenteSec: 0,
};

// Prépare une course dans l'état ACCEPTEE.
async function preparerCourseAcceptee() {

  const passager = await jetonPassager();
  const id = await creerCourse(passager);

  const attribution = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/attribuer`,
    { jeton: passager }
  );

  expect(attribution.statut).toBe(200);
  expect(attribution.donnees.etat).toBe('ACCEPTEE');

  const chauffeurId = attribution.donnees.chauffeurId;

  if (typeof chauffeurId !== 'string') {
    throw new Error('Chauffeur assigné absent');
  }

  const chauffeur = await jetonChauffeur(chauffeurId);

  return {
    id,
    passager,
    chauffeur,
    chauffeurId,
  };
}

// Prépare une course dans l'état ARRIVEE ou EN_COURS.
async function preparerCourse(
  etat: 'ACCEPTEE' | 'ARRIVEE' | 'EN_COURS'
) {

  const contexte = await preparerCourseAcceptee();

  const { id, chauffeur } = contexte;

  if (etat === 'ARRIVEE' || etat === 'EN_COURS') {

    const arrivee = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/arriver`,
      { jeton: chauffeur }
    );

    expect(arrivee.statut).toBe(200);
    expect(arrivee.donnees.etat).toBe('ARRIVEE');

  }

  if (etat === 'EN_COURS') {

    const demarrage = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/demarrer`,
      { jeton: chauffeur }
    );

    expect(demarrage.statut).toBe(200);
    expect(demarrage.donnees.etat).toBe('EN_COURS');

  }

  return contexte;
}


describe('LOT 4 - Transitions du cycle de vie', () => {

  // D1 - Transitions nominales.

  test('API-CRS-21 | F5 : arrivée du chauffeur assigné', async () => {

    const { id, chauffeur } =
      await preparerCourse('ACCEPTEE');

    const r = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/arriver`,
      { jeton: chauffeur }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);
    expect(r.donnees.etat).toBe('ARRIVEE');

  });

  test('API-CRS-22 | F5 : démarrage de la course', async () => {

    const { id, chauffeur } =
      await preparerCourse('ARRIVEE');

    const r = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/demarrer`,
      { jeton: chauffeur }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);
    expect(r.donnees.etat).toBe('EN_COURS');

  });

  test('API-CRS-23 | F5 et EF-PAI-01/02 : fin de course nominale', async () => {

    const { id, chauffeur } =
      await preparerCourse('EN_COURS');

    const r = await api<
      ReponseCourse & {
        distanceM: number;
        montant: number;
        attenteSec: number;
      }
    >(
      'POST',
      `/api/courses/${id}/terminer`,
      {
        jeton: chauffeur,
        corps: finValide,
      }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);
    expect(r.donnees.etat).toBe('TERMINEE');

    // Distance théorique :
    // 6371000 × 0.001 × PI / 180
    // = 111.1949 m, arrondis à 111 m.
    expect(r.donnees.distanceM).toBe(111);

    expect(r.donnees.attenteSec).toBe(0);

    // Le minimum tarifaire reste 500 FCFA,
    // de jour comme de nuit pour cette distance.
    expect(r.donnees.montant).toBe(500);

  });


  // D2 - Transitions interdites.

  test.each([
    {
      idTest: 'API-CRS-24',
      etat: 'ARRIVEE' as const,
      action: 'arriver',
      objectif: 'arriver deux fois',
    },
    {
      idTest: 'API-CRS-25',
      etat: 'ACCEPTEE' as const,
      action: 'demarrer',
      objectif: 'démarrer avant arrivée',
    },
    {
      idTest: 'API-CRS-26',
      etat: 'ARRIVEE' as const,
      action: 'terminer',
      objectif: 'terminer avant démarrage',
    },
  ])(
    '$idTest | F5 : refuse de $objectif',
    async ({ etat, action }) => {

      const { id, chauffeur, passager } =
        await preparerCourse(etat);

      const r = await api(
        'POST',
        `/api/courses/${id}/${action}`,
        {
          jeton: chauffeur,
          ...(action === 'terminer'
            ? { corps: finValide }
            : {}),
        }
      );

      expect(r.statut, JSON.stringify(r.donnees)).toBe(409);
      expect(r.donnees).toHaveProperty('erreur');

      // Vérifie que le refus ne change pas l'état.
      const consultation = await api<ReponseCourse>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(consultation.statut).toBe(200);
      expect(consultation.donnees.etat).toBe(etat);

    }
  );


  // D3 - Actions interdites au passager.

  test.each([
    {
      idTest: 'API-CRS-27',
      etat: 'ACCEPTEE' as const,
      action: 'arriver',
    },
    {
      idTest: 'API-CRS-28',
      etat: 'ARRIVEE' as const,
      action: 'demarrer',
    },
    {
      idTest: 'API-CRS-29',
      etat: 'EN_COURS' as const,
      action: 'terminer',
    },
  ])(
    '$idTest | F5 : interdit $action au passager',
    async ({ etat, action }) => {

      const { id, passager } =
        await preparerCourse(etat);

      const r = await api(
        'POST',
        `/api/courses/${id}/${action}`,
        {
          jeton: passager,
          ...(action === 'terminer'
            ? { corps: finValide }
            : {}),
        }
      );

      expect(r.statut, JSON.stringify(r.donnees)).toBe(403);
      expect(r.donnees).toHaveProperty('erreur');

      const consultation = await api<ReponseCourse>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(consultation.statut).toBe(200);
      expect(consultation.donnees.etat).toBe(etat);

    }
  );


  // D4 - Actions sans authentification.

  test.each([
    {
      idTest: 'API-CRS-30',
      etat: 'ACCEPTEE' as const,
      action: 'arriver',
    },
    {
      idTest: 'API-CRS-31',
      etat: 'ARRIVEE' as const,
      action: 'demarrer',
    },
    {
      idTest: 'API-CRS-32',
      etat: 'EN_COURS' as const,
      action: 'terminer',
    },
  ])(
    '$idTest | EF-AUT-03 : interdit $action sans jeton',
    async ({ etat, action }) => {

      const { id } = await preparerCourse(etat);

      const r = await api(
        'POST',
        `/api/courses/${id}/${action}`,
        action === 'terminer'
          ? { corps: finValide }
          : {}
      );

      expect(r.statut, JSON.stringify(r.donnees)).toBe(401);
      expect(r.donnees).toHaveProperty('erreur');

    }
  );

});


/**
 * LOT 4 - Groupe E : annulation des courses.
 *
 * Références : F6 (R1 à R5), F5,
 * EF-CYC-01 et EF-AUT-03.
 *
 * Techniques :
 * - Table de décision.
 * - Analyse des valeurs limites.
 * - Transitions d'états.
 * - Contrôle des droits d'accès.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0 FCFA.
 */

type ReponseAnnulation = ReponseCourse & {
  fraisAnnulation: number;
};

// Préparation avec une horloge d'attribution contrôlée.
async function preparerAnnulation() {

  const passager = await jetonPassager();
  const id = await creerCourse(passager);

  const instantAcceptation = new Date();

  const attribution = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/attribuer`,
    {
      jeton: passager,
      maintenant: instantAcceptation.toISOString(),
    }
  );

  expect(attribution.statut).toBe(200);
  expect(attribution.donnees.etat).toBe('ACCEPTEE');

  const chauffeurId = attribution.donnees.chauffeurId;

  if (typeof chauffeurId !== 'string') {
    throw new Error('Chauffeur assigné absent');
  }

  const chauffeur = await jetonChauffeur(chauffeurId);

  return {
    id,
    passager,
    chauffeur,
    chauffeurId,
    instantAcceptation,
  };
}

// Vérifie les postconditions d'une annulation réussie.
async function verifierAnnulation(
  id: string,
  jeton: string,
  frais: number
) {

  const course = await api<ReponseAnnulation>(
    'GET',
    `/api/courses/${id}`,
    { jeton }
  );

  expect(course.statut).toBe(200);
  expect(course.donnees.etat).toBe('ANNULEE');
  expect(course.donnees.fraisAnnulation).toBe(frais);

}


describe('LOT 4 - Annulation des courses', () => {

  // E1 - Règle R1.

  test('API-CRS-33 | F6-01 | R1 : annulation avant attribution', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);

    await verifierAnnulation(id, jeton, 0);

  });


  // E2 - Règles R2 et R3.
  // Frontière des 120 secondes.

  test.each([
    {
      idTest: 'API-CRS-34',
      cas: 'F6-02',
      delai: 0,
      frais: 0,
    },
    {
      idTest: 'API-CRS-35',
      cas: 'F6-03',
      delai: 119,
      frais: 0,
    },
    {
      idTest: 'API-CRS-36',
      cas: 'F6-04',
      delai: 120,
      frais: 200,
    },
    {
      idTest: 'API-CRS-37',
      cas: 'F6-05',
      delai: 121,
      frais: 200,
    },
    {
      idTest: 'API-CRS-38',
      cas: 'F6-06',
      delai: 3600,
      frais: 200,
    },
  ])(
    '$idTest | $cas | F6 : annulation après $delai secondes',
    async ({ delai, frais }) => {

      const {
        id,
        passager,
        chauffeurId,
        instantAcceptation,
      } = await preparerAnnulation();

      const instantAnnulation = new Date(
        instantAcceptation.getTime() + delai * 1000
      );

      const r = await api<ReponseAnnulation>(
        'POST',
        `/api/courses/${id}/annuler`,
        {
          jeton: passager,
          maintenant: instantAnnulation.toISOString(),
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(200);

      expect(r.donnees.etat).toBe('ANNULEE');

      expect(
        r.donnees.fraisAnnulation,
        `Délai : ${delai}s | Réponse : ${JSON.stringify(r.donnees)}`
      ).toBe(frais);

      await verifierAnnulation(id, passager, frais);

      const consultation = await api(
        'GET',
        `/api/chauffeurs/${chauffeurId}`
      );

      expect(consultation.statut).toBe(200);

      expect(consultation.donnees)
        .toHaveProperty('disponible', true);

    }
  );


  // E3 - Règle R4.

  test('ANO-11 | API-CRS-39 | F6-07 | R4 : annulation après arrivée', async () => {

    const {
      id,
      passager,
      chauffeur,
      chauffeurId,
      instantAcceptation,
    } = await preparerAnnulation();

    const arrivee = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/arriver`,
      {
        jeton: chauffeur,
        maintenant: new Date(
          instantAcceptation.getTime() + 10000
        ).toISOString(),
      }
    );

    expect(arrivee.statut).toBe(200);
    expect(arrivee.donnees.etat).toBe('ARRIVEE');

    const r = await api<ReponseAnnulation>(
      'POST',
      `/api/courses/${id}/annuler`,
      {
        jeton: passager,
        maintenant: new Date(
          instantAcceptation.getTime() + 30000
        ).toISOString(),
      }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);

    await verifierAnnulation(id, passager, 300);

    const consultation = await api(
      'GET',
      `/api/chauffeurs/${chauffeurId}`
    );

    expect(consultation.statut).toBe(200);

    expect(consultation.donnees)
      .toHaveProperty('disponible', true);

  });


  // E4 - Règle R5.

  test('API-CRS-40 | F6-10 | R5 : annulation par le chauffeur', async () => {

    const {
      id,
      passager,
      chauffeur,
      chauffeurId,
      instantAcceptation,
    } = await preparerAnnulation();

    const r = await api<ReponseAnnulation>(
      'POST',
      `/api/courses/${id}/annuler`,
      {
        jeton: chauffeur,
        maintenant: new Date(
          instantAcceptation.getTime() + 120000
        ).toISOString(),
      }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(200);

    await verifierAnnulation(id, passager, 0);

    const consultation = await api(
      'GET',
      `/api/chauffeurs/${chauffeurId}`
    );

    expect(consultation.statut).toBe(200);

    expect(consultation.donnees)
      .toHaveProperty('disponible', true);

  });


  // E5 - Transition interdite.

  test('API-CRS-41 | F5 : interdit une annulation en cours de trajet', async () => {

    const { id, passager } =
      await preparerCourse('EN_COURS');

    const r = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton: passager }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(409);
    expect(r.donnees).toHaveProperty('erreur');

    const course = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(course.statut).toBe(200);
    expect(course.donnees.etat).toBe('EN_COURS');

  });


  // E6 - Acteur non autorisé.

  test('API-CRS-42 | F5 : interdit une annulation au chauffeur non assigné', async () => {

    const { id, passager, chauffeurId } =
      await preparerCourse('ACCEPTEE');

    const autreId =
      chauffeurId === 'chf-2' ? 'chf-1' : 'chf-2';

    const jeton = await jetonChauffeur(autreId);

    const r = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton }
    );

    expect(r.statut, JSON.stringify(r.donnees)).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

    const course = await api<ReponseCourse>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(course.statut).toBe(200);
    expect(course.donnees.etat).toBe('ACCEPTEE');

  });


  // E7 - Authentification obligatoire.

  test('API-CRS-43 | EF-AUT-03 : annulation sans jeton', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const r = await api(
      'POST',
      `/api/courses/${id}/annuler`
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  // E8 - Etat final ANNULEE.

  test('API-CRS-44 | EF-CYC-01 : refuse une deuxième annulation', async () => {

    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const premiere = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton }
    );

    expect(premiere.statut).toBe(200);

    const seconde = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton }
    );

    expect(
      seconde.statut,
      JSON.stringify(seconde.donnees)
    ).toBe(409);

    expect(seconde.donnees).toHaveProperty('erreur');

    await verifierAnnulation(id, jeton, 0);

  });

});


/**
 * LOT 4 - Groupe F : paiement Mobile Money.
 *
 * Références : EF-PAI-03 à EF-PAI-06,
 * EF-CYC-01, EF-AUT-03 et F5.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Transitions d'états.
 * - Simulation des défaillances.
 * - Tests de concurrence.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance monétaire : 0 FCFA.
 */

type ReponsePaiement = ReponseCourse & {
  montant: number;
  commission: number | null;
  dernierPaiement: string | null;
};

type EtatChauffeur = {
  disponible: boolean;
  nbCourses: number;
};

// Configure la passerelle Mobile Money simulée.
async function configurerPasserelle(
  mode: 'ok' | 'echec' | 'delai',
  latenceMs = 0
) {

  const r = await api(
    'POST',
    '/api/test/passerelle',
    {
      corps: {
        mode,
        latenceMs,
      },
    }
  );

  expect(r.statut).toBe(200);

}

// Prépare une course terminée de 500 FCFA.
async function preparerCourseTerminee() {

  const contexte = await preparerCourse('EN_COURS');

  const { id, chauffeur } = contexte;

  const r = await api<ReponsePaiement>(
    'POST',
    `/api/courses/${id}/terminer`,
    {
      jeton: chauffeur,
      corps: finValide,
    }
  );

  expect(r.statut).toBe(200);
  expect(r.donnees.etat).toBe('TERMINEE');
  expect(r.donnees.montant).toBe(500);

  return contexte;
}

// Vérifie les postconditions du paiement.
async function verifierPaiement(
  id: string,
  jeton: string,
  etat: string
) {

  const r = await api<ReponsePaiement>(
    'GET',
    `/api/courses/${id}`,
    { jeton }
  );

  expect(r.statut).toBe(200);
  expect(r.donnees.etat).toBe(etat);

  return r.donnees;
}


describe('LOT 4 - Paiement Mobile Money', () => {

  // F1 - Paiements nominaux ORANGE et MTN.

  test.each([
    {
      idTest: 'API-CRS-45',
      cas: 'F5-V06',
      operateur: 'ORANGE',
    },
    {
      idTest: 'API-CRS-46',
      cas: 'F5-V07',
      operateur: 'MTN',
    },
  ])(
    '$idTest | $cas | EF-PAI-05 : paiement $operateur',
    async ({ operateur }) => {

      const { id, passager, chauffeurId } =
        await preparerCourseTerminee();

      await configurerPasserelle('ok');

      const avant = await api<EtatChauffeur>(
        'GET',
        `/api/chauffeurs/${chauffeurId}`
      );

      expect(avant.statut).toBe(200);

      const r = await api<ReponsePaiement>(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager,
          corps: { operateur },
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(200);

      const course = await verifierPaiement(
        id,
        passager,
        'PAYEE'
      );

      expect(course.montant).toBe(500);

      // Commission : 500 × 15 % = 75 FCFA.
      expect(course.commission).toBe(75);

      const apres = await api<EtatChauffeur>(
        'GET',
        `/api/chauffeurs/${chauffeurId}`
      );

      expect(apres.statut).toBe(200);
      expect(apres.donnees.disponible).toBe(true);

      expect(apres.donnees.nbCourses)
        .toBe(avant.donnees.nbCourses + 1);

    }
  );


  // F2 - Validation de l'opérateur.

  test.each([
    {
      idTest: 'API-CRS-47',
      cas: 'F5-G09',
      corps: { operateur: 'AUTRE' },
    },
    {
      idTest: 'API-CRS-48',
      cas: 'F5-G10',
      corps: {},
    },
  ])(
    '$idTest | $cas | EF-PAI-03 : opérateur invalide ou absent',
    async ({ corps }) => {

      const { id, passager } =
        await preparerCourseTerminee();

      await configurerPasserelle('ok');

      const r = await api(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager,
          corps,
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');

      await verifierPaiement(
        id,
        passager,
        'TERMINEE'
      );

    }
  );


  // F3 - Refus de la passerelle.

  test('API-CRS-49 | F5-V08 | EF-PAI-06 : refus Mobile Money', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('echec');

    const r = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(502);

    expect(r.donnees).toHaveProperty('erreur');

    const course = await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

    expect(course.dernierPaiement).toBe('ECHEC');

  });


  // F4 - Dépassement du délai maximal.

  test(
    'ANO-12 | API-CRS-50 | F5-V09 | EF-PAI-04 et 06 : délai dépassé',
    async () => {

      const { id, passager } =
        await preparerCourseTerminee();

      const configuration = await api(
  'POST',
  '/api/test/passerelle',
  {
    corps: {
      mode: 'delai',
      latenceMs: 6000,
    },
  }
);

expect(configuration.statut).toBe(200);

console.log(
  'Configuration passerelle :',
  JSON.stringify(configuration.donnees, null, 2)
);

      const r = await api(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager,
          corps: { operateur: 'ORANGE' },
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(504);

      expect(r.donnees).toHaveProperty('erreur');

      const course = await verifierPaiement(
        id,
        passager,
        'TERMINEE'
      );

      expect(course.dernierPaiement).toBe('DELAI');

    },
    15000
  );


  // F5 - Nouvelle tentative après refus.

  test('API-CRS-51 | F5-V10 | EF-PAI-06 : paiement après un refus', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('echec');

    const premier = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(premier.statut).toBe(502);

    await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

    await configurerPasserelle('ok');

    const second = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(
      second.statut,
      JSON.stringify(second.donnees)
    ).toBe(200);

    const course = await verifierPaiement(
      id,
      passager,
      'PAYEE'
    );

    expect(course.commission).toBe(75);

  });


  // F6 - Interdiction du double paiement séquentiel.

  test('API-CRS-52 | F5-G06 | EF-CYC-01 : refuse un deuxième paiement', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('ok');

    const options = {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    };

    const premier = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(premier.statut).toBe(200);

    const second = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(
      second.statut,
      JSON.stringify(second.donnees)
    ).toBe(409);

    expect(second.donnees).toHaveProperty('erreur');

    await verifierPaiement(
      id,
      passager,
      'PAYEE'
    );

  });


  // F7 - Paiements simultanés.

  test(
    'API-CRS-53 | F5-G14 | EF-PAI-03 : paiements concurrents',
    async () => {

      const { id, passager, chauffeurId } =
        await preparerCourseTerminee();

      await configurerPasserelle('ok', 3000);

      const avant = await api<EtatChauffeur>(
        'GET',
        `/api/chauffeurs/${chauffeurId}`
      );

      expect(avant.statut).toBe(200);

      const options = {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      };

      const resultats = await Promise.all([
        api(
          'POST',
          `/api/courses/${id}/payer`,
          options
        ),
        api(
          'POST',
          `/api/courses/${id}/payer`,
          options
        ),
      ]);

      const statuts = resultats
        .map(r => r.statut)
        .sort((a, b) => a - b);

      expect(
        statuts,
        JSON.stringify(resultats)
      ).toEqual([200, 409]);

      const course = await verifierPaiement(
        id,
        passager,
        'PAYEE'
      );

      expect(course.commission).toBe(75);

      const apres = await api<EtatChauffeur>(
        'GET',
        `/api/chauffeurs/${chauffeurId}`
      );

      expect(apres.statut).toBe(200);

      expect(apres.donnees.nbCourses)
        .toBe(avant.donnees.nbCourses + 1);

      expect(apres.donnees.disponible).toBe(true);

    },
    15000
  );


  // F8 - Transition interdite.

  test('API-CRS-54 | F5 : refuse le paiement avant la fin de course', async () => {

    const { id, passager } =
      await preparerCourse('EN_COURS');

    const r = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(409);

    expect(r.donnees).toHaveProperty('erreur');

    await verifierPaiement(
      id,
      passager,
      'EN_COURS'
    );

  });


  // F9 - Acteur non autorisé.

  test('API-CRS-55 | F5 : paiement interdit au chauffeur', async () => {

    const { id, passager, chauffeur } =
      await preparerCourseTerminee();

    const r = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: chauffeur,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(403);

    expect(r.donnees).toHaveProperty('erreur');

    await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

  });


  // F10 - Authentification obligatoire.

  test('API-CRS-56 | EF-AUT-03 : paiement sans jeton', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    const r = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

    await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

  });

});


/**
 * LOT 4 - Groupe G : notation des chauffeurs.
 *
 * Références : EF-NOT-01, F5 et EF-AUT-03.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Transitions d'états.
 * - Contrôle des droits d'accès.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */

type ReponseNotation = ReponseCourse & {
  note: number | null;
  commentaire: string | null;
};

// Prépare une course payée, non encore notée.
async function preparerCoursePayee() {

  const contexte = await preparerCourseTerminee();

  const { id, passager } = contexte;

  await configurerPasserelle('ok');

  const r = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/payer`,
    {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    }
  );

  expect(r.statut).toBe(200);
  expect(r.donnees.etat).toBe('PAYEE');

  return contexte;
}

// Vérifie la note enregistrée et l'état de la course.
async function verifierNotation(
  id: string,
  jeton: string,
  note: number
) {

  const r = await api<ReponseNotation>(
    'GET',
    `/api/courses/${id}`,
    { jeton }
  );

  expect(r.statut).toBe(200);
  expect(r.donnees.etat).toBe('PAYEE');
  expect(r.donnees.note).toBe(note);

  return r.donnees;
}


describe('LOT 4 - Notation des chauffeurs', () => {

  // G1 - Note nominale et valeurs limites valides.

  test.each([
    { idTest: 'API-CRS-57', note: 4 },
    { idTest: 'API-CRS-58', note: 1 },
    { idTest: 'API-CRS-59', note: 5 },
  ])(
    '$idTest | EF-NOT-01 : accepte la note $note',
    async ({ note }) => {

      const { id, passager } =
        await preparerCoursePayee();

      const commentaire = 'Très bien';

      const r = await api<ReponseNotation>(
        'POST',
        `/api/courses/${id}/noter`,
        {
          jeton: passager,
          corps: { note, commentaire },
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(200);

      const course = await verifierNotation(
        id,
        passager,
        note
      );

      expect(course.commentaire)
        .toBe(commentaire);

    }
  );


  // G2 - Classes invalides de notes.

  test.each([
    {
      idTest: 'API-CRS-60',
      corps: { note: 0 },
    },
    {
      idTest: 'API-CRS-61',
      corps: { note: 6 },
    },
    {
      idTest: 'API-CRS-62',
      corps: { note: 4.5 },
    },
    {
      idTest: 'API-CRS-63',
      corps: {},
    },
  ])(
    '$idTest | EF-NOT-01 : refuse la note invalide $corps',
    async ({ corps }) => {

      const { id, passager } =
        await preparerCoursePayee();

      const avant = await api<ReponseNotation>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(avant.statut).toBe(200);

      const r = await api(
        'POST',
        `/api/courses/${id}/noter`,
        {
          jeton: passager,
          corps,
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');

      const apres = await api<ReponseNotation>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(apres.statut).toBe(200);
      expect(apres.donnees.etat).toBe('PAYEE');

      expect(apres.donnees.note)
        .toBe(avant.donnees.note);

    }
  );


  // G3 - Commentaire facultatif.

  test('API-CRS-64 | EF-NOT-01 : accepte une note sans commentaire', async () => {

    const { id, passager } =
      await preparerCoursePayee();

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: passager,
        corps: { note: 4 },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(200);

    await verifierNotation(id, passager, 4);

  });


  // G4 - Valeurs limites du commentaire.

  test.each([
    {
      idTest: 'API-CRS-65',
      longueur: 279,
      attendu: 200,
    },
    {
      idTest: 'API-CRS-66',
      longueur: 280,
      attendu: 200,
    },
    {
      idTest: 'API-CRS-67',
      longueur: 281,
      attendu: 400,
    },
  ])(
    '$idTest | EF-NOT-01 : commentaire de $longueur caractères',
    async ({ longueur, attendu }) => {

      const { id, passager } =
        await preparerCoursePayee();

      const commentaire = 'a'.repeat(longueur);

      const avant = await api<ReponseNotation>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(avant.statut).toBe(200);

      const r = await api(
        'POST',
        `/api/courses/${id}/noter`,
        {
          jeton: passager,
          corps: {
            note: 4,
            commentaire,
          },
        }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(attendu);

      if (attendu === 200) {

        const course = await verifierNotation(
          id,
          passager,
          4
        );

        expect(course.commentaire)
          .toBe(commentaire);

      } else {

        expect(r.donnees).toHaveProperty('erreur');

        const apres = await api<ReponseNotation>(
          'GET',
          `/api/courses/${id}`,
          { jeton: passager }
        );

        expect(apres.statut).toBe(200);
        expect(apres.donnees.etat).toBe('PAYEE');

        expect(apres.donnees.note)
          .toBe(avant.donnees.note);

        expect(apres.donnees.commentaire)
          .toBe(avant.donnees.commentaire);

      }

    }
  );


  // G5 - Unicité de la notation.

  test('API-CRS-68 | EF-NOT-01 : refuse une deuxième notation', async () => {

    const { id, passager } =
      await preparerCoursePayee();

    const premiere = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: passager,
        corps: {
          note: 4,
          commentaire: 'Première notation',
        },
      }
    );

    expect(premiere.statut).toBe(200);

    const seconde = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: passager,
        corps: {
          note: 1,
          commentaire: 'Deuxième notation',
        },
      }
    );

    expect(
      seconde.statut,
      JSON.stringify(seconde.donnees)
    ).toBe(409);

    expect(seconde.donnees)
      .toHaveProperty('erreur');

    const course = await verifierNotation(
      id,
      passager,
      4
    );

    expect(course.commentaire)
      .toBe('Première notation');

  });


  // G6 - Etat interdit.

  test('API-CRS-69 | EF-NOT-01 : refuse une notation avant paiement', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: passager,
        corps: { note: 4 },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(409);

    expect(r.donnees).toHaveProperty('erreur');

    await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

  });


  // G7 - Acteurs non autorisés.

  test('API-CRS-70 | F5 : notation interdite au chauffeur', async () => {

    const { id, passager, chauffeur } =
      await preparerCoursePayee();

    const avant = await api<ReponseNotation>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(avant.statut).toBe(200);

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: chauffeur,
        corps: { note: 4 },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(403);

    expect(r.donnees).toHaveProperty('erreur');

    const apres = await api<ReponseNotation>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(apres.statut).toBe(200);

    expect(apres.donnees.note)
      .toBe(avant.donnees.note);

  });


  test('API-CRS-71 | F5 : notation interdite à un autre passager', async () => {

    const { id, passager } =
      await preparerCoursePayee();

    const connexion = await api<{ token: string }>(
      'POST',
      '/api/auth/connexion',
      {
        corps: {
          telephone: '+237677000002',
          motDePasse: 'motdepasse-demo',
        },
      }
    );

    expect(connexion.statut).toBe(200);

    const jeton = connexion.donnees.token;

    expect(jeton).toEqual(expect.any(String));

    const avant = await api<ReponseNotation>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(avant.statut).toBe(200);

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton,
        corps: { note: 4 },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(403);

    expect(r.donnees).toHaveProperty('erreur');

    const apres = await api<ReponseNotation>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager }
    );

    expect(apres.statut).toBe(200);

    expect(apres.donnees.note)
      .toBe(avant.donnees.note);

  });


  // G8 - Authentification obligatoire.

  test('API-CRS-72 | EF-AUT-03 : notation sans jeton', async () => {

    const { id } = await preparerCoursePayee();

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        corps: { note: 4 },
      }
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  // G9 - Note négative.

  test('API-CRS-73 | EF-NOT-01 : refuse une note négative', async () => {

    const { id, passager } =
      await preparerCoursePayee();

    const r = await api(
      'POST',
      `/api/courses/${id}/noter`,
      {
        jeton: passager,
        corps: { note: -1 },
      }
    );

    expect(
      r.statut,
      JSON.stringify(r.donnees)
    ).toBe(400);

    expect(r.donnees).toHaveProperty('erreur');

  });

});


/**
 * LOT 4 - Groupe I2 : moyenne des notes et suspension.
 *
 * Références : EF-NOT-02, F6-R5 et EF-ATT-01.
 *
 * Techniques :
 * - Oracle numérique.
 * - Tests de séquences.
 * - Analyse des valeurs limites.
 *
 * Oracle : cahier des charges v1.0.
 */

const trajetI2 = {
  depart: { lat: 48.8566, lon: 2.3522 },
  arrivee: { lat: 48.8666, lon: 2.3622 },
};

type ChauffeurI2 = {
  id: string;
  note: number | null;
  disponible: boolean;
  nbCourses: number;
};

// Inscription d'un nouveau chauffeur.
async function inscrireChauffeurI2() {

  const r = await api<{ id: string }>(
    'POST',
    '/api/chauffeurs',
    {
      corps: {
        nom: 'Paul Test',
        telephone: '+237688123456',
        motDePasse: 'motdepasse1',
        permis: 'LT1234567',
        plaque: 'LT 123 AB',
        dateNaissance: '1990-05-15',
        anneeMoto: 2022,
        position: trajetI2.depart,
      },
    }
  );

  expect(r.statut, JSON.stringify(r.donnees))
    .toBe(201);

  const id = r.donnees.id;

  expect(id).toEqual(expect.any(String));

  const connexion = await api<{ token: string }>(
    'POST',
    '/api/auth/connexion',
    {
      corps: {
        telephone: '+237688123456',
        motDePasse: 'motdepasse1',
      },
    }
  );

  expect(connexion.statut).toBe(200);

  return {
    id,
    jeton: connexion.donnees.token,
  };
}

describe('LOT 4 - Moyenne et suspension des chauffeurs', () => {

  test('API-CRS-74-PRE | Précondition : attribution au nouveau chauffeur', async () => {

    const nouveau = await inscrireChauffeurI2();

    const passager = await jetonPassager();

    const id = await creerCourse(
      passager,
      trajetI2
    );

    const r = await api<ReponseCourse>(
      'POST',
      `/api/courses/${id}/attribuer`,
      { jeton: passager }
    );

    expect(r.statut, JSON.stringify(r.donnees))
      .toBe(200);

        expect(r.donnees.chauffeurId)
      .toBe(nouveau.id);

  });

});

/**
 * LOT 4 - Groupe I2 : tests complémentaires.
 *
/**
 * LOT 4 - Groupe I2 : tests complémentaires.
 *
 * Références : EF-NOT-02, F6-R5, EF-ATT-01.
 *
 * Techniques :
 * - Tests de séquences.
 * - Oracle numérique.
 * - Analyse des valeurs limites.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0.
 */

type NouveauChauffeurI2 = {
  id: string;
  jeton: string;
};

// Attribue une nouvelle course au chauffeur contrôlé.
async function attribuerCourseI2(
  nouveau: NouveauChauffeurI2
) {

  const passager = await jetonPassager();

  const id = await creerCourse(
    passager,
    trajetI2
  );

  const r = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/attribuer`,
    { jeton: passager }
  );

  expect(
    r.statut,
    'Précondition : attribution réussie'
  ).toBe(200);

  expect(
    r.donnees.chauffeurId,
    'Précondition : chauffeur contrôlé assigné'
  ).toBe(nouveau.id);

  expect(r.donnees.etat).toBe('ACCEPTEE');

  return { id, passager };
}


// Réalise une course complète puis la note.
async function realiserCourseNoteeI2(
  nouveau: NouveauChauffeurI2,
  note: number
) {

  const { id, passager } =
    await attribuerCourseI2(nouveau);

  const arrivee = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/arriver`,
    { jeton: nouveau.jeton }
  );

  expect(arrivee.statut).toBe(200);
  expect(arrivee.donnees.etat).toBe('ARRIVEE');

  const demarrage = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/demarrer`,
    { jeton: nouveau.jeton }
  );

  expect(demarrage.statut).toBe(200);
  expect(demarrage.donnees.etat).toBe('EN_COURS');

  const fin = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/terminer`,
    {
      jeton: nouveau.jeton,
      corps: {
        trace: [
          trajetI2.depart,
          trajetI2.arrivee,
        ],
        attenteSec: 0,
      },
    }
  );

  expect(fin.statut).toBe(200);
  expect(fin.donnees.etat).toBe('TERMINEE');

  await configurerPasserelle('ok');

  const paiement = await api<ReponseCourse>(
    'POST',
    `/api/courses/${id}/payer`,
    {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    }
  );

  expect(paiement.statut).toBe(200);
  expect(paiement.donnees.etat).toBe('PAYEE');

  const notation = await api(
    'POST',
    `/api/courses/${id}/noter`,
    {
      jeton: passager,
      corps: { note },
    }
  );

  expect(notation.statut).toBe(200);

  await verifierNotation(id, passager, note);

}


// Annule une course par le chauffeur contrôlé.
async function annulerCourseI2(
  nouveau: NouveauChauffeurI2
) {

  const { id, passager } =
    await attribuerCourseI2(nouveau);

  const r = await api(
    'POST',
    `/api/courses/${id}/annuler`,
    { jeton: nouveau.jeton }
  );

  expect(r.statut).toBe(200);

  await verifierAnnulation(id, passager, 0);

}


// Consulte les informations publiques du chauffeur.
async function lireChauffeurI2(id: string) {

  const r = await api<ChauffeurI2>(
    'GET',
    `/api/chauffeurs/${id}`
  );

  expect(r.statut).toBe(200);

  return r.donnees;
}


describe('LOT 4 - I2 Moyenne des notes', () => {

  test.each([
    {
      idTest: 'API-CRS-74',
      notes: [5],
      moyenne: 5,
    },
    {
      idTest: 'API-CRS-75',
      notes: [5, 2],
      moyenne: 3.5,
    },
    {
      idTest: 'API-CRS-76',
      notes: [5, 2, 2],
      moyenne: 3,
    },
  ])(
    '$idTest | EF-NOT-02 : moyenne des notes $notes',
    async ({ notes, moyenne }) => {

      const nouveau =
        await inscrireChauffeurI2();

      const avant =
        await lireChauffeurI2(nouveau.id);

      expect(avant.nbCourses).toBe(0);

      for (const note of notes) {

        await realiserCourseNoteeI2(
          nouveau,
          note
        );

      }

      const apres =
        await lireChauffeurI2(nouveau.id);

      expect(
        apres.note,
        `Notes attribuées : ${notes.join(', ')}`
      ).toBe(moyenne);

      expect(apres.nbCourses)
        .toBe(notes.length);

    },
    15000
  );

});


describe('LOT 4 - I2 Suspension des chauffeurs', () => {

  // Première et deuxième annulations.
  test.each([
    {
      idTest: 'API-CRS-77',
      nombreAnnulations: 1,
    },
    {
      idTest: 'API-CRS-78',
      nombreAnnulations: 2,
    },
  ])(
    '$idTest | F6-R5 : disponible après $nombreAnnulations annulation(s)',
    async ({ nombreAnnulations }) => {

      const nouveau =
        await inscrireChauffeurI2();

      for (
        let i = 0;
        i < nombreAnnulations;
        i++
      ) {

        await annulerCourseI2(nouveau);

        const chauffeur =
          await lireChauffeurI2(nouveau.id);

        expect(chauffeur.disponible)
          .toBe(true);

      }

    },
    15000

  );


  // Suspension au troisième avertissement.
  test(
    'ANO-13 | API-CRS-79 | F6-R5 et EF-ATT-01 : exclusion après trois annulations',
    async () => {

      const nouveau =
        await inscrireChauffeurI2();

      for (let i = 0; i < 3; i++) {

        await annulerCourseI2(nouveau);

        if (i < 2) {

          const chauffeur =
            await lireChauffeurI2(nouveau.id);

          expect(chauffeur.disponible)
            .toBe(true);

        }

      }
      const apresTroisAnnulations =
  await lireChauffeurI2(nouveau.id);

console.log(
  'Chauffeur après trois annulations :',
  JSON.stringify(apresTroisAnnulations, null, 2)
);

      // Nouvelle demande après trois annulations.
      const passager = await jetonPassager();

      const id = await creerCourse(
        passager,
        trajetI2
      );

      const r = await api<ReponseCourse>(
        'POST',
        `/api/courses/${id}/attribuer`,
        { jeton: passager }
      );

      console.log(
  'Attribution après trois annulations :',
  r.statut,
  JSON.stringify(r.donnees, null, 2)
);

      expect([200, 409]).toContain(r.statut);

      if (r.statut === 200) {

        expect(
          r.donnees.chauffeurId,
          'Un chauffeur suspendu ne doit pas être attribué'
        ).not.toBe(nouveau.id);

      } else {

        const course = await api<ReponseCourse>(
          'GET',
          `/api/courses/${id}`,
          { jeton: passager }
        );

        expect(course.statut).toBe(200);
        expect(course.donnees.etat)
          .toBe('DEMANDEE');

      }

    },
    15000
  );

});



/**
 * LOT 4 - Groupe I3.
 *
 * Diagnostic de l'interface d'observabilité.
 * Références : CDC section 4.1 et EF-PAI-05.
 */

describe('LOT 4 - I3 Vérifications comptables', () => {

  test('API-CRS-80-PRE | Observation des débits de la passerelle', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('ok');

    // Lecture avant paiement.
    const avant = await api(
      'GET',
      '/api/test/passerelle'
    );

    expect(avant.statut).toBe(200);

    console.log(
      'PASSERELLE AVANT PAIEMENT :',
      JSON.stringify(avant.donnees, null, 2)
    );

    // Paiement nominal.
    const paiement = await api<ReponsePaiement>(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: {
          operateur: 'ORANGE',
        },
      }
    );

    expect(
      paiement.statut,
      JSON.stringify(paiement.donnees)
    ).toBe(200);

    expect(paiement.donnees.etat)
      .toBe('PAYEE');

    expect(paiement.donnees.montant)
      .toBe(500);

    // Lecture après paiement.
    const apres = await api(
      'GET',
      '/api/test/passerelle'
    );

    expect(apres.statut).toBe(200);

    console.log(
      'PASSERELLE APRES PAIEMENT :',
      JSON.stringify(apres.donnees, null, 2)
    );

    console.log(
      'IDENTIFIANT COURSE :',
      id
    );

  });

});


/**
 * LOT 4 - Groupe I3 : contrôle des débits.
 *
 * Références :
 * - F6 : absence de débit automatique.
 * - EF-PAI-03 : absence de double débit.
 * - EF-PAI-05 : montant exact du débit.
 * - EF-PAI-06 : absence de débit en cas d'échec.
 * - EF-PAI-07 : cohérence comptable.
 *
 * Techniques :
 * - Comparaison avant/après.
 * - Oracle numérique.
 * - Tests de concurrence.
 * - Simulation des défaillances.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0 FCFA.
 */

type DebitI3 = {
  telephone: string;
  montant: number;
  operateur: string;
  le: string;
};

type PasserelleI3 = {
  mode: string;
  latenceMs: number;
  debits: DebitI3[];
};

type StatistiquesI3 = {
  nbCourses: number;
  chiffreAffaires: number;
  commissions: number;
  parChauffeur: {
    id: string;
    nom: string;
    nbCourses: number;
    revenusNets: number;
  }[];
};


// Lecture des débits acceptés.
async function lireDebitsI3(): Promise<DebitI3[]> {

  const r = await api<PasserelleI3>(
    'GET',
    '/api/test/passerelle'
  );

  expect(r.statut).toBe(200);

  expect(
    Array.isArray(r.donnees.debits)
  ).toBe(true);

  return r.donnees.debits;

}


// Lecture des statistiques comptables.
async function lireStatsI3(jeton: string) {

  const r = await api<StatistiquesI3>(
    'GET',
    '/api/admin/stats',
    { jeton }
  );

  expect(r.statut).toBe(200);

  return r.donnees;

}


// Vérifie la variation des débits.
function verifierDebitsI3(
  avant: DebitI3[],
  apres: DebitI3[],
  nombreAttendu: number,
  montantAttendu: number
) {

  expect(
    apres.length - avant.length,
    'Nombre de débits supplémentaires'
  ).toBe(nombreAttendu);

  const totalAvant = avant.reduce(
    (total, d) => total + d.montant,
    0
  );

  const totalApres = apres.reduce(
    (total, d) => total + d.montant,
    0
  );

  expect(
    totalApres - totalAvant,
    'Montant supplémentaire débité'
  ).toBe(montantAttendu);

}


// Vérifie les variations comptables.
function verifierStatsI3(
  avant: StatistiquesI3,
  apres: StatistiquesI3,
  nbCourses: number,
  montant: number,
  commission: number
) {

  expect(apres.nbCourses - avant.nbCourses)
    .toBe(nbCourses);

  expect(
    apres.chiffreAffaires - avant.chiffreAffaires
  ).toBe(montant);

  expect(
    apres.commissions - avant.commissions
  ).toBe(commission);

  const netsAvant = avant.parChauffeur.reduce(
    (total, c) => total + c.revenusNets,
    0
  );

  const netsApres = apres.parChauffeur.reduce(
    (total, c) => total + c.revenusNets,
    0
  );

  expect(netsApres - netsAvant)
    .toBe(montant - commission);

  expect(apres.chiffreAffaires)
    .toBe(netsApres + apres.commissions);

}


describe('LOT 4 - I3 Contrôle des débits', () => {

  // I3.1 - Paiements nominaux.

  test.each([
    {
      idTest: 'API-CRS-80',
      operateur: 'ORANGE',
    },
    {
      idTest: 'API-CRS-81',
      operateur: 'MTN',
    },
  ])(
    '$idTest | EF-PAI-05 et 07 : débit exact $operateur',
    async ({ operateur }) => {

      const { id, passager } =
        await preparerCourseTerminee();

      await configurerPasserelle('ok');

      const admin = await jetonAdmin();

      const debitsAvant = await lireDebitsI3();
      const statsAvant = await lireStatsI3(admin);

      const r = await api(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager,
          corps: { operateur },
        }
      );

      expect(r.statut).toBe(200);

      await verifierPaiement(
        id,
        passager,
        'PAYEE'
      );

      const debitsApres = await lireDebitsI3();
      const statsApres = await lireStatsI3(admin);

      verifierDebitsI3(
        debitsAvant,
        debitsApres,
        1,
        500
      );

      expect(debitsApres).toContainEqual(
        expect.objectContaining({
          telephone: '+237677000001',
          montant: 500,
          operateur,
        })
      );

      verifierStatsI3(
        statsAvant,
        statsApres,
        1,
        500,
        75
      );

    }
  );


  // I3.2 - Double paiement séquentiel.

  test('API-CRS-82 | EF-PAI-03 : absence de double débit séquentiel', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('ok');

    const admin = await jetonAdmin();

    const debitsAvant = await lireDebitsI3();
    const statsAvant = await lireStatsI3(admin);

    const options = {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    };

    const premier = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(premier.statut).toBe(200);

    const debitsPremier = await lireDebitsI3();

    verifierDebitsI3(
      debitsAvant,
      debitsPremier,
      1,
      500
    );

    const second = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(second.statut).toBe(409);

    const debitsApres = await lireDebitsI3();
    const statsApres = await lireStatsI3(admin);

    expect(debitsApres)
      .toEqual(debitsPremier);

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      1,
      500
    );

    verifierStatsI3(
      statsAvant,
      statsApres,
      1,
      500,
      75
    );

    await verifierPaiement(
      id,
      passager,
      'PAYEE'
    );

  });


  // I3.3 - Deux demandes de paiement concurrentes.

  test(
  'ANO-14 | API-CRS-83 | EF-PAI-03/05/07 : absence de double débit concurrent',
    async () => {

      const { id, passager } =
        await preparerCourseTerminee();

      await configurerPasserelle('ok', 3000);

      const admin = await jetonAdmin();

      const debitsAvant = structuredClone(
  await lireDebitsI3()
);
      const statsAvant = await lireStatsI3(admin);

      

      

      const options = {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      };

      const resultats = await Promise.all([
        api(
          'POST',
          `/api/courses/${id}/payer`,
          options
        ),
        api(
          'POST',
          `/api/courses/${id}/payer`,
          options
        ),
      ]);

      const statuts = resultats
        .map(r => r.statut)
        .sort((a, b) => a - b);

      expect(statuts).toEqual([200, 409]);

      const debitsApres = await lireDebitsI3();
      const statsApres = await lireStatsI3(admin);

      console.log(
  'Résultats des paiements concurrents :',
  JSON.stringify(resultats, null, 2)
);

console.log(
  'Débits avant :',
  JSON.stringify(debitsAvant, null, 2)
);

console.log(
  'Débits après :',
  JSON.stringify(debitsApres, null, 2)
);

console.log(
  'Statistiques avant :',
  JSON.stringify(statsAvant, null, 2)
);

console.log(
  'Statistiques après :',
  JSON.stringify(statsApres, null, 2)
);

const observation = await api(
  'GET',
  '/api/test/passerelle'
);

console.log(
  'Passerelle après paiement concurrent :',
  JSON.stringify(observation.donnees, null, 2)
);

      verifierDebitsI3(
        debitsAvant,
        debitsApres,
        1,
        500
      );

      verifierStatsI3(
        statsAvant,
        statsApres,
        1,
        500,
        75
      );

      await verifierPaiement(
        id,
        passager,
        'PAYEE'
      );

    },
    15000
  );


  // I3.4 - Refus de la passerelle.

  test('API-CRS-84 | EF-PAI-06 : aucun débit après refus', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('echec');

    const admin = await jetonAdmin();

    const debitsAvant = await lireDebitsI3();
    const statsAvant = await lireStatsI3(admin);

    const r = await api(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: { operateur: 'ORANGE' },
      }
    );

    expect(r.statut).toBe(502);

    const course = await verifierPaiement(
      id,
      passager,
      'TERMINEE'
    );

    expect(course.dernierPaiement)
      .toBe('ECHEC');

    const debitsApres = await lireDebitsI3();
    const statsApres = await lireStatsI3(admin);

    expect(debitsApres).toEqual(debitsAvant);

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      0,
      0
    );

    verifierStatsI3(
      statsAvant,
      statsApres,
      0,
      0,
      0
    );

  });


  // I3.5 - Dépassement du délai.
  // Extension comptable du scénario ANO-12.

  test(
    'ANO-12 | API-CRS-85 | EF-PAI-06 : aucun débit après délai dépassé',
    async () => {

      const { id, passager } =
        await preparerCourseTerminee();

      await configurerPasserelle('delai', 6000);

      const admin = await jetonAdmin();

      const debitsAvant = await lireDebitsI3();
      const statsAvant = await lireStatsI3(admin);

      const r = await api(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager,
          corps: { operateur: 'ORANGE' },
        }
      );

      const debitsApres = await lireDebitsI3();
      const statsApres = await lireStatsI3(admin);

      console.log(
        'Statut après délai simulé :',
        r.statut
      );

      console.log(
        'Nombre de débits supplémentaires :',
        debitsApres.length - debitsAvant.length
      );

      console.log(
        'Variation du chiffre affaires :',
        statsApres.chiffreAffaires -
          statsAvant.chiffreAffaires
      );

      // Assertions souples : toutes les conséquences
      // sont vérifiées, même si le statut est incorrect.
      expect.soft(r.statut).toBe(504);

      expect.soft(
        debitsApres.length - debitsAvant.length
      ).toBe(0);

      expect.soft(debitsApres)
        .toEqual(debitsAvant);

      expect.soft(statsApres.nbCourses)
        .toBe(statsAvant.nbCourses);

      expect.soft(statsApres.chiffreAffaires)
        .toBe(statsAvant.chiffreAffaires);

      expect.soft(statsApres.commissions)
        .toBe(statsAvant.commissions);

      expect.soft(statsApres.parChauffeur)
        .toEqual(statsAvant.parChauffeur);

      const course = await api<ReponsePaiement>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager }
      );

      expect(course.statut).toBe(200);

      expect.soft(course.donnees.etat)
        .toBe('TERMINEE');

      expect.soft(course.donnees.dernierPaiement)
        .toBe('DELAI');

    },
    15000
  );


  // I3.6 - Nouvelle tentative après refus.

  test('API-CRS-86 | EF-PAI-06 : un seul débit après nouvelle tentative', async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    const admin = await jetonAdmin();

    const debitsAvant = await lireDebitsI3();
    const statsAvant = await lireStatsI3(admin);

    const options = {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    };

    await configurerPasserelle('echec');

    const premier = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(premier.statut).toBe(502);

    const debitsRefus = await lireDebitsI3();

    expect(debitsRefus).toEqual(debitsAvant);

    const statsRefus = await lireStatsI3(admin);

    verifierStatsI3(
      statsAvant,
      statsRefus,
      0,
      0,
      0
    );

    await configurerPasserelle('ok');

    const second = await api(
      'POST',
      `/api/courses/${id}/payer`,
      options
    );

    expect(second.statut).toBe(200);

    const debitsApres = await lireDebitsI3();
    const statsApres = await lireStatsI3(admin);

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      1,
      500
    );

    verifierStatsI3(
      statsAvant,
      statsApres,
      1,
      500,
      75
    );

    await verifierPaiement(
      id,
      passager,
      'PAYEE'
    );

  });


  // I3.7 - Annulation payante sans débit automatique.

  test('API-CRS-87 | F6-R3 : aucun débit automatique des frais', async () => {

    const {
      id,
      passager,
      instantAcceptation,
    } = await preparerAnnulation();

    const admin = await jetonAdmin();

    const debitsAvant = await lireDebitsI3();
    const statsAvant = await lireStatsI3(admin);

    const r = await api<ReponseAnnulation>(
      'POST',
      `/api/courses/${id}/annuler`,
      {
        jeton: passager,
        maintenant: new Date(
          instantAcceptation.getTime() + 121000
        ).toISOString(),
      }
    );

    expect(r.statut).toBe(200);

    await verifierAnnulation(
      id,
      passager,
      200
    );

    const debitsApres = await lireDebitsI3();
    const statsApres = await lireStatsI3(admin);

    expect(debitsApres).toEqual(debitsAvant);

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      0,
      0
    );

    verifierStatsI3(
      statsAvant,
      statsApres,
      0,
      0,
      0
    );

  });


  // I3.8 - Annulation par le chauffeur.

  test('API-CRS-88 | F6-R5 : aucun débit après annulation chauffeur', async () => {

    const {
      id,
      passager,
      chauffeur,
    } = await preparerAnnulation();

    const admin = await jetonAdmin();

    const debitsAvant = await lireDebitsI3();
    const statsAvant = await lireStatsI3(admin);

    const r = await api(
      'POST',
      `/api/courses/${id}/annuler`,
      { jeton: chauffeur }
    );

    expect(r.statut).toBe(200);

    await verifierAnnulation(
      id,
      passager,
      0
    );

    const debitsApres = await lireDebitsI3();
    const statsApres = await lireStatsI3(admin);

    expect(debitsApres).toEqual(debitsAvant);

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      0,
      0
    );

    verifierStatsI3(
      statsAvant,
      statsApres,
      0,
      0,
      0
    );

  });

});


/**
 * Diagnostic ANO-14.
 *
 * Isole la latence de la passerelle
 * sans demandes concurrentes.
 *
 * Références : EF-PAI-04, EF-PAI-05.
 */
test(
  'ANO-14 | API-CRS-89 | EF-PAI-05 : paiement unique avec latence de 3000 ms',
  async () => {

    const { id, passager } =
      await preparerCourseTerminee();

    await configurerPasserelle('ok', 3000);

    const debitsAvant = structuredClone(
      await lireDebitsI3()
    );

    const r = await api<ReponsePaiement>(
      'POST',
      `/api/courses/${id}/payer`,
      {
        jeton: passager,
        corps: {
          operateur: 'ORANGE',
        },
      }
    );

    const debitsApres = await lireDebitsI3();

    console.log(
      'Paiement unique avec latence :',
      r.statut,
      JSON.stringify(r.donnees, null, 2)
    );

    console.log(
      'Débits avant :',
      JSON.stringify(debitsAvant)
    );

    console.log(
      'Débits après :',
      JSON.stringify(debitsApres)
    );

    expect(r.statut).toBe(200);

    expect(r.donnees.etat)
      .toBe('PAYEE');

    verifierDebitsI3(
      debitsAvant,
      debitsApres,
      1,
      500
    );

  },
  15000
);










