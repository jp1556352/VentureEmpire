const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  retries: 1,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:8080',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  webServer: {
    command: 'python3 -m http.server 8080',
    url: 'http://localhost:8080',
    reuseExistingServer: false,
  },

  projects: [
    {
      name: 'Desktop',
      use: { browserName: 'chromium', viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'Ultrawide',
      use: { browserName: 'chromium', viewport: { width: 3440, height: 1440 } },
    },
    {
      name: 'Mobile',
      use: { browserName: 'chromium', viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true },
    },
  ],
});
