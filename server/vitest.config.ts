import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false, // Run test files serially to avoid MongoMemoryServer port collisions and memory pressure on Windows
  },
});

