
import {
  beforeEach,
  describe,
  expect,
  test,
} from 'vitest';

import {
  api,
  reinitialiser,
  jetonAdmin,
  jetonPassager,
  jetonChauffeur,
} from '../helpers/api';

/**
 * LOT 4 - Groupe H : administration.
 *
 * Références : EF-ADM-01, EF-ADM-02,
 * EF-AUT-03 et EF-PAI-07.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Contrôle des droits d'accès.
 * - Oracle de référence.
 * - Comparaison avant/après.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0.
 */

beforeEach(reinitialiser);

type CourseAdmin = {
  id: string;
  etat: string;
  passagerNom: string;
  chauffeurNom: string | null;
  chauffeurId: string | null;
  montant: number | null;
  commission: number | null;
};

type StatistiquesAdmin = {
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

const trajetAdmin = {
  depart: { lat: 4.0511, lon: 9.7679 },
  arrivee: { lat: 4.0611, lon: 9.7779 },
};

// Création d'une course non payée.
async function creerCourseAdmin() {

  const passager = await jetonPassager();

  const r = await api<CourseAdmin>(
    'POST',
    '/api/courses',
    {
      jeton: passager,
      corps: trajetAdmin,
    }
  );

  expect(r.statut).toBe(201);
  expect(r.donnees.etat).toBe('DEMANDEE');

  const id = r.donnees.id;

  if (typeof id !== 'string' || !id) {
    throw new Error('Identifiant de course absent');
  }

  return { id, passager };
}

// Lecture des statistiques administrateur.
async function lireStatistiques(jeton: string) {

  const r = await api<StatistiquesAdmin>(
    'GET',
    '/api/admin/stats',
    { jeton }
  );

  expect(r.statut).toBe(200);

  return r.donnees;
}

// Prépare et paie une course de 500 FCFA.
async function payerCourseAdmin() {

  const { id, passager } =
    await creerCourseAdmin();

  const attribution = await api<CourseAdmin>(
    'POST',
    `/api/courses/${id}/attribuer`,
    { jeton: passager }
  );

  expect(attribution.statut).toBe(200);
  expect(attribution.donnees.etat).toBe('ACCEPTEE');

  const chauffeurId =
    attribution.donnees.chauffeurId;

  if (typeof chauffeurId !== 'string') {
    throw new Error('Chauffeur assigné absent');
  }

  const chauffeur =
    await jetonChauffeur(chauffeurId);

  const arrivee = await api<CourseAdmin>(
    'POST',
    `/api/courses/${id}/arriver`,
    { jeton: chauffeur }
  );

  expect(arrivee.statut).toBe(200);
  expect(arrivee.donnees.etat).toBe('ARRIVEE');

  const demarrage = await api<CourseAdmin>(
    'POST',
    `/api/courses/${id}/demarrer`,
    { jeton: chauffeur }
  );

  expect(demarrage.statut).toBe(200);
  expect(demarrage.donnees.etat).toBe('EN_COURS');

  const fin = await api<CourseAdmin>(
    'POST',
    `/api/courses/${id}/terminer`,
    {
      jeton: chauffeur,
      corps: {
        trace: [
          { lat: 4.0511, lon: 9.7679 },
          { lat: 4.0521, lon: 9.7679 },
        ],
        attenteSec: 0,
      },
    }
  );

  expect(fin.statut).toBe(200);
  expect(fin.donnees.etat).toBe('TERMINEE');
  expect(fin.donnees.montant).toBe(500);

  const passerelle = await api(
    'POST',
    '/api/test/passerelle',
    {
      corps: {
        mode: 'ok',
        latenceMs: 0,
      },
    }
  );

  expect(passerelle.statut).toBe(200);

  const paiement = await api<CourseAdmin>(
    'POST',
    `/api/courses/${id}/payer`,
    {
      jeton: passager,
      corps: { operateur: 'ORANGE' },
    }
  );

  expect(paiement.statut).toBe(200);
  expect(paiement.donnees.etat).toBe('PAYEE');
  expect(paiement.donnees.commission).toBe(75);

  return { id, chauffeurId };
}


describe('LOT 4 - Administration des courses', () => {

  // H1 - Accès administrateur.

  test('API-ADM-01 | EF-ADM-01 : liste des courses', async () => {

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses',
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(Array.isArray(r.donnees)).toBe(true);

    // Course payée prévue par les données du CDC.
    expect(r.donnees).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'crs-demo-1',
          etat: 'PAYEE',
        }),
      ])
    );

  });


  // H2 - Authentification et autorisation.

  test('API-ADM-02 | EF-AUT-03 : liste sans jeton', async () => {

    const r = await api(
      'GET',
      '/api/admin/courses'
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-03 | EF-AUT-03 : liste avec jeton invalide', async () => {

    const r = await api(
      'GET',
      '/api/admin/courses',
      { jeton: 'jeton-invalide' }
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-04 | EF-ADM-01 : liste interdite au passager', async () => {

    const jeton = await jetonPassager();

    const r = await api(
      'GET',
      '/api/admin/courses',
      { jeton }
    );

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-05 | EF-ADM-01 : liste interdite au chauffeur', async () => {

    const jeton =
      await jetonChauffeur('chf-1');

    const r = await api(
      'GET',
      '/api/admin/courses',
      { jeton }
    );

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });


  // H3 - Filtrage par état.

  test('API-ADM-06 | EF-ADM-01 : filtre PAYEE', async () => {

    const { id } = await creerCourseAdmin();

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?statut=PAYEE',
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(r.donnees.length).toBeGreaterThan(0);

    expect(
      r.donnees.every(c => c.etat === 'PAYEE')
    ).toBe(true);

    expect(
      r.donnees.some(c => c.id === 'crs-demo-1')
    ).toBe(true);

    expect(
      r.donnees.some(c => c.id === id)
    ).toBe(false);

  });


  test('API-ADM-07 | EF-ADM-01 : filtre DEMANDEE', async () => {

    const { id } = await creerCourseAdmin();

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?statut=DEMANDEE',
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(r.donnees.length).toBeGreaterThan(0);

    expect(
      r.donnees.every(c => c.etat === 'DEMANDEE')
    ).toBe(true);

    expect(
      r.donnees.some(c => c.id === id)
    ).toBe(true);

    expect(
      r.donnees.some(c => c.id === 'crs-demo-1')
    ).toBe(false);

  });


  // H4 - Recherche par nom.

  test('API-ADM-08 | EF-ADM-01 : recherche par nom du passager', async () => {

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?q=Mbarga',
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(r.donnees.length).toBeGreaterThan(0);

    expect(
      r.donnees.some(c => c.id === 'crs-demo-1')
    ).toBe(true);

    expect(
      r.donnees.every(c =>
        c.passagerNom.toLowerCase().includes('mbarga') ||
        (c.chauffeurNom ?? '')
          .toLowerCase()
          .includes('mbarga')
      )
    ).toBe(true);

  });


  test('API-ADM-09 | EF-ADM-01 : recherche insensible à la casse', async () => {

    const jeton = await jetonAdmin();

    const minuscule = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?q=mbarga',
      { jeton }
    );

    const majuscule = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?q=MBARGA',
      { jeton }
    );

    expect(minuscule.statut).toBe(200);
    expect(majuscule.statut).toBe(200);

    expect(minuscule.donnees.length)
      .toBeGreaterThan(0);

    const idsMinuscules = minuscule.donnees
      .map(c => c.id)
      .sort();

    const idsMajuscules = majuscule.donnees
      .map(c => c.id)
      .sort();

    expect(idsMajuscules)
      .toEqual(idsMinuscules);

  });


  test('API-ADM-10 | EF-ADM-01 : recherche sans correspondance', async () => {

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?q=NomInexistantXYZ',
      { jeton }
    );

    expect(r.statut).toBe(200);
    expect(r.donnees).toEqual([]);

  });

});


describe('LOT 4 - Statistiques administrateur', () => {

  // H5 - Structure et invariant comptable.

  test('API-ADM-11 | EF-ADM-02 : statistiques administrateur', async () => {

    const jeton = await jetonAdmin();

    const stats = await lireStatistiques(jeton);

    expect(stats).toHaveProperty(
      'nbCourses',
      expect.any(Number)
    );

    expect(stats).toHaveProperty(
      'chiffreAffaires',
      expect.any(Number)
    );

    expect(stats).toHaveProperty(
      'commissions',
      expect.any(Number)
    );

    expect(
      Array.isArray(stats.parChauffeur)
    ).toBe(true);

    const revenusNets =
      stats.parChauffeur.reduce(
        (total, c) => total + c.revenusNets,
        0
      );

    expect(stats.chiffreAffaires).toBe(
      revenusNets + stats.commissions
    );

    const courses = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?statut=PAYEE',
      { jeton }
    );

    expect(courses.statut).toBe(200);

    expect(stats.nbCourses)
      .toBe(courses.donnees.length);

    const chiffreAffaires =
      courses.donnees.reduce(
        (total, c) => total + (c.montant ?? 0),
        0
      );

    const commissions =
      courses.donnees.reduce(
        (total, c) => total + (c.commission ?? 0),
        0
      );

    expect(stats.chiffreAffaires)
      .toBe(chiffreAffaires);

    expect(stats.commissions)
      .toBe(commissions);

  });


  // H6 - Authentification et autorisation.

  test('API-ADM-12 | EF-AUT-03 : statistiques sans jeton', async () => {

    const r = await api(
      'GET',
      '/api/admin/stats'
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-13 | EF-AUT-03 : statistiques avec jeton invalide', async () => {

    const r = await api(
      'GET',
      '/api/admin/stats',
      { jeton: 'jeton-invalide' }
    );

    expect(r.statut).toBe(401);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-14 | EF-ADM-02 : statistiques interdites au passager', async () => {

    const jeton = await jetonPassager();

    const r = await api(
      'GET',
      '/api/admin/stats',
      { jeton }
    );

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });


  test('API-ADM-15 | EF-ADM-02 : statistiques interdites au chauffeur', async () => {

    const jeton =
      await jetonChauffeur('chf-1');

    const r = await api(
      'GET',
      '/api/admin/stats',
      { jeton }
    );

    expect(r.statut).toBe(403);
    expect(r.donnees).toHaveProperty('erreur');

  });


  // H7 - Seules les courses PAYEE sont comptées.

  test('API-ADM-16 | EF-ADM-02 : exclut les courses non payées', async () => {

    const jeton = await jetonAdmin();

    const avant = await lireStatistiques(jeton);

    await creerCourseAdmin();

    const apres = await lireStatistiques(jeton);

    expect(apres.nbCourses)
      .toBe(avant.nbCourses);

    expect(apres.chiffreAffaires)
      .toBe(avant.chiffreAffaires);

    expect(apres.commissions)
      .toBe(avant.commissions);

  });


  // H8 - Exactitude des variations après paiement.

  test('API-ADM-17 | EF-ADM-02 : mise à jour après paiement', async () => {

    const jeton = await jetonAdmin();

    const avant = await lireStatistiques(jeton);

    const { chauffeurId } =
      await payerCourseAdmin();

    const apres = await lireStatistiques(jeton);

    expect(apres.nbCourses)
      .toBe(avant.nbCourses + 1);

    expect(apres.chiffreAffaires)
      .toBe(avant.chiffreAffaires + 500);

    expect(apres.commissions)
      .toBe(avant.commissions + 75);

    const chauffeurAvant =
      avant.parChauffeur.find(
        c => c.id === chauffeurId
      );

    const chauffeurApres =
      apres.parChauffeur.find(
        c => c.id === chauffeurId
      );

    if (!chauffeurApres) {
      throw new Error(
        'Chauffeur absent des statistiques'
      );
    }

    expect(chauffeurApres.nbCourses).toBe(
      (chauffeurAvant?.nbCourses ?? 0) + 1
    );

    // Revenu net = 500 - 75 = 425 FCFA.
    expect(chauffeurApres.revenusNets).toBe(
      (chauffeurAvant?.revenusNets ?? 0) + 425
    );

    const revenusNets =
      apres.parChauffeur.reduce(
        (total, c) => total + c.revenusNets,
        0
      );

    expect(apres.chiffreAffaires).toBe(
      revenusNets + apres.commissions
    );

  });

});


/**
 * LOT 4 - Groupe I1 : recherche administrateur.
 *
 * Référence : EF-ADM-01.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Comparaison des résultats.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0.
 */

describe('LOT 4 - Recherche administrateur complémentaire', () => {

  // I1.1 - Recherche par nom du chauffeur.

  test('API-ADM-18 | EF-ADM-01 : recherche par chauffeur', async () => {

    const { id, chauffeurId } =
      await payerCourseAdmin();

    const chauffeur = await api<{ nom: string }>(
      'GET',
      `/api/chauffeurs/${chauffeurId}`
    );

    expect(chauffeur.statut).toBe(200);

    const nom = chauffeur.donnees.nom;

    expect(typeof nom).toBe('string');
    expect(nom.length).toBeGreaterThan(0);

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(nom)}`,
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(
      r.donnees.some(c => c.id === id)
    ).toBe(true);

    expect(
      r.donnees.every(c =>
        c.passagerNom.toLowerCase()
          .includes(nom.toLowerCase()) ||
        (c.chauffeurNom ?? '').toLowerCase()
          .includes(nom.toLowerCase())
      )
    ).toBe(true);

  });


  // I1.2 - Recherche insensible à la casse.

  test('API-ADM-19 | EF-ADM-01 : recherche chauffeur insensible à la casse', async () => {

    const { id, chauffeurId } =
      await payerCourseAdmin();

    const chauffeur = await api<{ nom: string }>(
      'GET',
      `/api/chauffeurs/${chauffeurId}`
    );

    expect(chauffeur.statut).toBe(200);

    const nom = chauffeur.donnees.nom;

    const jeton = await jetonAdmin();

    const minuscule = await api<CourseAdmin[]>(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(nom.toLowerCase())}`,
      { jeton }
    );

    const majuscule = await api<CourseAdmin[]>(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(nom.toUpperCase())}`,
      { jeton }
    );

    expect(minuscule.statut).toBe(200);
    expect(majuscule.statut).toBe(200);

    const idsMinuscules = minuscule.donnees
      .map(c => c.id)
      .sort();

    const idsMajuscules = majuscule.donnees
      .map(c => c.id)
      .sort();

    expect(idsMinuscules).toContain(id);

    expect(idsMajuscules)
      .toEqual(idsMinuscules);

  });


  // I1.3 - Valeurs limites du paramètre q.

  test.each([
    {
      idTest: 'API-ADM-20',
      longueur: 49,
      attendu: 200,
    },
    {
      idTest: 'API-ADM-21',
      longueur: 50,
      attendu: 200,
    },
    {
      idTest: 'API-ADM-22',
      longueur: 51,
      attendu: 400,
    },
  ])(
    '$idTest | EF-ADM-01 : recherche de $longueur caractères',
    async ({ longueur, attendu }) => {

      const jeton = await jetonAdmin();

      const q = 'a'.repeat(longueur);

      const r = await api(
        'GET',
        `/api/admin/courses?q=${encodeURIComponent(q)}`,
        { jeton }
      );

      expect(
        r.statut,
        JSON.stringify(r.donnees)
      ).toBe(attendu);

      if (attendu === 400) {
        expect(r.donnees)
          .toHaveProperty('erreur');
      } else {
        expect(r.donnees).toEqual([]);
      }

    }
  );


  // I1.4 - Recherche littérale.

  test('API-ADM-23 | EF-ADM-01 : traite le point comme du texte', async () => {

    const jeton = await jetonAdmin();

    const reference = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses',
      { jeton }
    );

    expect(reference.statut).toBe(200);

    const q = '.';

    const idsAttendus = reference.donnees
      .filter(c =>
        c.passagerNom.includes(q) ||
        (c.chauffeurNom ?? '').includes(q)
      )
      .map(c => c.id)
      .sort();

    const r = await api<CourseAdmin[]>(
      'GET',
      `/api/admin/courses?q=${encodeURIComponent(q)}`,
      { jeton }
    );

    expect(r.statut).toBe(200);

    const idsObserves = r.donnees
      .map(c => c.id)
      .sort();

    expect(idsObserves)
      .toEqual(idsAttendus);

  });


  // I1.5 - Combinaison des critères.

  test('API-ADM-24 | EF-ADM-01 : combine état et nom', async () => {

    const { id } = await creerCourseAdmin();

    const jeton = await jetonAdmin();

    const r = await api<CourseAdmin[]>(
      'GET',
      '/api/admin/courses?statut=PAYEE&q=Mbarga',
      { jeton }
    );

    expect(r.statut).toBe(200);

    expect(
      r.donnees.some(c => c.id === 'crs-demo-1')
    ).toBe(true);

    expect(
      r.donnees.some(c => c.id === id)
    ).toBe(false);

    expect(
      r.donnees.every(c =>
        c.etat === 'PAYEE' &&
        (
          c.passagerNom.toLowerCase()
            .includes('mbarga') ||
          (c.chauffeurNom ?? '').toLowerCase()
            .includes('mbarga')
        )
      )
    ).toBe(true);

  });

});
