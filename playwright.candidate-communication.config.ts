import {defineConfig} from '@playwright/test';

export default defineConfig({
 testDir:'./tests/browser',testMatch:'candidate-communication.browser.ts',workers:1,timeout:60000,
 use:{baseURL:'http://127.0.0.1:3062',channel:'chrome',headless:true,serviceWorkers:'block'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 -p 3062',
  url:'http://127.0.0.1:3062/shida/my-applications/APP_candidate-safe',reuseExistingServer:false,timeout:120000},
 outputDir:'test-results/candidate-communication',reporter:'list',
});
