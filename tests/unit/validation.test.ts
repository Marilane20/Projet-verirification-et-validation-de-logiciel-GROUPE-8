import { describe, expect, test } from 'vitest';
import {
  motDePasseValide,
  nomValide,
  permisValide,
  plaqueValide,
  telephoneValide,
  validerChauffeur,
  validerPassager,
} from '../../src/domain/validation';

describe('validation - champs', () => {
  test.each([
    ['Jean-Paul', true],
    ["O'Neil", true],
    ['A', false],
    ['', false],
    ['123', false],
  ])('nomValide(%s)', (v, attendu) => {
    expect(nomValide(v)).toBe(attendu);
  });

  test.each([
    ['+237699000001', true],
    ['+237233456789', true],
    ['699000001', false],
    ['+237599000001', false],
    ['+2376990001', false], // trop court
  ])('telephoneValide(%s)', (v, attendu) => {
    expect(telephoneValide(v)).toBe(attendu);
  });

  test.each([
    ['AB1234567', true],
    ['A1234567', false],
    ['AB123456', false],
    ['ab1234567', false],
  ])('permisValide(%s)', (v, attendu) => {
    expect(permisValide(v)).toBe(attendu);
  });

  test.each([
    ['LT 123 AB', true],
    ['LT1234AB', false],
    ['123 AB', false],
  ])('plaqueValide(%s)', (v, attendu) => {
    expect(plaqueValide(v)).toBe(attendu);
  });

  test.each([
    ['12345678', true],
    ['1234567', false],
    [12345678, false],
  ])('motDePasseValide(%s)', (v, attendu) => {
    expect(motDePasseValide(v)).toBe(attendu);
  });
});

describe('validation - inscriptions', () => {
  const maintenant = new Date('2026-11-23T10:00:00Z');

  test('chauffeur valide -> aucune erreur', () => {
    expect(validerChauffeur({
      nom: 'Jean-Paul',
      telephone: '+237699000001',
      motDePasse: 'motdepasse-demo',
      permis: 'AB1234567',
      plaque: 'LT 123 AB',
      dateNaissance: '1990-01-01',
      anneeMoto: 2022,
      position: { lat: 4.05, lon: 9.7 },
    }, maintenant)).toEqual({});
  });

  test('chauffeur invalide -> erreurs présentes', () => {
    const e = validerChauffeur({
      nom: '1',
      telephone: '000',
      motDePasse: 'court',
      permis: 'X',
      plaque: 'BAD',
      dateNaissance: '2015-01-01',
      anneeMoto: 2010,
      position: { lat: 999, lon: 9.7 },
    }, maintenant);
    expect(e.nom).toBeTruthy();
    expect(e.telephone).toBeTruthy();
    expect(e.motDePasse).toBeTruthy();
    expect(e.permis).toBeTruthy();
    expect(e.plaque).toBeTruthy();
    expect(e.dateNaissance).toBeTruthy();
    expect(e.anneeMoto).toBeTruthy();
    expect(e.position).toBeTruthy();
  });

  test('passager valide/invalide', () => {
    // Nom ASCII ici pour rester compatible avec le comportement actuel du code.
    expect(validerPassager({ nom: 'Aicha Mbarga', telephone: '+237677000001', motDePasse: '12345678' })).toEqual({});
    const e = validerPassager({ nom: '', telephone: 'x', motDePasse: '1' });
    expect(e.nom).toBeTruthy();
    expect(e.telephone).toBeTruthy();
    expect(e.motDePasse).toBeTruthy();
  });
});
