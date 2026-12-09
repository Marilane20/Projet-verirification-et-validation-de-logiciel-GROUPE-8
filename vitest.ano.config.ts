import { defineConfig } from 'vitest/config';
import configurationDeBase from './vitest.config';

export default defineConfig({
  resolve: configurationDeBase.resolve,
  oxc: configurationDeBase.oxc,
  test: {
    include: ['tests/**/*.ano.test.ts'],
    environment: 'node',
    env: configurationDeBase.test?.env,
  },
});
