import { NextResponse } from "next/server";
import { ownerContext, setSessionCookies } from "@/lib/vault/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
  if (!configured)
    return NextResponse.json(
      { configured: false, authenticated: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  try {
    const ctx = await ownerContext();
    const res = NextResponse.json(
      ctx
        ? { configured: true, authenticated: true, email: ctx.email }
        : { configured: true, authenticated: false },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (ctx?.refreshed) setSessionCookies(res, ctx.refreshed);
    return res;
  } catch {
    return NextResponse.json(
      { configured: true, authenticated: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
