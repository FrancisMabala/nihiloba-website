// Apple looks up this exact path without redirects. Only the signed SHIDA app
// may share web credentials. This does not claim links or other domains.
export function GET() {
  return Response.json({
    webcredentials: { apps: ["8Z3BZ89H96.com.nihiloba.shida"] },
  });
}
