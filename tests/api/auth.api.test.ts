import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api,
  reinitialiser,
  jetonAdmin,
  jetonPassager,
  jetonChauffeur, } from '../helpers/api';

beforeEach(reinitialiser);

/**
 * LOT 4 - Tests de conformité API
 * Fonctionnalité F2 : comptes et authentification.
 *
 * Groupe A : inscription valide d'un passager.
 *
 * Références :
 * - EF-AUT-01
 * - EF-CHF-01
 * - EF-CHF-02
 * - EF-CHF-03
 *
 * Technique : classes d'équivalence valides.
 */
describe('LOT 4 - Inscription valide d’un passager', () => {

  test.each([
    {
      id: 'API-AUT-01',
      nom: 'Marie Kamga',
      telephone: '+237698123401',
    },
    {
      id: 'ANO-05 | API-AUT-02',
      nom: 'Hervé Ngô',
      telephone: '+237698123402',
    },
    {
      id: 'API-AUT-03',
      nom: 'Jean-Paul',
      telephone: '+237698123403',
    },
    {
      id: 'ANO-05 | API-AUT-04',
      nom: "Hervé N'Diaye",
      telephone: '+237698123404',
    },
    {
      id: 'API-AUT-05',
      nom: 'Marie Kamga',
      telephone: '+237233123405',
    },
  ])(
    '$id | EF-AUT-01 : accepte une inscription valide pour $nom',
    async ({ nom, telephone }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          nom,
          telephone,
          motDePasse: 'Test2026!',
        },
      });

      expect(r.statut).toBe(201);

    }
  );

});


/**
 * LOT 4 - Groupe A bis
 * Diagnostic des caractères autorisés dans les noms.
 *
 * Références : EF-AUT-01 et EF-CHF-01.
 *
 * Technique : variation d'un facteur et
 * partitionnement en classes d'équivalence.
 */
describe('LOT 4 - Diagnostic des caractères du nom', () => {

  test.each([
    {
      id: 'API-AUT-06',
      nom: 'Herve Ndiaye',
    },
    {
      id: 'ANO-05 | API-AUT-07',
      nom: 'Hervé Ndiaye',
    },
    {
      id: 'API-AUT-08',
      nom: "Herve N'Diaye",
    },
    {
      id: 'ANO-05 | API-AUT-09',
      nom: 'Paul Ngô',
    },
    {
      id: 'ANO-05 | API-AUT-10',
      nom: 'François',
    },
  ])(
    '$id | EF-AUT-01 et EF-CHF-01 : accepte le nom $nom',
    async ({ id, nom }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          nom,
          telephone: '+237698123410',
          motDePasse: 'Test2026!',
        },
      });

      // Affichage temporaire pour le diagnostic.
      if (r.statut !== 201) {
        console.log(id, JSON.stringify(r.donnees));
      }

      expect(r.statut).toBe(201);

    }
  );

});


/**
 * LOT 4 - Groupe B
 * Validation des champs d'inscription.
 *
 * Références :
 * EF-AUT-01, EF-CHF-01,
 * EF-CHF-02 et EF-CHF-03.
 *
 * Techniques :
 * - Analyse des valeurs limites.
 * - Classes d'équivalence.
 * - Variation d'un champ à la fois.
 */
describe('LOT 4 - Validation des champs d’inscription', () => {

  const corpsValide = {
    nom: 'Marie Kamga',
    telephone: '+237698123420',
    motDePasse: 'Test2026!',
  };

  // B1 - Validation du nom.
  test.each([
    {
      id: 'API-AUT-11',
      nom: '',
      statut: 400,
    },
    {
      id: 'API-AUT-12',
      nom: 'A',
      statut: 400,
    },
    {
      id: 'API-AUT-13',
      nom: 'Ab',
      statut: 201,
    },
    {
      id: 'API-AUT-14',
      nom: 'Abc',
      statut: 201,
    },
    {
      id: 'API-AUT-15',
      nom: 'A'.repeat(49),
      statut: 201,
    },
    {
      id: 'API-AUT-16',
      nom: 'A'.repeat(50),
      statut: 201,
    },
    {
      id: 'API-AUT-17',
      nom: 'A'.repeat(51),
      statut: 400,
    },
    {
      id: 'API-AUT-18',
      nom: 'Marie2',
      statut: 400,
    },
    {
      id: 'API-AUT-19',
      nom: '-Marie',
      statut: 400,
    },
    {
      id: 'API-AUT-20',
      nom: 'Marie@Kamga',
      statut: 400,
    },
  ])(
    '$id | EF-CHF-01 et EF-AUT-01 : validation du nom $nom',
    async ({ nom, statut }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          ...corpsValide,
          nom,
        },
      });

      expect(r.statut).toBe(statut);

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');
      }

    }
  );

  // B2 - Validation du téléphone.
  test.each([
    {
      id: 'ANO-06 | API-AUT-21',
      telephone: '+23769812341',
    },
    {
      id: 'API-AUT-22',
      telephone: '+2376981234100',
    },
    {
      id: 'API-AUT-23',
      telephone: '+237798123410',
    },
    {
      id: 'API-AUT-24',
      telephone: '698123410',
    },
    {
      id: 'API-AUT-25',
      telephone: '+241698123410',
    },
    {
      id: 'API-AUT-26',
      telephone: '+237 698123410',
    },
    {
      id: 'API-AUT-27',
      telephone: '+23769812341A',
    },
  ])(
    '$id | EF-CHF-02 et EF-AUT-01 : refuse le téléphone $telephone',
    async ({ telephone }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          ...corpsValide,
          telephone,
        },
      });

      expect(r.statut).toBe(400);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  // B3 - Validation du mot de passe.
  test.each([
    {
      id: 'API-AUT-28',
      motDePasse: '',
      statut: 400,
    },
    {
      id: 'API-AUT-29',
      motDePasse: 'Abc1234',
      statut: 400,
    },
    {
      id: 'API-AUT-30',
      motDePasse: 'Abc12345',
      statut: 201,
    },
    {
      id: 'API-AUT-31',
      motDePasse: 'Abc123456',
      statut: 201,
    },
    {
      id: 'API-AUT-32',
      motDePasse: 'abcdefgh',
      statut: 201,
    },
  ])(
    '$id | EF-CHF-03 et EF-AUT-01 : validation de la longueur du mot de passe',
    async ({ motDePasse, statut }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          ...corpsValide,
          motDePasse,
        },
      });

      expect(r.statut).toBe(statut);

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');
      }

    }
  );

});


/**
 * LOT 4 - Groupe B bis
 * Diagnostic de la longueur du téléphone.
 *
 * Références : EF-AUT-01 et EF-CHF-02.
 *
 * Techniques :
 * - Analyse des valeurs limites.
 * - Classes d'équivalence.
 * - Variation contrôlée des données.
 */
describe('LOT 4 - Diagnostic de la longueur du téléphone', () => {

  test.each([
    {
      id: 'API-AUT-33',
      telephone: '+2376981234',
      statut: 400,
    },
    {
      id: 'ANO-06 | API-AUT-34',
      telephone: '+23769812342',
      statut: 400,
    },
    {
      id: 'ANO-06 | API-AUT-35',
      telephone: '+23723312341',
      statut: 400,
    },
    {
      id: 'API-AUT-36',
      telephone: '+237233123410',
      statut: 201,
    },
  ])(
    '$id | EF-CHF-02 et EF-AUT-01 : validation du téléphone $telephone',
    async ({ telephone, statut }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          nom: 'Marie Kamga',
          telephone,
          motDePasse: 'Test2026!',
        },
      });

      expect(r.statut).toBe(statut);

      if (statut === 400) {
        expect(r.donnees).toHaveProperty('erreur');
        expect(typeof r.donnees.erreur).toBe('string');
      }

    }
  );

});


/**
 * LOT 4 - Groupe C
 * Unicité du numéro de téléphone.
 *
 * Références :
 * - EF-AUT-01
 * - EF-CHF-10
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Contraintes métier.
 * - Séquences d'opérations.
 */
describe('LOT 4 - Unicité du numéro de téléphone', () => {

  // Téléphones déjà utilisés par les comptes de démonstration.
  test.each([
    {
      id: 'API-AUT-37',
      telephone: '+237677000001',
      role: 'passager',
    },
    {
      id: 'API-AUT-38',
      telephone: '+237699000001',
      role: 'chauffeur',
    },
    {
      id: 'API-AUT-39',
      telephone: '+237600000000',
      role: 'administrateur',
    },
  ])(
    '$id | EF-CHF-10 et EF-AUT-01 : refuse le téléphone du $role',
    async ({ telephone }) => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          nom: 'Marie Kamga',
          telephone,
          motDePasse: 'Test2026!',
        },
      });

      expect(r.statut).toBe(409);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  // Scénario témoin : téléphone inutilisé.
  test('API-AUT-40 | EF-AUT-01 : accepte un téléphone inutilisé',
    async () => {

      const r = await api('POST', '/api/auth/inscription', {
        corps: {
          nom: 'Marie Kamga',
          telephone: '+237698123440',
          motDePasse: 'Test2026!',
        },
      });

      expect(r.statut).toBe(201);

    }
  );

  // Deux inscriptions identiques successives.
  test('API-AUT-41 | EF-CHF-10 et EF-AUT-01 : refuse une inscription identique',
    async () => {

      const corps = {
        nom: 'Marie Kamga',
        telephone: '+237698123441',
        motDePasse: 'Test2026!',
      };

      const premiere = await api(
        'POST',
        '/api/auth/inscription',
        { corps }
      );

      expect(premiere.statut).toBe(201);

      const seconde = await api(
        'POST',
        '/api/auth/inscription',
        { corps }
      );

      expect(seconde.statut).toBe(409);
      expect(seconde.donnees).toHaveProperty('erreur');
      expect(typeof seconde.donnees.erreur).toBe('string');

    }
  );

  // Même téléphone, mais identité et mot de passe différents.
  test('API-AUT-42 | EF-CHF-10 et EF-AUT-01 : unicité indépendante du nom et du mot de passe',
    async () => {

      const telephone = '+237698123442';

      const premiere = await api('POST', '/api/auth/inscription', {
        corps: {
          nom: 'Marie Kamga',
          telephone,
          motDePasse: 'Test2026!',
        },
      });

      expect(premiere.statut).toBe(201);

      const seconde = await api('POST', '/api/auth/inscription', {
        corps: {
          nom: 'Paul Fotso',
          telephone,
          motDePasse: 'Autre2026!',
        },
      });

      expect(seconde.statut).toBe(409);
      expect(seconde.donnees).toHaveProperty('erreur');
      expect(typeof seconde.donnees.erreur).toBe('string');

    }
  );

});


/**
 * LOT 4 - Groupe D
 * Connexion des utilisateurs.
 *
 * Références :
 * - EF-AUT-01
 * - EF-AUT-02
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Table de décision.
 * - Séquence inscription puis connexion.
 */
describe('LOT 4 - Connexion des utilisateurs', () => {

  // D1 - Connexions valides pour les trois rôles.
  test.each([
    {
      id: 'API-AUT-43',
      telephone: '+237677000001',
      motDePasse: 'motdepasse-demo',
      role: 'passager',
    },
    {
      id: 'API-AUT-44',
      telephone: '+237699000001',
      motDePasse: 'motdepasse-demo',
      role: 'chauffeur',
    },
    {
      id: 'API-AUT-45',
      telephone: '+237600000000',
      motDePasse: 'admin-bendskin-2026',
      role: 'admin',
    },
  ])(
    '$id | EF-AUT-02 : connexion valide du rôle $role',
    async ({ telephone, motDePasse, role }) => {

      const r = await api('POST', '/api/auth/connexion', {
        corps: {
          telephone,
          motDePasse,
        },
      });

      expect(r.statut).toBe(200);

      expect(r.donnees).toHaveProperty('token');
      expect(typeof r.donnees.token).toBe('string');
      expect(r.donnees.token.length).toBeGreaterThan(0);

      expect(r.donnees).toHaveProperty('role');
      expect(r.donnees.role).toBe(role);

      expect(r.donnees).toHaveProperty('id');
      expect(typeof r.donnees.id).toBe('string');
      expect(r.donnees.id.length).toBeGreaterThan(0);

    }
  );

  // D2 - Identifiants incorrects.
  test.each([
    {
      id: 'API-AUT-46',
      telephone: '+237698123450',
      motDePasse: 'motdepasse-demo',
    },
    {
      id: 'API-AUT-47',
      telephone: '+237677000001',
      motDePasse: 'Incorrect2026!',
    },
    {
      id: 'API-AUT-48',
      telephone: '+237698123451',
      motDePasse: 'Incorrect2026!',
    },
    {
      id: 'API-AUT-50',
      telephone: '+237677000001',
      motDePasse: '',
    },
  ])(
    '$id | EF-AUT-02 : refuse des identifiants incorrects',
    async ({ telephone, motDePasse }) => {

      const r = await api('POST', '/api/auth/connexion', {
        corps: {
          telephone,
          motDePasse,
        },
      });

      expect(r.statut).toBe(401);
      expect(r.donnees).toHaveProperty('erreur');
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  // D3 - Connexion après création d'un compte.
  test('API-AUT-49 | EF-AUT-01 et EF-AUT-02 : inscription suivie d’une connexion',
    async () => {

      const telephone = '+237698123449';
      const motDePasse = 'Test2026!';

      const inscription = await api(
        'POST',
        '/api/auth/inscription',
        {
          corps: {
            nom: 'Marie Kamga',
            telephone,
            motDePasse,
          },
        }
      );

      expect(inscription.statut).toBe(201);

      const connexion = await api(
        'POST',
        '/api/auth/connexion',
        {
          corps: {
            telephone,
            motDePasse,
          },
        }
      );

      expect(connexion.statut).toBe(200);

      expect(typeof connexion.donnees.token).toBe('string');
      expect(connexion.donnees.token.length).toBeGreaterThan(0);

      expect(connexion.donnees.role).toBe('passager');

      expect(typeof connexion.donnees.id).toBe('string');
      expect(connexion.donnees.id.length).toBeGreaterThan(0);

    }
  );

});


/**
 * LOT 4 - Groupe E
 * Authentification et contrôle d'accès.
 *
 * Références :
 * - EF-AUT-03
 * - EF-CYC-02
 * - EF-ADM-02
 * - ENF-SEC-01
 *
 * Techniques :
 * - Table de décision.
 * - Classes d'équivalence.
 * - Tests négatifs de sécurité.
 */
describe('LOT 4 - Controle des acces', () => {

  const routeAdmin = '/api/admin/stats';
  const routeCourse = '/api/courses/crs-demo-1';

  // E1 - Authentification et contrôle du rôle.

  test('API-AUT-51 | EF-AUT-03 : refuse un accès admin sans jeton',
    async () => {

      const r = await api('GET', routeAdmin);

      expect(r.statut).toBe(401);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-52 | EF-AUT-03 : refuse un jeton invalide',
    async () => {

      const r = await api('GET', routeAdmin, {
        jeton: 'jeton-invalide',
      });

      expect(r.statut).toBe(401);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-53 | EF-AUT-03 : interdit les statistiques au passager',
    async () => {

      const jeton = await jetonPassager(0);

      const r = await api('GET', routeAdmin, { jeton });

      expect(r.statut).toBe(403);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-54 | EF-AUT-03 : interdit les statistiques au chauffeur',
    async () => {

      const jeton = await jetonChauffeur('chf-1');

      const r = await api('GET', routeAdmin, { jeton });

      expect(r.statut).toBe(403);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-55 | EF-AUT-03 : autorise les statistiques à l’administrateur',
    async () => {

      const jeton = await jetonAdmin();

      const r = await api('GET', routeAdmin, { jeton });

      expect(r.statut).toBe(200);

    }
  );

  test('API-AUT-56 | EF-AUT-03 : refuse un jeton dont la signature a été altérée',
    async () => {

      const jeton = await jetonAdmin();

      // Vérification de la structure du JWT.
      const parties = jeton.split('.');

      expect(parties).toHaveLength(3);
      expect(parties[2].length).toBeGreaterThan(0);

      // Altération du premier caractère de la signature.
      const signature = parties[2];

      parties[2] =
        (signature[0] === 'A' ? 'B' : 'A')
        + signature.slice(1);

      const jetonAltere = parties.join('.');

      const r = await api('GET', routeAdmin, {
        jeton: jetonAltere,
      });

      expect(r.statut).toBe(401);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  // E2 - Contrôle de l'accès à une course.

  test('API-AUT-57 | EF-AUT-03 : refuse la lecture d’une course sans jeton',
    async () => {

      const r = await api('GET', routeCourse);

      expect(r.statut).toBe(401);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-58 | EF-AUT-03 : refuse la lecture avec un jeton invalide',
    async () => {

      const r = await api('GET', routeCourse, {
        jeton: 'jeton-invalide',
      });

      expect(r.statut).toBe(401);
      expect(typeof r.donnees.erreur).toBe('string');

    }
  );

  test('API-AUT-59 | EF-CYC-02 : autorise la lecture au propriétaire',
    async () => {

      const jeton = await jetonPassager(0);

      const r = await api('GET', routeCourse, { jeton });

      expect(r.statut).toBe(200);

    }
  );


test('ANO-07 | API-AUT-60 | EF-AUT-03 et ENF-SEC-01 : interdit la lecture de la course d’un autre passager',
  async () => {

    const jeton = await jetonPassager(1);

    const r = await api('GET', routeCourse, { jeton });

    // Diagnostic temporaire du défaut.
    if (r.statut !== 403) {
      console.log(
        'API-AUT-60 - Statut obtenu :',
        r.statut
      );

      console.log(
        'API-AUT-60 - Corps de la réponse :',
        JSON.stringify(r.donnees, null, 2)
      );
    }

    expect(r.statut).toBe(403);
    expect(typeof r.donnees.erreur).toBe('string');

  }
);


  test('API-AUT-61 | EF-CYC-02 : autorise la lecture à l’administrateur',
    async () => {

      const jeton = await jetonAdmin();

      const r = await api('GET', routeCourse, { jeton });

      expect(r.statut).toBe(200);

    }
  );

});


/**
 * LOT 4 - Groupe F
 * Expiration du jeton d'authentification.
 *
 * Références : EF-AUT-03 et EF-AUT-04.
 * Technique : analyse des valeurs limites.
 *
 * Contrôle de l'horloge avec Vitest.
 */
describe('LOT 4 - Expiration du jeton', () => {

  const emission = new Date(
    '2026-11-23T10:00:00+01:00'
  );

  test.each([
    {
      id: 'API-AUT-62',
      secondes: 7199,
      statut: 200,
    },
    {
      id: 'API-AUT-63',
      secondes: 7200,
      statut: 401,
    },
    {
      id: 'API-AUT-64',
      secondes: 7201,
      statut: 401,
    },
  ])(
    '$id | EF-AUT-03 et EF-AUT-04 : utilisation du jeton après $secondes secondes',
    async ({ secondes, statut }) => {

      // Contrôler uniquement l'horloge Date.
      vi.useFakeTimers({
        toFake: ['Date'],
      });

      try {

        vi.setSystemTime(emission);

        const connexion = await api<{
          token: string;
          role: string;
          id: string;
        }>(
          'POST',
          '/api/auth/connexion',
          {
            corps: {
              telephone: '+237600000000',
              motDePasse: 'admin-bendskin-2026',
            },
            maintenant: emission.toISOString(),
          }
        );

        expect(connexion.statut).toBe(200);

        const jeton = connexion.donnees.token;

        expect(typeof jeton).toBe('string');
        expect(jeton.length).toBeGreaterThan(0);

        // Vérifier que le jeton est valide
        // immédiatement après son émission.
        const initiale = await api(
          'GET',
          '/api/admin/stats',
          {
            jeton,
            maintenant: emission.toISOString(),
          }
        );

        expect(initiale.statut).toBe(200);

        // Avancer l'horloge du processus.
        const utilisation = new Date(
          emission.getTime() + secondes * 1000
        );

        vi.setSystemTime(utilisation);

        // Réutiliser le même jeton.
        const r = await api<{
          erreur?: string;
        }>(
          'GET',
          '/api/admin/stats',
          {
            jeton,
            maintenant: utilisation.toISOString(),
          }
        );

        console.log('[Expiration du jeton]', {
          emission: emission.toISOString(),
          utilisation: utilisation.toISOString(),
          horlogeProcessus: new Date().toISOString(),
          secondes,
          attendu: statut,
          observe: r.statut,
        });

        expect(r.statut).toBe(statut);

        if (statut === 401) {
          expect(typeof r.donnees.erreur)
            .toBe('string');
        }

      } finally {

        // Restaurer l'heure réelle, même
        // lorsque le test échoue.
        vi.useRealTimers();

      }

    }
  );

});


/**
 * LOT 4 - Groupe G
 * Champs obligatoires et erreurs de validation.
 *
 * Références :
 * - EF-AUT-01
 * - EF-CHF-01 à 03
 * - Section 4 du CDC
 *
 * Techniques :
 * - Classes d'équivalence.
 * - Variation d'un champ à la fois.
 * - Validation de plusieurs champs.
 */
describe('LOT 4 - Champs obligatoires et erreurs de validation', () => {

  type ReponseValidation = {
    erreur?: string;
    erreurs?: Record<string, string>;
  };

  test.each([
    {
      id: 'API-AUT-65',
      champ: 'nom',
      corps: {
        telephone: '+237698123465',
        motDePasse: 'Test2026!',
      },
    },
    {
      id: 'API-AUT-66',
      champ: 'telephone',
      corps: {
        nom: 'Marie Kamga',
        motDePasse: 'Test2026!',
      },
    },
    {
      id: 'API-AUT-67',
      champ: 'motDePasse',
      corps: {
        nom: 'Marie Kamga',
        telephone: '+237698123467',
      },
    },
  ])(
    '$id | EF-AUT-01 : refuse une inscription sans $champ',
    async ({ champ, corps }) => {

      const r = await api<ReponseValidation>(
        'POST',
        '/api/auth/inscription',
        { corps }
      );

      console.log('[Validation]', {
        champAbsent: champ,
        statut: r.statut,
        reponse: r.donnees,
      });

      expect(r.statut).toBe(400);

      expect(typeof r.donnees.erreur)
        .toBe('string');

      expect(r.donnees.erreurs)
        .toHaveProperty(champ);

      expect(typeof r.donnees.erreurs?.[champ])
        .toBe('string');

    }
  );


  test(
    'API-AUT-68 | EF-AUT-01 et section 4 : erreurs sur plusieurs champs',
    async () => {

      const r = await api<ReponseValidation>(
        'POST',
        '/api/auth/inscription',
        {
          corps: {
            nom: 'A',
            telephone: 'invalide',
            motDePasse: 'abc',
          },
        }
      );

      console.log('[API-AUT-68]', {
        statut: r.statut,
        reponse: r.donnees,
      });

      expect(r.statut).toBe(400);

      expect(typeof r.donnees.erreur)
        .toBe('string');

      expect(r.donnees.erreurs)
        .toBeDefined();

      for (const champ of [
        'nom',
        'telephone',
        'motDePasse',
      ]) {

        expect.soft(r.donnees.erreurs)
          .toHaveProperty(champ);

        expect.soft(
          typeof r.donnees.erreurs?.[champ]
        ).toBe('string');

      }

    }
  );

});


/**
 * LOT 4 - Groupe H
 * Utilisation du jeton d'un nouveau passager.
 *
 * Références :
 * - EF-AUT-01
 * - EF-AUT-02
 * - EF-AUT-03
 * - F5
 * - EF-CYC-02
 *
 * Technique : séquence d'opérations.
 */
test(
  'API-AUT-69 | EF-AUT-01/02/03 : utilisation du jeton après inscription',
  async () => {

    const telephone = '+237698123469';
    const motDePasse = 'Test2026!';

    // 1. Inscription.
    const inscription = await api(
      'POST',
      '/api/auth/inscription',
      {
        corps: {
          nom: 'Marie Kamga',
          telephone,
          motDePasse,
        },
      }
    );

    expect(inscription.statut).toBe(201);

    // 2. Connexion.
    const connexion = await api<{
      token: string;
      role: string;
      id: string;
    }>(
      'POST',
      '/api/auth/connexion',
      {
        corps: {
          telephone,
          motDePasse,
        },
      }
    );

    expect(connexion.statut).toBe(200);
    expect(connexion.donnees.role).toBe('passager');

    const jeton = connexion.donnees.token;

    expect(typeof jeton).toBe('string');
    expect(jeton.length).toBeGreaterThan(0);

    // 3. Création d'une course avec le jeton.
    const creation = await api<{
      id: string;
      etat: string;
    }>(
      'POST',
      '/api/courses',
      {
        jeton,
        corps: {
          depart: {
            lat: 4.0511,
            lon: 9.7679,
          },
          arrivee: {
            lat: 4.0521,
            lon: 9.7679,
          },
        },
      }
    );

    expect(creation.statut).toBe(201);
    expect(creation.donnees.etat).toBe('DEMANDEE');

    const idCourse = creation.donnees.id;

    expect(typeof idCourse).toBe('string');
    expect(idCourse.length).toBeGreaterThan(0);

    // 4. Consultation de sa propre course.
    const consultation = await api<{
      id: string;
      etat: string;
    }>(
      'GET',
      `/api/courses/${idCourse}`,
      { jeton }
    );

    expect(consultation.statut).toBe(200);
    expect(consultation.donnees.id).toBe(idCourse);
    expect(consultation.donnees.etat).toBe('DEMANDEE');

  }
);

