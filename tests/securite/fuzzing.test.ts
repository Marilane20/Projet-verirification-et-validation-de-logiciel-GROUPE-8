import { performance } from 'node:perf_hooks';
import { beforeEach, describe, expect, test } from 'vitest';
import { validerChauffeur, type DemandeInscriptionChauffeur } from '@/domain/validation';
import { api, reinitialiser } from '../helpers/api';

const HEURE = '2026-11-23T09:00:00Z';
const DONNEE_NOMINALE: DemandeInscriptionChauffeur = {
  nom: 'Paul Ngô',
  telephone: '+237688123456',
  motDePasse: 'motdepasse1',
  permis: 'LT1234567',
  plaque: 'LT 123 AB',
  dateNaissance: '1990-05-15',
  anneeMoto: 2022,
  position: { lat: 4.0511, lon: 9.7679 },
};

function aleatoireAvecGraine(graine: number) {
  let etat = graine >>> 0;
  return () => {
    etat = (Math.imul(1664525, etat) + 1013904223) >>> 0;
    return etat / 0x100000000;
  };
}

const VARIANTES_INVALIDES: Partial<DemandeInscriptionChauffeur>[] = [
  { nom: '' },
  { telephone: 'telephone-invalide' },
  { motDePasse: 'court' },
  { permis: 'LT123' },
  { plaque: 'plaque-invalide' },
  { dateNaissance: '2026-13-40' },
  { anneeMoto: 2016 },
  { position: { lat: 91, lon: 9.7679 } },
];

beforeEach(reinitialiser);

describe('Fuzzing des validations d’inscription chauffeur', () => {
  test('RIS-14 · graine fixe : jamais de 500 et validation sous 50 ms', async () => {
    const aleatoire = aleatoireAvecGraine(0x563);
    const maintenant = new Date(HEURE);

    for (let i = 0; i < 32; i += 1) {
      const index = Math.floor(aleatoire() * VARIANTES_INVALIDES.length);
      const donnees = { ...DONNEE_NOMINALE, ...VARIANTES_INVALIDES[index] };
      const debut = performance.now();
      const erreurs = validerChauffeur(donnees, maintenant);
      const dureeMs = performance.now() - debut;

      expect(Object.keys(erreurs).length).toBeGreaterThan(0);
      expect(dureeMs).toBeLessThan(50);

      const reponse = await api('POST', '/api/chauffeurs', {
        corps: donnees,
        maintenant: HEURE,
      });
      expect(reponse.statut).toBe(400);
    }
  });
});
