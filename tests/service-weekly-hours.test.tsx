import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it} from "vitest";
import {ServiceWeeklyHours,WeeklyHoursPresentation} from "../app/components/shida/service-customer-presentation";
import {catalogCopy} from "../app/lib/service-catalog";

it.each(["fr","en","ln","sw"] as const)("presents saved Services hours and a human timezone in %s",locale=>{
 const html=renderToStaticMarkup(<ServiceWeeklyHours locale={locale} timezone="Africa/Kinshasa" hours={[
  {day:"monday",start:"09:00",end:"12:00"},{day:"monday",start:"13:00",end:"17:00"},
  {day:"tuesday",start:"09:00",end:"12:00"},{day:"tuesday",start:"13:00",end:"17:00"}
 ]}/>);
 expect(html).toContain("09:00–12:00");expect(html).toContain("13:00–17:00");
 expect(html).not.toContain("Africa/Kinshasa");
 expect(html.match(/<dt>/g)).toHaveLength(2); // Monday–Tuesday, then closed Wednesday–Sunday.
 expect(html.match(/<dd>/g)).toHaveLength(2);
});

it("keeps Restaurant overnight intervals distinct from closed days",()=>{
 const html=renderToStaticMarkup(<WeeklyHoursPresentation locale="fr" intervals={[{weekday:4,start:"20:00",end:"02:00"}]} nextDay="le lendemain"/>);
 expect(html).toContain("20:00–02:00 (le lendemain)");
 expect(html).toContain("Fermé");
 expect(html).not.toContain(" / ");
});

it.each(["fr","en","ln","sw"] as const)("keeps location and appointment labels translated in %s",locale=>{
 const words=catalogCopy(locale);
 expect(words.venue).toBeTruthy();expect(words.slots).toBeTruthy();
 expect(words.venue).not.toContain("public");
 if(locale==="fr"){
  expect(words.venue).toBe("Nom de votre établissement");
  expect(words.slots).toBe("Le client choisit une date et une heure");
 }
});
