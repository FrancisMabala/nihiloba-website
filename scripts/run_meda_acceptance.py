"""Run real two-user acceptance using installed dependencies and disposable local data."""
import os,sys,subprocess,time,socket,shutil
from urllib.parse import urlparse
from pathlib import Path
from tempfile import mkdtemp
root=Path(__file__).resolve().parents[1]
backend=Path(sys.argv[1]).resolve()
assert (backend/'app/services/meda_service.py').is_file()
assert not any(p.name!='.env.example' and p.is_file() for p in root.glob('.env*'))
database_url=os.environ.get('MEDA_ACCEPTANCE_DATABASE_URL')
config=sys.argv[2] if len(sys.argv)>2 else 'playwright.meda-acceptance.config.ts'
allowed_databases={
 'playwright.meda-acceptance.config.ts':('meda_batch07b_test','meda07b_test',True),
 'playwright.meda-07b.config.ts':('meda_batch07b_test','meda07b_test',True),
 'playwright.meda-07c.config.ts':('meda_batch07c_test','postgres',False),
 'playwright.meda-07d.config.ts':('meda_batch07d_test','postgres',False),
}
if config not in allowed_databases:raise ValueError('Unknown acceptance configuration')
if database_url:
 parsed=urlparse(database_url)
 expected_db,expected_user,needs_password=allowed_databases[config]
 if (parsed.scheme!='postgresql' or parsed.hostname!='127.0.0.1' or parsed.port!=55483
     or parsed.path!='/'+expected_db or parsed.username!=expected_user
     or bool(parsed.password)!=needs_password or parsed.params or parsed.query or parsed.fragment):
  raise SystemExit('Acceptance database must be the approved loopback Meda fixture')
elif config in ('playwright.meda-07c.config.ts','playwright.meda-07d.config.ts'):
 raise SystemExit('Meda acceptance requires its approved PostgreSQL fixture')
env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','SYSTEMROOT','WINDIR','TEMP','TMP','COMSPEC','PATHEXT','USERPROFILE','APPDATA','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','MEDA_ACCEPTANCE_DATABASE_URL','MEDA_07C_SCREENSHOTS','MEDA_07D_SCREENSHOTS'}}
env.update(CI='true',NEXT_TELEMETRY_DISABLED='1',PYTHONUTF8='1')
for port in (8067,3067):
 with socket.socket() as check:
  try:check.bind(('127.0.0.1',port))
  except OSError:raise SystemExit('Acceptance port occupied: '+str(port))
evidence=Path(mkdtemp(prefix='shida-meda-real-'))
print('Evidence: '+str(evidence),flush=True)
with (evidence/'backend.log').open('w',encoding='utf-8') as log:
 process=subprocess.Popen([sys.executable,str(root/'scripts/meda-acceptance-backend.py'),str(backend)],env=env,cwd=root,stdout=log,stderr=subprocess.STDOUT)
 try:
  for attempt in range(180):
   if process.poll() is not None:raise RuntimeError('Acceptance backend failed; see evidence log')
   try:
    with socket.create_connection(('127.0.0.1',8067),timeout=1):break
   except OSError:time.sleep(1)
  else:raise RuntimeError('Acceptance backend startup timed out')
  result=subprocess.run([shutil.which('node'),'node_modules/@playwright/test/cli.js','test','--config='+config],env=env,cwd=root)
  raise SystemExit(result.returncode)
 finally:
  process.terminate()
  try:process.wait(timeout=15)
  except subprocess.TimeoutExpired:process.kill();process.wait()
