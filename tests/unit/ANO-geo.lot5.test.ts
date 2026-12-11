import { describe, expect, test } from 'vitest';
import { distance } from '../../src/domain/geo';
import type { Point } from '../../src/domain/geo';

function pointAleatoire(seed: number): Point {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const y = Math.sin(seed * 93.9898 + 12.345) * 12731.3719;
  const f1 = x - Math.floor(x);
  const f2 = y - Math.floor(y);
  return { lat: -80 + f1 * 160, lon: -170 + f2 * 340 };
}

describe('ANO Lot 5 - distance: identite d(A,A)=0', () => {
  test('d(A,A) devrait etre exactement 0 pour des points representatifs', () => {
    const points: Point[] = [
      { lat: 0, lon: 0 },
      { lat: 4.0511, lon: 9.7679 },
      { lat: -1.5, lon: 15.2 },
      { lat: 80, lon: 170 },
      { lat: -80, lon: -170 },
    ];
    for (const a of points) {
      // Propriete mathematique: distance d'un point a lui-meme = 0.
      // Defaut observe: resultat non nul (erreur flottante) sur certains points.
      expect(distance(a, a)).toBe(0);
    }
  });

  test('d(A,A) devrait etre 0 pour 2000 points (propriete)', () => {
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 1);
      expect(distance(a, a)).toBe(0);
    }
  });
});
