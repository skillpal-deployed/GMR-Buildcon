import { NextRequest, NextResponse } from "next/server";
import { handleApi } from "@/server/api";
import { AUTH_COOKIE, cookieOptions } from "@/server/lib/auth";
import type { UploadFile } from "@/server/lib/storage";

// Serves the whole /api/* surface on Vercel (and in `next dev`) by adapting
// each request to the shared handler in server/api.ts.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ path: string[] }> };

async function handler(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;

  let body: unknown = {};
  let file: UploadFile | null = null;
  if (req.method !== "GET" && req.method !== "HEAD") {
    if ((req.headers.get("content-type") || "").includes("multipart/form-data")) {
      const entry = (await req.formData()).get("file");
      if (entry && typeof entry !== "string") {
        file = {
          name: entry.name,
          type: entry.type,
          data: Buffer.from(await entry.arrayBuffer()),
        };
      }
    } else {
      body = await req.json().catch(() => ({}));
    }
  }

  const result = await handleApi({
    method: req.method,
    path,
    query: req.nextUrl.searchParams,
    body,
    token: req.cookies.get(AUTH_COOKIE)?.value,
    file,
  });

  const res = NextResponse.json(result.body, { status: result.status });
  if (result.setSession) {
    res.cookies.set(AUTH_COOKIE, result.setSession, {
      httpOnly: cookieOptions.httpOnly,
      sameSite: cookieOptions.sameSite,
      secure: cookieOptions.secure,
      path: cookieOptions.path,
      maxAge: cookieOptions.maxAge / 1000, // Express uses ms, Next uses seconds
    });
  }
  if (result.clearSession) res.cookies.set(AUTH_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

export { handler as GET, handler as POST, handler as PUT, handler as DELETE };
