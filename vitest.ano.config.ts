/**
 * Configuration Vitest du job ANOMALIES du pipeline (lot 10).
 * Exécute uniquement les tests de défauts confirmés (échecs attendus).
 * Conventions supportées : ANO-*.test.ts (lots 3/5) et *.ano.test.ts.
 */
import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  oxc: { jsx: 'react-jsx' },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    testNamePattern: /(?:ANO-|API-CRS-83|API-CRS-89)/,
    passWithNoTests: true,
    environment: 'node',
    env: { TEST_MODE: '1', TZ: 'UTC', PASSERELLE_TIMEOUT_MS: '200', JWT_SECRET: 'secret-de-test-tres-long-0123456789abcdef' },
  },
});
