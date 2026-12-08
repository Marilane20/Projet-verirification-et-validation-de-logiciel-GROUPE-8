import { beforeEach, describe, expect, test } from 'vitest';
import { api, DEMO, jetonChauffeur, jetonPassager, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

describe('Contrôle d’accès des transitions de course', () => {
  test('EF-CYC-02 · RIS-03 · F5-G02 : un autre chauffeur ne peut pas faire arriver la course', async () => {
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

    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== attribution.donnees.chauffeurId,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un autre chauffeur.');
    }

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant,
    });

    expect(refus.statut).toBe(403);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-CYC-02 · RIS-03 · F5-G03 : un autre chauffeur ne peut pas démarrer la course', async () => {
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

    const arrivee = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: await jetonChauffeur(chauffeurAssigne.id),
      maintenant,
    });

    expect(arrivee.statut).toBe(200);
    expect(arrivee.donnees.etat).toBe('ARRIVEE');

    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== chauffeurAssigne.id,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un autre chauffeur.');
    }

    const refus = await api('POST', `/api/courses/${idCourse}/demarrer`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant,
    });

    expect(refus.statut).toBe(403);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ARRIVEE');
  });
});
