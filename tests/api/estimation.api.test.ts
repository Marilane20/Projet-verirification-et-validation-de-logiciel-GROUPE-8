/**
 * EXEMPLE — test d'API (niveau intégration, séance 12).
 * Les gestionnaires de routes sont appelés en processus avec le dépôt en mémoire.
 */
import { beforeEach, describe, expect, test } from 'vitest';
import { api, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

describe('POST /api/estimations', () => {
  test('renvoie une distance et un montant pour une course dans Douala', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: { depart: { lat: 4.0511, lon: 9.7679 }, arrivee: { lat: 4.0612, lon: 9.7861 } },
      maintenant: '2026-11-23T09:00:00Z',
    });
    expect(r.statut).toBe(200);
    expect(r.donnees.distanceM).toBeGreaterThan(0);
    expect(r.donnees.montant % 25).toBe(0);
  });

  test('refuse des coordonnées invalides', async () => {
    const r = await api('POST', '/api/estimations', { corps: { depart: { lat: 95, lon: 9 }, arrivee: { lat: 4, lon: 9 } } });
    expect(r.statut).toBe(400);
  });
});


/**
 * LOT 4 - Tests de conformité API
 * Référence : Cahier des charges BendSkin Go v1.0
 * F3 - Estimation d'une course
 *
 * Groupe A : cas nominaux et contenu des réponses.
 */
describe('LOT 4 - Conformité API des estimations', () => {

  const estimationNulle = {
    depart: { lat: 4.0511, lon: 9.7679 },
    arrivee: { lat: 4.0511, lon: 9.7679 },
    attenteSec: 0,
    heure: '2026-11-23T10:00:00+01:00',
  };

  const estimationMeridien = {
    depart: { lat: 4.05, lon: 9.76 },
    arrivee: { lat: 4.07, lon: 9.76 },
    attenteSec: 0,
    heure: '2026-11-23T10:00:00+01:00',
  };

  test('API-EST-03 | F3 : estimation accessible sans authentification', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationNulle,
    });

    expect(r.statut).toBe(200);
  });

  test('API-EST-04 | EF-TAR-01 et 02 : distance nulle pour deux points identiques', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationNulle,
    });

    expect(r.statut).toBe(200);
    expect(r.donnees.distanceM).toBe(0);
  });

  test('API-EST-05 | EF-TAR-07 : applique le montant minimum de 500 FCFA', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationNulle,
    });

    expect(r.statut).toBe(200);
    expect(r.donnees.montant).toBe(500);
  });

  test('API-EST-06 | EF-TAR-09 : vérifie le contenu de la réponse', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationNulle,
    });

    expect(r.statut).toBe(200);

    expect(r.donnees).toMatchObject({
      distanceM: 0,
      montant: 500,
      detail: {
        tranches: 0,
        minutesAttente: 0,
        nuit: false,
      },
    });
  });

  test('API-EST-07 | EF-TAR-01 et 02 : calcule une distance estimée de 2780 m', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationMeridien,
    });

    expect(r.statut).toBe(200);

    // Oracle indépendant :
    // distance réelle = R × 0,02 × PI / 180
    // distance estimée = arrondi(2223,8985 × 1,25)
    expect(r.donnees.distanceM).toBe(2780);
  });

  test('API-EST-08 | EF-TAR-03, 05 et 07 : calcule un tarif de 600 FCFA', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: estimationMeridien,
    });

    expect(r.statut).toBe(200);
    expect(r.donnees.detail.tranches).toBe(4);
    expect(r.donnees.montant).toBe(600);
  });

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe B : validation des données d'entrée.
 *
 * Références : CDC v1.0, F3, EF-TAR-08 et section 4.
 * Techniques : classes d'équivalence et valeurs limites.
 */
describe('LOT 4 - Validation des entrées des estimations', () => {

  const corpsValide = {
    depart: { lat: 4.0511, lon: 9.7679 },
    arrivee: { lat: 4.0511, lon: 9.7679 },
    attenteSec: 0,
    heure: '2026-11-23T10:00:00+01:00',
  };

  // B1 - Coordonnées invalides : EF-TAR-08
  test.each([
    {
      id: 'API-EST-09',
      champ: 'depart',
      position: { lat: 90.0001, lon: 9.7679 },
    },
    {
      id: 'API-EST-10',
      champ: 'depart',
      position: { lat: -90.0001, lon: 9.7679 },
    },
    {
      id: 'API-EST-11',
      champ: 'depart',
      position: { lat: 4.0511, lon: 180.0001 },
    },
    {
      id: 'API-EST-12',
      champ: 'depart',
      position: { lat: 4.0511, lon: -180.0001 },
    },
    {
      id: 'API-EST-13',
      champ: 'arrivee',
      position: { lat: 90.0001, lon: 9.7679 },
    },
    {
      id: 'API-EST-14',
      champ: 'arrivee',
      position: { lat: -90.0001, lon: 9.7679 },
    },
    {
      id: 'API-EST-15',
      champ: 'arrivee',
      position: { lat: 4.0511, lon: 180.0001 },
    },
    {
      id: 'API-EST-16',
      champ: 'arrivee',
      position: { lat: 4.0511, lon: -180.0001 },
    },
  ])(
    '$id | EF-TAR-08 : refuse les coordonnées invalides de $champ ($position)',
    async ({ champ, position }) => {
      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsValide,
          [champ]: position,
        },
      });

      expect(r.statut).toBe(400);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');
    }
  );

  // B2 - Attentes invalides : F3 et EF-TAR-08
  test.each([
    {
      id: 'API-EST-17',
      attenteSec: -1,
    },
    {
      id: 'API-EST-18',
      attenteSec: 1.5,
    },
  ])(
    '$id | EF-TAR-08 : refuse une attente de $attenteSec secondes',
    async ({ attenteSec }) => {
      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsValide,
          attenteSec,
        },
      });

      expect(r.statut).toBe(400);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');
    }
  );

  // B3 - Coordonnées aux bornes valides
  test.each([
    {
      id: 'API-EST-19',
      position: { lat: -90, lon: 9.7679 },
    },
    {
      id: 'API-EST-20',
      position: { lat: 90, lon: 9.7679 },
    },
    {
      id: 'API-EST-21',
      position: { lat: 4.0511, lon: -180 },
    },
    {
      id: 'API-EST-22',
      position: { lat: 4.0511, lon: 180 },
    },
  ])(
    '$id | EF-TAR-08 : accepte les coordonnées limites $position',
    async ({ position }) => {
      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsValide,
          depart: position,
          arrivee: position,
        },
      });

      expect(r.statut).toBe(200);
      expect(r.donnees.distanceM).toBe(0);
      expect(r.donnees.montant).toBe(500);
    }
  );

  // B4 - Valeur par défaut de l'attente : F3
  test('API-EST-23 | F3 : utilise une attente nulle par défaut', async () => {
    const r = await api('POST', '/api/estimations', {
      corps: {
        depart: corpsValide.depart,
        arrivee: corpsValide.arrivee,
        heure: corpsValide.heure,
      },
    });

    expect(r.statut).toBe(200);
    expect(r.donnees.detail.minutesAttente).toBe(0);
    expect(r.donnees.montant).toBe(500);
  });

});



/**
 * LOT 4 - Tests de conformité API
 * Groupe C : valeurs limites de distance.
 *
 * Références : EF-TAR-01, EF-TAR-02, EF-TAR-03,
 * EF-TAR-05, EF-TAR-07 et EF-TAR-08.
 *
 * Techniques : valeurs limites et oracle par construction.
 */
describe('LOT 4 - Valeurs limites de distance', () => {

  const RAYON_TERRESTRE = 6_371_000;
  const COEFFICIENT_DETOUR = 1.25;

  const depart = {
    lat: 4.0511,
    lon: 9.7679,
  };

  /**
   * Construit des coordonnées GPS sur un même méridien
   * pour obtenir une distance estimée connue.
   *
   * Oracle indépendant du code métier de BendSkin Go.
   */
  function corpsPourDistance(distanceEstimee: number) {
    const deltaLatitude =
      (distanceEstimee * 180) /
      (COEFFICIENT_DETOUR * RAYON_TERRESTRE * Math.PI);

    return {
      depart,
      arrivee: {
        lat: depart.lat + deltaLatitude,
        lon: depart.lon,
      },
      attenteSec: 0,
      heure: '2026-11-23T10:00:00+01:00',
    };
  }

  // C1 - Limites des tranches et distance maximale.
  test.each([
    { id: 'API-EST-24', distance: 999, tranches: 0, montant: 500 },
    { id: 'API-EST-25', distance: 1000, tranches: 0, montant: 500 },
    { id: 'API-EST-26', distance: 1001, tranches: 1, montant: 500 },

    { id: 'API-EST-27', distance: 1499, tranches: 1, montant: 500 },
    {// id: 'API-EST-28', distance: 1500, tranches: 1, montant: 500
      id: 'ANO-01 | API-EST-28', distance: 1500, tranches: 1, montant: 500 
      },
    { id: 'API-EST-29', distance: 1501, tranches: 2, montant: 500 },

    { id: 'API-EST-30', distance: 1999, tranches: 2, montant: 500 },
    { //id: 'API-EST-31', distance: 2000, tranches: 2, montant: 500
      id: 'ANO-01 | API-EST-31', distance: 2000, tranches: 2, montant: 500 
       },
    { id: 'API-EST-32', distance: 2001, tranches: 3, montant: 525 },

    { id: 'API-EST-33', distance: 29999, tranches: 58, montant: 4650 },
    { //id: 'API-EST-34', distance: 30000, tranches: 58, montant: 4650 
      id: 'ANO-01 | API-EST-34', distance: 30000, tranches: 58, montant: 4650},
  ])(
    '$id | EF-TAR-02, 03, 07, 08 : estimation de $distance m',
    async ({ distance, tranches, montant }) => {
      const r = await api('POST', '/api/estimations', {
        corps: corpsPourDistance(distance),
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: distance,
        montant,
        detail: {
          tranches,
          minutesAttente: 0,
          nuit: false,
        },
      });
    }
  );

  // C2 - Distances hors zone : EF-TAR-08.
  test.each([
    { id: 'API-EST-35', distance: 30001 },
    { id: 'API-EST-36', distance: 50000 },
  ])(
    '$id | EF-TAR-08 : refuse une distance de $distance m',
    async ({ distance }) => {
      const r = await api('POST', '/api/estimations', {
        corps: corpsPourDistance(distance),
      });

      expect(r.statut).toBe(422);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');
    }
  );

  // C3 - Propriété de symétrie : EF-TAR-01 et EF-TAR-02.
  test('API-EST-37 | EF-TAR-01 et 02 : symétrie de la distance estimée', async () => {

    const corps = corpsPourDistance(2780);

    const aller = await api('POST', '/api/estimations', {
      corps,
    });

    const retour = await api('POST', '/api/estimations', {
      corps: {
        ...corps,
        depart: corps.arrivee,
        arrivee: corps.depart,
      },
    });

    expect(aller.statut).toBe(200);
    expect(retour.statut).toBe(200);

    expect(aller.donnees.distanceM).toBe(2780);
    expect(retour.donnees.distanceM).toBe(aller.donnees.distanceM);
    expect(retour.donnees.montant).toBe(aller.donnees.montant);
    expect(retour.donnees.detail).toMatchObject({
      tranches: 4,
      minutesAttente: 0,
      nuit: false,
    });
  });

});



/**
 * LOT 4 - Tests de conformité API
 * Groupe D : valeurs limites de l'attente.
 *
 * Références : EF-TAR-04, EF-TAR-05,
 * EF-TAR-07 et EF-TAR-09.
 *
 * Techniques : classes d'équivalence,
 * valeurs limites et oracle par référence.
 */
describe('LOT 4 - Valeurs limites de l’attente', () => {

  // Distance estimée connue : 2780 m.
  // Nombre de tranches : 4.
  // Tarif en journée sans attente : 600 FCFA.
  const corpsValide = {
    depart: { lat: 4.05, lon: 9.76 },
    arrivee: { lat: 4.07, lon: 9.76 },
    heure: '2026-11-23T10:00:00+01:00',
  };


test.each([
  // Classe : attente gratuite.
  { id: 'API-EST-38', attente: 0, minutes: 0, montant: 600 },
  { id: 'API-EST-39', attente: 1, minutes: 0, montant: 600 },

  // Frontière de la franchise.
  { id: 'ANO-02 | API-EST-40', attente: 179, minutes: 0, montant: 600 },
  { id: 'ANO-02 | API-EST-41', attente: 180, minutes: 0, montant: 600 },
  { id: 'ANO-02 | API-EST-42', attente: 181, minutes: 1, montant: 625 },

  // Frontière de la première minute facturée.
  { id: 'ANO-02 | API-EST-43', attente: 239, minutes: 1, montant: 625 },
  { id: 'ANO-02 | API-EST-44', attente: 240, minutes: 1, montant: 625 },
  { id: 'ANO-02 | API-EST-45', attente: 241, minutes: 2, montant: 650 },

  // Frontière de la deuxième minute facturée.
  { id: 'ANO-02 | API-EST-46', attente: 299, minutes: 2, montant: 650 },
  { id: 'ANO-02 | API-EST-47', attente: 300, minutes: 2, montant: 650 },
  { id: 'ANO-02 | API-EST-48', attente: 301, minutes: 3, montant: 675 },

  // Attentes prolongées.
  { id: 'ANO-02 | API-EST-49', attente: 600, minutes: 7, montant: 775 },
  { id: 'ANO-02 | API-EST-50', attente: 3600, minutes: 57, montant: 2025 },
])

  (
    '$id | EF-TAR-04, 05, 07 : facture correctement une attente de $attente secondes',
    async ({ attente, minutes, montant }) => {

      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsValide,
          attenteSec: attente,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 2780,
        montant,
        detail: {
          tranches: 4,
          minutesAttente: minutes,
          nuit: false,
        },
      });

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe D bis : cohérence des estimations successives.
 *
 * Références : CDC v1.0, F3,
 * EF-TAR-04, EF-TAR-05, EF-TAR-09.
 *
 * Technique : tests métamorphiques.
 *
 * Objectif : vérifier que la modification de l'attente
 * est prise en compte entre deux requêtes successives.
 */
describe('LOT 4 - Cohérence du cache des estimations', () => {

  const RAYON_TERRESTRE = 6_371_000;
  const COEFFICIENT_DETOUR = 1.25;

  test.each([
    {
      id: 'API-EST-51',
      distance: 2810,
      attenteA: 180,
      attenteB: 181,
    },
    {
      id: 'API-EST-52',
      distance: 2850,
      attenteA: 240,
      attenteB: 241,
    },
    {
      id: 'API-EST-53',
      distance: 2890,
      attenteA: 300,
      attenteB: 301,
    },
  ])(
    '$id | EF-TAR-04 et 05 : distingue les attentes de $attenteA et $attenteB secondes',
    async ({ distance, attenteA, attenteB }) => {

      const depart = {
        lat: 4.0511,
        lon: 9.7679,
      };

      const deltaLatitude =
        (distance * 180) /
        (COEFFICIENT_DETOUR * RAYON_TERRESTRE * Math.PI);

      const corpsCommun = {
        depart,
        arrivee: {
          lat: depart.lat + deltaLatitude,
          lon: depart.lon,
        },
        heure: '2026-11-23T10:00:00+01:00',
      };

      // Première estimation : A.
      const a = await api('POST', '/api/estimations', {
        corps: {
          ...corpsCommun,
          attenteSec: attenteA,
        },
      });

      // Deuxième estimation : B.
      const b = await api('POST', '/api/estimations', {
        corps: {
          ...corpsCommun,
          attenteSec: attenteB,
        },
      });

      // Troisième estimation : répétition de A.
      const aBis = await api('POST', '/api/estimations', {
        corps: {
          ...corpsCommun,
          attenteSec: attenteA,
        },
      });

      // Vérification des statuts HTTP.
      expect(a.statut).toBe(200);
      expect(b.statut).toBe(200);
      expect(aBis.statut).toBe(200);

      // Les distances ne doivent pas changer.
      expect(a.donnees.distanceM).toBe(distance);
      expect(b.donnees.distanceM).toBe(distance);

      // Relation métamorphique sur les minutes.
      expect(
        b.donnees.detail.minutesAttente -
        a.donnees.detail.minutesAttente
      ).toBe(1);

      // Relation métamorphique sur le montant.
      expect(
        b.donnees.montant - a.donnees.montant
      ).toBe(25);

      // Une même requête doit produire le même résultat.
      expect(aBis.donnees).toMatchObject({
        distanceM: a.donnees.distanceM,
        montant: a.donnees.montant,
        detail: {
          tranches: a.donnees.detail.tranches,
          minutesAttente: a.donnees.detail.minutesAttente,
          nuit: a.donnees.detail.nuit,
        },
      });

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe E : majoration nocturne et fuseau horaire.
 *
 * Références : EF-TAR-05, EF-TAR-06,
 * EF-TAR-07, EF-TAR-09 et ENF-HOR-01.
 *
 * Techniques : valeurs limites, classes d'équivalence
 * et test métamorphique.
 */
describe('LOT 4 - Majoration nocturne et fuseau horaire', () => {

  // Distance estimée : 2780 m.
  // Nombre de tranches : 4.
  // Attente : 0 seconde.
  // Tarif de jour : 600 FCFA.
  // Tarif de nuit : 800 FCFA.

  const corpsCommun = {
    depart: { lat: 4.05, lon: 9.76 },
    arrivee: { lat: 4.07, lon: 9.76 },
    attenteSec: 0,
  };

  // E1 - Frontières du tarif nocturne.
  test.each([
    {
      id: 'API-EST-54',
      heure: '2026-11-23T21:59:59+01:00',
      nuit: false,
      montant: 600,
    },
    {
      id: 'ANO-03 | API-EST-55',
      heure: '2026-11-23T22:00:00+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'ANO-03 | API-EST-56',
      heure: '2026-11-23T22:00:01+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-57',
      heure: '2026-11-23T23:59:59+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-58',
      heure: '2026-11-24T00:00:00+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-59',
      heure: '2026-11-24T00:00:01+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-60',
      heure: '2026-11-24T05:59:59+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'ANO-03 | API-EST-61',
      heure: '2026-11-24T06:00:00+01:00',
      nuit: false,
      montant: 600,
    },
    {
      id: 'ANO-03 | API-EST-62',
      heure: '2026-11-24T06:00:01+01:00',
      nuit: false,
      montant: 600,
    },
    {
      id: 'API-EST-63',
      heure: '2026-11-24T12:00:00+01:00',
      nuit: false,
      montant: 600,
    },
  ])(
    '$id | EF-TAR-06 et 07 : applique le tarif correspondant à $heure',
    async ({ heure, nuit, montant }) => {

      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsCommun,
          heure,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 2780,
        montant,
        detail: {
          tranches: 4,
          minutesAttente: 0,
          nuit,
        },
      });

    }
  );

  // E2 - Conversion UTC vers l'heure de Douala.
  test.each([
    {
      id: 'API-EST-64',
      heure: '2026-11-23T20:59:59Z',
      nuit: false,
      montant: 600,
    },
    {
      id: 'ANO-03 | API-EST-65',
      heure: '2026-11-23T21:00:00Z',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-66',
      heure: '2026-11-24T04:59:59Z',
      nuit: true,
      montant: 800,
    },
    {
      id: 'ANO-03 | API-EST-67',
      heure: '2026-11-24T05:00:00Z',
      nuit: false,
      montant: 600,
    },
  ])(
    '$id | ENF-HOR-01 : interprète correctement l’heure UTC $heure à Douala',
    async ({ heure, nuit, montant }) => {

      const r = await api('POST', '/api/estimations', {
        corps: {
          ...corpsCommun,
          heure,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 2780,
        montant,
        detail: {
          tranches: 4,
          minutesAttente: 0,
          nuit,
        },
      });

    }
  );

  // E3 - Équivalence de deux représentations
  // ISO 8601 du même instant.
  test('ANO-03 | API-EST-68 | ENF-HOR-01 : un même instant produit le même tarif', async () => {

    const local = await api('POST', '/api/estimations', {
      corps: {
        ...corpsCommun,
        heure: '2026-11-23T22:00:00+01:00',
      },
    });

    const utc = await api('POST', '/api/estimations', {
      corps: {
        ...corpsCommun,
        heure: '2026-11-23T21:00:00Z',
      },
    });

    expect(local.statut).toBe(200);
    expect(utc.statut).toBe(200);

    const attendu = {
      distanceM: 2780,
      montant: 800,
      detail: {
        tranches: 4,
        minutesAttente: 0,
        nuit: true,
      },
    };

    expect(local.donnees).toMatchObject(attendu);
    expect(utc.donnees).toMatchObject(attendu);

  });

});


/**
 * LOT 4 - Tests complémentaires de diagnostic.
 *
 * Objectif : caractériser un éventuel décalage
 * de la période nocturne.
 *
 * Références : EF-TAR-06, EF-TAR-07,
 * EF-TAR-09 et ENF-HOR-01.
 */
describe('LOT 4 - Diagnostic du fuseau horaire', () => {

  test.each([
    {
      id: 'ANO-03 | API-EST-69',
      heure: '2026-11-23T22:30:00+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'ANO-03 | API-EST-70',
      heure: '2026-11-23T22:59:59+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'API-EST-71',
      heure: '2026-11-23T23:00:00+01:00',
      nuit: true,
      montant: 800,
    },
    {
      id: 'ANO-03 | API-EST-72',
      heure: '2026-11-24T06:30:00+01:00',
      nuit: false,
      montant: 600,
    },
    {
      id: 'ANO-03 | API-EST-73',
      heure: '2026-11-24T06:59:59+01:00',
      nuit: false,
      montant: 600,
    },
    {
      id: 'API-EST-74',
      heure: '2026-11-24T07:00:00+01:00',
      nuit: false,
      montant: 600,
    },
  ])(
    '$id | EF-TAR-06 et ENF-HOR-01 : tarif à $heure',
    async ({ id, heure, nuit, montant }) => {

      // Trajet distinct pour chaque scénario afin
      // de limiter les interactions avec le cache.
      const numero = Number(id.split('-').pop());

      const latitude = 4.05 + (numero - 69) * 0.001;

      const r = await api('POST', '/api/estimations', {
        corps: {
          depart: {
            lat: latitude,
            lon: 9.76,
          },
          arrivee: {
            lat: latitude + 0.02,
            lon: 9.76,
          },
          attenteSec: 0,
          heure,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 2780,
        montant,
        detail: {
          tranches: 4,
          minutesAttente: 0,
          nuit,
        },
      });

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe F : arrondis, minimum et heure par défaut.
 *
 * Références : F3, EF-TAR-02, EF-TAR-03,
 * EF-TAR-05, EF-TAR-06, EF-TAR-07 et EF-TAR-09.
 *
 * Techniques : classes d'équivalence,
 * oracle indépendant et combinaison de règles métier.
 */
describe('LOT 4 - Arrondis, minimum et heure par défaut', () => {

  const RAYON_TERRESTRE = 6_371_000;
  const COEFFICIENT_DETOUR = 1.25;

  // F1 - Ordre des opérations tarifaires.
  test.each([
    {
      id: 'ANO-04 | API-EST-75',
      distance: 0,
      tranches: 0,
      montant: 500,
    },
    {
      id: 'API-EST-76',
      distance: 1200,
      tranches: 1,
      montant: 500,
    },
    {
      id: 'API-EST-77',
      distance: 1700,
      tranches: 2,
      montant: 600,
    },
    {
      id: 'API-EST-78',
      distance: 2200,
      tranches: 3,
      montant: 700,
    },
    {
      id: 'API-EST-79',
      distance: 3700,
      tranches: 6,
      montant: 975,
    },
  ])(
    '$id | EF-TAR-06 et 07 : arrondi et minimum nocturne pour $distance m',
    async ({ distance, tranches, montant }) => {

      const depart = {
        lat: 4.08,
        lon: 9.78,
      };

      const deltaLatitude =
        (distance * 180) /
        (COEFFICIENT_DETOUR * RAYON_TERRESTRE * Math.PI);

      const r = await api('POST', '/api/estimations', {
        corps: {
          depart,
          arrivee: {
            lat: depart.lat + deltaLatitude,
            lon: depart.lon,
          },
          attenteSec: 0,
          heure: '2026-11-25T23:30:00+01:00',
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: distance,
        montant,
        detail: {
          tranches,
          minutesAttente: 0,
          nuit: true,
        },
      });

    }
  );

  // F2 - Utilisation de l'heure courante par défaut.
  test.each([
    {
      id: 'API-EST-80',
      maintenant: '2026-11-25T10:00:00+01:00',
      latitude: 4.09,
      nuit: false,
      montant: 600,
    },
    {
      id: 'API-EST-81',
      maintenant: '2026-11-25T23:30:00+01:00',
      latitude: 4.10,
      nuit: true,
      montant: 800,
    },
  ])(
    '$id | F3 : utilise l’heure courante lorsque heure est absente',
    async ({ maintenant, latitude, nuit, montant }) => {

      const r = await api('POST', '/api/estimations', {
        maintenant,
        corps: {
          depart: {
            lat: latitude,
            lon: 9.79,
          },
          arrivee: {
            lat: latitude + 0.02,
            lon: 9.79,
          },
          attenteSec: 0,

          // Le champ heure est volontairement absent.
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 2780,
        montant,
        detail: {
          tranches: 4,
          minutesAttente: 0,
          nuit,
        },
      });

    }
  );

});


/**
 * LOT 4 - Diagnostic de la distance nulle.
 *
 * Références : EF-TAR-01, EF-TAR-02,
 * EF-TAR-03, EF-TAR-05, EF-TAR-06,
 * EF-TAR-07 et EF-TAR-09.
 *
 * Technique : plan factoriel 2 x 2.
 *
 * Facteurs :
 * - Coordonnées géographiques.
 * - Période tarifaire (jour/nuit).
 */
describe('LOT 4 - Diagnostic de la distance nulle', () => {

  test.each([
    {
      id: 'API-EST-82',
      point: { lat: 4.0511, lon: 9.7679 },
      heure: '2026-11-26T10:00:00+01:00',
      nuit: false,
    },
    {
      id: 'API-EST-83',
      point: { lat: 4.0511, lon: 9.7679 },
      heure: '2026-11-26T23:30:00+01:00',
      nuit: true,
    },
    {
      id: 'ANO-04 | API-EST-84',
      point: { lat: 4.08, lon: 9.78 },
      heure: '2026-11-26T10:00:00+01:00',
      nuit: false,
    },
    {
      id: 'ANO-04 | API-EST-85',
      point: { lat: 4.08, lon: 9.78 },
      heure: '2026-11-26T23:30:00+01:00',
      nuit: true,
    },
  ])(
    '$id | EF-TAR-01 et 07 : distance nulle pour $point à $heure',
    async ({ point, heure, nuit }) => {

      const r = await api('POST', '/api/estimations', {
        corps: {
          depart: { ...point },
          arrivee: { ...point },
          attenteSec: 0,
          heure,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toMatchObject({
        distanceM: 0,
        montant: 500,
        detail: {
          tranches: 0,
          minutesAttente: 0,
          nuit,
        },
      });

    }
  );

});







