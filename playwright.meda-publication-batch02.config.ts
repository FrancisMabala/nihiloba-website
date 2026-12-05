import {defineConfig} from '@playwright/test';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

export default defineConfig({
 testDir:'./tests/browser',testMatch:'meda-publication-batch02.browser.ts',workers:1,
 outputDir:join(tmpdir(),'shida-meda-publication-batch02-'+Date.now()),preserveOutput:'always',reporter:'list',
 use:{baseURL:'http://127.0.0.1:3072',channel:'msedge',headless:true,serviceWorkers:'block'},
 webServer:{command:'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3072',
  url:'http://127.0.0.1:3072/fr/shida/space/?view=listings&tab=meda&meda_view=create&intent=offer',
  reuseExistingServer:false,timeout:120000,env:{SHIDA_API_BASE_URL:'https://meda.fixture.invalid'}},
});
