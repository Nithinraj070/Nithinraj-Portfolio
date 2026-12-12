import { NextRequest, NextResponse } from "next/server";
import {
  anonClient,
  jsonError,
  mutationOriginError,
  setSessionCookies,
  userClient,
} from "@/lib/vault/server";
import { loginSchema } from "@/lib/vault/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return jsonError("JSON is required", 415);
  if (Number(req.headers.get("content-length") || 0) > 16_384)
    return jsonError("Request is too large", 413);
  let input;
  try {
    input = loginSchema.parse(await req.json());
  } catch {
    return jsonError("Invalid login request", 400);
  }
  try {
    const auth = anonClient();
    const { data, error } = await auth.auth.signInWithPassword(input);
    if (error || !data.session || !data.user)
      return jsonError("Invalid credentials", 401);
    const db = userClient(data.session.access_token);
    const owner = await db
      .from("vault_config")
      .select("owner_id")
      .eq("owner_id", data.user.id)
      .maybeSingle();
    if (owner.error || !owner.data)
      return jsonError("This account is not the configured vault owner", 403);
    const res = NextResponse.json(
      { authenticated: true, email: data.user.email },
      { headers: { "Cache-Control": "no-store" } },
    );
    setSessionCookies(res, {
      access: data.session.access_token,
      refresh: data.session.refresh_token,
    });
    return res;
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}
