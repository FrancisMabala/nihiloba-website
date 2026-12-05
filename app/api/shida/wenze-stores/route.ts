import {NextRequest,NextResponse} from "next/server";
import {getWenzeStores,ShidaApiError} from "../../../services/shida/public-client";

export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams;
  const limit=Number(params.get("limit")??20);
  if(!Number.isInteger(limit)||limit<1||limit>20)return NextResponse.json({error:"Invalid page size"},{status:400});
  const search=Object.fromEntries(["query","city","area","category","cursor"]
    .map(key=>[key,params.get(key)??""]).filter(([,value])=>value)) as Record<string,string>;
  try{
    const data=await getWenzeStores({...search,limit});
    return NextResponse.json(data,{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    const status=error instanceof ShidaApiError&&error.status===400?400:502;
    return NextResponse.json({error:"Shops unavailable"},{status,headers:{"Cache-Control":"no-store"}});
  }
}
