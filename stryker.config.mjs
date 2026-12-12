// Test de mutation (séance 5) : npm run test:mutation
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  mutate: ['src/domain/**/*.ts'],
  reporters: ['clear-text', 'html', 'progress'],
  thresholds: { high: 85, low: 70, break: 80 },
  vitest: { configFile: 'vitest.mutation.config.ts' },
};
