import { NextResponse } from "next/server";
import { personalRequestOrigin } from "../../../../lib/personal-request-origin";
import { safePublicImageUrl } from "../../../../lib/safe-public-url";

const headers = { "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow, noarchive", "Referrer-Policy":"no-referrer" };
const reject = (status: number) => NextResponse.json({available:false},{status,headers});
const binding = "__Host-shida_advice_guest";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const product = /^WNP_[a-zA-Z0-9_-]{1,60}$/;
const isText = (x:unknown, max:number) => x == null || (typeof x==="string" && Array.from(x).length<=max);
function option(row:Record<string,unknown>, index:number, lab:string|null) {
  const {reference, title, image_url, price, currency, available} = row;
  if (typeof reference!=="string" || !product.test(reference) || typeof available!=="boolean") throw Error();
  const number=index+1;
  if (!available) return {reference,number,title:null,image_url:null,price:null,currency:null,available};
  if (typeof title!=="string" || !title.trim() || Array.from(title).length>1024 ||
    (price!=null && (typeof price!=="number" || !Number.isFinite(price) || price<0)) ||
    (currency!=null && currency!=="USD" && currency!=="CDF")) throw Error();
  const url=typeof image_url==="string" ? image_url : null;
  const prefix=lab+"/api/discover/photo/";
  const image=lab ? (url?.startsWith(prefix) && /^WCU_[a-zA-Z0-9_-]{1,70}$/.test(url.slice(prefix.length)) ? url : null)
    : (url?.startsWith("https://res.cloudinary.com/") ? safePublicImageUrl(url) : null);
  return {reference,number,title,image_url:image,price:price??null,currency:currency??null,available};
}

export async function POST(request: Request, context: {params: Promise<{action:string}>}) {
  const {action} = await context.params;
  if (action !== "open" && action !== "respond") return reject(404);
  const url = new URL(request.url);
  const host=process.env.SHIDA_ADVICE_TEST_IP;
  const lan=process.env.NODE_ENV!=="production" && host && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)
    && host.split(".").length===4 && host.split(".").every(x=>String(Number(x))===x&&Number.isInteger(Number(x))&&Number(x)>=0&&Number(x)<256);
  const localHost=lan?host:"127.0.0.1";
  const localBuild = process.env.NODE_ENV!=="production" && process.env.SHIDA_LOCAL_ADVICE === "synthetic-only" &&
    url.origin === "https://"+localHost+":3046" && request.headers.get("origin") === url.origin && request.headers.get("sec-fetch-site") === "same-origin";
  const origin=personalRequestOrigin(request);
  if ((!localBuild && !origin) || url.search) return reject(403);
  const base = (process.env.SHIDA_API_BASE_URL ?? "").replace(/\/$/,"");
  const live=process.env.NODE_ENV==="production" && process.env.RENDER_SERVICE_ID==="srv-dcm60td9el5s7380o04g" &&
    !process.env.SHIDA_LOCAL_ADVICE && !host && origin==="https://nihiloba.com" &&
    ["https://api.nihiloba.com","https://shida-backend.onrender.com"].includes(base);
  if (!live && !(localBuild && !process.env.RENDER_SERVICE_ID && base==="https://"+localHost+":8046")) return reject(503);
  if (request.headers.get("content-type") !== "application/json") return reject(415);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 4096 || !request.body) return reject(413);
  const cookies = request.headers.get("cookie")?.split(";").map(s=>s.trim()).filter(s=>s.startsWith(binding+"="))??[];
  const previous = cookies.length===1 ? cookies[0].slice(binding.length+1) : "";
  if (action === "respond" && !uuid.test(previous)) return reject(403);
  let body;
  try {
    const reader=request.body.getReader(), data=new Uint8Array(length);
    let offset=0;
    for (;;) {
      const {done,value}=await reader.read();
      if(done) break;
      if(offset+value.length>length){void reader.cancel();return reject(413);}
      data.set(value,offset); offset+=value.length;
    }
    if(offset!==length)return reject(400);
    body=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data));
  } catch { return reject(400); }
  if (typeof body?.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.token)) return reject(400);
  if (action==="respond" && (typeof body.product_ref!=="string" || !product.test(body.product_ref) ||
      !isText(body.display_name,60) || !isText(body.comment,400)))return reject(400);
  const input = action === "open" ? { token: body.token } : { token:body.token, product_ref:body.product_ref,
    guest_id:previous, display_name:body.display_name, comment:body.comment };
  try {
    const upstream = await fetch(base + "/api/public/shida/advice/" + action, {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(8000),
      headers:{"Content-Type":"application/json",...(lan?{Origin:base}:{})}, body:JSON.stringify(input),
    });
    if (!upstream.ok) return reject([404,409,422,429].includes(upstream.status) ? upstream.status : 503);
    const data = await upstream.json();
    if (action === "respond") return data.accepted === true ? NextResponse.json({accepted:true},{headers}) : reject(502);
    if (!Array.isArray(data.products) || data.products.length < 2 || data.products.length > 4 ||
        typeof data.expires_at!=="string" || !Number.isFinite(Date.parse(data.expires_at)) || !isText(data.question,180)) return reject(502);
    if(Date.parse(data.expires_at)<=Date.now())return reject(404);
    const products = data.products.map((item:Record<string,unknown>,i:number)=>option(item,i,live?null:base));
    if(new Set(products.map((x:{reference:string})=>x.reference)).size!==products.length)return reject(502);
    const response = NextResponse.json({question:data.question, expires_at:data.expires_at, products},{headers});
    response.cookies.set(binding, uuid.test(previous) ? previous : crypto.randomUUID(), {
      httpOnly:true, secure:true, sameSite:"strict", path:"/", maxAge:604800,
    });
    return response;
  } catch { return reject(503); }
}
