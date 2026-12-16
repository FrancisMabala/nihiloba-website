"use client";

import Image from "next/image";
import {useEffect, useRef, useState} from "react";
import {
  PUBLIC_PROFILE_CONSENT, PUBLIC_PROFILE_IMAGE_LIMIT, publicProfileRef, publicProfileAssetRef, publicProfileRequest, type PublicProfileOwner,
} from "../../lib/public-profile-browser";

const copy = {
  fr: ["Ma photo SHIDA", "Utiliser ma photo SHIDA", "Les deux photos resteront indépendantes.", "Prendre une photo", "La photo a changé. Vérifiez le nouvel aperçu."],
  en: ["My SHIDA photo", "Use my SHIDA photo", "The two photos will remain independent.", "Take a photo", "Your photo changed. Check the new preview."],
  ln: ["Fɔtɔ na ngai ya SHIDA", "Salelá fɔtɔ na ngai ya SHIDA", "Fɔtɔ moko na moko ekotikala na yango.", "Kangá fɔtɔ", "Fɔtɔ ebongwani. Talá lisusu fɔtɔ ya sika."],
  sw: ["Picha yangu ya SHIDA", "Tumia picha yangu ya SHIDA", "Picha hizi mbili zitabaki tofauti.", "Piga picha", "Picha imebadilika. Angalia picha mpya."],
};

type Source = {account: string; ref: string; revision: number; blob: Blob; url: string; binding: string};

async function readOwner(binding: string, signal: AbortSignal): Promise<PublicProfileOwner> {
  const result = await publicProfileRequest(binding, "", {signal});
  return result.json();
}

export function CandidateAccountPhoto({binding, locale, disabled, upload, error, photoRef, choice, chooseDestination}: {
  photoRef?:string; choice?:PhotoDestination; chooseDestination:(choice?:PhotoDestination)=>void;
  binding: string; locale: keyof typeof copy; disabled: boolean; upload: (file: File) => Promise<void>; error: string;
}) {
  const [label, choose, independent, camera, changed] = copy[locale];
  const [source, setSource] = useState<Source>();
  const [revision, refresh] = useState(0);
  const [checking, setChecking] = useState(false);
  const [target,setTarget]=useState<PhotoDestination>();
  const [issue, setIssue] = useState("");
  const current = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    current.current = controller;
    let url = "";
    void (async () => {
      const owner = await readOwner(binding, signal);
      if (!signal.aborted && photoRef && eligible(owner)) {
        const destination=destinationFor(owner,binding,photoRef);
        setTarget(destination);

      }
      const ref = owner.avatar?.asset_ref;
      if (signal.aborted || !owner.account_ref || !owner.consented || !ref || !publicProfileAssetRef.test(ref)) return;
      const response = await publicProfileRequest(binding, `/avatar/${ref}`, {signal});
      const blob = await response.blob();
      if (signal.aborted || blob.type !== "image/jpeg" || !blob.size || blob.size > PUBLIC_PROFILE_IMAGE_LIMIT) return;
      url = URL.createObjectURL(blob);
      setSource({account: owner.account_ref, ref, revision: owner.revision, blob, url, binding});
    })().catch(() => { /* An optional source never blocks a new upload. */ });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [binding, revision, photoRef]);

  async function copyToCandidate(photo: Source) {
    const signal = current.current?.signal;
    if (disabled || checking || !signal || signal.aborted) return;
    setChecking(true);
    setIssue("");
    try {
      const owner = await readOwner(binding, signal);
      if (signal.aborted) return;
      if (owner.account_ref !== photo.account || !owner.consented || owner.avatar?.asset_ref !== photo.ref ||
          owner.revision !== photo.revision) {
        setSource(undefined);
        setIssue(changed);
        refresh(n => n + 1);
        return;
      }
      await upload(new File([photo.blob], "photo.jpg", {type: "image/jpeg"}));
    } catch { if (!signal.aborted) setIssue(error); }
    finally { if (!signal.aborted) setChecking(false); }
  }

  return <>
    {source && source.binding === binding && <div className="candidate-account-photo">
      <Image unoptimized src={source.url} width={56} height={56} alt={label}/>
      <div><button type="button" disabled={disabled || checking} onClick={() => void copyToCandidate(source)}>{choose}</button>
      <p>{independent}</p></div>
    </div>}
    <label className="candidate-upload candidate-camera">{camera}
      <input type="file" capture="user" aria-label={camera} accept="image/jpeg,image/png,image/webp" disabled={disabled || checking}
        onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) { setIssue(""); try { await upload(file); } catch { setIssue(error); } }
        }}/>
    </label>
    {target && target.binding===binding && target.source===photoRef && <div className="candidate-copy-option">
      <label className="candidate-checkbox"><input type="checkbox" disabled={disabled||checking}
        checked={!!choice && sameDestination(choice,target)}
        onChange={event=>chooseDestination(event.target.checked?target:undefined)}/>{destinationCopy[locale][0]}</label>
      <p>{target.name} · {destinationCopy[locale][1]} {independent}</p>
    </div>}
    {issue && <p role="alert">{issue}</p>}
  </>;
}

export const destinationCopy={
 fr:["Utiliser aussi cette photo pour mon compte SHIDA","Cette photo peut apparaître en dehors du recrutement.","Je confirme le remplacement de ma photo SHIDA.","Profil professionnel enregistré. Vérifiez la photo de votre compte SHIDA avant de réessayer.","Photo copiée dans votre compte SHIDA."],
 en:["Also use this photo for my SHIDA account","This photo may appear outside recruitment.","I confirm replacing my SHIDA photo.","Professional profile saved. Check your SHIDA account photo before trying again.","Photo copied to your SHIDA account."],
 ln:["Salelá mpe fɔtɔ oyo mpo na konti na ngai ya SHIDA","Fɔtɔ oyo ekoki komonana mpe na bisika mosusu na SHIDA.","Nandimi kotya fɔtɔ oyo na esika ya fɔtɔ na ngai ya SHIDA.","Profil ya mosala ebombami. Talá fɔtɔ ya konti SHIDA liboso ya komeka lisusu.","Fɔtɔ ekɔti na konti na yo ya SHIDA."],
 sw:["Tumia picha hii pia kwa akaunti yangu ya SHIDA","Picha hii inaweza kuonekana nje ya sehemu ya ajira.","Ninathibitisha kubadilisha picha yangu ya SHIDA.","Wasifu wa kazi umehifadhiwa. Angalia picha ya akaunti yako ya SHIDA kabla ya kujaribu tena.","Picha imenakiliwa kwenye akaunti yako ya SHIDA."],
} as const;
export type PhotoDestination={binding:string;source:string;account:string;profile:string;revision:number;avatar:string|null;name:string};
function eligible(owner:PublicProfileOwner){
 return !!owner.account_ref && owner.consented===true && owner.consent_version===PUBLIC_PROFILE_CONSENT &&
   !!owner.profile_ref && publicProfileRef.test(owner.profile_ref) && !!owner.display_name?.trim() &&
   Number.isSafeInteger(owner.revision) && (owner.avatar===null||publicProfileAssetRef.test(owner.avatar.asset_ref));
}
function destinationFor(owner:PublicProfileOwner,binding:string,source:string):PhotoDestination{
 return {binding,source,account:owner.account_ref,profile:owner.profile_ref!,revision:owner.revision,avatar:owner.avatar?.asset_ref??null,name:owner.display_name!};
}
function sameDestination(a:PhotoDestination,b:PhotoDestination){
 return a.binding===b.binding&&a.source===b.source&&a.account===b.account&&a.profile===b.profile&&
  a.revision===b.revision&&a.avatar===b.avatar&&a.name===b.name;
}

export async function copyFinalPhoto(binding:string,choice:PhotoDestination,blob:Blob,signal:AbortSignal){
 signal.throwIfAborted();
 if(binding!==choice.binding||blob.type!=="image/jpeg"||!blob.size||blob.size>PUBLIC_PROFILE_IMAGE_LIMIT)throw Error();
 const owner=await readOwner(binding,signal);
 signal.throwIfAborted();
 if(!eligible(owner)||!sameDestination(choice,destinationFor(owner,binding,choice.source)))throw Error();
 const query=new URLSearchParams({expected_revision:String(choice.revision),expected_profile_ref:choice.profile});
 const staged=await publicProfileRequest(binding,`/avatar?${query}`,{method:"POST",headers:{"Content-Type":blob.type},body:blob,signal});
 const {asset_ref}=await staged.json();
 signal.throwIfAborted();
 if(typeof asset_ref!=="string"||!publicProfileAssetRef.test(asset_ref)||asset_ref===choice.avatar)throw Error();
 const saved=await publicProfileRequest(binding,"",{method:"PUT",headers:{"Content-Type":"application/json"},signal,
  body:JSON.stringify({expected_profile_ref:choice.profile,expected_revision:choice.revision,
   display_name:owner.display_name,introduction:owner.introduction,public_city:owner.public_city,
   consent_version:PUBLIC_PROFILE_CONSENT,consent_accepted:true,avatar_asset_ref:asset_ref})});
 const next:PublicProfileOwner=await saved.json();
 signal.throwIfAborted();
 if(next.account_ref!==choice.account||next.profile_ref!==choice.profile||next.avatar?.asset_ref!==asset_ref)throw Error();
}
