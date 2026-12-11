import { beforeEach, describe, expect, test } from 'vitest';
import { api, jetonPassager, reinitialiser } from '../helpers/api';
import { contexte } from '@/infra/contexte';

beforeEach(reinitialiser);

async function allerJusquaTerminee() {
  const depart = { lat: 4.0511, lon: 9.7679 };
  const arrivee = { lat: 4.0612, lon: 9.7861 };
  const p = await jetonPassager(0);
  const cree = await api('POST', '/api/courses', { jeton: p, corps: { depart, arrivee } });
  expect(cree.statut).toBe(201);
  const id = cree.donnees.id as string;
  const attrib = await api('POST', '/api/courses/' + id + '/attribuer', { jeton: p, maintenant: '2026-11-23T10:00:00Z' });
  expect(attrib.statut).toBe(200);
  const ch = attrib.donnees.chauffeurId as string;
  const chauffeur = await contexte().depot.chauffeur(ch);
  const rCh = await api('POST', '/api/auth/connexion', { corps: { telephone: chauffeur?.telephone, motDePasse: 'motdepasse-demo' } });
  expect(rCh.statut).toBe(200);
  const jc = rCh.donnees.token as string;
  const t1 = '2026-11-23T10:02:00Z';
  const t2 = '2026-11-23T10:05:00Z';
  expect((await api('POST', '/api/courses/' + id + '/arriver', { jeton: jc, maintenant: t1 })).statut).toBe(200);
  expect((await api('POST', '/api/courses/' + id + '/demarrer', { jeton: jc, maintenant: t1 })).statut).toBe(200);
  const trace = [depart, { lat: 4.055, lon: 9.775 }, arrivee];
  const term = await api('POST', '/api/courses/' + id + '/terminer', { jeton: jc, maintenant: t2, corps: { trace, attenteSec: 0 } });
  expect(term.statut).toBe(200);
  return { id, p, montant: term.donnees.montant as number };
}

describe('ANO Lot 5 - paiement timeout passerelle', () => {
  test('delai depasse passerelle: ne doit pas debiter/valider la course cote metier', async () => {
    const { id, p } = await allerJusquaTerminee();
    await api('POST', '/api/test/passerelle', { corps: { mode: 'delai', latenceMs: 0 } });
    const r = await api('POST', '/api/courses/' + id + '/payer', { jeton: p, corps: { operateur: 'MTN' } });

    // Attendu metier: echec/timeout visible et aucune comptabilisation definitive incoherente.
    // Defaut observe: 200 + course PAYEE + ecritures creees malgre timeout.
    expect(r.statut).toBe(504);
    const course = await contexte().depot.course(id);
    const ecritures = (await contexte().depot.ecritures()).filter(e => e.courseId === id);
    const pass = await api('GET', '/api/test/passerelle');
    expect(course?.etat).toBe('TERMINEE');
    expect(ecritures).toHaveLength(0);
    expect(pass.donnees.debits).toHaveLength(0);
  });
});
