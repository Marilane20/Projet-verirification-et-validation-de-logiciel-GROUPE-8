import { describe, expect, test } from 'vitest';
import { arrondiSuperieur, minutesAttente, tarif, tranchesKm } from '../../src/domain/tarif';
import { distance } from '../../src/domain/geo';

describe('Lot 5 - unites et conversions', () => {
  test('distance: 1 degre latitude sur meridien ~ 111195 m (conversion degres->radians interne)', () => {
    const d = distance({ lat: 0, lon: 0 }, { lat: 1, lon: 0 });
    expect(d).toBeGreaterThan(111_000); // m
    expect(d).toBeLessThan(111_400);    // m
  });

  test('distance facturee: tranches en metres (500 m) - bornes (comportement observe)', () => {
    // CDC attendu: 1500m => 1 tranche (500m apres 1er km). Le code actuel renvoie 2 (defaut borne).
    // Cas borne exacte documente en ANO-unites.lot5.test.ts.
    expect(tranchesKm(1000)).toBe(0);  // m inclus
    expect(tranchesKm(1001)).toBe(1);  // juste au-dela du 1er km
    expect(tranchesKm(1501)).toBe(2);  // 2e tranche entamee
  });

  test('conversion attente: entree secondes (comportement observe, anomalie CDC en ANO)', () => {
    // CDC attendu: franchise 180s puis minutes entamees. Defaut connu documente en ANO-unites.lot5.test.ts.
    expect(minutesAttente(0)).toBe(0);
  });

  test('montants en FCFA entiers et arrondi au pas de 25 FCFA', () => {
    expect(arrondiSuperieur(1, 25)).toBe(25);
    expect(arrondiSuperieur(25, 25)).toBe(25);
    expect(arrondiSuperieur(26, 25)).toBe(50);
    const t = tarif(2600, 0, new Date('2026-11-23T12:00:00Z'));
    expect(Number.isInteger(t.montant)).toBe(true);
    expect(t.montant % 25).toBe(0);
    expect(t.montant).toBe(600);
  });

  test('invariant unite: distance plus grande => tarif >= (autres parametres identiques)', () => {
    const court = tarif(1200, 0, new Date('2026-11-23T12:00:00Z')).montant;
    const long = tarif(3200, 0, new Date('2026-11-23T12:00:00Z')).montant;
    expect(long).toBeGreaterThanOrEqual(court);
  });
});
