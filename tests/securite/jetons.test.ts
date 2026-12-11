import { decodeJwt, SignJWT } from 'jose';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, DEMO, jetonAdmin, jetonPassager, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

describe('Authentification des actions de course', () => {
  test('EF-AUT-03 · RIS-10 · F5-G05 : une action sans jeton est refusée', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, { maintenant });

    expect(refus.statut).toBe(401);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-AUT-03 · RIS-10 · F5-G05 : une action avec un jeton malformé est refusée', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: 'pas-un-jeton',
      maintenant,
    });

    expect(refus.statut).toBe(401);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-AUT-03 · RIS-10 · F5-G05 : un jeton signé avec un autre secret est refusé', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const chauffeurAssigne = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id === attribution.donnees.chauffeurId,
    );
    if (!chauffeurAssigne) {
      throw new Error('Le chauffeur assigné doit appartenir au jeu de démonstration.');
    }

    const cleDifferente = new TextEncoder().encode('cle-de-test-differente-du-secret-jwt-configure');
    const jetonSigneAutrement = await new SignJWT({
      role: 'chauffeur',
      nom: chauffeurAssigne.nom,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(chauffeurAssigne.id)
      .setIssuedAt()
      .setExpirationTime('2h')
      .sign(cleDifferente);

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: jetonSigneAutrement,
      maintenant,
    });

    expect(refus.statut).toBe(401);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-AUT-03 · RIS-10 · F5-G05 : un jeton alg:none sans signature est refusé', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const chauffeurAssigne = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id === attribution.donnees.chauffeurId,
    );
    if (!chauffeurAssigne) {
      throw new Error('Le chauffeur assigné doit appartenir au jeu de démonstration.');
    }

    const entete = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const charge = Buffer.from(JSON.stringify({
      sub: chauffeurAssigne.id,
      role: 'chauffeur',
      nom: chauffeurAssigne.nom,
      exp: Date.UTC(2100, 0, 1) / 1000,
    })).toString('base64url');
    const jetonSansSignature = `${entete}.${charge}.`;

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: jetonSansSignature,
      maintenant,
    });

    expect(refus.statut).toBe(401);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-AUT-03 · RIS-10 · F5-G05 : modifier le rôle invalide la signature du jeton', async () => {
    const jetonPassagerValide = await jetonPassager();
    const [entete, , signature] = jetonPassagerValide.split('.');
    if (!entete || !signature) {
      throw new Error('Le jeton émis doit contenir son en-tête et sa signature.');
    }

    const chargeModifiee = Buffer.from(JSON.stringify({
      ...decodeJwt(jetonPassagerValide),
      role: 'admin',
    })).toString('base64url');
    const jetonRoleModifie = `${entete}.${chargeModifiee}.${signature}`;

    const refus = await api('GET', '/api/admin/courses', {
      jeton: jetonRoleModifie,
    });

    expect(refus.statut).toBe(401);
  });

  test('EF-AUT-03 · RIS-10 · F5-G05 : le jeton expire après deux heures selon X-Test-Now', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const debut = new Date('2026-11-23T09:00:00Z');
      vi.setSystemTime(debut);
      const jeton = await jetonAdmin();
      const dureeJetonMs = 2 * 60 * 60 * 1000;

      const avantExpiration = new Date(debut.getTime() + dureeJetonMs - 1000);
      vi.setSystemTime(avantExpiration);
      const encoreValide = await api('GET', '/api/admin/courses', {
        jeton,
        maintenant: avantExpiration,
      });
      expect(encoreValide.statut).toBe(200);

      const apresExpiration = new Date(debut.getTime() + dureeJetonMs + 1000);
      vi.setSystemTime(apresExpiration);
      const expire = await api('GET', '/api/admin/courses', {
        jeton,
        maintenant: apresExpiration,
      });
      expect(expire.statut).toBe(401);
    } finally {
      vi.useRealTimers();
    }
  });
});
