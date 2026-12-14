import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/__tests__/**/*.test.ts'],
    // Property tests generate tens of thousands of puzzles; give them room.
    testTimeout: 60_000,
  },
});
