import { defineConfig, mergeConfig } from 'vitest/config';
import configurationDeBase from './vitest.config';

export default mergeConfig(
  configurationDeBase,
  defineConfig({
    test: {
      exclude: ['**/*.ano.test.ts'],
      coverage: {
        thresholds: { branches: 80 },
      },
    },
  }),
);
