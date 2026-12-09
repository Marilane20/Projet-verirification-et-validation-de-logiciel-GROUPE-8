import { describe, expect, test } from 'vitest';
import { estEligible } from '../../src/domain/regles';
import type { Chauffeur } from '../../src/domain/modeles';
import type { Point } from '../../src/domain/geo';

const depart: Point = { lat: 4.0511, lon: 9.7679 };
const proche: Point = { lat: 4.0511, lon: 9.7679 }; // 0 m du départ
const loin: Point = { lat: 4.1, lon: 9.7679 }; // > 3 km du départ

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
    nbCourses: 20, // E = faux (< 10 courses ? non)
    notes: [4, 5], // D = vrai (moyenne 4.5 >= 4.0)
    revenusNets: 0,
    ...partiel,
  };
}

// CDC EF-ATT-01 : éligible = disponible ET non suspendu ET <=3km ET (note>=4.0 OU nbCourses<10)
describe('EF-ATT-01 éligibilité chauffeur - MC/DC', () => {
  test.each([
    {
      id: 'MC/DC-1',
      cas: 'A=V B=V C=V D=V E=F -> éligible (référence)',
      c: chauffeur({ disponible: true, suspendu: false, position: proche, notes: [4, 5], nbCourses: 20 }),
      attendu: true,
    },
    {
      id: 'MC/DC-2',
      cas: 'A=F B=V C=V D=V E=F -> non éligible (indépendance A)',
      c: chauffeur({ disponible: false, suspendu: false, position: proche, notes: [4, 5], nbCourses: 20 }),
      attendu: false,
    },
    {
      id: 'MC/DC-3',
      cas: 'A=V B=F C=V D=V E=F -> non éligible (indépendance B)',
      c: chauffeur({ disponible: true, suspendu: true, position: proche, notes: [4, 5], nbCourses: 20 }),
      attendu: false,
    },
    {
      id: 'MC/DC-4',
      cas: 'A=V B=V C=F D=V E=F -> non éligible (indépendance C)',
      c: chauffeur({ disponible: true, suspendu: false, position: loin, notes: [4, 5], nbCourses: 20 }),
      attendu: false,
    },
    {
      id: 'MC/DC-5',
      cas: 'A=V B=V C=V D=F E=F -> non éligible (indépendance D, paire avec cas 6)',
      c: chauffeur({ disponible: true, suspendu: false, position: proche, notes: [2, 3], nbCourses: 20 }),
      attendu: false,
    },
    {
      id: 'MC/DC-6',
      cas: 'A=V B=V C=V D=F E=V -> éligible (indépendance E, nouveau chauffeur)',
      c: chauffeur({ disponible: true, suspendu: false, position: proche, notes: [], nbCourses: 5 }),
      attendu: true,
    },
    {
      id: 'MC/DC-7',
      cas: 'A=V B=V C=F D=F E=V -> non éligible (nouveau mais trop loin)',
      c: chauffeur({ disponible: true, suspendu: false, position: loin, notes: [], nbCourses: 5 }),
      attendu: false,
    },

    {
      id: 'MC/DC-8',
      cas: 'A=V B=F C=V D=F E=V -> non éligible (nouveau mais suspendu)',
      c: chauffeur({ disponible: true, suspendu: true, position: proche, notes: [], nbCourses: 5 }),
      attendu: false,
    },
  ])('$id - $cas', ({ c, attendu }) => {
    // Oracle CDC: résultat booléen attendu (Tol=0, valeur discrète)
    expect(estEligible(c, depart)).toBe(attendu);
  });
});