"""Real disposable Meda HTTP backend; only the external image provider is substituted."""
import os,sys
from urllib.parse import urlparse
from pathlib import Path
from tempfile import TemporaryDirectory
from datetime import timedelta
from pydantic_settings import BaseSettings
original=BaseSettings.__init__
def isolated(self,*args,**kwargs):
    kwargs['_env_file']=None
    original(self,*args,**kwargs)
BaseSettings.__init__=isolated
root=Path(sys.argv[1]).resolve()
assert (root/'app/services/meda_service.py').is_file()
sys.path.insert(0,str(root))
temporary=TemporaryDirectory(prefix='shida-meda-acceptance-')
database_url=os.environ.pop('MEDA_ACCEPTANCE_DATABASE_URL',None)
if database_url:
 parsed=urlparse(database_url)
 if (parsed.scheme!='postgresql' or parsed.hostname!='127.0.0.1' or parsed.port!=55483
     or (parsed.path,parsed.username,bool(parsed.password)) not in {
      ('/meda_batch07b_test','meda07b_test',True),
      ('/meda_batch07c_test','postgres',False),
      ('/meda_batch07d_test','postgres',False),
     } or parsed.params or parsed.query or parsed.fragment):
  raise SystemExit('Acceptance database must be an approved loopback Meda fixture')
os.environ.update(APP_ENV='test',WEB_REGISTRATION_ENABLED='true',DATABASE_URL=database_url or 'sqlite:///'+str(Path(temporary.name)/'meda.db'),DASHBOARD_ALLOWED_ORIGINS='https://nihiloba.com',WHATSAPP_VERIFY_TOKEN='local-test-only',DASHBOARD_AUTH_PEPPER='meda-local-test-only',ADMIN_KEY='local-test-only')
from app.main import app
from app.database.connection import SessionLocal
from app.database.models import UserAccountDB,DashboardSessionDB
from app.database.meda_models import MedaListingDB
from app.services.dashboard_auth_service import _keyed_hash
from app.services import meda_service as flow,meda_media
from app.services.asset_storage_provider import CloudinaryAssetStorageProvider
from tests.test_meda import data
from tests.meda_helpers import eligible,sender_declaration
images={}
def store_image(content,key):images[key]=content
meda_media.upload_restaurant_photo_bytes=store_image
CloudinaryAssetStorageProvider.get_delivery=lambda self,**kwargs:images[kwargs['storage_key']]
with SessionLocal() as db:
    for number,kind in enumerate(('owner','sender','stranger')):
        phone='24381009990'+str(number)
        account=db.query(UserAccountDB).filter_by(phone_number=phone).one_or_none()
        if account is None:
            account=UserAccountDB(phone_number=phone,personal_name='Meda '+kind,country_code='CD',city='Kinshasa')
            db.add(account);db.flush()
            eligible(db,account)
        token_hash=_keyed_hash('dashboard-session','meda-acceptance-'+kind+'-session')
        session=db.query(DashboardSessionDB).filter_by(token_hash=token_hash).one_or_none()
        if session is None:db.add(DashboardSessionDB(account_id=account.id,workspace='personal',token_hash=token_hash,last_seen_at=flow.now(),expires_at=flow.now()+timedelta(hours=4)))
        if kind=='owner':
            existing=db.query(MedaListingDB).filter_by(owner_account_id=account.id,title=data()['title']).first()
            if existing is None:
                listing=flow.create(db,account.id,account.public_ref,data(),'acceptance-listing')
                flow.change(db,account.id,account.public_ref,listing['reference'],'publish',listing['revision'],declaration=sender_declaration())
    db.commit()
print('Meda synthetic users ready; image-provider bytes retained in memory only.',flush=True)
import uvicorn
uvicorn.run(app,host='127.0.0.1',port=8067,log_level='warning',access_log=False)
