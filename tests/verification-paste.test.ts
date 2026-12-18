import {expect,it} from "vitest";
import {extractVerificationCode as extract} from "../app/components/shida/verification-code";

it.each(["Here is your code to continue registration: ","Voici votre code pour continuer votre inscription : ","Tala kode na yo mpo na kokoba bokomisi nkombo : ","Huu hapa msimbo wako wa kuendelea kujisajili: ","Your SHIDA sign-in code: ","Votre code de vérification :\r\n\r\n"])("accepts registration and login messages with %s",prefix=>{
 expect(extract("SHIDA\n\n"+prefix+"*001245*\n\nSHIDA")).toBe("001245");
});
it("does not interpret references, numbers or ambiguous messages as codes",()=>{
 for(const bad of ["","1234567","12345","USR_123456","070 123456","123 456"])expect(extract(bad)).toBe("invalid");
 expect(extract("001245\n001246")).toBe("ambiguous");
});
it("recognizes compact localized WhatsApp lines and rejects unrelated numbers",()=>{
 for(const label of ["Votre code SHIDA Business","Your SHIDA code","Kode na yo ya SHIDA","Msimbo wako wa SHIDA Business","Code de vérification de votre organisation","Your organization verification code","Kode ya kondimisa ebongiseli na yo","Msimbo wa kuthibitisha shirika lako"]){
  expect(extract("🔐 "+label+" : *001245*\n\nSHIDA")).toBe("001245");
 }
 expect(extract("Ref: 765432\nVotre code SHIDA : *001245*")).toBe("001245");
 expect(extract("Code: 123456\nCode: 654321")).toBe("ambiguous");
 for(const bad of ["BUS_123456","Référence :\n123456","13:123456","+243 812 123456"])expect(extract(bad)).toBe("invalid");
});

it("checks each forwarded WhatsApp line before submitting",()=>{
 const message="🔐 Your SHIDA code: *001245*";
 expect(extract("Forwarded\n"+message)).toBe("001245");
 expect(extract(message+"\r\n🔐 Your SHIDA code: *654321*")).toBe("ambiguous");
});
