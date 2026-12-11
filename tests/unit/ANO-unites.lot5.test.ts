import { describe, expect, test } from 'vitest';
import { minutesAttente, tranchesKm } from '../../src/domain/tarif';

describe('ANO Lot 5 - unites/conversions (defauts CDC)', () => {
  test('tranchesKm: 1500m (1er km + 500m exact) devrait donner 1 tranche', () => {
    // CDC: 75 FCFA par tranche de 500 m entamee apres le premier kilometre.
    // 1500m = 1000m inclus + 500m = 1 tranche exactement (pas une 2e tranche entamee).
    expect(tranchesKm(1500)).toBe(1);
  });

  test('minutesAttente: conversion secondes -> minutes (franchise 180s)', () => {
    // CDC: attente facturable = max(0, secondes - 180) convertie en minutes entamees.
    expect(minutesAttente(120)).toBe(0); // sous franchise
    expect(minutesAttente(180)).toBe(0); // franchise exacte
    expect(minutesAttente(181)).toBe(1); // 1s apres franchise => 1 minute entamee
  });
});
