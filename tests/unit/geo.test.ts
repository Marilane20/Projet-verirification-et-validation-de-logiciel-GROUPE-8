import { describe, expect, test } from 'vitest';
import { distance, longueurTrace, pointValide } from '../../src/domain/geo';

describe('geo', () => {
  test('distance(A,A)=0 et symetrie approximative', () => {
    const a = { lat: 4.0511, lon: 9.7679 };
    const b = { lat: 4.06, lon: 9.78 };
    expect(distance(a, a)).toBe(0);
    expect(Math.abs(distance(a, b) - distance(b, a))).toBeLessThan(1e-6);
  });

  test('longueurTrace arrondie au metre', () => {
    const trace = [
      { lat: 4.0511, lon: 9.7679 },
      { lat: 4.0611, lon: 9.7679 },
    ];
    expect(Number.isInteger(longueurTrace(trace))).toBe(true);
    expect(longueurTrace(trace)).toBeGreaterThan(0);
  });

  test('pointValide', () => {
    expect(pointValide({ lat: 4, lon: 9 })).toBe(true);
    expect(pointValide({ lat: -90, lon: -180 })).toBe(true);
    expect(pointValide({ lat: 90, lon: 180 })).toBe(true);
    expect(pointValide({ lat: 91, lon: 9 })).toBe(false);
    expect(pointValide({ lat: -91, lon: 9 })).toBe(false);
    expect(pointValide({ lat: 4, lon: 181 })).toBe(false);
    expect(pointValide({ lat: 4, lon: -181 })).toBe(false);
    expect(pointValide({ lat: NaN, lon: 9 } as any)).toBe(false);
    expect(pointValide({ lat: 4, lon: Infinity } as any)).toBe(false);
    expect(pointValide({ lat: '4', lon: 9 } as any)).toBe(false);
    expect(pointValide({ lat: 4 } as any)).toBe(false);
    expect(pointValide(null)).toBe(false);
    expect(pointValide(undefined)).toBe(false);
  });
});
