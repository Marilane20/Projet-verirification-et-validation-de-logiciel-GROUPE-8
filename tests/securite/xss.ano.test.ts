import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test } from 'vitest';
import PageChauffeur from '@/app/chauffeurs/[id]/page';
import { api, jetonChauffeur, jetonPassager, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

const MAINTENANT = '2026-11-23T09:00:00Z';
const TRACE_COURSE = [
  { lat: 4.0511, lon: 9.7679 },
  { lat: 4.0612, lon: 9.7861 },
];

describe('Anomalies XSS sur les avis chauffeur', () => {
  test('ANO-002 · EF-NOT-03 · RIS-11 : un commentaire stocké est affiché comme texte', async () => {
    const commentaire = '<script>alert(1)</script>';
    const jetonDuPassager = await jetonPassager();
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant: MAINTENANT,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });
    expect(creation.statut).toBe(201);
    const courseId = creation.donnees.id;
    if (typeof courseId !== 'string') {
      throw new Error('Une course créée doit renvoyer un identifiant.');
    }

    const attribution = await api('POST', `/api/courses/${courseId}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant: MAINTENANT,
    });
    expect(attribution.statut).toBe(200);
    const chauffeurId = attribution.donnees.chauffeurId;
    if (typeof chauffeurId !== 'string') {
      throw new Error('Une attribution réussie doit renvoyer un identifiant de chauffeur.');
    }
    const jetonDuChauffeur = await jetonChauffeur(chauffeurId);

    for (const action of ['arriver', 'demarrer']) {
      const reponse = await api('POST', `/api/courses/${courseId}/${action}`, {
        jeton: jetonDuChauffeur,
        maintenant: MAINTENANT,
      });
      expect(reponse.statut).toBe(200);
    }

    const terminaison = await api('POST', `/api/courses/${courseId}/terminer`, {
      jeton: jetonDuChauffeur,
      maintenant: MAINTENANT,
      corps: { trace: TRACE_COURSE, attenteSec: 0 },
    });
    expect(terminaison.statut).toBe(200);

    const paiement = await api('POST', `/api/courses/${courseId}/payer`, {
      jeton: jetonDuPassager,
      maintenant: MAINTENANT,
      corps: { operateur: 'ORANGE' },
    });
    expect(paiement.statut).toBe(200);

    const notation = await api('POST', `/api/courses/${courseId}/noter`, {
      jeton: jetonDuPassager,
      corps: { note: 5, commentaire },
    });
    expect(notation.statut).toBe(200);

    const page = await PageChauffeur({ params: Promise.resolve({ id: chauffeurId }) });
    const rendu = renderToStaticMarkup(page);

    expect(rendu).not.toContain('<script>alert(1)</script>');
    expect(rendu).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
