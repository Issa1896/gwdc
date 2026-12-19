import { apiSuccess } from "@/lib/api-response";
import { clearSessionCookie } from "@/lib/transport/auth-server";

export const dynamic = "force-dynamic";

export async function POST() {
  const res = apiSuccess({ loggedOut: true });
  return clearSessionCookie(res);
}
