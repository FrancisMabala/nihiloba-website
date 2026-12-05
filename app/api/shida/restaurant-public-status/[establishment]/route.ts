import {NextResponse} from 'next/server';
import {request,ShidaApiError} from '@/app/services/shida/public-client';
import {parseRestaurant} from '@/app/services/shida/restaurants-client';

export async function GET(_request:Request,{params}:{params:Promise<{establishment:string}>}){
 const {establishment}=await params;
 if(!/^[A-Za-z0-9_-]{1,120}$/.test(establishment))return NextResponse.json({available:false},{status:400});
 try{
  const publicRestaurant=parseRestaurant(await request(`/api/public/shida/restaurants/${encodeURIComponent(establishment)}`,false,undefined,'public'));
  if(publicRestaurant.public_ref!==establishment)throw new ShidaApiError('malformed');
  return NextResponse.json({available:true,...(publicRestaurant.logo?.url?{logo_url:publicRestaurant.logo.url}:{})},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){
  if(error instanceof ShidaApiError&&error.kind==='not-found')return NextResponse.json({available:false},{headers:{'Cache-Control':'private, no-store'}});
  return NextResponse.json({error:'unavailable'},{status:503,headers:{'Cache-Control':'private, no-store'}});
 }
}
