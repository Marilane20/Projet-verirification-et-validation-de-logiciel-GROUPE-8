import { describe, expect, test } from 'vitest';
import { estEligible } from '../../src/domain/regles';
import type { Chauffeur } from '../../src/domain/modeles';
import type { Point } from '../../src/domain/geo';

const depart: Point = { lat: 4.0511, lon: 9.7679 };
const proche: Point = { lat: 4.0511, lon: 9.7679 };
const loin: Point = { lat: 4.1, lon: 9.7679 }; // > 3 km

function chauffeur(partiel: Partial<Chauffeur>): Chauffeur {
  return {
    id: 'chf-test',
    nom: 'Test Chauffeur',
    telephone: '+237699000099',
    permis: 'LT1234567',
    plaque: 'LT 123 AB',
    dateNaissance: '1990-01-01',
    anneeMoto: 2022,
    position: proche,
    disponible: true,
    suspendu: false,
    avertissements: 0,
    nbCourses: 20,
    notes: [4, 5],
    revenusNets: 0,
    ...partiel,
  };
}

// ANO : révèle un défaut probable EF-ATT-01 (priorité && / || dans estEligible)
describe('ANO - EF-ATT-01 éligibilité chauffeur (défauts révélés)', () => {
  test.each([
    {
      id: 'ANO-MC/DC-7',
      cas: 'A=V B=V C=F D=F E=V -> non éligible (nouveau mais trop loin)',
      c: chauffeur({ disponible: true, suspendu: false, position: loin, notes: [], nbCourses: 5 }),
      attendu: false,
    },
    {
      id: 'ANO-MC/DC-8',
      cas: 'A=V B=F C=V D=F E=V -> non éligible (nouveau mais suspendu)',
      c: chauffeur({ disponible: true, suspendu: true, position: proche, notes: [], nbCourses: 5 }),
      attendu: false,
    },
  ])('$id - $cas', ({ c, attendu }) => {
    expect(estEligible(c, depart)).toBe(attendu);
  });
});
