import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',
 testMatch:['my-profiles.browser.ts','customer-receipts.browser.ts'],
 workers:1,
 timeout:60000,
 use:{baseURL:'http://127.0.0.1:3067',channel:'msedge',headless:true,serviceWorkers:'block'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3067',url:'http://127.0.0.1:3067/shida/space',reuseExistingServer:false,timeout:120000},
 outputDir:'test-results/my-profiles',
 reporter:'list'
});
