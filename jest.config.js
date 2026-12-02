module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.ts'],
  testTimeout: 30000,
  // The node source is type-checked by tsc in the build step. Tests are transpiled only,
  // so a loose type in generated test code cannot stop the suite from running.
  transform: { '^.+\.ts$': ['ts-jest', { diagnostics: false }] },
};
