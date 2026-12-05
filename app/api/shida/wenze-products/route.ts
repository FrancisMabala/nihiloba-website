import {NextRequest, NextResponse} from "next/server";
import {parseWenzeDiscovery} from "../../../lib/wenze-discovery";
import {getWenzeProducts, ShidaApiError} from "../../../services/shida/public-client";

export async function GET(request:NextRequest){
  const raw=Object.fromEntries(request.nextUrl.searchParams.entries());
  const size=Number(request.nextUrl.searchParams.get("page_size")??20);
  if(!Number.isInteger(size)||size<1||size>20)return NextResponse.json({error:"Invalid page size"},{status:400});
  try{
    const data=await getWenzeProducts(parseWenzeDiscovery(raw),size);
    return NextResponse.json(data,{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    const status=error instanceof ShidaApiError&&error.status===400?400:502;
    return NextResponse.json({error:"Products unavailable"},{status,headers:{"Cache-Control":"no-store"}});
  }
}
