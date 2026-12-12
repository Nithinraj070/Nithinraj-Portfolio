import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookies,
  mutationOriginError,
  revokeCurrentSession,
} from "@/lib/vault/server";

export async function POST(req: NextRequest) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  await revokeCurrentSession();
  const res = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  clearSessionCookies(res);
  return res;
}
