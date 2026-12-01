import {defineConfig} from '@playwright/test';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

export default defineConfig({
 testDir:'./tests/browser',testMatch:'meda-public-batch01.browser.ts',workers:1,
 outputDir:join(tmpdir(),'shida-meda-public-batch01-browser'),reporter:'list',
 use:{baseURL:'http://127.0.0.1:3068',channel:'msedge',headless:true,serviceWorkers:'block'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3068',
  url:'http://127.0.0.1:3068/shida/meda/',reuseExistingServer:false,timeout:120000,
  env:{SHIDA_API_BASE_URL:'https://meda.fixture.invalid'}},
});
