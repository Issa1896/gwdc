import { apiSuccess } from "@/lib/api-response";
import { clearBlogAdminCookie } from "@/lib/blog/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  return clearBlogAdminCookie(apiSuccess({ loggedOut: true }));
}
