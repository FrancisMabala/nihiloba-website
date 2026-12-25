"use client";

import {useEffect,useState,type ComponentType} from "react";
import {publicAccountCopy} from "../../lib/public-account-copy";

import type {ComponentProps} from "react";
type LoginProps=ComponentProps<typeof import("./personal-whatsapp-login").PersonalWhatsAppLogin>;
type BellProps=ComponentProps<typeof import("./notification-center").default>;

export const PersonalWhatsAppLogin=deferAccountControl<LoginProps>(
  ()=>import("./personal-whatsapp-login").then(module=>module.PersonalWhatsAppLogin)
);
export const NotificationCenter=deferAccountControl<BellProps>(
  ()=>import("./notification-center").then(module=>module.default),true
);

// Store the component definition only. Account props and authentication state
// always come from the mounted instance, including after a session change.
function deferAccountControl<P extends {locale:keyof typeof publicAccountCopy}>(
  load:()=>Promise<ComponentType<P>>,compact=false
){
  return function AccountControl(props:P){
    const t=publicAccountCopy[props.locale];
    const [Control,setControl]=useState<ComponentType<P>|null>(null);
    const [failed,setFailed]=useState(false);
    const [attempt,setAttempt]=useState(0);
    useEffect(()=>{
      let active=true;
      load().then(component=>{if(active)setControl(()=>component)},()=>{
        if(active)setFailed(true);
      });
      return ()=>{active=false};
    },[attempt]);
    if(Control)return <Control {...props}/>;
    if(failed)return <button type="button" onClick={()=>{setFailed(false);setAttempt(n=>n+1)}}>{t.retry}</button>;
    if(compact)return <span aria-hidden="true" style={{display:"inline-block",width:40,height:40}}/>;
    return <p role="status">{t.working}</p>;
  };
}
