'use client';
import Image from 'next/image';
import { photoPreview } from '../../lib/restaurant-photo-browser';
import { useEffect, useState } from 'react';
import { isRestaurantPhoto, restaurantPhotoUrl } from '../../lib/restaurant-photo-public';

export function RestaurantPhoto({ src, alt, position, establishment = false, sizes = '(max-width: 767px) calc(100vw - 48px), (max-width: 1100px) 45vw, 380px' }: { src?: string | null; alt: string; position?: string; establishment?: boolean; sizes?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const safe = restaurantPhotoUrl(src);
  if (!safe || failed === safe) return establishment ? <span className="restaurant-photo-illustration" aria-hidden="true"/> : null;
  return <Image src={safe} alt={alt} style={position?{objectFit:'cover',objectPosition:position}:undefined} fill sizes={sizes} unoptimized={isRestaurantPhoto(safe)} loading="lazy" decoding="async" onError={() => setFailed(safe)}/>;
}


export function RestaurantCover({name, source, legacy,path,binding}: {path?:string;binding?:string;name:string; source:unknown; legacy?:string|null}) {
  const cover = source && typeof source==='object' ? source as Record<string,unknown> : {};
  const upload = typeof cover.upload_ref==='string' && /^RPH_[A-Za-z0-9_-]{1,76}$/.test(cover.upload_ref) ? cover.upload_ref : null;
  const route=path&&binding&&upload?`${path}/cover/${upload}`:null;
  const [privateImage,save]=useState<{binding:string;route:string;url:string}>();
  useEffect(()=>{
    if(!route||!binding)return;
    const controller=new AbortController();
    let url:string|undefined;
    void photoPreview(route,binding,controller.signal,true).then(blob=>{
      if(!controller.signal.aborted){
        url=URL.createObjectURL(blob);
        save({binding,route,url});
      }
    }).catch(()=>{ /* Keep the fallback initials on denial or failure. */ });
    return ()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[route,binding]);
  const focal = (n: unknown) => typeof n==='number' && n>=0 && n<=1 ? 100*n : 50;
  const src = typeof cover.url==='string' ? cover.url : legacy;
  return <div style={{position:'relative',isolation:'isolate',borderRadius:18,overflow:'hidden',width:'100%',height:'clamp(128px,30vw,240px)',display:'grid',placeItems:'center',background:'#e7f6ec',color:'#006c36',marginBottom:16}}>
    <span aria-hidden="true" style={{fontWeight:700,fontSize:32}}>{name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()}</span>
    {route ? privateImage?.binding===binding&&privateImage?.route===route&&<Image src={privateImage.url} unoptimized fill alt={name} style={{objectFit:'cover',objectPosition:focal(cover.focal_x)+'% '+focal(cover.focal_y)+'%'}}/> : <RestaurantPhoto src={src} alt={name} position={focal(cover.focal_x)+'% '+focal(cover.focal_y)+'%'} sizes="(max-width: 860px) 100vw, 810px"/>}
  </div>;
}
