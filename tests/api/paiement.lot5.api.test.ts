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

describe('Lot 5 - paiement (simulation passerelle)', () => {
  test('refus passerelle: course reste TERMINEE, aucune ecriture comptable, aucun debit', async () => {
    const { id, p } = await allerJusquaTerminee();
    await api('POST', '/api/test/passerelle', { corps: { mode: 'echec' } });

    const r = await api('POST', '/api/courses/' + id + '/payer', { jeton: p, corps: { operateur: 'ORANGE' } });
    expect(r.statut).toBe(502);

    const course = await contexte().depot.course(id);
    const ecritures = await contexte().depot.ecritures();
    const pass = await api('GET', '/api/test/passerelle');
    expect(course?.etat).toBe('TERMINEE');
    expect(course?.dernierPaiement).toBe('ECHEC');
    expect(ecritures.filter(e => e.courseId === id)).toHaveLength(0);
    expect(pass.donnees.debits).toHaveLength(0);
  });

  test('lenteur passerelle (dans timeout): paiement OK et comptabilite coherente', async () => {
    const { id, p, montant } = await allerJusquaTerminee();
    await api('POST', '/api/test/passerelle', { corps: { mode: 'ok', latenceMs: 50 } });
    const r = await api('POST', '/api/courses/' + id + '/payer', { jeton: p, corps: { operateur: 'MTN' } });
    expect(r.statut).toBe(200);
    const course = await contexte().depot.course(id);
    const ecritures = (await contexte().depot.ecritures()).filter(e => e.courseId === id);
    const debit = ecritures.find(e => e.type === 'DEBIT_PASSAGER')?.montant ?? 0;
    const credit = ecritures.find(e => e.type === 'CREDIT_CHAUFFEUR')?.montant ?? 0;
    const com = ecritures.find(e => e.type === 'COMMISSION')?.montant ?? 0;
    expect(course?.etat).toBe('PAYEE');
    expect((await api('GET', '/api/test/passerelle')).donnees.debits.length).toBe(1);
    expect(debit).toBe(montant);
    expect(credit + com).toBe(debit);
    expect(ecritures).toHaveLength(3);
  });

  test('concurrence: 5 demandes paiement simultanees => 1 seul debit/comptabilisation', async () => {
    const { id, p, montant } = await allerJusquaTerminee();
    await api('POST', '/api/test/passerelle', { corps: { mode: 'ok', latenceMs: 30 } });

    const reqs = Array.from({ length: 5 }, () => api('POST', '/api/courses/' + id + '/payer', { jeton: p, corps: { operateur: 'ORANGE' } }));
    const res = await Promise.all(reqs);
    const ok = res.filter(r => r.statut === 200);
    const conflits = res.filter(r => r.statut === 409);

    // Invariant attendu: un seul paiement effectif pour la meme course.
    expect(ok).toHaveLength(1);
    expect(conflits).toHaveLength(4);

    const course = await contexte().depot.course(id);
    const ecritures = (await contexte().depot.ecritures()).filter(e => e.courseId === id);
    const pass = await api('GET', '/api/test/passerelle');
    const somme = ecritures.reduce((s, e) => s + e.montant, 0);
    expect(course?.etat).toBe('PAYEE');
    expect(pass.donnees.debits).toHaveLength(1);
    expect(ecritures).toHaveLength(3);
    expect(somme).toBe(montant + Math.round(montant * 0.85) + Math.round(montant * 0.15));
  });
});
