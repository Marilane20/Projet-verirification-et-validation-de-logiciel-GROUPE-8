import { beforeEach, describe, expect, test } from 'vitest';
import { api, DEMO, jetonChauffeur, jetonPassager, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

describe('Anomalies de contrôle d’accès', () => {
  test('ANO-001 · EF-CYC-02 · RIS-03 · F5-L04 : un autre passager ne peut pas lire la course', async () => {
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: await jetonPassager(),
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const refus = await api('GET', `/api/courses/${creation.donnees.id}`, {
      jeton: await jetonPassager(1),
    });

    expect(refus.statut).toBe(403);
  });

  test('ANO-003 · EF-CYC-02 · RIS-03 · F5-L05 : un chauffeur non assigné ne peut pas lire la course', async () => {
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

    const attribution = await api('POST', `/api/courses/${creation.donnees.id}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });
    expect(attribution.statut).toBe(200);

    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== attribution.donnees.chauffeurId,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un chauffeur non assigné.');
    }

    const refus = await api('GET', `/api/courses/${creation.donnees.id}`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
    });

    expect(refus.statut).toBe(403);
  });
});
