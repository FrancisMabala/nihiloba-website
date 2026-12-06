import {defineConfig} from '@playwright/test';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export default defineConfig({
 testDir:'./tests/browser',testMatch:'meda-public-detail.browser.ts',workers:1,
 outputDir:join(tmpdir(),`meda-public-detail-${Date.now()}`),
 use:{baseURL:'http://127.0.0.1:3069',channel:'msedge',headless:true,serviceWorkers:'block'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3069',url:'http://127.0.0.1:3069/shida/meda/',reuseExistingServer:false,timeout:120000,env:{SHIDA_API_BASE_URL:'https://meda-api.invalid'}},
 reporter:'list',
});
