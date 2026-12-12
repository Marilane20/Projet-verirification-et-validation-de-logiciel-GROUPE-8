import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  oxc: { jsx: 'react-jsx' },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx', 'tests/api/**/*.test.ts'],
    exclude: ['tests/**/ANO-*.test.ts', 'tests/**/ANO-*.test.tsx', 'tests/**/*.ano.test.ts', 'tests/**/*.ano.test.tsx', 'tests/integration/**'],
    testNamePattern: '^(?!.*(ANO|API-CRS-83|API-CRS-89)).*$',
    environment: 'node',
    env: { TEST_MODE: '1', TZ: 'UTC', PASSERELLE_TIMEOUT_MS: '200', JWT_SECRET: 'secret-de-test-tres-long-0123456789abcdef' },
  },
});
