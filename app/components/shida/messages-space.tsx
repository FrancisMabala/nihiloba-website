'use client';
import {useRouter,useSearchParams} from 'next/navigation';
import {useEffect,useState} from 'react';
import {ManagementSecondaryTabs} from './management-secondary-tabs';
import NotificationCenter from './notification-center';
import {NotificationDeliveryPreferences} from './notification-delivery-preferences';
import {notificationCopy} from '../../lib/notification-center-copy';
import {messagesText} from '../../lib/messages-design-copy';
import './messages-design.css';
import {MedaMarketplace} from './meda-marketplace';
import {medaDiscoveryCopy} from '../../lib/meda-discovery-copy';
import {medaDestination} from '../../lib/meda-navigation';
export function MessagesSpace({binding,locale}:{binding:string;locale:'en'|'fr'|'ln'|'sw'}){
 const router=useRouter(),params=useSearchParams();
 const meda=params.get('market')==='meda';
 const [view,setView]=useState<'notifications'|'preferences'>(params.has('preferences')?'preferences':'notifications');
 useEffect(()=>setView(params.has('preferences')?'preferences':'notifications'),[params]);
 return <div className="messages-space"><ManagementSecondaryTabs label={notificationCopy[locale][0]} className="messages-tabs" tabs={[{key:'notifications',label:notificationCopy[locale][0]},{key:'preferences',label:messagesText(locale,'preferences')},{key:'meda',label:medaDiscoveryCopy[locale].conversations}]} active={meda?'meda':view} onNavigate={key=>{if(key==='meda'){router.push(medaDestination(locale,'enquiries'));return;}setView(key);router.push(key==='preferences'?'?view=messages&preferences=1':'?view=messages');}}/>{meda?<MedaMarketplace locale={locale} embedded activity/>:view==='notifications'?<NotificationCenter inline binding={binding} apiBase="/api/shida/personal/notifications" locale={locale}/>:<NotificationDeliveryPreferences expanded binding={binding} locale={locale}/>}</div>;
}
