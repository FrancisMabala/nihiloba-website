import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'./tests/browser',testMatch:'candidate-interview.browser.ts',workers:1,timeout:60000,
  use:{baseURL:'http://127.0.0.1:3059',channel:'chrome',headless:true,serviceWorkers:'block'},
  webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 -p 3059',
    url:'http://127.0.0.1:3059/shida/my-applications/APP_candidate-safe',reuseExistingServer:false,timeout:120000},
  outputDir:'test-results/candidate-interview',reporter:'list',
});
