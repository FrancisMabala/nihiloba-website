import {NextRequest,NextResponse} from "next/server";
import {publicProfileRef} from "../../../../lib/public-profile-browser";
import {getWenzeSeller,ShidaApiError} from "../../../../services/shida/public-client";

export async function GET(request:NextRequest,{params}:{params:Promise<{profile:string}>}) {
  const {profile}=await params,cursor=request.nextUrl.searchParams.get("cursor");
  if(!publicProfileRef.test(profile)||!cursor||cursor.length>512)
    return NextResponse.json({error:"Invalid seller or cursor"},{status:400});
  try {
    const data=await getWenzeSeller(profile,cursor);
    return NextResponse.json({items:data.items,next_cursor:data.next_cursor},{headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    const status=error instanceof ShidaApiError?(error.status===400?400:error.kind==="not-found"?404:502):502;
    return NextResponse.json({error:"Seller articles unavailable"},{status,headers:{"Cache-Control":"no-store"}});
  }
}
