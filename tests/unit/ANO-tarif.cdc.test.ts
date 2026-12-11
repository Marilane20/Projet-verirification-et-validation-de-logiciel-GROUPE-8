import { describe, expect, test } from 'vitest';
import { estNuit, minutesAttente, tarif, tranchesKm } from '../../src/domain/tarif';

describe('ANO - EF-TAR tarif (défauts révélés vs CDC)', () => {
  // EF-TAR-03 : multiples exacts (bornes)
  test.each([
    { distanceM: 1500, attendu: 1, cas: 'fin tranche 1 (multiple exact)' },
    { distanceM: 2000, attendu: 2, cas: 'fin tranche 2 (multiple exact)' },
  ])('ANO tranchesKm $distanceM m -> $attendu ($cas)', ({ distanceM, attendu }) => {
    expect(tranchesKm(distanceM)).toBe(attendu);
  });

  // EF-TAR-04 : minutes entamées après franchise 180s
  test.each([
    { attenteSec: 180, attendu: 0, cas: 'franchise incluse' },
    { attenteSec: 181, attendu: 1, cas: '1re minute entamée' },
    { attenteSec: 240, attendu: 1, cas: 'fin minute 1 (multiple exact)' },
    { attenteSec: 241, attendu: 2, cas: '2e minute entamée' },
  ])('ANO minutesAttente $attenteSec s -> $attendu ($cas)', ({ attenteSec, attendu }) => {
    expect(minutesAttente(attenteSec)).toBe(attendu);
  });

  // EF-TAR-06 : heure de Douala (bornes nuit)
  test.each([
    { iso: '2026-11-23T22:00:00+01:00', attendu: true, cas: 'début nuit (borne incluse)' },
    { iso: '2026-11-24T06:00:00+01:00', attendu: false, cas: 'fin nuit (borne exclue)' },
  ])('ANO estNuit $iso -> $attendu ($cas)', ({ iso, attendu }) => {
    expect(estNuit(new Date(iso))).toBe(attendu);
  });

  // Cas tarif impactés par les défauts ci-dessus
  test.each([
    {
      nom: 'ANO 2900m, 240s, jour -> 625 FCFA',
      distanceM: 2900,
      attenteSec: 240,
      iso: '2026-11-23T12:00:00+01:00',
      montant: 625,
      detail: { tranches: 4, minutesAttente: 1, nuit: false },
    },
    {
      nom: 'ANO 2000m, 0s, jour -> 500 FCFA (borne avant dépassement minimum)',
      distanceM: 2000,
      attenteSec: 0,
      iso: '2026-11-23T12:00:00+01:00',
      montant: 500,
      detail: { tranches: 2, minutesAttente: 0, nuit: false },
    },
  ])('$nom', ({ distanceM, attenteSec, iso, montant, detail }) => {
    const res = tarif(distanceM, attenteSec, new Date(iso));
    expect(res.montant).toBe(montant);
    expect(res.detail).toEqual(detail);
  });
});
