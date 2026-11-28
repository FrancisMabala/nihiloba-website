import {parseProfileAvatarParts, PUBLIC_AVATAR_PREFIX} from "../../../../lib/shared-public-profile";
import {relayProfileAvatar} from "../../../../lib/shared-public-profile-relay";

export const dynamic = "force-dynamic";
const headers = {"Cache-Control": "no-store", "X-Robots-Tag": "noindex"};

export async function GET(request: Request, {params}: {params: Promise<{path?: string[]}>}) {
  const parsed = parseProfileAvatarParts((await params).path ?? [], "public");
  if (!parsed || new URL(request.url).search) return new Response(null, {status: 404, headers});
  return relayProfileAvatar(PUBLIC_AVATAR_PREFIX + parsed.profileRef + "/avatar/" + parsed.qualifier, request, headers);
}
