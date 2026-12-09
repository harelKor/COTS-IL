import { type NextRequest } from "next/server";
import { hasBearer } from "@/lib/bearer";
import { expireCatalog } from "@/lib/expire-catalog";
import { recordJob } from "@/lib/health";

/**
 * Throws the cached catalog away (expireCatalog), so the first visit to any page after it shows
 * the new families, prices and counts. The catalog sync (.github/workflows/sync.yml) calls this
 * when it finishes; it needs the REVALIDATE_SECRET shared by Vercel and GitHub. Each call is
 * recorded in job_runs for the health list (M1).
 */
export async function POST(request: NextRequest) {
  if (!hasBearer(request.headers.get("authorization"), process.env.REVALIDATE_SECRET)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  await expireCatalog();
  await recordJob("revalidate", true);
  return Response.json({ revalidated: ["catalog", "settings"] });
}
