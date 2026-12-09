import base from './playwright.personal-space.config';
import {defineConfig} from '@playwright/test';

export default defineConfig({...base,
 testMatch:['personal-space-mobile.browser.ts','candidate-documents.browser.ts'],
 use:{...base.use,baseURL:'http://127.0.0.1:3053'},
 webServer:{command:'node tests/browser/job-search-harness.mjs',url:'http://127.0.0.1:3053/health',reuseExistingServer:false,env:{SHIDA_JOB_SEARCH_TEST_PORT:'3053'}},
 outputDir:'test-results/candidate-documents',
});
