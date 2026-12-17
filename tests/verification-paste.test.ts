import {expect,it} from "vitest";
import {extractVerificationCode as extract} from "../app/components/shida/verification-code";

it.each(["Here is your code to continue registration: ","Voici votre code pour continuer votre inscription : ","Tala kode na yo mpo na kokoba bokomisi nkombo : ","Huu hapa msimbo wako wa kuendelea kujisajili: ","Your SHIDA sign-in code: ","Votre code de vérification :\r\n\r\n"])("accepts registration and login messages with %s",prefix=>{
 expect(extract("SHIDA\n\n"+prefix+"*001245*\n\nSHIDA")).toBe("001245");
});
it("does not interpret references, numbers or ambiguous messages as codes",()=>{
 for(const bad of ["","1234567","12345","USR_123456","070 123456","123 456"])expect(extract(bad)).toBe("invalid");
 expect(extract("001245\n001246")).toBe("ambiguous");
});
