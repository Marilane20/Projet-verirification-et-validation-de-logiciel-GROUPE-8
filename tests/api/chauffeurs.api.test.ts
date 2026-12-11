
/**
 * LOT 4 - Tests de conformité API
 * Fonctionnalité F1 : inscription d'un chauffeur.
 *
 * Référentiel : cahier des charges BendSkin Go v1.0.
 */
import assert from 'node:assert/strict';
import { beforeEach, describe, expect, test ,vi} from 'vitest';
import { api, reinitialiser, type Reponse } from '../helpers/api';

type ReponseInscription = {
  id?: string;
  erreur?: string;
  erreurs?: Record<string, string>;
};

beforeEach(reinitialiser);

// Horloge de référence du lot 2.
const maintenant = '2026-11-23T10:00:00+01:00';

// Jeu de données nominal du lot 2.
const chauffeurValide = {
  nom: 'Paul Ngô',
  telephone: '+237688123456',
  motDePasse: 'motdepasse1',
  permis: 'LT1234567',
  plaque: 'LT 123 AB',
  dateNaissance: '1990-05-15',
  anneeMoto: 2022,
  position: {
    lat: 4.0511,
    lon: 9.7679,
  },
};

// Jeu nominal de contrôle.
// Adaptation du jeu du lot 2 pour isoler ANO-05.
const chauffeurControle = {
  ...chauffeurValide,
  nom: 'Paul Ngo',
};


/**
 * LOT 4 - Tests de conformité API
 * Groupe A : cas nominaux et contenu des réponses.
 *
 * Références : EF-CHF-01, EF-CHF-11 et CDC section 4.
 * Cas du lot 2 : F1-X05 et compléments API.
 * Risques : RIS-14 et RIS-18.
 *
 * Techniques :
 * - Classes d'équivalence valides.
 * - Variation contrôlée d'un facteur.
 * - Vérification des postconditions.
 */
describe('LOT 4 - Inscription nominale chauffeur', () => {

  // A1 - Inscription nominale du lot 2.
  test(
    'ANO-05 | API-CHF-01 | F1-X05 | EF-CHF-01 et 11 : accepte un nom accentué valide',
    async () => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: chauffeurValide,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(201);

      expect(r.donnees).toHaveProperty('id');
      expect(r.donnees.id).toBeDefined();
      expect(r.donnees.id).not.toBeNull();

    }
  );

  // A2 - Inscription nominale de contrôle.
  test(
    'API-CHF-02 | EF-CHF-11 : accepte une inscription valide sans authentification',
    async () => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: chauffeurControle,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(201);

      expect(r.donnees).toHaveProperty('id');
      expect(r.donnees.id).toBeDefined();
      expect(r.donnees.id).not.toBeNull();

    }
  );

  // A3 - Consultation publique après inscription.
  test(
    'API-CHF-03 | F1-X05 | CDC section 4 : consulte le chauffeur nouvellement créé',
    async () => {

      const creation = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: chauffeurControle,
      });

      expect(
        creation.statut,
        `Réponse création : ${JSON.stringify(creation.donnees)}`
      ).toBe(201);

      const id = creation.donnees.id;
      assert(typeof id === 'string' && id.length > 0, 'La création doit retourner un identifiant non vide');

      const consultation = await api<unknown>(
        'GET',
        `/api/chauffeurs/${encodeURIComponent(id)}`
      );

      expect(consultation.statut).toBe(200);

      expect(consultation.donnees).toMatchObject({
        id,
        nom: chauffeurControle.nom,
        plaque: chauffeurControle.plaque,
      });

    }
  );


// A4 - Vérification des postconditions observables.
// Cas du lot 2 : F1-X05 (adaptation du nom nominal).
// Référence : EF-CHF-11.
// Oracle : cahier des charges v1.0.
// Tolérance : 0.

test(
  'API-CHF-04 | F1-X05 | EF-CHF-11 : vérifie l’état initial observable du chauffeur',
  async () => {

    const creation = await api<ReponseInscription>('POST', '/api/chauffeurs', {
      maintenant,
      corps: chauffeurControle,
    });

    expect(
      creation.statut,
      `Réponse API : ${JSON.stringify(creation.donnees)}`
    ).toBe(201);

    const id = creation.donnees.id;
    assert(typeof id === 'string' && id.length > 0, 'La création doit retourner un identifiant non vide');

    const r = await api<unknown>(
      'GET',
      `/api/chauffeurs/${encodeURIComponent(id)}`
    );

    expect(r.statut).toBe(200);

    expect(r.donnees).toMatchObject({
      disponible: true,
      note: null,
      nbCourses: 0,
    });

  }
);


});


/**
 * LOT 4 - Tests de conformité API
 * Groupe B : validation du nom du chauffeur.
 *
 * Références : EF-CHF-01 et EF-CHF-09.
 * Cas du lot 2 : F1-N01 à F1-N20.
 * Risques : RIS-14 et RIS-18.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation du nom du chauffeur', () => {

  // B1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-05',
      cas: 'F1-N01',
      nom: '',
      statut: 400,
      objectif: 'nom vide',
    },
    {
      id: 'API-CHF-06',
      cas: 'F1-N02',
      nom: 'A',
      statut: 400,
      objectif: 'longueur de 1 caractère',
    },
    {
      id: 'API-CHF-07',
      cas: 'F1-N03',
      nom: 'Ab',
      statut: 201,
      objectif: 'longueur de 2 caractères',
    },
    {
      id: 'API-CHF-08',
      cas: 'F1-N04',
      nom: 'Abc',
      statut: 201,
      objectif: 'longueur de 3 caractères',
    },
    {
      id: 'API-CHF-09',
      cas: 'F1-N05',
      nom: 'A'.repeat(49),
      statut: 201,
      objectif: 'longueur de 49 caractères',
    },
    {
      id: 'API-CHF-10',
      cas: 'F1-N06',
      nom: 'A'.repeat(50),
      statut: 201,
      objectif: 'longueur de 50 caractères',
    },
    {
      id: 'API-CHF-11',
      cas: 'F1-N07',
      nom: 'A'.repeat(51),
      statut: 400,
      objectif: 'longueur de 51 caractères',
    },
    {
      id: 'ANO-05 | API-CHF-12',
      cas: 'F1-N08',
      nom: 'A'.repeat(40) + 'é'.repeat(10),
      statut: 201,
      objectif: '50 caractères avec accents',
    },
    {
      id: 'ANO-05 | API-CHF-13',
      cas: 'F1-N09',
      nom: "Hervé N'Diaye",
      statut: 201,
      objectif: 'accents et apostrophe',
    },
    {
      id: 'API-CHF-14',
      cas: 'F1-N10',
      nom: 'Jean-Paul',
      statut: 201,
      objectif: 'nom avec tiret',
    },
    {
      id: 'ANO-05 | API-CHF-15',
      cas: 'F1-N11',
      nom: 'François Ngô',
      statut: 201,
      objectif: 'nom avec cédille et accent',
    },
    {
      id: 'API-CHF-16',
      cas: 'F1-N12',
      nom: '1Paul',
      statut: 400,
      objectif: 'nom commençant par un chiffre',
    },
    {
      id: 'API-CHF-17',
      cas: 'F1-N13',
      nom: '-Paul',
      statut: 400,
      objectif: 'nom commençant par un tiret',
    },
    {
      id: 'API-CHF-18',
      cas: 'F1-N14',
      nom: ' Paul',
      statut: 400,
      objectif: 'nom commençant par un espace',
    },
    {
      id: 'API-CHF-19',
      cas: 'F1-N15',
      nom: 'Paul2',
      statut: 400,
      objectif: 'nom contenant un chiffre',
    },
    {
      id: 'API-CHF-20',
      cas: 'F1-N16',
      nom: 'Paul@Ngo',
      statut: 400,
      objectif: 'nom contenant un symbole interdit',
    },
    {
      id: 'API-CHF-21',
      cas: 'F1-N17',
      nom: '<b>Paul</b>',
      statut: 400,
      objectif: 'nom contenant des balises HTML',
    },
    {
      id: 'API-CHF-22',
      cas: 'F1-N18',
      nom: 12345,
      statut: 400,
      objectif: 'nom de type numérique',
    },
    {
      id: 'API-CHF-23',
      cas: 'F1-N19',
      nom: null,
      statut: 400,
      objectif: 'nom null',
    },
  ])(
    '$id | $cas | EF-CHF-01 et 09 : validation - $objectif',
    async ({ nom, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          nom,
        },
      });

      expect(
        r.statut,
        `Nom testé : ${JSON.stringify(nom)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty('nom');
        expect(typeof r.donnees.erreurs?.nom).toBe('string');
      }

    }
  );

  // B2 - Champ obligatoire absent.
  test(
    'API-CHF-24 | F1-N20 | EF-CHF-01 et 09 : refuse une inscription sans nom',
    async () => {

      const { nom, ...corpsSansNom } = chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansNom,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs).toHaveProperty('nom');
      expect(typeof r.donnees.erreurs?.nom).toBe('string');

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe C : validation du téléphone du chauffeur.
 *
 * Références : EF-CHF-02 et EF-CHF-09.
 * Cas du lot 2 : F1-T01 à F1-T16.
 * Risque : RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation du téléphone du chauffeur', () => {

  // C1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-25',
      cas: 'F1-T01',
      telephone: '+237688123456',
      statut: 201,
      objectif: 'numéro valide commençant par 6',
    },
    {
      id: 'API-CHF-26',
      cas: 'F1-T02',
      telephone: '+237233123456',
      statut: 201,
      objectif: 'numéro valide commençant par 2',
    },
    {
      id: 'ANO-06 | API-CHF-27',
      cas: 'F1-T03',
      telephone: '+23768812345',
      statut: 400,
      objectif: '8 chiffres après indicatif',
    },
    {
      id: 'API-CHF-28',
      cas: 'F1-T04',
      telephone: '+2376881234567',
      statut: 400,
      objectif: '10 chiffres après indicatif',
    },
    {
      id: 'API-CHF-29',
      cas: 'F1-T05',
      telephone: '+237788123456',
      statut: 400,
      objectif: 'numéro commençant par 7',
    },
    {
      id: 'API-CHF-30',
      cas: 'F1-T06',
      telephone: '+237588123456',
      statut: 400,
      objectif: 'numéro commençant par 5',
    },
    {
      id: 'API-CHF-31',
      cas: 'F1-T07',
      telephone: '+236688123456',
      statut: 400,
      objectif: 'indicatif étranger',
    },
    {
      id: 'API-CHF-32',
      cas: 'F1-T08',
      telephone: '237688123456',
      statut: 400,
      objectif: 'indicatif sans signe plus',
    },
    {
      id: 'API-CHF-33',
      cas: 'F1-T09',
      telephone: '688123456',
      statut: 400,
      objectif: 'numéro sans indicatif',
    },
    {
      id: 'API-CHF-34',
      cas: 'F1-T10',
      telephone: '00237688123456',
      statut: 400,
      objectif: 'indicatif au format 00237',
    },
    {
      id: 'API-CHF-35',
      cas: 'F1-T11',
      telephone: '+237 688123456',
      statut: 400,
      objectif: 'numéro contenant un espace',
    },
    {
      id: 'API-CHF-36',
      cas: 'F1-T12',
      telephone: '+23768812345A',
      statut: 400,
      objectif: 'numéro contenant une lettre',
    },
    {
      id: 'API-CHF-37',
      cas: 'F1-T13',
      telephone: '',
      statut: 400,
      objectif: 'numéro vide',
    },
    {
      id: 'API-CHF-38',
      cas: 'F1-T14',
      telephone: 688123456,
      statut: 400,
      objectif: 'téléphone de type numérique',
    },
    {
      id: 'API-CHF-39',
      cas: 'F1-T15',
      telephone: null,
      statut: 400,
      objectif: 'téléphone null',
    },
  ])(
    '$id | $cas | EF-CHF-02 et 09 : validation - $objectif',
    async ({ telephone, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          telephone,
        },
      });

      expect(
        r.statut,
        `Téléphone testé : ${JSON.stringify(telephone)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty('telephone');
        expect(
          typeof r.donnees.erreurs?.telephone
        ).toBe('string');
      }

    }
  );

  // C2 - Champ obligatoire absent.
  test(
    'API-CHF-40 | F1-T16 | EF-CHF-02 et 09 : refuse une inscription sans téléphone',
    async () => {

      const { telephone, ...corpsSansTelephone } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansTelephone,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs).toHaveProperty('telephone');
      expect(
        typeof r.donnees.erreurs?.telephone
      ).toBe('string');

    }
  );

});



/**
 * LOT 4 - Tests de conformité API
 * Groupe D : validation du mot de passe du chauffeur.
 *
 * Références : EF-CHF-03 et EF-CHF-09.
 * Cas du lot 2 : F1-M01 à F1-M08.
 * Risque : RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation du mot de passe du chauffeur', () => {

  // D1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-41',
      cas: 'F1-M01',
      motDePasse: '',
      statut: 400,
      objectif: 'mot de passe vide',
    },
    {
      id: 'API-CHF-42',
      cas: 'F1-M02',
      motDePasse: 'abcdefg',
      statut: 400,
      objectif: 'longueur de 7 caractères',
    },
    {
      id: 'API-CHF-43',
      cas: 'F1-M03',
      motDePasse: 'abcdefgh',
      statut: 201,
      objectif: 'longueur minimale de 8 caractères',
    },
    {
      id: 'API-CHF-44',
      cas: 'F1-M04',
      motDePasse: 'abcdefghi',
      statut: 201,
      objectif: 'longueur de 9 caractères',
    },
    {
      id: 'API-CHF-45',
      cas: 'F1-M05',
      motDePasse: '12345678',
      statut: 201,
      objectif: 'mot de passe composé uniquement de chiffres',
    },
    {
      id: 'API-CHF-46',
      cas: 'F1-M06',
      motDePasse: 12345678,
      statut: 400,
      objectif: 'mot de passe de type numérique',
    },
    {
      id: 'API-CHF-47',
      cas: 'F1-M07',
      motDePasse: null,
      statut: 400,
      objectif: 'mot de passe null',
    },
  ])(
    '$id | $cas | EF-CHF-03 et 09 : validation - $objectif',
    async ({ motDePasse, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          motDePasse,
        },
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty('motDePasse');
        expect(
          typeof r.donnees.erreurs?.motDePasse
        ).toBe('string');
      }

    }
  );

  // D2 - Champ obligatoire absent.
  test(
    'API-CHF-48 | F1-M08 | EF-CHF-03 et 09 : refuse une inscription sans mot de passe',
    async () => {

      const { motDePasse, ...corpsSansMotDePasse } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansMotDePasse,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs).toHaveProperty('motDePasse');
      expect(
        typeof r.donnees.erreurs?.motDePasse
      ).toBe('string');

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe E : validation du permis du chauffeur.
 *
 * Références : EF-CHF-04 et EF-CHF-09.
 * Cas du lot 2 : F1-P01 à F1-P12.
 * Risque : RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation du permis du chauffeur', () => {

  // E1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-49',
      cas: 'F1-P01',
      permis: 'LT1234567',
      statut: 201,
      objectif: 'format nominal valide',
    },
    {
      id: 'API-CHF-50',
      cas: 'F1-P02',
      permis: 'L1234567',
      statut: 400,
      objectif: 'une seule lettre',
    },
    {
      id: 'API-CHF-51',
      cas: 'F1-P03',
      permis: 'LTA1234567',
      statut: 400,
      objectif: 'trois lettres',
    },
    {
      id: 'API-CHF-52',
      cas: 'F1-P04',
      permis: 'LT123456',
      statut: 400,
      objectif: 'six chiffres',
    },
    {
      id: 'API-CHF-53',
      cas: 'F1-P05',
      permis: 'LT12345678',
      statut: 400,
      objectif: 'huit chiffres',
    },
    {
      id: 'API-CHF-54',
      cas: 'F1-P06',
      permis: 'lt1234567',
      statut: 400,
      objectif: 'lettres minuscules',
    },
    {
      id: 'API-CHF-55',
      cas: 'F1-P07',
      permis: 'LT123A567',
      statut: 400,
      objectif: 'lettre parmi les chiffres',
    },
    {
      id: 'API-CHF-56',
      cas: 'F1-P08',
      permis: 'LT 1234567',
      statut: 400,
      objectif: 'présence d’un espace',
    },
    {
      id: 'API-CHF-57',
      cas: 'F1-P09',
      permis: '',
      statut: 400,
      objectif: 'permis vide',
    },
    {
      id: 'API-CHF-58',
      cas: 'F1-P10',
      permis: 123456789,
      statut: 400,
      objectif: 'permis de type numérique',
    },
    {
      id: 'API-CHF-59',
      cas: 'F1-P11',
      permis: null,
      statut: 400,
      objectif: 'permis null',
    },
  ])(
    '$id | $cas | EF-CHF-04 et 09 : validation - $objectif',
    async ({ permis, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          permis,
        },
      });

      expect(
        r.statut,
        `Permis testé : ${JSON.stringify(permis)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty('permis');
        expect(typeof r.donnees.erreurs?.permis).toBe('string');
      }

    }
  );

  // E2 - Champ obligatoire absent.
  test(
    'API-CHF-60 | F1-P12 | EF-CHF-04 et 09 : refuse une inscription sans permis',
    async () => {

      const { permis, ...corpsSansPermis } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansPermis,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs).toHaveProperty('permis');
      expect(typeof r.donnees.erreurs?.permis).toBe('string');

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe F : validation de la plaque du chauffeur.
 *
 * Références : EF-CHF-05 et EF-CHF-09.
 * Cas du lot 2 : F1-L01 à F1-L18.
 * Risque : RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation de la plaque du chauffeur', () => {

  // F1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-61',
      cas: 'F1-L01',
      plaque: 'LT 123 AB',
      statut: 201,
      objectif: 'plaque valide avec trois chiffres',
    },
    {
      id: 'API-CHF-62',
      cas: 'F1-L02',
      plaque: 'CE 4567 CD',
      statut: 201,
      objectif: 'plaque valide avec quatre chiffres',
    },
    {
      id: 'API-CHF-63',
      cas: 'F1-L03',
      plaque: 'LT 12 AB',
      statut: 400,
      objectif: 'seulement deux chiffres',
    },
    {
      id: 'API-CHF-64',
      cas: 'F1-L04',
      plaque: 'LT 12345 AB',
      statut: 400,
      objectif: 'cinq chiffres et longueur de 11 caractères',
    },
    {
      id: 'API-CHF-65',
      cas: 'F1-L05',
      plaque: 'LT 123456 AB',
      statut: 400,
      objectif: 'six chiffres et longueur de 12 caractères',
    },
    {
      id: 'API-CHF-66',
      cas: 'F1-L06',
      plaque: 'LT 1234567 AB',
      statut: 400,
      objectif: 'sept chiffres et longueur de 13 caractères',
    },
    {
      id: 'API-CHF-67',
      cas: 'F1-L07',
      plaque: 'lt 123 AB',
      statut: 400,
      objectif: 'lettres minuscules au début',
    },
    {
      id: 'API-CHF-68',
      cas: 'F1-L08',
      plaque: 'LT 123 ab',
      statut: 400,
      objectif: 'lettres minuscules à la fin',
    },
    {
      id: 'ANO-08 | API-CHF-69',
      cas: 'F1-L09',
      plaque: 'L 123 AB',
      statut: 400,
      objectif: 'une seule lettre au début',
    },
    {
      id: 'API-CHF-70',
      cas: 'F1-L10',
      plaque: 'LT 123 A',
      statut: 400,
      objectif: 'une seule lettre à la fin',
    },
    {
      id: 'API-CHF-71',
      cas: 'F1-L11',
      plaque: 'LT 123 ABC',
      statut: 400,
      objectif: 'trois lettres à la fin',
    },
    {
      id: 'API-CHF-72',
      cas: 'F1-L12',
      plaque: 'LT123AB',
      statut: 400,
      objectif: 'absence des deux espaces',
    },
    {
      id: 'ANO-08 | API-CHF-73',
      cas: 'F1-L13',
      plaque: 'LT123 AB',
      statut: 400,
      objectif: 'un espace manquant',
    },
    {
      id: 'API-CHF-74',
      cas: 'F1-L14',
      plaque: 'LT  123 AB',
      statut: 400,
      objectif: 'espace doublé après LT',
    },
    {
      id: 'API-CHF-75',
      cas: 'F1-L15',
      plaque: '',
      statut: 400,
      objectif: 'plaque vide',
    },
    {
      id: 'API-CHF-76',
      cas: 'F1-L16',
      plaque: 123,
      statut: 400,
      objectif: 'plaque de type numérique',
    },
    {
      id: 'API-CHF-77',
      cas: 'F1-L17',
      plaque: null,
      statut: 400,
      objectif: 'plaque null',
    },
  ])(
    '$id | $cas | EF-CHF-05 et 09 : validation - $objectif',
    async ({ plaque, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          plaque,
        },
      });

      expect(
        r.statut,
        `Plaque testée : ${JSON.stringify(plaque)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty('plaque');
        expect(typeof r.donnees.erreurs?.plaque).toBe('string');
      }

    }
  );

  // F2 - Champ obligatoire absent.
  test(
    'API-CHF-78 | F1-L18 | EF-CHF-05 et 09 : refuse une inscription sans plaque',
    async () => {

      const { plaque, ...corpsSansPlaque } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansPlaque,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs).toHaveProperty('plaque');
      expect(typeof r.donnees.erreurs?.plaque).toBe('string');

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe G : validation de la date de naissance.
 *
 * Références : EF-CHF-06, EF-CHF-09 et ENF-HOR-01.
 * Cas du lot 2 : F1-D01 à F1-D13.
 * Risques : RIS-13 et RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 * - Contrôle de l'horloge de test.
 *
 * Date de référence : 23/11/2026 à Douala.
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation de la date de naissance du chauffeur', () => {

  // G1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-79',
      cas: 'F1-D01',
      dateNaissance: '2005-11-22',
      statut: 201,
      objectif: '21 ans et un jour',
    },
    {
      id: 'API-CHF-80',
      cas: 'F1-D02',
      dateNaissance: '2005-11-23',
      statut: 201,
      objectif: 'exactement 21 ans',
    },
    {
      id: 'ANO-09 | API-CHF-81',
      cas: 'F1-D03',
      dateNaissance: '2005-11-24',
      statut: 400,
      objectif: 'veille du 21e anniversaire',
    },
    {
      id: 'API-CHF-82',
      cas: 'F1-D04',
      dateNaissance: '2004-02-29',
      statut: 201,
      objectif: '29 février d’une année bissextile',
    },
    {
      id: 'API-CHF-83',
      cas: 'F1-D05',
      dateNaissance: '2003-02-29',
      statut: 400,
      objectif: '29 février d’une année non bissextile',
    },
    {
      id: 'API-CHF-84',
      cas: 'F1-D06',
      dateNaissance: '2005-02-30',
      statut: 400,
      objectif: 'jour inexistant',
    },
    {
      id: 'API-CHF-85',
      cas: 'F1-D07',
      dateNaissance: '2000-13-15',
      statut: 400,
      objectif: 'mois inexistant',
    },
    {
      id: 'API-CHF-86',
      cas: 'F1-D08',
      dateNaissance: '15/05/1990',
      statut: 400,
      objectif: 'format de date différent',
    },
    {
      id: 'API-CHF-87',
      cas: 'F1-D09',
      dateNaissance: '2027-01-01',
      statut: 400,
      objectif: 'date de naissance future',
    },
    {
      id: 'API-CHF-88',
      cas: 'F1-D10',
      dateNaissance: '',
      statut: 400,
      objectif: 'date de naissance vide',
    },
    {
      id: 'API-CHF-89',
      cas: 'F1-D11',
      dateNaissance: 19900515,
      statut: 400,
      objectif: 'date de type numérique',
    },
    {
      id: 'API-CHF-90',
      cas: 'F1-D12',
      dateNaissance: null,
      statut: 400,
      objectif: 'date de naissance null',
    },
  ])(
    '$id | $cas | EF-CHF-06 et 09 : validation - $objectif',
    async ({ dateNaissance, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          dateNaissance,
        },
      });

      expect(
        r.statut,
        `Date testée : ${JSON.stringify(dateNaissance)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs)
          .toHaveProperty('dateNaissance');

        expect(
          typeof r.donnees.erreurs?.dateNaissance
        ).toBe('string');
      }

    }
  );

  // G2 - Champ obligatoire absent.
  test(
    'API-CHF-91 | F1-D13 | EF-CHF-06 et 09 : refuse une inscription sans date de naissance',
    async () => {

      const { dateNaissance, ...corpsSansDate } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansDate,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs)
        .toHaveProperty('dateNaissance');

      expect(
        typeof r.donnees.erreurs?.dateNaissance
      ).toBe('string');

    }
  );

});

/**
 * LOT 4 - Groupe G bis
 * Diagnostic du calcul de l'âge minimal.
 *
 * Références : EF-CHF-06, EF-CHF-09,
 * ENF-HOR-01 et CDC section 5.
 *
 * Cas complémentaires dérivés de F1-D03.
 *
 * Techniques :
 * - Analyse des valeurs limites.
 * - Variation contrôlée de l'horloge.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0.
 */
describe('LOT 4 - Diagnostic du calcul de l’âge', () => {

  test.each([
    {
      id: 'ANO-09 | API-CHF-92',
      horloge: '2026-11-23T10:00:00+01:00',
      statut: 400,
      objectif: 'veille du 21e anniversaire',
    },
    {
      id: 'API-CHF-93',
      horloge: '2026-11-24T10:00:00+01:00',
      statut: 201,
      objectif: 'jour du 21e anniversaire',
    },
    {
      id: 'API-CHF-94',
      horloge: '2025-11-23T10:00:00+01:00',
      statut: 400,
      objectif: 'veille du 20e anniversaire',
    },
  ])(
    '$id | EF-CHF-06 : diagnostic - $objectif',
    async ({ horloge, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant: horloge,
        corps: {
          ...chauffeurControle,
          dateNaissance: '2005-11-24',
        },
      });

      expect(
        r.statut,
        `Horloge : ${horloge} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs)
          .toHaveProperty('dateNaissance');

        expect(
          typeof r.donnees.erreurs?.dateNaissance
        ).toBe('string');
      }

    }
  );

});

/**
 * LOT 4 - Tests de conformité API
 * Groupe H : validation de l'année de fabrication.
 *
 * Références : EF-CHF-07, EF-CHF-09 et ENF-HOR-01.
 * Cas du lot 2 : F1-A01 à F1-A10.
 * Risques : RIS-13 et RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 * - Contrôle de l'horloge de test.
 *
 * Année de référence : 2026.
 * Intervalle valide : [2017 ; 2026].
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation de l’année de la moto', () => {

  // H1 - Classes d'équivalence et valeurs limites.
  test.each([
    {
      id: 'API-CHF-95',
      cas: 'F1-A01',
      anneeMoto: 2016,
      statut: 400,
      objectif: 'borne basse moins un',
    },
    {
      id: 'API-CHF-96',
      cas: 'F1-A02',
      anneeMoto: 2017,
      statut: 201,
      objectif: 'borne basse inclusive',
    },
    {
      id: 'API-CHF-97',
      cas: 'F1-A03',
      anneeMoto: 2018,
      statut: 201,
      objectif: 'borne basse plus un',
    },
    {
      id: 'API-CHF-98',
      cas: 'F1-A04',
      anneeMoto: 2025,
      statut: 201,
      objectif: 'borne haute moins un',
    },
    {
      id: 'API-CHF-99',
      cas: 'F1-A05',
      anneeMoto: 2026,
      statut: 201,
      objectif: 'borne haute inclusive',
    },
    {
      id: 'API-CHF-100',
      cas: 'F1-A06',
      anneeMoto: 2027,
      statut: 400,
      objectif: 'année future',
    },
    {
      id: 'API-CHF-101',
      cas: 'F1-A07',
      anneeMoto: 2020.5,
      statut: 400,
      objectif: 'année décimale',
    },
    {
      id: 'API-CHF-102',
      cas: 'F1-A08',
      anneeMoto: '2020',
      statut: 400,
      objectif: 'année de type chaîne',
    },
    {
      id: 'API-CHF-103',
      cas: 'F1-A09',
      anneeMoto: null,
      statut: 400,
      objectif: 'année null',
    },
  ])(
    '$id | $cas | EF-CHF-07 et 09 : validation - $objectif',
    async ({ anneeMoto, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          anneeMoto,
        },
      });

      expect(
        r.statut,
        `Année testée : ${JSON.stringify(anneeMoto)} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs)
          .toHaveProperty('anneeMoto');

        expect(
          typeof r.donnees.erreurs?.anneeMoto
        ).toBe('string');
      }

    }
  );

  // H2 - Champ obligatoire absent.
  test(
    'API-CHF-104 | F1-A10 | EF-CHF-07 et 09 : refuse une inscription sans année de fabrication',
    async () => {

      const { anneeMoto, ...corpsSansAnnee } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansAnnee,
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');
      expect(r.donnees.erreurs)
        .toHaveProperty('anneeMoto');

      expect(
        typeof r.donnees.erreurs?.anneeMoto
      ).toBe('string');

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe I : validation des coordonnées GPS.
 *
 * Références : EF-CHF-08 et EF-CHF-09.
 * Cas du lot 2 : F1-LAT01 à LAT10,
 *                F1-LON01 à LON10,
 *                F1-POS01 à POS03.
 * Risque : RIS-14.
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Analyse des valeurs limites.
 * - Variation d'un seul champ.
 *
 * Latitude : [-90 ; 90].
 * Longitude : [-180 ; 180].
 * Ecart aux bornes : 0.000001 degré.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Validation des coordonnées GPS du chauffeur', () => {

  // Vérification commune de la réponse API.
  function verifierPosition(
    r: Reponse<ReponseInscription>,
    statut: number,
    composante?: 'lat' | 'lon'
  ) {

    expect(
      r.statut,
      `Réponse API : ${JSON.stringify(r.donnees)}`
    ).toBe(statut);

    if (statut === 201) {
      expect(r.donnees).toHaveProperty('id');
      expect(r.donnees.id).toBeDefined();
      expect(r.donnees.id).not.toBeNull();
    }

    if (statut === 400) {
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');

      const erreurs = r.donnees.erreurs;

      // Le CDC ne fixe pas la notation
      // des clés d'erreur imbriquées.
      const messages = [
        erreurs?.position,
        ...(composante
          ? [
              erreurs?.[`position.${composante}`],
              erreurs?.[composante],
            ]
          : []),
      ];

      expect(
        messages.some(
          message => typeof message === 'string'
        ),
        `Erreur de position attendue : ${JSON.stringify(erreurs)}`
      ).toBe(true);
    }
  }

  // I1 - Validation de la latitude.
  test.each([
    { id: 'API-CHF-105', cas: 'F1-LAT01', lat: -90.000001, statut: 400 },
    { id: 'API-CHF-106', cas: 'F1-LAT02', lat: -90, statut: 201 },
    { id: 'API-CHF-107', cas: 'F1-LAT03', lat: -89.999999, statut: 201 },
    { id: 'API-CHF-108', cas: 'F1-LAT04', lat: 0, statut: 201 },
    { id: 'API-CHF-109', cas: 'F1-LAT05', lat: 89.999999, statut: 201 },
    { id: 'API-CHF-110', cas: 'F1-LAT06', lat: 90, statut: 201 },
    { id: 'API-CHF-111', cas: 'F1-LAT07', lat: 90.000001, statut: 400 },
    { id: 'API-CHF-112', cas: 'F1-LAT08', lat: '4', statut: 400 },
    { id: 'API-CHF-113', cas: 'F1-LAT09', lat: null, statut: 400 },
  ])(
    '$id | $cas | EF-CHF-08 et 09 : latitude $lat',
    async ({ lat, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          position: {
            ...chauffeurControle.position,
            lat,
          },
        },
      });

      verifierPosition(r, statut, 'lat');

    }
  );

  test(
    'API-CHF-114 | F1-LAT10 | EF-CHF-08 et 09 : latitude absente',
    async () => {

      const { lat, ...positionSansLat } =
        chauffeurControle.position;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          position: positionSansLat,
        },
      });

      verifierPosition(r, 400, 'lat');

    }
  );

  // I2 - Validation de la longitude.
  test.each([
    { id: 'API-CHF-115', cas: 'F1-LON01', lon: -180.000001, statut: 400 },
    { id: 'API-CHF-116', cas: 'F1-LON02', lon: -180, statut: 201 },
    { id: 'API-CHF-117', cas: 'F1-LON03', lon: -179.999999, statut: 201 },
    { id: 'API-CHF-118', cas: 'F1-LON04', lon: 0, statut: 201 },
    { id: 'API-CHF-119', cas: 'F1-LON05', lon: 179.999999, statut: 201 },
    { id: 'API-CHF-120', cas: 'F1-LON06', lon: 180, statut: 201 },
    { id: 'API-CHF-121', cas: 'F1-LON07', lon: 180.000001, statut: 400 },
    { id: 'API-CHF-122', cas: 'F1-LON08', lon: '4', statut: 400 },
    { id: 'API-CHF-123', cas: 'F1-LON09', lon: null, statut: 400 },
  ])(
    '$id | $cas | EF-CHF-08 et 09 : longitude $lon',
    async ({ lon, statut }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          position: {
            ...chauffeurControle.position,
            lon,
          },
        },
      });

      verifierPosition(r, statut, 'lon');

    }
  );

  test(
    'API-CHF-124 | F1-LON10 | EF-CHF-08 et 09 : longitude absente',
    async () => {

      const { lon, ...positionSansLon } =
        chauffeurControle.position;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          position: positionSansLon,
        },
      });

      verifierPosition(r, 400, 'lon');

    }
  );

  // I3 - Validation de la structure de la position.
  test.each([
    {
      id: 'API-CHF-125',
      cas: 'F1-POS01',
      position: null,
      objectif: 'position null',
    },
    {
      id: 'API-CHF-126',
      cas: 'F1-POS02',
      position: 'GPS',
      objectif: 'position de type chaîne',
    },
  ])(
    '$id | $cas | EF-CHF-08 et 09 : $objectif',
    async ({ position }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          position,
        },
      });

      verifierPosition(r, 400);

    }
  );

  test(
    'API-CHF-127 | F1-POS03 | EF-CHF-08 et 09 : position absente',
    async () => {

      const { position, ...corpsSansPosition } =
        chauffeurControle;

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: corpsSansPosition,
      });

      verifierPosition(r, 400);

    }
  );

});


/**
 * LOT 4 - Tests de conformité API
 * Groupe J : agrégation des erreurs de validation.
 *
 * Référence principale : EF-CHF-09.
 * Références associées : EF-CHF-01 à EF-CHF-08.
 * Cas du lot 2 : F1-X03 et F1-X04.
 * Risque : RIS-14.
 *
 * Technique :
 * - Combinaison de plusieurs classes invalides.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Agrégation des erreurs chauffeur', () => {

  // J1 - Deux champs invalides simultanément.
  test(
    'API-CHF-128 | F1-X03 | EF-CHF-09 : retourne les deux erreurs de validation',
    async () => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          nom: 'A',
          motDePasse: 'abcdefg',
        },
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');

      expect(r.donnees.erreurs).toMatchObject({
        nom: expect.any(String),
        motDePasse: expect.any(String),
      });

    }
  );

  // J2 - Tous les champs invalides simultanément.
  test(
    'API-CHF-129 | F1-X04 | EF-CHF-09 : retourne les erreurs des huit champs invalides',
    async () => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          nom: 'A',
          telephone: '688123456',
          motDePasse: 'abcdefg',
          permis: 'LT123456',
          plaque: 'LT 12 AB',
          dateNaissance: '2027-01-01',
          anneeMoto: 2016,
          position: {
            lat: 91,
            lon: 9.7679,
          },
        },
      });

      expect(
        r.statut,
        `Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(400);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

      expect(r.donnees).toHaveProperty('erreurs');

      const erreurs = r.donnees.erreurs;

      // Vérification des sept champs simples.
      expect(erreurs).toMatchObject({
        nom: expect.any(String),
        telephone: expect.any(String),
        motDePasse: expect.any(String),
        permis: expect.any(String),
        plaque: expect.any(String),
        dateNaissance: expect.any(String),
        anneeMoto: expect.any(String),
      });

      // Vérification du huitième champ : position.
      // Le CDC ne fixe pas la notation des clés
      // d'erreur concernant les objets imbriqués.
      expect(
        [
          erreurs?.position,
          erreurs?.['position.lat'],
          erreurs?.lat,
        ].some(message => typeof message === 'string'),
        `Erreur de position attendue : ${JSON.stringify(erreurs)}`
      ).toBe(true);

    }
  );

});

/**
 * LOT 4 - Groupe K : unicité du téléphone.
 *
 * Référence : EF-CHF-10 et CDC section 4.
 * Cas lot 2 : F1-X01, F1-X02.
 * Complément : conflit avec un compte administrateur.
 *
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Unicité du téléphone du chauffeur', () => {

  test.each([
    {
      id: 'API-CHF-130',
      cas: 'F1-X01',
      telephone: '+237699000001',
      compte: 'chauffeur',
    },
    {
      id: 'API-CHF-131',
      cas: 'F1-X02',
      telephone: '+237677000001',
      compte: 'passager',
    },
    {
      id: 'API-CHF-132',
      cas: 'COMPLEMENT',
      telephone: '+237600000000',
      compte: 'administrateur',
    },
  ])(
    '$id | $cas | EF-CHF-10 : refuse le téléphone déjà utilisé par un $compte',
    async ({ telephone }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant,
        corps: {
          ...chauffeurControle,
          telephone,
        },
      });

      expect(
        r.statut,
        `Téléphone : ${telephone} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(409);

      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

});

/**
 * LOT 4 - Groupe L : frontières temporelles à Douala.
 *
 * Références : EF-CHF-06, EF-CHF-07, EF-CHF-09,
 * ENF-HOR-01.
 * Cas du lot 2 : F1-H01 à F1-H06.
 * Risques : RIS-13 et RIS-14.
 *
 * Technique : analyse des valeurs limites temporelles.
 * Oracle : cahier des charges v1.0.
 * Mesure d'erreur : 0 si conforme, 1 sinon.
 * Tolérance : 0.
 */
describe('LOT 4 - Frontières temporelles à Douala', () => {

  test.each([
    {
      id: 'ANO-09 | API-CHF-133',
      cas: 'F1-H01',
      horloge: '2026-11-23T22:59:59Z',
      modification: {
        dateNaissance: '2005-11-24',
      },
      statut: 400,
      champ: 'dateNaissance',
      objectif: 'une seconde avant les 21 ans',
    },
    {
      id: 'API-CHF-134',
      cas: 'F1-H02',
      horloge: '2026-11-23T23:00:00Z',
      modification: {
        dateNaissance: '2005-11-24',
      },
      statut: 201,
      champ: 'dateNaissance',
      objectif: '21 ans à minuit à Douala',
    },
    {
      id: 'API-CHF-135',
      cas: 'F1-H03',
      horloge: '2026-12-31T22:59:59Z',
      modification: {
        anneeMoto: 2017,
      },
      statut: 201,
      champ: 'anneeMoto',
      objectif: 'moto de 2017 en fin 2026',
    },
    {
      id: 'API-CHF-136',
      cas: 'F1-H04',
      horloge: '2026-12-31T23:00:00Z',
      modification: {
        anneeMoto: 2017,
      },
      statut: 400,
      champ: 'anneeMoto',
      objectif: 'moto de 2017 en début 2027',
    },
    {
      id: 'API-CHF-137',
      cas: 'F1-H05',
      horloge: '2026-12-31T23:00:00Z',
      modification: {
        anneeMoto: 2027,
      },
      statut: 201,
      champ: 'anneeMoto',
      objectif: 'moto de 2027 en début 2027',
    },
    {
      id: 'API-CHF-138',
      cas: 'F1-H06',
      horloge: '2026-12-31T22:59:59Z',
      modification: {
        anneeMoto: 2027,
      },
      statut: 400,
      champ: 'anneeMoto',
      objectif: 'moto de 2027 en fin 2026',
    },
  ])(
    '$id | $cas | ENF-HOR-01 : $objectif',
    async ({ horloge, modification, statut, champ }) => {

      const r = await api<ReponseInscription>('POST', '/api/chauffeurs', {
        maintenant: horloge,
        corps: {
          ...chauffeurControle,
          ...modification,
        },
      });

      expect(
        r.statut,
        `Horloge : ${horloge} | Réponse API : ${JSON.stringify(r.donnees)}`
      ).toBe(statut);

      if (statut === 201) {
        expect(r.donnees).toHaveProperty('id');
        expect(r.donnees.id).toBeDefined();
        expect(r.donnees.id).not.toBeNull();
      }

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');

        expect(r.donnees).toHaveProperty('erreurs');
        expect(r.donnees.erreurs).toHaveProperty(champ);
        expect(typeof r.donnees.erreurs?.[champ])
          .toBe('string');
      }

    }
  );

});


/**
 * LOT 4 - Confirmation du calcul de l'âge.
 *
 * Références :
 * - EF-CHF-06
 * - ENF-HOR-01
 *
 * Technique : analyse des valeurs limites
 * avec maîtrise de l'horloge du processus.
 */
describe('LOT 4 - Confirmation ANO-09', () => {

  test.each([
    {
      id: 'ANO-09 | API-CHF-139',
      horloge: '2026-11-23T23:59:59+01:00',
      statut: 400,
    },
    {
      id: 'API-CHF-140',
      horloge: '2026-11-24T00:00:00+01:00',
      statut: 201,
    },
    {
      id: 'API-CHF-141',
      horloge: '2026-11-24T00:00:01+01:00',
      statut: 201,
    },
  ])(
    '$id | EF-CHF-06 et ENF-HOR-01 : âge à $horloge',
    async ({ horloge, statut }) => {

      vi.useFakeTimers({
        toFake: ['Date'],
      });

      try {

        vi.setSystemTime(new Date(horloge));

        const r = await api<{
          id?: string;
          erreur?: string;
          erreurs?: Record<string, string>;
        }>(
          'POST',
          '/api/chauffeurs',
          {
            maintenant: horloge,
            corps: {
              nom: 'Paul Test',
              telephone: '+237698123490',
              motDePasse: 'Test2026!',
              permis: 'LT9876543',
              plaque: 'LT 987 AB',
              dateNaissance: '2005-11-24',
              anneeMoto: 2022,
              position: {
                lat: 4.0511,
                lon: 9.7679,
              },
            },
          }
        );

        console.log('[Confirmation ANO-09]', {
          horlogeRequete: horloge,
          horlogeProcessus: new Date().toISOString(),
          dateNaissance: '2005-11-24',
          attendu: statut,
          observe: r.statut,
          reponse: r.donnees,
        });

        expect(r.statut).toBe(statut);

        if (statut === 400) {
          expect(typeof r.donnees.erreur)
            .toBe('string');

          expect(typeof r.donnees.erreurs?.dateNaissance)
            .toBe('string');
        }

        if (statut === 201) {
          expect(typeof r.donnees.id)
            .toBe('string');
        }

      } finally {

        vi.useRealTimers();

      }

    }
  );

});





