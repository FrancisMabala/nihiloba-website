import {defineConfig} from '@playwright/test';

export default defineConfig({
 testDir:'./tests/browser',
 testMatch:['activities-design.browser.ts','activity-overview.browser.ts','individual-space.browser.ts','my-space-corrections.browser.ts','universal-space.browser.ts'],
 workers:1,
 timeout:60000,
 use:{baseURL:'http://127.0.0.1:3059',channel:'chrome',headless:true,serviceWorkers:'block',screenshot:'only-on-failure'},
 webServer:{command:'node --import ./scripts/activities-acceptance-fetch.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 -p 3059',url:'http://127.0.0.1:3059/shida',reuseExistingServer:false,env:{SHIDA_API_BASE_URL:'https://activities.fixture.invalid',ACTIVITIES_ACCEPTANCE:'1'}},
 outputDir:'test-results/mes-activites-redesign',
 reporter:'list',
});
