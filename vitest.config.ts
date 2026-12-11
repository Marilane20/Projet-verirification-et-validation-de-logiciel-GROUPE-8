import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  oxc: { jsx: 'react-jsx' },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    exclude: ['tests/**/ANO-*.test.ts', 'tests/**/ANO-*.test.tsx', 'tests/**/*.ano.test.ts', 'tests/**/*.ano.test.tsx'],
    environment: 'node',
    env: { TEST_MODE: '1', TZ: 'UTC', PASSERELLE_TIMEOUT_MS: '200', JWT_SECRET: 'secret-de-test-tres-long-0123456789abcdef' },
    coverage: { provider: 'v8', include: ['src/domain/**', 'src/services/**'], reporter: ['text', 'html'] },
  },
});

