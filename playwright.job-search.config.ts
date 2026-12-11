import {defineConfig} from '@playwright/test';
const port=Number(process.env.SHIDA_JOB_SEARCH_TEST_PORT||3049);
export default defineConfig({
  testDir:'./tests/browser', testMatch:['job-search.browser.ts','employer-page-view.browser.ts','professional-apply.browser.ts'],
  outputDir:'test-results/job-search', reporter:'list', workers:1,
  use:{baseURL:`http://127.0.0.1:${port}`,channel:'chrome',headless:true,serviceWorkers:'block',trace:'off',screenshot:'only-on-failure'},
  webServer:{command:'node tests/browser/job-search-harness.mjs',url:`http://127.0.0.1:${port}/health`,reuseExistingServer:true,timeout:60000},
});
