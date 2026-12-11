
import { defineConfig, mergeConfig } from 'vitest/config';
import configurationInitiale from './vitest.config';

export default mergeConfig(
  configurationInitiale,
  defineConfig({
    test: {
      env: {
        PASSERELLE_TIMEOUT_MS: '5000',
      },
    },
  })
);
