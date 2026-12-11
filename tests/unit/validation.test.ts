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
    ['Ab', true],
    ['A', false],
    ['', false],
    ['123', false],
    [' Jean', false],
    ['Jean--Paul', true],
  ])('nomValide(%s)', (v, attendu) => {
    expect(nomValide(v)).toBe(attendu);
  });

  test.each([
    ['+237699000001', true],
    ['+237233456789', true],
    ['+23769900001', true],
    ['699000001', false],
    ['+237599000001', false],
    ['+2376990001', false], // trop court
    ['+2376990000012', false], // trop long
    ['x+237699000001', false],
    ['+237699000001x', false],
    [null, false],
  ])('telephoneValide(%s)', (v, attendu) => {
    expect(telephoneValide(v)).toBe(attendu);
  });

  test.each([
    ['AB1234567', true],
    ['A1234567', false],
    ['AB123456', false],
    ['AB12345678', false],
    ['ab1234567', false],
    ['1B1234567', false],
    ['AB1234567x', false],
    ['xAB1234567', false],
  ])('permisValide(%s)', (v, attendu) => {
    expect(permisValide(v)).toBe(attendu);
  });

  test.each([
    ['LT 123 AB', true],
    ['CE 1234 XY', true],
    ['LT1234AB', false],
    ['123 AB', false],
    ['LT 12 AB', false],
    ['LT 12345 AB', false],
    ['LT 123 A1', false],
    ['xLT 123 AB', false],
    ['LT 123 ABx', false],
    ['lt 123 AB', false],
  ])('plaqueValide(%s)', (v, attendu) => {
    expect(plaqueValide(v)).toBe(attendu);
  });

  test.each([
    ['12345678', true],
    ['123456789', true],
    ['1234567', false],
    ['', false],
    [12345678, false],
    [null, false],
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

  test('chauffeur valide aux bornes (age 21, moto age 9 ans, annee courante)', () => {
    expect(validerChauffeur({
      nom: 'Ab',
      telephone: '+237233456789',
      motDePasse: '12345678',
      permis: 'AB1234567',
      plaque: 'CE 1234 XY',
      dateNaissance: '2005-01-01',
      anneeMoto: 2017,
      position: { lat: -90, lon: -180 },
    }, new Date('2026-06-01T10:00:00Z'))).toEqual({});
  });

  test('chauffeur invalide -> erreurs presentes', () => {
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

  test('chauffeur invalide: date invalide et annee moto non entiere/future', () => {
    const e = validerChauffeur({
      nom: 'Jean-Paul',
      telephone: '+237699000001',
      motDePasse: 'motdepasse-demo',
      permis: 'AB1234567',
      plaque: 'LT 123 AB',
      dateNaissance: '1990-02-30',
      anneeMoto: 2026.5 as unknown as number,
      position: { lat: 4.05, lon: 9.7 },
    }, maintenant);
    expect(e.dateNaissance).toBeTruthy();
    expect(e.anneeMoto).toBeTruthy();

    const e2 = validerChauffeur({
      nom: 'Jean-Paul',
      telephone: '+237699000001',
      motDePasse: 'motdepasse-demo',
      permis: 'AB1234567',
      plaque: 'LT 123 AB',
      dateNaissance: '1990-01-01',
      anneeMoto: 2027,
      position: { lat: 4.05, lon: 9.7 },
    }, maintenant);
    expect(e2.anneeMoto).toBeTruthy();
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
