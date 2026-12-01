import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MedaEntryActions,MedaPublicCard,type MedaPublicPreview} from '../app/components/shida/meda-discovery';
import {MedaIdentityGate,type MedaIdentity} from '../app/components/shida/meda-identity-gate';
import {medaEntryCopy,medaPublicAccessCopy} from '../app/lib/meda-discovery-copy';
import {medaIdentityCopy} from '../app/lib/meda-identity-copy';

const preview:MedaPublicPreview={reference:'MED_sample',title:'Space to Kinshasa',category:'luggage',side:'offer',origin_city:'Paris',origin_country:'FR',destination_city:'Kinshasa',destination_country:'CD',departure_at:'2026-12-10',capacity:5,unit:'kg',price:15,currency:'EUR',price_basis:'kg',publisher_profile:{display_name:'Amina M.',avatar:{url:'/api/meda/listings/MED_sample/avatar/abc'}}};
const identity:MedaIdentity={eligible:false,first_name:'Amina',family_name:'Mukendi',phone_verified:true,photo:{url:'/private/photo'},missing:[],revision:'rev_test'};

describe('Meda Batch 01 public and identity UI',()=>{
 for(const locale of ['en','fr','ln','sw'] as const){
  it(`renders ${locale} creation choices and limited preview`,()=>{
   const actions=renderToStaticMarkup(<MedaEntryActions locale={locale}/>);
   expect(actions).toContain(medaEntryCopy[locale].send);
   expect(actions).toContain(medaEntryCopy[locale].offer);
   expect(actions).toContain('intent=request');expect(actions).toContain('intent=offer');
   const card=renderToStaticMarkup(<MedaPublicCard row={preview} locale={locale} onOpen={vi.fn()}/>);
   expect(card).toContain('Amina M.');expect(card).toContain('/api/shida/meda/listings/MED_sample/avatar/abc');
   expect(card).not.toContain('private');expect(medaPublicAccessCopy[locale].trim()).not.toBe('');
  });
  it(`requires an unchecked ${locale} declaration before continuing`,()=>{
   const html=renderToStaticMarkup(<MedaIdentityGate locale={locale} binding="synthetic" identity={identity} onRefresh={vi.fn()} onContinue={vi.fn()} onCancel={vi.fn()}/>);
   expect(html).toContain(medaIdentityCopy[locale].declaration);
   expect(html).toContain('type="checkbox"');
   expect(html).not.toContain('type="checkbox" checked=""');
   expect(html).toContain('disabled=""');
   expect(html).toContain('Amina M.');
  });
 }
});
