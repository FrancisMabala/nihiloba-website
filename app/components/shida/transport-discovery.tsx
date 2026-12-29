import {alternatives} from "../../lib/public-discovery";
import type { Metadata } from "next";
import type { ServiceLocale } from "../../lib/services-i18n";
import { OFFICIAL_CHANNELS } from "../../lib/brand";
import { StayTravelHero, StayTravelInvitation, stayTravelCopy } from "./stay-travel-discovery";

const copy={
 en:{title:"Wewa / Transport",intro:"Start a Wewa ride request with SHIDA on WhatsApp.",action:"Find a Wewa on WhatsApp",send:"Send the prepared message to start. Opening WhatsApp alone does not create a request.",steps:["Send the prepared message in WhatsApp","Share your pickup location, then enter your destination","Wait for a driver to accept"],heading:"Where are you going?",note:"Requests depend on driver availability and acceptance. This website does not show live vehicles, fares or confirmed bookings.",history:"My Wewa trips",back:"Explore SHIDA"},
 fr:{title:"Wewa / Transport",intro:"Commencez une demande de trajet Wewa avec SHIDA sur WhatsApp.",action:"Chercher un Wewa sur WhatsApp",send:"Envoyez le message préparé pour commencer. Ouvrir WhatsApp ne crée pas de demande.",steps:["Envoyez le message préparé sur WhatsApp","Partagez votre position, puis indiquez votre destination","Attendez la confirmation du chauffeur"],heading:"Où allez-vous ?",note:"Les demandes dépendent des chauffeurs disponibles et de leur acceptation. Ce site n’affiche ni véhicules en direct, ni tarifs, ni réservations confirmées.",history:"Mes trajets Wewa",back:"Explorer SHIDA"},
 ln:{title:"Wewa / Transport",intro:"Senga mobembo ya Wewa na SHIDA na WhatsApp.",action:"Luka Wewa na WhatsApp",send:"Tinda nsango oyo ebongisami mpo na kobanda. Kofungola WhatsApp kaka esalaka bosengi te.",steps:["Tinda nsango oyo ebongisami na WhatsApp","Tinda esika ozali, na nsima yebisa esika ozali kokende","Zela mokumbi andima"],heading:"Bongisa mobembo na yo",note:"Bosengi etaleli bakumbi oyo bazali mpe kondima na bango. Lokasa oyo elakisaka te mituka na ntango ya solo, ntalo to mobembo endimami.",history:"Mibembo na ngai ya Wewa",back:"Tala SHIDA"},
 sw:{title:"Wewa / Usafiri",intro:"Anza ombi la safari ya Wewa na SHIDA kwenye WhatsApp.",action:"Tafuta Wewa kwenye WhatsApp",send:"Tuma ujumbe ulioandaliwa ili kuanza. Kufungua WhatsApp pekee hakutengenezi ombi.",steps:["Tuma ujumbe ulioandaliwa kwenye WhatsApp","Shiriki eneo lako, kisha taja unakokwenda","Subiri dereva akubali"],heading:"Panga safari yako",note:"Maombi hutegemea upatikanaji na kukubali kwa dereva. Tovuti hii haionyeshi magari moja kwa moja, bei au nafasi zilizothibitishwa.",history:"Safari zangu za Wewa",back:"Gundua SHIDA"},
} as const;
function command(text:string){const url=new URL(OFFICIAL_CHANNELS.whatsapp);url.searchParams.set("text",text);return url.toString();}
export function transportMetadata(locale:ServiceLocale):Metadata {const t=copy[locale],path="/shida/transport";return {title:t.title,description:t.intro,alternates:alternatives(locale,path)};}
export function TransportDiscovery({locale}:{locale:ServiceLocale}){const t=copy[locale];return <section className="marketplace-public transport-discovery" lang={locale}><div className="container">
 <StayTravelHero kind="transport" title={t.title} locale={locale}/>
 <div className="st-transport-layout">
  <section className="transport-request">
   <h2>{t.heading}</h2>
   <p className="transport-mode">{stayTravelCopy[locale].motorcycle}</p>
   <a className="button button-primary" href={command("wewa")} target="_blank" rel="noopener noreferrer">{t.action} ↗</a>
   <p>{t.send}</p>
  </section>
  <section className="st-steps">
   <h2>{stayTravelCopy[locale].how}</h2>
   <ol>{t.steps.map(step=><li key={step}>{step}</li>)}</ol>
  </section>
 </div>
 <p className="st-transport-note">{t.note}</p>
 <StayTravelInvitation kind="transport" locale={locale}/>
 </div></section>;}
