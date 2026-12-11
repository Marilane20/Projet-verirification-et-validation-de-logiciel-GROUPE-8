import { describe, expect, test } from 'vitest';
import {
  choisirChauffeur,
  commission,
  decisionAnnulation,
  doitEtreSuspendu,
  etatCible,
  noteMoyenne,
  transitionAutorisee,
} from '../../src/domain/regles';
import type { Chauffeur } from '../../src/domain/modeles';

const depart = { lat: 4.0511, lon: 9.7679 };
const proche = { lat: 4.0511, lon: 9.7679 };
const plusLoin = { lat: 4.06, lon: 9.7679 };

function chauffeur(partiel: Partial<Chauffeur>): Chauffeur {
  return {
    id: 'c1', nom: 'A', telephone: '+237699000001', permis: 'AB1234567', plaque: 'LT 123 AB',
    dateNaissance: '1990-01-01', anneeMoto: 2022, position: proche, disponible: true, suspendu: false,
    avertissements: 0, nbCourses: 20, notes: [4], revenusNets: 0, ...partiel,
  };
}

describe('regles', () => {
  test('noteMoyenne', () => {
    expect(noteMoyenne(chauffeur({ notes: [] }))).toBeNull();
    expect(noteMoyenne(chauffeur({ notes: [4, 5] }))).toBe(4.5);
  });

  test('transitions', () => {
    expect(transitionAutorisee('attribuer', 'DEMANDEE')).toBe(true);
    expect(transitionAutorisee('arriver', 'DEMANDEE')).toBe(false);
    expect(etatCible('annuler')).toBe('ANNULEE');
  });

  test('decisionAnnulation', () => {
    expect(decisionAnnulation('chauffeur', 'ACCEPTEE', 10)).toEqual({ fraisPassager: 0, avertissementChauffeur: true });
    expect(decisionAnnulation('passager', 'DEMANDEE', null)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
  });

  test('suspension et commission', () => {
    expect(doitEtreSuspendu(2)).toBe(false);
    expect(doitEtreSuspendu(3)).toBe(true);
    expect(commission(1000)).toBe(150);
  });

  test('choisirChauffeur prend le plus proche éligible', () => {
    const cProche = chauffeur({ id: 'c-proche', position: proche });
    const cLoin = chauffeur({ id: 'c-loin', position: plusLoin });
    expect(choisirChauffeur([cLoin, cProche], depart)?.id).toBe('c-proche');
  });
});
