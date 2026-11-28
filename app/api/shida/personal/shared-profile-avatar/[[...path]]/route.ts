import {cookies} from "next/headers";
import {personalRequestOrigin} from "../../../../../lib/personal-request-origin";
import {parseProfileAvatarParts, PRIVATE_AVATAR_PREFIX} from "../../../../../lib/shared-public-profile";
import {relayProfileAvatar} from "../../../../../lib/shared-public-profile-relay";
import {PERSONAL_SESSION_COOKIE, PRIVATE_HEADERS, personalSessionBinding} from "../../../employment/route-utils";

export const dynamic = "force-dynamic";
export async function GET(request: Request, {params}: {params: Promise<{path?: string[]}>}) {
  const parts = (await params).path ?? [];
  if (!parseProfileAvatarParts(parts, "private") || new URL(request.url).search) {
    return new Response(null, {status: 404, headers: PRIVATE_HEADERS});
  }
  const origin = personalRequestOrigin(request, true);
  if (!origin) return new Response(null, {status: 403, headers: PRIVATE_HEADERS});
  const token = (await cookies()).get(PERSONAL_SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{20,256}$/.test(token) || request.headers.get("X-Shida-Session") !== personalSessionBinding(token)) {
    return new Response(null, {status: 401, headers: PRIVATE_HEADERS});
  }
  return relayProfileAvatar(PRIVATE_AVATAR_PREFIX + parts.join("/"), request, PRIVATE_HEADERS, {token, origin});
}
