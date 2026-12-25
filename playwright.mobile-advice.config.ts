import {defineConfig} from "@playwright/test";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
export default defineConfig({
  testDir:"./tests/browser",testMatch:"mobile-advice.browser.ts",workers:1,timeout:90000,
  use:{baseURL:"http://127.0.0.1:3167",channel:"chrome",serviceWorkers:"block",headless:true},
  webServer:{
    command:"node node_modules/next/dist/bin/next start --hostname 127.0.0.1 -p 3167",
    url:"http://127.0.0.1:3167/shida/advice/",reuseExistingServer:false,timeout:120000,
    env:{NEXT_TELEMETRY_DISABLED:"1",SHIDA_API_BASE_URL:"https://127.0.0.1:8046"},
  },
  outputDir:process.env.SHIDA_ADVICE_EVIDENCE??join(tmpdir(),"shida-advice-"+randomUUID()),reporter:"list",
});
