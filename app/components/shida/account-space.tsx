'use client';
import {useRouter} from 'next/navigation';
import {myProfilesCopy} from '../../lib/my-profiles-copy';
const MyProfiles=lazy(()=>import('./my-profiles').then(module=>({default:module.MyProfiles})));
import {ManagementSpaceSelector} from './management-space-selector';
import {individualApplicationCopy} from '../../lib/individual-application-copy';
const JobSearchSpace=lazy(()=>import('./job-search-space').then(module=>({default:module.JobSearchSpace})));
const ProfessionalJobApply=lazy(()=>import('./professional-job-apply').then(module=>({default:module.ProfessionalJobApply})));
import {missionText} from '../../lib/mission-copy';
const MissionApply=lazy(()=>import('./personal-missions').then(module=>({default:module.MissionApply})));
const PersonalListings=lazy(()=>import('./personal-missions').then(module=>({default:module.PersonalListings})));
const PersonalOfferSpace=lazy(()=>import('./personal-offer-space').then(module=>({default:module.PersonalOfferSpace})));
import {jobSearchCopy} from '../../lib/job-search-copy';
import {SpaceSidebar} from './space-sidebar';
import {lazy,Suspense,useEffect,useState} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';
import {accountSpaceCopy} from '../../lib/account-space-copy';
import {PERSONAL_SESSION_EVENT,restorePersonalSession,PersonalSessionError,type PersonalSession} from '../../lib/personal-session-browser';
import {LOGIN_EVENT,loginUnconfirmed} from '../../lib/personal-login-browser';
import {PERSONAL_PROFILE_EVENT} from '../../lib/personal-profile-browser';
import {PersonalWhatsAppLogin} from './personal-whatsapp-login';
import {SpaceIcon,type SpaceIconName} from './account-space-icon';
const AccountSpaceOrders=lazy(()=>import('./account-space-orders').then(module=>({default:module.AccountSpaceOrders})));
const PersonalTransactions=lazy(()=>import('./personal-transactions').then(module=>({default:module.PersonalTransactions})));
const CustomerActivitySpace=lazy(()=>import('./customer-activity-space').then(module=>({default:module.CustomerActivitySpace})));
import {PersonalActivities} from './personal-activities';
import {OverviewFollowUp} from './overview-follow-up';
import {universalSpaceCopy} from '../../lib/universal-space-copy';
import {workspaceText} from '../../lib/personal-workspace-copy';
import './account-space.css';
import './personal-space-mobile.css';
import './account-settings-design.css';
import './activities-design.css';
import './personal-workspace.css';
import {familyText} from '../../lib/children-copy';
import {schoolDestination} from '../../lib/family-admissions';
const SchoolInvitation=lazy(()=>import('./school-invitation').then(module=>({default:module.SchoolInvitation})));
const ChildrenSpace=lazy(()=>import('./children-space').then(module=>({default:module.ChildrenSpace})));
const AccountRecovery=lazy(()=>import('./account-recovery').then(module=>({default:module.AccountRecovery})));
import {securityText} from '../../lib/account-security-copy';
import {publicProfileCopy} from '../../lib/public-profile-copy';
import {sellProfileCopy} from '../../lib/quick-sell-copy';
import {articleWorkspaceHref} from '../../lib/individual-article-manager';
import {clearWenzeProfileIntent,continueWenzeProfileIntent,readWenzeProfileIntent,wenzeProfileReturnPath,type WenzeProfileIntent} from '../../lib/wenze-public-profile-intent';
const PublicProfileSettings=lazy(()=>import('./public-profile-settings').then(module=>({default:module.PublicProfileSettings})));
const AccountSecurity=lazy(()=>import('./account-security').then(module=>({default:module.AccountSecurity})));
const AccountRecoveryReview=lazy(()=>import('./account-recovery-review').then(module=>({default:module.AccountRecoveryReview})));
const AccountDeletionAdmin=lazy(()=>import('./account-deletion-admin').then(module=>({default:module.AccountDeletionAdmin})));
const HelpQuestions=lazy(()=>import('./help-questions').then(module=>({default:module.HelpQuestions})));
import {helpText} from '../../lib/help-questions-copy';
const AccountSupport=lazy(()=>import('./account-support').then(module=>({default:module.AccountSupport})));
import {accountSupportCopy} from '../../lib/account-support-copy';
import {accountNavigationCopy} from '../../lib/account-navigation-copy';
const MessagesSpace=lazy(()=>import('./messages-space').then(module=>({default:module.MessagesSpace})));
const SavedItemsSpace=lazy(()=>import('./saved-items-space').then(module=>({default:module.SavedItemsSpace})));

import {WenzeApiProvider} from '../../lib/wenze-seller-api';
import {usePersonalActivityData} from '../../lib/use-personal-activity-data';
import {leaveWork} from '../../lib/wenze-work';
import {listingCopy} from '../../lib/wenze-listings-copy';
import {resolveSpaceView,type SpaceView as View} from '../../lib/space-view';
export function AccountSpace({locale,initialView,initialSection,transactionRole,applyOffer,inbox=false}:{locale:MarketplaceLocale;initialView?:string;initialSection?:string;transactionRole?:string;applyOffer?:string;inbox?:boolean}){
 const router=useRouter();
 const w=(key:Parameters<typeof workspaceText>[1])=>workspaceText(locale,key);
 const t=accountSpaceCopy[locale],prefix=locale==='en'?'':`/${locale}`,bilingual=locale==='en'?'':'/fr',base=`${prefix}/shida/space`;
 const requestedView=resolveSpaceView(initialView,inbox);
 const [session,setSession]=useState<PersonalSession|null>(null),[checking,setChecking]=useState(true),[attempt,setAttempt]=useState(0);
 const [securityResult,setSecurityResult]=useState<'deleted'|'logout'|null>(null);
 const [phoneVerification,setPhoneVerification]=useState<{accountRef:string; phase:'active'|'completed'|'cancelled'}|null>(null);
 const [sellerReturn,setSellerReturn]=useState<WenzeProfileIntent|'expired'|null>(null);
 const [sellerReturnError,setSellerReturnError]=useState(false);
 const profileCopy=publicProfileCopy[locale];
 const sellerProfileCopy=sellProfileCopy[locale];
 const n=accountNavigationCopy[locale];
 const [activityRevision,setActivityRevision]=useState(0);
 const activityView=['overview','management','manage','profiles'].includes(requestedView);
 const activityData=usePersonalActivityData(activityView?session?.binding??null:null,1,activityRevision,requestedView==='overview'||requestedView==='management',requestedView==='manage'||requestedView==='management'||requestedView==='profiles',requestedView==='overview');
 const view=requestedView;
 useEffect(()=>{
  if(view!=='settings')return;
  const query=new URLSearchParams(window.location.search);
  let live=true;
  queueMicrotask(()=>{
   if(!live)return;
   setSellerReturn(query.get('profile_return')==='wenze'?readWenzeProfileIntent('verify')??'expired':null);
   setSellerReturnError(false);
  });
  return()=>{live=false;};
 },[view]);
 function finishSellerReturn(cancel=false){
  if(!sellerReturn||sellerReturn==='expired')return;
  if(cancel&&sellerReturn.target.kind==='new')clearWenzeProfileIntent();
  else if(!continueWenzeProfileIntent(sellerReturn)){setSellerReturnError(true);return;}
  setSellerReturn(null);
  setPhoneVerification(null);
  router.push(wenzeProfileReturnPath(locale,sellerReturn,cancel));
 }
 function dismissProfileReturn(){
  clearWenzeProfileIntent();
  setSellerReturn(null);
  setPhoneVerification(null);
  if(new URLSearchParams(location.search).has('profile_return')){
   router.replace(`${base}/?view=settings#public-profile`);
  }
 }
 useEffect(()=>{
  let alive=true,generation=0,controller:AbortController|undefined;
  const load=async(clear=false)=>{
   const ticket=++generation;controller?.abort();controller=new AbortController();const current=controller;
   if(clear){setSession(null);setChecking(true);}const timer=setTimeout(()=>current.abort(),12000);
   try{const value=await restorePersonalSession(current.signal);if(alive&&ticket===generation)setSession(value);}
   catch(error){if(alive&&ticket===generation&&(loginUnconfirmed()||(error instanceof PersonalSessionError&&[401,403,409].includes(error.status))))setSession(null);}
   finally{clearTimeout(timer);if(alive&&ticket===generation)setChecking(false);}
  };
  const refresh=()=>void load(),reset=()=>void load(true),storage=(event:StorageEvent)=>{if(event.key===PERSONAL_PROFILE_EVENT)refresh();else if(!event.key||[PERSONAL_SESSION_EVENT,LOGIN_EVENT,'shida-personal-login-unconfirmed'].includes(event.key))reset();},visible=()=>{if(!document.hidden)refresh();};
  void load(true);window.addEventListener(PERSONAL_SESSION_EVENT,reset);window.addEventListener(LOGIN_EVENT,reset);window.addEventListener(PERSONAL_PROFILE_EVENT,refresh);window.addEventListener('storage',storage);window.addEventListener('focus',refresh);window.addEventListener('online',refresh);document.addEventListener('visibilitychange',visible);
  return()=>{alive=false;++generation;controller?.abort();window.removeEventListener(PERSONAL_SESSION_EVENT,reset);window.removeEventListener(LOGIN_EVENT,reset);window.removeEventListener(PERSONAL_PROFILE_EVENT,refresh);window.removeEventListener('storage',storage);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',visible);};
 },[attempt]);
 const apply=applyOffer&&/^JOB_[A-Za-z0-9_-]+$/.test(applyOffer)?applyOffer:null;
 const href=(key:View)=>`${base}?view=${key}`;
 const rows=(items:[string,string,SpaceIconName][])=> <div className="space-destinations">{items.map(([label,url,icon])=><a href={url} key={url}><SpaceIcon name={icon}/><span>{label}</span></a>)}</div>;
 const orders:[string,string,SpaceIconName][]=[[t.wenzeOrders,`${bilingual}/shida/wenze/orders`,'shop'],[t.foodOrders,`${prefix}/shida/restaurant-orders`,'restaurant']];
 const requests:[string,string,SpaceIconName][]=[[t.serviceRequests,`${prefix}/shida/service-requests`,'requests'],[w('applications'),locale==='fr'?'/fr/shida/mes-candidatures':`${prefix}/shida/my-applications`,'requests'],[w('reservations'),`${prefix}/shida/restaurant-reservations`,'restaurant']];
 return <div data-personal-workspace={session&&!checking?view:undefined} className={`account-space${view==='manage'?' management-selector-page':''}${view==='settings'?' account-settings-page':(view==='management'||view==='overview')?' account-activities-page':view==='transactions'||view==='customer-activity'?' account-transactions-page':''}${view==='overview'?' account-overview-page':''}`} lang={locale}>
  {view!=='manage'&&<SpaceSidebar binding={session?.binding} locale={locale} view={view==='candidate'?'job-search':view} onSelect={key=>{void leaveWork().then(allowed=>{if(allowed)router.push(href(key as View));});}} onNavigate={async event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const destination=new URL(event.currentTarget.href);
   if(destination.origin!==window.location.origin)return;
   event.preventDefault();
   if(await leaveWork())router.push(destination.pathname+destination.search+destination.hash);
  }}/>}
  <div className="space-content">
   {view==='manage'&&(checking?<p role="status">{t.loading}</p>:session?<ManagementSpaceSelector locale={locale} data={activityData} onRetry={()=>setActivityRevision(v=>v+1)}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view!=='manage'&&((view!=='children'&&view!=='management'&&view!=='listings'&&view!=='support'&&(view!=='job-offer'||apply))||checking||!session)&&<h1 className="space-page-title" data-navigation-title={['overview','profiles','customer-activity','favourites','transactions','messages','settings','job-search'].includes(view)&&!apply||undefined}>{view==='job-offer'?(apply?individualApplicationCopy[locale].title:missionText(locale,'title')):(view==='candidate'||view==='job-search')?jobSearchCopy[locale].title:view==='listings'?listingCopy[locale].title:view==='overview'?universalSpaceCopy[locale].overview:view==='management'?n.activities:view==='customer-activity'?n.customerActivity:view==='favourites'?n.favourites:view==='transactions'?n.transactions:view==='settings'?n.account:view==='questions'?helpText(locale,'title'):view==='support'?accountSupportCopy[locale].title:view==='recovery'?securityText(locale,'report'):view==='profiles'?myProfilesCopy[locale].title:view==='children'?familyText(locale)('title'):t[view]}</h1>}
   <Suspense fallback={<p role="status">{t.loading}</p>}>
   {view==='children'&&(checking?<p role="status">{t.loading}</p>:session?
     <ChildrenSpace key={session.binding+locale} locale={locale} binding={session.binding}
       school={initialView==="children"&&schoolDestination(initialSection)?initialSection:undefined} onUnauthorized={()=>setSession(null)}/>:
     <PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='favourites'&&(checking?<p role="status">{t.loading}</p>:session?<SavedItemsSpace key={session.binding} locale={locale} binding={session.binding}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>) }
   {view==='job-offer'&&(checking?<p role="status">{t.loading}</p>:session?apply?<MissionApply key={session.binding+apply} locale={locale} binding={session.binding} offer={apply}/>:<PersonalOfferSpace key={session.binding} locale={locale} binding={session.binding} onUnauthorized={()=>setSession(null)}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='listings'&&(checking?<p role="status">{t.loading}</p>:session?<WenzeApiProvider key={session.binding} binding={session.binding} onUnauthorized={()=>setSession(null)}><PersonalListings locale={locale} binding={session.binding}/></WenzeApiProvider>:<section className="space-sign-in"><p>{t.login}</p><PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/></section>)}
   {(view==='candidate'||view==='job-search')&&(checking?<p role="status">{t.loading}</p>:session?view==='job-search'&&initialSection==='apply'&&apply?<ProfessionalJobApply key={`${session.binding}:${apply}`} locale={locale} binding={session.binding} offer={apply} onUnauthorized={()=>setSession(null)}/>:<JobSearchSpace key={session.binding} initialSection={view==='candidate'?'profiles':initialSection} locale={locale} binding={session.binding} onUnauthorized={()=>setSession(null)}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='profiles'&&(checking?<p role="status">{t.loading}</p>:session?<MyProfiles key={session.binding} locale={locale} binding={session.binding} name={session.user.display_name} data={activityData} onRetry={()=>setActivityRevision(v=>v+1)}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='messages'&&(checking?<p role="status">{t.loading}</p>:session?<MessagesSpace key={session.binding} binding={session.binding} locale={locale} onUnauthorized={()=>setSession(null)}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='recovery'&&<AccountRecovery locale={locale}/>}
   {!session&&view!=='recovery'&&<p><a href={href('recovery')}>{securityText(locale,'report')}</a></p>}
   {view==='questions'&&(checking?<p role="status">{t.loading}</p>:session?<HelpQuestions key={'questions:'+session.binding} binding={session.binding} locale={locale} displayName={session.user.display_name}/>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/>)}
   {view==='support'&&(checking?<p role="status">{t.loading}</p>:session?<AccountSupport key={'support:'+session.binding} binding={session.binding} locale={locale} displayName={session.user.display_name}/>:<section className="space-sign-in"><p>{t.login}</p><PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/></section>)}
   {view==='support'&&session&&<AccountRecoveryReview key={'recovery-review:'+session.binding} binding={session.binding} locale={locale}/>}
   {view==='support'&&session&&<AccountDeletionAdmin key={'deletion-review:'+session.binding} binding={session.binding} locale={locale}/>}
   {view==='customer-activity'&&(checking?<p role="status">{t.loading}</p>:session?<CustomerActivitySpace key={'activity:'+session.binding} binding={session.binding} locale={locale} mode="activity" onUnauthorized={()=>setSession(null)}/>:<section className="space-sign-in"><p>{t.login}</p><PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/></section>)}
   {view==='transactions'&&(checking?<p role="status">{t.loading}</p>:session?transactionRole?<WenzeApiProvider key={session.binding} binding={session.binding} onUnauthorized={()=>setSession(null)}><PersonalTransactions binding={session.binding} locale={locale} initialRole={transactionRole==='seller'?'seller':'customer'}/></WenzeApiProvider>:<CustomerActivitySpace key={'finance:'+session.binding} binding={session.binding} locale={locale} mode="financial-history" onUnauthorized={()=>setSession(null)}/>:<section className="space-sign-in"><p>{t.login}</p><PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/></section>)}
   {view==='orders'&&<>{rows(orders)}{session&&<AccountSpaceOrders key={session.binding} binding={session.binding} locale={locale}/>}</>}
   {view==='requests'&&rows(requests)}
   {view==='receipts'&&<><p className="space-intro">{t.receiptNote}</p>{rows([[t.bills,`${prefix}/shida/service-bills`,'receipts']])}</>}
   {(view==='management'||view==='overview')&&<>{view==='overview'&&<p className="space-overview-slogan" lang="ln">Misala na yo nyonso, na esika moko!</p>}{view==='overview'&&session&&!checking&&<OverviewFollowUp binding={session.binding} locale={locale} onUnauthorized={()=>setSession(null)}/>}{checking?<p role="status">{t.loading}</p>:session?<PersonalActivities overview={view==='overview'} key={session.binding} locale={locale} current={activityData} onRetry={()=>setActivityRevision(v=>v+1)}/>:<section className="space-sign-in"><p>{t.login}</p><PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(n=>n+1)}/></section>}</>}
   {!session&&securityResult&&<p role="status">{securityText(locale,securityResult)}</p>}
   {view==='settings'&&(sellerReturn==='expired'?<section className="space-security">
     <p role="alert">{sellerProfileCopy.expired}</p>
     <a href={articleWorkspaceHref(locale,{filter:'all',page:0})}>{sellerProfileCopy.leave}</a>
    </section>:phoneVerification?.phase==='active'?<section id="public-profile" className="public-profile-reauth" aria-label={profileCopy.verify}>
     <p>{sellerReturn?sellerProfileCopy.verifyReturn:profileCopy.verifyHelp}</p>
     <PersonalWhatsAppLogin locale={locale} whatsappOnly heading={profileCopy.verify}
      onCancelled={()=>{setPhoneVerification({...phoneVerification,phase:'cancelled'});setAttempt(value=>value+1);}}
      onAuthenticated={()=>{setPhoneVerification({...phoneVerification,phase:'completed'});setAttempt(value=>value+1);}}/>
    </section>:checking?<p role="status">{t.loading}</p>:session?<div className="account-settings-cards">
     {sellerReturnError&&<p role="alert">{sellerProfileCopy.expired} <a href={articleWorkspaceHref(locale,{filter:'all',page:0})}>{sellerProfileCopy.leave}</a></p>}
     <PublicProfileSettings key={'public-profile:'+session.binding} binding={session.binding} locale={locale} privateName={session.user.display_name}
      verificationAccount={phoneVerification?.accountRef??sellerReturn?.accountRef??null}
      verificationCompleted={phoneVerification?.phase==='completed'}
      onVerify={accountRef=>setPhoneVerification({accountRef,phase:'active'})}
      onResume={dismissProfileReturn}
      onUnauthorized={()=>setSession(null)}
      completion={sellerReturn?{onComplete:()=>finishSellerReturn(),onCancel:()=>finishSellerReturn(true)}:undefined}/>
     {!sellerReturn&&<SchoolInvitation key={'school-invitation:'+session.binding+locale} binding={session.binding} locale={locale}/>}
     {!sellerReturn&&<AccountSecurity key={'security:'+session.binding} binding={session.binding} locale={locale} onCompleted={setSecurityResult}/>}
    </div>:<PersonalWhatsAppLogin locale={locale} onAuthenticated={()=>setAttempt(value=>value+1)}/>)}

   </Suspense>
  </div>
 </div>;
}
