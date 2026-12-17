import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    video: 'on',
    screenshot: 'on',
  },
});
