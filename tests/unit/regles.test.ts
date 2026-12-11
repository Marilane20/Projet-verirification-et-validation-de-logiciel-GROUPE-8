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
const tresLoin = { lat: 4.1, lon: 9.7679 };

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
    expect(transitionAutorisee('attribuer', 'ACCEPTEE')).toBe(false);
    expect(transitionAutorisee('arriver', 'ACCEPTEE')).toBe(true);
    expect(transitionAutorisee('arriver', 'DEMANDEE')).toBe(false);
    expect(transitionAutorisee('demarrer', 'ARRIVEE')).toBe(true);
    expect(transitionAutorisee('terminer', 'EN_COURS')).toBe(true);
    expect(transitionAutorisee('payer', 'TERMINEE')).toBe(true);
    expect(transitionAutorisee('annuler', 'DEMANDEE')).toBe(true);
    expect(transitionAutorisee('annuler', 'ACCEPTEE')).toBe(true);
    expect(transitionAutorisee('annuler', 'ARRIVEE')).toBe(true);
    expect(transitionAutorisee('annuler', 'EN_COURS')).toBe(false);
    expect(etatCible('attribuer')).toBe('ACCEPTEE');
    expect(etatCible('arriver')).toBe('ARRIVEE');
    expect(etatCible('demarrer')).toBe('EN_COURS');
    expect(etatCible('terminer')).toBe('TERMINEE');
    expect(etatCible('payer')).toBe('PAIEMENT_EN_COURS');
    expect(etatCible('annuler')).toBe('ANNULEE');
  });

  test('decisionAnnulation', () => {
    expect(decisionAnnulation('chauffeur', 'ACCEPTEE', 10)).toEqual({ fraisPassager: 0, avertissementChauffeur: true });
    expect(decisionAnnulation('passager', 'DEMANDEE', null)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ACCEPTEE', 10)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ACCEPTEE', 119)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ACCEPTEE', 120)).toEqual({ fraisPassager: 200, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ACCEPTEE', 121)).toEqual({ fraisPassager: 200, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ARRIVEE', 30)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ARRIVEE', 300)).toEqual({ fraisPassager: 200, avertissementChauffeur: false });
    expect(decisionAnnulation('passager', 'ACCEPTEE', null)).toEqual({ fraisPassager: 0, avertissementChauffeur: false });
  });

  test('suspension et commission', () => {
    expect(doitEtreSuspendu(2)).toBe(false);
    expect(doitEtreSuspendu(3)).toBe(true);
    expect(doitEtreSuspendu(4)).toBe(true);
    expect(commission(1000)).toBe(150);
    expect(commission(999)).toBe(149);
  });

  test('choisirChauffeur prend le plus proche eligible', () => {
    const cProche = chauffeur({ id: 'c-proche', position: proche });
    const cLoin = chauffeur({ id: 'c-loin', position: plusLoin });
    expect(choisirChauffeur([cLoin, cProche], depart)?.id).toBe('c-proche');
  });

  test('choisirChauffeur exclut indisponible/suspendu/loin/mauvaise note et accepte nouveau', () => {
    const candidats: Chauffeur[] = [
      chauffeur({ id: 'z-indispo', disponible: false }),
      chauffeur({ id: 'z-suspendu', suspendu: true }),
      chauffeur({ id: 'z-loin', position: tresLoin }),
      chauffeur({ id: 'z-mauvaise-note', notes: [2], nbCourses: 20 }),
      chauffeur({ id: 'a-nouveau', notes: [], nbCourses: 0, position: proche }),
    ];
    expect(choisirChauffeur(candidats, depart)?.id).toBe('a-nouveau');
  });

  test('choisirChauffeur departage par id si meme distance', () => {
    const b = chauffeur({ id: 'b', position: proche });
    const a = chauffeur({ id: 'a', position: proche });
    expect(choisirChauffeur([b, a], depart)?.id).toBe('a');
  });

  test('choisirChauffeur retourne null si aucun candidat eligible', () => {
    expect(choisirChauffeur([chauffeur({ disponible: false })], depart)).toBeNull();
  });
});
