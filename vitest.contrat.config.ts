
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/contrat/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
