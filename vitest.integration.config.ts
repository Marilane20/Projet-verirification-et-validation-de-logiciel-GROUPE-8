
import { defineConfig } from 'vitest/config';

export default defineConfig({

  test: {

    include: [
      'tests/integration/**/*.test.ts',
    ],

    environment: 'node',

    testTimeout: 60000,

    hookTimeout: 30000,

    fileParallelism: false,

    env: {
      TZ: 'UTC',
      INTEGRATION_BASE_URL: 'http://localhost:3000',
    },

  },

});


