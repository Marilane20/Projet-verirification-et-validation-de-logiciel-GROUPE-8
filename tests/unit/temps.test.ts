import { describe, expect, test } from 'vitest';
import { ageRevolu, enDouala, heureLocale, parseDateIso } from '../../src/domain/temps';

describe('temps', () => {
  test('enDouala retourne les composantes en fuseau Africa/Douala', () => {
    const d = enDouala(new Date('2026-11-23T23:30:00Z')); // +01:00 => 00:30 le 24
    expect(d).toMatchObject({ annee: 2026, mois: 11, jour: 24, heure: 0, minute: 30 });
  });

  test('parseDateIso valide / invalide', () => {
    expect(parseDateIso('1990-05-10')).toEqual({ annee: 1990, mois: 5, jour: 10 });
    expect(parseDateIso('1990-02-30')).toBeNull();
    expect(parseDateIso('10-05-1990')).toBeNull();
    expect(parseDateIso(null)).toBeNull();
  });

  test('ageRevolu (calcul actuel) et heureLocale', () => {
    const maintenant = new Date('2026-11-23T10:00:00Z');
    expect(ageRevolu({ annee: 2005, mois: 1, jour: 1 }, maintenant)).toBe(21);
    expect(typeof heureLocale(new Date('2026-11-23T10:00:00Z'))).toBe('number');
  });
});
