
import { describe, expect, test } from 'vitest';

/**
 * LOT 4 - Tests d'intégration avec MongoDB réel.
 * Groupe G08 - BendSkin Go.
 *
 * Scénario : INT-01 - Parcours nominal complet.
 *
 * Références :
 * EF-AUT-02, EF-ATT-01 à 04,
 * F5, EF-CYC-02, EF-PAI-01/02/05/07,
 * EF-NOT-01, EF-ADM-02.
 *
 * Oracle : cahier des charges v1.0.
 * Tolérance : 0.
 *
 * Environnement :
 * - Serveur Next.js réel.
 * - MongoDB 7.0 via Docker.
 * - TEST_MODE=1.
 * - Requêtes HTTP réelles.
 */

const BASE_URL =
  process.env.INTEGRATION_BASE_URL ??
  'http://localhost:3000';

const HEURE_REFERENCE =
  '2026-11-23T10:00:00+01:00';

type OptionsHTTP = {
  jeton?: string;
  corps?: unknown;
};

type Connexion = {
  token: string;
  role: string;
  id: string;
};

type Course = {
  id: string;
  etat: string;
  passagerId: string;
  chauffeurId: string | null;
  distanceM: number | null;
  montant: number | null;
  commission: number | null;
  note: number | null;
  commentaire: string | null;
  dernierPaiement: string | null;
};

type Chauffeur = {
  id: string;
  disponible: boolean;
  nbCourses: number;
};

type Debit = {
  telephone: string;
  montant: number;
  operateur: string;
};

type Passerelle = {
  debits: Debit[];
};

type Statistiques = {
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


/**
 * Helper HTTP réel.
 * Aucun appel direct aux handlers de src/.
 */
async function http<T = unknown>(
  methode: string,
  route: string,
  options: OptionsHTTP = {}
): Promise<{ statut: number; donnees: T }> {

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Test-Now': HEURE_REFERENCE,
  };

  if (options.jeton) {
    headers.Authorization =
      `Bearer ${options.jeton}`;
  }

  const reponse = await fetch(
    `${BASE_URL}${route}`,
    {
      method: methode,
      headers,
      body: options.corps === undefined
        ? undefined
        : JSON.stringify(options.corps),
      signal: AbortSignal.timeout(30000),
    }
  );

  const texte = await reponse.text();

  let donnees: T;

  try {
    donnees = JSON.parse(texte) as T;
  } catch {
    throw new Error(
      `${methode} ${route} : HTTP ${reponse.status}, réponse non JSON`
    );
  }

  return {
    statut: reponse.status,
    donnees,
  };

}


/**
 * Authentification par HTTP.
 */
async function connexion(
  telephone: string,
  motDePasse = 'motdepasse-demo'
): Promise<Connexion> {

  const r = await http<Connexion>(
    'POST',
    '/api/auth/connexion',
    {
      corps: {
        telephone,
        motDePasse,
      },
    }
  );

  expect(r.statut, 'Connexion HTTP')
    .toBe(200);

  expect(typeof r.donnees.token)
    .toBe('string');

  expect(r.donnees.token.length)
    .toBeGreaterThan(0);

  return r.donnees;

}


/**
 * Consultation d'une course.
 */
async function verifierCourse(
  id: string,
  jeton: string,
  etat: string
): Promise<Course> {

  const r = await http<Course>(
    'GET',
    `/api/courses/${id}`,
    { jeton }
  );

  expect(r.statut).toBe(200);
  expect(r.donnees.id).toBe(id);
  expect(r.donnees.etat).toBe(etat);

  return r.donnees;

}


/**
 * Exécute une transition puis relit
 * la course par une nouvelle requête HTTP.
 */
async function transition(
  id: string,
  action: string,
  jeton: string,
  etatAttendu: string,
  corps?: unknown
): Promise<Course> {

  const r = await http<Course>(
    'POST',
    `/api/courses/${id}/${action}`,
    {
      jeton,
      corps,
    }
  );

  expect(
    r.statut,
    `Action ${action}`
  ).toBe(200);

  expect(r.donnees.etat)
    .toBe(etatAttendu);

  const course = await verifierCourse(
    id,
    jeton,
    etatAttendu
  );

  console.log(
    `[INT-01] ${action} : ${etatAttendu}`
  );

  return course;

}


async function lireChauffeur(
  id: string
): Promise<Chauffeur> {

  const r = await http<Chauffeur>(
    'GET',
    `/api/chauffeurs/${id}`
  );

  expect(r.statut).toBe(200);

  return r.donnees;

}


async function lireDebits(): Promise<Debit[]> {

  const r = await http<Passerelle>(
    'GET',
    '/api/test/passerelle'
  );

  expect(r.statut).toBe(200);

  expect(Array.isArray(r.donnees.debits))
    .toBe(true);

  return r.donnees.debits;

}


async function lireStatistiques(
  jeton: string
): Promise<Statistiques> {

  const r = await http<Statistiques>(
    'GET',
    '/api/admin/stats',
    { jeton }
  );

  expect(r.statut).toBe(200);

  return r.donnees;

}


describe('LOT 4 - Intégration MongoDB', () => {

  test(
    'INT-01 | F2/F4/F5/F7/F8/F9 : parcours nominal complet',
    async () => {

      // 1. Réinitialisation des données.
      const reset = await http(
        'POST',
        '/api/test/reset'
      );

      expect(reset.statut).toBe(200);

      console.log('[INT-01] Reset OK');


      // 2. Configuration de la passerelle.
      const configuration = await http(
        'POST',
        '/api/test/passerelle',
        {
          corps: {
            mode: 'ok',
            latenceMs: 0,
          },
        }
      );

      expect(configuration.statut)
        .toBe(200);


      // 3. Authentification du passager.
      const passager = await connexion(
        '+237677000001'
      );

      expect(passager.id).toBe('pas-1');

      // Authentification administrateur.
      const admin = await connexion(
        '+237600000000',
        'admin-bendskin-2026'
      );

      const statsAvant =
        await lireStatistiques(admin.token);

      const debitsAvant =
        await lireDebits();


      // 4. Création d'une course.
      const creation = await http<Course>(
        'POST',
        '/api/courses',
        {
          jeton: passager.token,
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

      expect(creation.donnees.etat)
        .toBe('DEMANDEE');

      const id = creation.donnees.id;

      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);

      await verifierCourse(
        id,
        passager.token,
        'DEMANDEE'
      );

      console.log(
        '[INT-01] Course créée :',
        id
      );


      // 5. Attribution du chauffeur.
      const attribution = await transition(
        id,
        'attribuer',
        passager.token,
        'ACCEPTEE'
      );

      const chauffeurId =
        attribution.chauffeurId;

      if (typeof chauffeurId !== 'string') {
        throw new Error(
          'Chauffeur assigné absent'
        );
      }


      // 6. Connexion du chauffeur assigné.
      const telephones: Record<string, string> = {
        'chf-1': '+237699000001',
        'chf-2': '+237699000002',
        'chf-3': '+237699000003',
        'chf-4': '+237699000004',
      };

      const telephoneChauffeur =
        telephones[chauffeurId];

      if (!telephoneChauffeur) {
        throw new Error(
          'Chauffeur de démonstration inconnu'
        );
      }

      const chauffeur = await connexion(
        telephoneChauffeur
      );

      expect(chauffeur.id)
        .toBe(chauffeurId);

      const chauffeurAvant =
        await lireChauffeur(chauffeurId);

      expect(chauffeurAvant.disponible)
        .toBe(false);


      // 7. Arrivée du chauffeur.
      await transition(
        id,
        'arriver',
        chauffeur.token,
        'ARRIVEE'
      );


      // 8. Démarrage de la course.
      await transition(
        id,
        'demarrer',
        chauffeur.token,
        'EN_COURS'
      );


      // 9. Fin de la course.
      const terminee = await transition(
        id,
        'terminer',
        chauffeur.token,
        'TERMINEE',
        {
          trace: [
            {
              lat: 4.0511,
              lon: 9.7679,
            },
            {
              lat: 4.0521,
              lon: 9.7679,
            },
          ],
          attenteSec: 0,
        }
      );

      // Oracle indépendant :
      // distance arrondie = 111 m.
      // minimum tarifaire = 500 FCFA.
      expect(terminee.distanceM).toBe(111);
      expect(terminee.montant).toBe(500);


      // 10. Paiement Mobile Money.
      const payee = await transition(
        id,
        'payer',
        passager.token,
        'PAYEE',
        {
          operateur: 'ORANGE',
        }
      );

      expect(payee.montant).toBe(500);
      expect(payee.commission).toBe(75);

      expect(payee.dernierPaiement)
        .toBe('OK');


      // 11. Vérification du débit.
      const debitsApres =
        await lireDebits();

      expect(
        debitsApres.length -
        debitsAvant.length
      ).toBe(1);

      expect(debitsApres).toContainEqual(
        expect.objectContaining({
          telephone: '+237677000001',
          montant: 500,
          operateur: 'ORANGE',
        })
      );

      const sommeAvant = debitsAvant.reduce(
        (total, d) => total + d.montant,
        0
      );

      const sommeApres = debitsApres.reduce(
        (total, d) => total + d.montant,
        0
      );

      expect(sommeApres - sommeAvant)
        .toBe(500);


      // 12. Vérification du chauffeur.
      const chauffeurApres =
        await lireChauffeur(chauffeurId);

      expect(chauffeurApres.disponible)
        .toBe(true);

      expect(chauffeurApres.nbCourses)
        .toBe(chauffeurAvant.nbCourses + 1);


      // 13. Notation du chauffeur.
      const note = await transition(
        id,
        'noter',
        passager.token,
        'PAYEE',
        {
          note: 4,
          commentaire: 'Tres bien',
        }
      );

      expect(note.note).toBe(4);

      expect(note.commentaire)
        .toBe('Tres bien');


      // 14. Consultation par les acteurs autorisés.
      await verifierCourse(
        id,
        passager.token,
        'PAYEE'
      );

      await verifierCourse(
        id,
        chauffeur.token,
        'PAYEE'
      );

      const courseAdmin =
        await verifierCourse(
          id,
          admin.token,
          'PAYEE'
        );

      expect(courseAdmin.note).toBe(4);
      expect(courseAdmin.montant).toBe(500);


      // 15. Vérification comptable.
      const statsApres =
        await lireStatistiques(admin.token);

      expect(statsApres.nbCourses)
        .toBe(statsAvant.nbCourses + 1);

      expect(
        statsApres.chiffreAffaires -
        statsAvant.chiffreAffaires
      ).toBe(500);

      expect(
        statsApres.commissions -
        statsAvant.commissions
      ).toBe(75);

      const netsAvant =
        statsAvant.parChauffeur.reduce(
          (total, c) => total + c.revenusNets,
          0
        );

      const netsApres =
        statsApres.parChauffeur.reduce(
          (total, c) => total + c.revenusNets,
          0
        );

      expect(netsApres - netsAvant)
        .toBe(425);

      expect(
        (sommeApres - sommeAvant)
      ).toBe(
        (netsApres - netsAvant) +
        (statsApres.commissions -
          statsAvant.commissions)
      );

      console.log(
        '[INT-01] Bilan final :',
        JSON.stringify({
          courseId: id,
          etat: courseAdmin.etat,
          montant: courseAdmin.montant,
          commission: courseAdmin.commission,
          debit: sommeApres - sommeAvant,
          revenuNet: netsApres - netsAvant,
          note: courseAdmin.note,
        }, null, 2)
      );

    },
    60000
  );

});



/**
 * Vérification complémentaire des anomalies
 * ANO-12 et ANO-14 sur MongoDB réel.
 *
 * Oracle : CDC v1.0.
 * Références : EF-PAI-04 à 07.
 * Tolérance : 0 FCFA.
 */

async function preparerPaiementIntegration() {

  const reset = await http(
    'POST',
    '/api/test/reset'
  );

  expect(reset.statut).toBe(200);

  const passager = await connexion(
    '+237677000001'
  );

  const admin = await connexion(
    '+237600000000',
    'admin-bendskin-2026'
  );

  const creation = await http<Course>(
    'POST',
    '/api/courses',
    {
      jeton: passager.token,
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
  expect(creation.donnees.etat)
    .toBe('DEMANDEE');

  const id = creation.donnees.id;

  expect(typeof id).toBe('string');
  expect(id.length).toBeGreaterThan(0);

  const attribution = await transition(
    id,
    'attribuer',
    passager.token,
    'ACCEPTEE'
  );

  const chauffeurId =
    attribution.chauffeurId;

  if (typeof chauffeurId !== 'string') {
    throw new Error(
      'Chauffeur assigné absent'
    );
  }

  const telephones: Record<string, string> = {
    'chf-1': '+237699000001',
    'chf-2': '+237699000002',
    'chf-3': '+237699000003',
    'chf-4': '+237699000004',
  };

  const telephone = telephones[chauffeurId];

  if (!telephone) {
    throw new Error(
      'Chauffeur de démonstration inconnu'
    );
  }

  const chauffeur = await connexion(
    telephone
  );

  expect(chauffeur.id).toBe(chauffeurId);

  await transition(
    id,
    'arriver',
    chauffeur.token,
    'ARRIVEE'
  );

  await transition(
    id,
    'demarrer',
    chauffeur.token,
    'EN_COURS'
  );

  const terminee = await transition(
    id,
    'terminer',
    chauffeur.token,
    'TERMINEE',
    {
      trace: [
        { lat: 4.0511, lon: 9.7679 },
        { lat: 4.0521, lon: 9.7679 },
      ],
      attenteSec: 0,
    }
  );

  expect(terminee.distanceM).toBe(111);
  expect(terminee.montant).toBe(500);

  return {
    id,
    passager,
    chauffeur,
    chauffeurId,
    admin,
  };

}


async function configurerPasserelleIntegration(
  mode: 'ok' | 'echec' | 'delai',
  latenceMs: number
) {

  const r = await http(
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

  const verification = await http<{
    mode: string;
    latenceMs: number;
  }>(
    'GET',
    '/api/test/passerelle'
  );

  expect(verification.statut).toBe(200);
  expect(verification.donnees.mode)
    .toBe(mode);

  expect(verification.donnees.latenceMs)
    .toBe(latenceMs);

}


describe('LOT 4 - Intégration des paiements', () => {

  /**
   * INT-02 :
   * Paiement unique avec latence inférieure
   * au délai maximal de 5000 ms.  
   *  Vérification du paiement avec une latence
   * inférieure au délai maximal du CDC (EF-PAI-04).
   */
  test(
    'INT-02 | EF-PAI-04/05/07 : paiement avec latence de 3000 ms',
    async () => {

      const {
        id,
        passager,
        chauffeurId,
        admin,
      } = await preparerPaiementIntegration();

      await configurerPasserelleIntegration(
        'ok',
        3000
      );

      const debitsAvant =
        await lireDebits();

      const statsAvant =
        await lireStatistiques(admin.token);

      const chauffeurAvant =
        await lireChauffeur(chauffeurId);

      const debut = performance.now();

      const paiement = await http<Course>(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager.token,
          corps: {
            operateur: 'ORANGE',
          },
        }
      );

      const duree = performance.now() - debut;

      const debitsApres =
        await lireDebits();

      const statsApres =
        await lireStatistiques(admin.token);

      const chauffeurApres =
        await lireChauffeur(chauffeurId);

      const lecture = await http<Course>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager.token }
      );

      expect(lecture.statut).toBe(200);

      const nouveauxDebits =
        debitsApres.length - debitsAvant.length;

      const montantDebite =
        debitsApres.reduce(
          (s, d) => s + d.montant, 0
        ) -
        debitsAvant.reduce(
          (s, d) => s + d.montant, 0
        );

      const variationCA =
        statsApres.chiffreAffaires -
        statsAvant.chiffreAffaires;

      const variationCommission =
        statsApres.commissions -
        statsAvant.commissions;

      const variationNet =
        statsApres.parChauffeur.reduce(
          (s, c) => s + c.revenusNets, 0
        ) -
        statsAvant.parChauffeur.reduce(
          (s, c) => s + c.revenusNets, 0
        );

      console.log(
        '[INT-02] Résultats :',
        JSON.stringify({
          id,
          dureeMs: Math.round(duree),
          statut: paiement.statut,
          etat: lecture.donnees.etat,
          dernierPaiement:
            lecture.donnees.dernierPaiement,
          nouveauxDebits,
          montantDebite,
          variationCA,
          variationCommission,
          variationNet,
        }, null, 2)
      );

      // Assertions souples pour relever
      // toutes les conséquences observables.

      expect.soft(paiement.statut)
        .toBe(200);

      expect.soft(lecture.donnees.etat)
        .toBe('PAYEE');

      expect.soft(lecture.donnees.montant)
        .toBe(500);

      expect.soft(lecture.donnees.commission)
        .toBe(75);

      expect.soft(nouveauxDebits)
        .toBe(1);

      expect.soft(montantDebite)
        .toBe(500);

      expect.soft(variationCA)
        .toBe(500);

      expect.soft(variationCommission)
        .toBe(75);

      expect.soft(variationNet)
        .toBe(425);

      expect.soft(statsApres.nbCourses)
        .toBe(statsAvant.nbCourses + 1);

      expect.soft(montantDebite)
        .toBe(
          variationNet + variationCommission
        );

      expect.soft(chauffeurApres.disponible)
        .toBe(true);

      expect.soft(chauffeurApres.nbCourses)
        .toBe(chauffeurAvant.nbCourses + 1);

    },
    60000
  );


  /**
   * INT-03 :
   * Dépassement du délai maximal
   * de la passerelle Mobile Money.
   *
   * Vérification de ANO-12.
   */
  test(
    'ANO-12 | INT-03 | EF-PAI-04/06/07 : dépassement du délai de paiement',
    async () => {

      const {
        id,
        passager,
        chauffeurId,
        admin,
      } = await preparerPaiementIntegration();

      await configurerPasserelleIntegration(
        'delai',
        6000
      );

      const debitsAvant =
        await lireDebits();

      const statsAvant =
        await lireStatistiques(admin.token);

      const chauffeurAvant =
        await lireChauffeur(chauffeurId);

      const debut = performance.now();

      const paiement = await http<Course>(
        'POST',
        `/api/courses/${id}/payer`,
        {
          jeton: passager.token,
          corps: {
            operateur: 'ORANGE',
          },
        }
      );

      const duree = performance.now() - debut;

      const debitsApres =
        await lireDebits();

      const statsApres =
        await lireStatistiques(admin.token);

      const chauffeurApres =
        await lireChauffeur(chauffeurId);

      const lecture = await http<Course>(
        'GET',
        `/api/courses/${id}`,
        { jeton: passager.token }
      );

      expect(lecture.statut).toBe(200);

      console.log(
        '[INT-03] Résultats :',
        JSON.stringify({
          id,
          dureeMs: Math.round(duree),
          statut: paiement.statut,
          etat: lecture.donnees.etat,
          dernierPaiement:
            lecture.donnees.dernierPaiement,
          nouveauxDebits:
            debitsApres.length -
            debitsAvant.length,
          variationCA:
            statsApres.chiffreAffaires -
            statsAvant.chiffreAffaires,
          variationCommission:
            statsApres.commissions -
            statsAvant.commissions,
          variationNbCourses:
            statsApres.nbCourses -
            statsAvant.nbCourses,
          variationCoursesChauffeur:
            chauffeurApres.nbCourses -
            chauffeurAvant.nbCourses,
        }, null, 2)
      );

      expect.soft(paiement.statut)
        .toBe(504);

      expect.soft(lecture.donnees.etat)
        .toBe('TERMINEE');

      expect.soft(
        lecture.donnees.dernierPaiement
      ).toBe('DELAI');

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

      expect.soft(chauffeurApres.nbCourses)
        .toBe(chauffeurAvant.nbCourses);

      // Vérification complémentaire ANO-12 :
      // détecter un éventuel débit tardif après
      // le dépassement du délai de paiement.

      await new Promise<void>(resolve =>
        setTimeout(resolve, 8000)
      );

      const debitsDifferes = await lireDebits();

      console.log(
        '[INT-03] Vérification différée :',
        JSON.stringify({
          id,
          nouveauxDebitsDifferes:
            debitsDifferes.length - debitsAvant.length,
        }, null, 2)
      );

      expect.soft(debitsDifferes)
        .toEqual(debitsAvant);

    },
    60000
  );

});

/**
 * INT-04 : vérification de l'atomicité
 * des paiements concurrents (EF-PAI-03).
 *
 * Concurrence avec délai maximal de 5000 ms.
 * Références : EF-PAI-03, EF-PAI-05, EF-PAI-07.
 * Oracle : CDC v1.0.
 * Tolérance : 0.
 */

test(
  'INT-04 | EF-PAI-03/05/07 : paiements concurrents sur MongoDB',
  async () => {

    const {
      id,
      passager,
      chauffeurId,
      admin,
    } = await preparerPaiementIntegration();

    await configurerPasserelleIntegration(
      'ok',
      3000
    );

    const debitsAvant = await lireDebits();

    const statsAvant =
      await lireStatistiques(admin.token);

    const chauffeurAvant =
      await lireChauffeur(chauffeurId);

    const options = {
      jeton: passager.token,
      corps: {
        operateur: 'ORANGE',
      },
    };

    const resultats = await Promise.all([
      http<Course>(
        'POST',
        `/api/courses/${id}/payer`,
        options
      ),
      http<Course>(
        'POST',
        `/api/courses/${id}/payer`,
        options
      ),
    ]);

    const statuts = resultats
      .map(r => r.statut)
      .sort((a, b) => a - b);

    const debitsApres =
      await lireDebits();

    const statsApres =
      await lireStatistiques(admin.token);

    const chauffeurApres =
      await lireChauffeur(chauffeurId);

    const lecture = await http<Course>(
      'GET',
      `/api/courses/${id}`,
      { jeton: passager.token }
    );

    expect(lecture.statut).toBe(200);

    const nouveauxDebits =
      debitsApres.length - debitsAvant.length;

    const montantDebite =
      debitsApres.reduce(
        (s, d) => s + d.montant, 0
      ) -
      debitsAvant.reduce(
        (s, d) => s + d.montant, 0
      );

    console.log(
      '[INT-04] Résultats :',
      JSON.stringify({
        id,
        statuts,
        etat: lecture.donnees.etat,
        nouveauxDebits,
        montantDebite,
        variationCA:
          statsApres.chiffreAffaires -
          statsAvant.chiffreAffaires,
        variationCommission:
          statsApres.commissions -
          statsAvant.commissions,
        variationCoursesChauffeur:
          chauffeurApres.nbCourses -
          chauffeurAvant.nbCourses,
      }, null, 2)
    );

    expect.soft(statuts)
      .toEqual([200, 409]);

    expect.soft(lecture.donnees.etat)
      .toBe('PAYEE');

    expect.soft(nouveauxDebits)
      .toBe(1);

    expect.soft(montantDebite)
      .toBe(500);

    expect.soft(
      statsApres.chiffreAffaires -
      statsAvant.chiffreAffaires
    ).toBe(500);

    expect.soft(
      statsApres.commissions -
      statsAvant.commissions
    ).toBe(75);

    expect.soft(statsApres.nbCourses)
      .toBe(statsAvant.nbCourses + 1);

    expect.soft(chauffeurApres.nbCourses)
      .toBe(chauffeurAvant.nbCourses + 1);

  },
  60000
);

