import { afterEach, describe, expect, test, vi } from 'vitest';
import { maintenant } from '@/api/http';
import { api, reinitialiser } from '../helpers/api';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('Interfaces de test indisponibles en production', () => {
  test('X-Test-Now est ignoré lorsque TEST_MODE est désactivé', async () => {
    await reinitialiser();
    vi.stubEnv('TEST_MODE', '0');
    vi.useFakeTimers();

    const heureSysteme = new Date('2026-12-09T08:00:00Z');
    vi.setSystemTime(heureSysteme);
    const requete = new Request('http://localhost/api/courses', {
      headers: { 'X-Test-Now': '2026-11-23T09:00:00Z' },
    });

    expect(maintenant(requete).toISOString()).toBe(heureSysteme.toISOString());
  });

  test('les routes reset, journal et passerelle répondent 404 sans TEST_MODE', async () => {
    await reinitialiser();
    vi.stubEnv('TEST_MODE', '0');

    const reponses = await Promise.all([
      api('POST', '/api/test/reset'),
      api('GET', '/api/test/journal'),
      api('GET', '/api/test/passerelle'),
      api('POST', '/api/test/passerelle', { corps: { mode: 'ok' } }),
    ]);

    for (const reponse of reponses) {
      expect(reponse.statut).toBe(404);
    }
  });
});
