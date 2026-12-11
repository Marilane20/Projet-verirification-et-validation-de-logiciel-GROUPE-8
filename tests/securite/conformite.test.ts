import { beforeEach, describe, expect, test } from 'vitest';
import { lignesJournal } from '@/infra/journal';
import { api, reinitialiser } from '../helpers/api';

beforeEach(async () => {
  await reinitialiser();
  lignesJournal.length = 0;
});

describe('Conformité ENF-CONF-01 · RIS-12', () => {
  test('le journal masque le téléphone et ne contient ni mot de passe ni GPS', async () => {
    const telephone = '+237612345689';
    const motDePasse = 'mot-de-passe-confidentialite';

    const inscription = await api('POST', '/api/auth/inscription', {
      corps: { nom: 'Awa Ng', telephone, motDePasse },
    });
    expect(inscription.statut).toBe(201);

    const connexion = await api('POST', '/api/auth/connexion', {
      corps: { telephone, motDePasse },
    });
    expect(connexion.statut).toBe(200);

    const estimation = await api('POST', '/api/estimations', {
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });
    expect(estimation.statut).toBe(200);

    const journal = await api('GET', '/api/test/journal');
    expect(journal.statut).toBe(200);
    const contenu = journal.donnees.lignes.join('\n');

    expect(contenu).toContain('+2376XXXXXX89');
    expect(contenu).not.toContain(telephone);
    expect(contenu).not.toContain(motDePasse);
    expect(contenu).not.toContain('4.0511');
    expect(contenu).not.toContain('9.7679');
    expect(contenu).not.toContain('4.0612');
    expect(contenu).not.toContain('9.7861');
  });
});
