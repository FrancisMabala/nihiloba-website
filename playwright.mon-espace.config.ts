import {defineConfig} from '@playwright/test';

export default defineConfig({
 testDir:'./tests/browser',
 testMatch:'mon-espace-navigation.browser.ts',
 workers:1,
 timeout:60000,
 use:{baseURL:'http://127.0.0.1:3059',channel:'chrome',headless:true,hasTouch:true,serviceWorkers:'block',screenshot:'only-on-failure'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 -p 3059',url:'http://127.0.0.1:3059/shida',reuseExistingServer:false},
 outputDir:'test-results/mon-espace',reporter:'list'
});
