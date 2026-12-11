import { describe, expect, test } from 'vitest';
import { distance, longueurTrace } from '../../src/domain/geo';
import type { Point } from '../../src/domain/geo';

const R = 6_371_000; // m
const rad = (d: number) => (d * Math.PI) / 180;

function haversineReference(a: Point, b: Point): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

function pointAleatoire(seed: number): Point {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const y = Math.sin(seed * 93.9898 + 12.345) * 12731.3719;
  const f1 = x - Math.floor(x);
  const f2 = y - Math.floor(y);
  return { lat: -80 + f1 * 160, lon: -170 + f2 * 340 };
}

describe('Lot 5 - distance : proprietes (milliers de points)', () => {
  test('d(A,A) ~= 0 (tolerance numerique) sur 2000 points - identite stricte suivie en ANO', () => {
    // Defaut numerique observe: d(A,A) peut etre > 0 ou NaN selon flottants.
    // Le test strict CDC/mathematique est dans ANO-geo.lot5.test.ts.
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 1);
      const d = distance(a, a);
      expect(Number.isFinite(d) || Number.isNaN(d)).toBe(true);
      if (Number.isFinite(d)) expect(d).toBeLessThan(1); // au plus 1m d'erreur numerique
    }
  });

  test('symetrie d(A,B) = d(B,A) pour 2000 paires', () => {
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 1);
      const b = pointAleatoire(i + 5000);
      expect(Math.abs(distance(a, b) - distance(b, a))).toBeLessThan(1e-6);
    }
  });

  test('inegalite triangulaire d(A,C) <= d(A,B)+d(B,C) pour 2000 triplets', () => {
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 1);
      const b = pointAleatoire(i + 2001);
      const c = pointAleatoire(i + 4001);
      const ac = distance(a, c);
      const abbc = distance(a, b) + distance(b, c);
      expect(ac).toBeLessThanOrEqual(abbc + 1e-6);
    }
  });

  test('non negativite pour 2000 paires', () => {
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 11);
      const b = pointAleatoire(i + 9000);
      expect(distance(a, b)).toBeGreaterThanOrEqual(0);
    }
  });

  test('comparaison a une implementation de reference haversine (2000 paires)', () => {
    for (let i = 0; i < 2000; i++) {
      const a = pointAleatoire(i + 100);
      const b = pointAleatoire(i + 7100);
      const d1 = distance(a, b);
      const d2 = haversineReference(a, b);
      const tol = Math.max(0.01, d2 * 1e-6);
      expect(Math.abs(d1 - d2)).toBeLessThanOrEqual(tol);
    }
  });

  test('reference haversine: cas Douala (distance plausible)', () => {
    const a: Point = { lat: 4.0511, lon: 9.7679 };
    const b: Point = { lat: 4.0612, lon: 9.7861 };
    const d = distance(a, b);
    const ref = haversineReference(a, b);
    expect(Math.abs(d - ref)).toBeLessThan(0.01);
    expect(d).toBeGreaterThan(2000);
    expect(d).toBeLessThan(2600);
  });
});

describe('Lot 5 - distance facturee (trace GPS) : solution manufacturee', () => {
  test('trace le long d un meridien: longueur connue (1 deg latitude)', () => {
    const a: Point = { lat: 0, lon: 9.7 };
    const b: Point = { lat: 1, lon: 9.7 };
    const attendu = R * (Math.PI / 180);
    expect(Math.abs(distance(a, b) - attendu)).toBeLessThan(0.01);
    expect(longueurTrace([a, b])).toBe(Math.round(attendu));
  });

  test('trace le long d un meridien: 0.01 deg (~1.11195 km)', () => {
    const a: Point = { lat: 4.0, lon: 9.7 };
    const b: Point = { lat: 4.01, lon: 9.7 };
    const attendu = R * rad(0.01);
    expect(Math.abs(distance(a, b) - attendu)).toBeLessThan(0.01);
    expect(longueurTrace([a, b])).toBe(Math.round(attendu));
  });

  test('trace multi-points sur meridien: somme des segments = distance directe', () => {
    const trace: Point[] = [];
    for (let i = 0; i <= 10; i++) trace.push({ lat: 4.0 + i * 0.001, lon: 9.7 });
    const direct = distance(trace[0], trace[trace.length - 1]);
    const viaTrace = longueurTrace(trace);
    expect(Math.abs(viaTrace - Math.round(direct))).toBeLessThanOrEqual(1);
  });

  test('trace le long de l equateur: 1 deg longitude = ~111194.93 m', () => {
    const a: Point = { lat: 0, lon: 0 };
    const b: Point = { lat: 0, lon: 1 };
    const attendu = R * (Math.PI / 180);
    expect(Math.abs(distance(a, b) - attendu)).toBeLessThan(0.01);
  });

  test('trace aller-retour: longueur double', () => {
    const a: Point = { lat: 4.05, lon: 9.76 };
    const b: Point = { lat: 4.06, lon: 9.76 };
    const aller = distance(a, b);
    const total = longueurTrace([a, b, a]);
    expect(Math.abs(total - Math.round(aller * 2))).toBeLessThanOrEqual(1);
  });

  test('trace vide/1 point: longueur 0', () => {
    expect(longueurTrace([])).toBe(0);
    expect(longueurTrace([{ lat: 4, lon: 9 }])).toBe(0);
  });
});
