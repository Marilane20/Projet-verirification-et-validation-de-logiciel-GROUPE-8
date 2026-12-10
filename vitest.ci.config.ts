import { defaultExclude, defineConfig, mergeConfig } from 'vitest/config';
import configurationDeBase from './vitest.config';

export default mergeConfig(
  configurationDeBase,
  defineConfig({
    test: {
      exclude: [...defaultExclude, '**/*.ano.test.ts'],
      env: {
        TZ: process.env.FUSEAU_CI ?? 'UTC',
      },
      coverage: {
        thresholds: {
          branches: 80,
        },
      exclude: ['**/*.ano.test.ts'],
      coverage: {
        thresholds: { branches: 80 },
      },
    },
  }),
);
