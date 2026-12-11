import { describe, expect, test } from 'vitest';
import { arrondiSuperieur, estNuit, minutesAttente, tarif, tranchesKm } from '../../src/domain/tarif';

describe('EF-TAR - tarif (CDC v1.0)', () => {
  // EF-TAR-03 : 0 si distance <= 1000m, sinon ceil((distance-1000)/500)
  test.each([
    { distanceM: 0, attendu: 0, cas: 'distance nulle' },
    { distanceM: 800, attendu: 0, cas: 'sous le 1er km inclus' },
    { distanceM: 1000, attendu: 0, cas: 'borne incluse 1000m' },
    { distanceM: 1001, attendu: 1, cas: '1re tranche entamée' },
    { distanceM: 1501, attendu: 2, cas: '2e tranche entamée' },
    { distanceM: 2600, attendu: 4, cas: 'exemple CDC 2600m' },
  ])('tranchesKm $distanceM m -> $attendu ($cas)', ({ distanceM, attendu }) => {
    expect(tranchesKm(distanceM)).toBe(attendu);
  });

  // CDC EF-TAR-04 (franchise 180s, puis minutes entamées) est vérifié dans ANO-tarif.cdc.test.ts.
  // Ici on garde un cas non ambigu (0s) pour ne pas masquer l'anomalie sans corriger src.
  test.each([
    { attenteSec: 0, attendu: 0, cas: "pas d'attente" },
  ])('minutesAttente $attenteSec s -> $attendu ($cas)', ({ attenteSec, attendu }) => {
    expect(minutesAttente(attenteSec)).toBe(attendu);
  });

  // EF-TAR-07 : arrondi au multiple de 25 supérieur ; minimum 500
  test.each([
    { montant: 1, pas: 25, attendu: 25 },
    { montant: 25, pas: 25, attendu: 25 },
    { montant: 26, pas: 25, attendu: 50 },
    { montant: 780, pas: 25, attendu: 800 },
  ])('arrondiSuperieur($montant,$pas) = $attendu', ({ montant, pas, attendu }) => {
    expect(arrondiSuperieur(montant, pas)).toBe(attendu);
  });

  // EF-TAR-06 : nuit si heure Douala >=22h ou <6h (bornes incluses/exclues selon CDC)
  test.each([
    { iso: '2026-11-23T12:00:00+01:00', attendu: false, cas: 'jour' },
    { iso: '2026-11-23T21:59:59+01:00', attendu: false, cas: 'juste avant nuit' },
    { iso: '2026-11-24T05:59:59+01:00', attendu: true, cas: 'fin nuit - 1s' },
  ])('estNuit $iso -> $attendu ($cas)', ({ iso, attendu }) => {
    // Bornes 22:00/06:00 (CDC) couvertes par ANO-* (anomalie fuseau/heure locale).
    expect(estNuit(new Date(iso))).toBe(attendu);
  });

  // EF-TAR-03..07,09 : exemples de référence CDC
  test.each([
    {
      nom: '2600m, 0s, jour -> 600 FCFA',
      distanceM: 2600,
      attenteSec: 0,
      iso: '2026-11-23T12:00:00+01:00',
      montant: 600,
      detail: { tranches: 4, minutesAttente: 0, nuit: false },
    },
    {
      nom: '800m, 0s, jour -> minimum 500 FCFA',
      distanceM: 800,
      attenteSec: 0,
      iso: '2026-11-23T12:00:00+01:00',
      montant: 500,
      detail: { tranches: 0, minutesAttente: 0, nuit: false },
    },
    {
      nom: '2600m, 0s, nuit -> 800 FCFA (780 arrondi au 25 sup)',
      distanceM: 2600,
      attenteSec: 0,
      iso: '2026-11-23T23:00:00+01:00',
      montant: 800,
      detail: { tranches: 4, minutesAttente: 0, nuit: true },
    },
    {
      nom: '2001m, 0s, jour -> 525 FCFA (1er montant au-dessus du minimum)',
      distanceM: 2001,
      attenteSec: 0,
      iso: '2026-11-23T12:00:00+01:00',
      montant: 525,
      detail: { tranches: 3, minutesAttente: 0, nuit: false },
    },
  ])('$nom', ({ distanceM, attenteSec, iso, montant, detail }) => {
    const res = tarif(distanceM, attenteSec, new Date(iso));
    expect(res.montant).toBe(montant);
    expect(res.detail).toEqual(detail);
  });

  // EF-TAR-08
  test('distance = 30000m -> acceptée (borne max incluse)', () => {
    const res = tarif(30000, 0, new Date('2026-11-23T12:00:00+01:00'));
    expect(res.montant).toBe(4725);
    expect(res.detail).toEqual({ tranches: 59, minutesAttente: 0, nuit: false });
  });

  test('distance > 30000m -> erreur "distance hors zone"', () => {
    expect(() => tarif(30001, 0, new Date('2026-11-23T12:00:00+01:00'))).toThrow('distance hors zone');
  });
});