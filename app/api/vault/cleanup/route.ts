import { NextRequest } from "next/server";
import {
  jsonError,
  mutationOriginError,
  ownerContext,
  ownerError,
  ownerJson,
  removeVaultObject,
} from "@/lib/vault/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const { count, error } = await ctx.db
      .from("vault_cleanup_queue")
      .select("path", { count: "exact", head: true });
    if (error) return ownerError(ctx, "Could not load cleanup queue", 500);
    return ownerJson(ctx, { pending: count ?? 0 });
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}

export async function POST(req: NextRequest) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const { data, error } = await ctx.db
      .from("vault_cleanup_queue")
      .select("path")
      .eq("owner_id", ctx.userId)
      .order("created_at")
      .limit(50);
    if (error) return ownerError(ctx, "Could not load cleanup queue", 500);
    let removed = 0;
    let failed = 0;
    for (const item of data ?? []) {
      if (await removeVaultObject(ctx, item.path)) removed++;
      else failed++;
    }
    const remaining = await ctx.db
      .from("vault_cleanup_queue")
      .select("path", { count: "exact", head: true });
    if (remaining.error)
      return ownerError(
        ctx,
        "Cleanup ran, but pending count could not be loaded",
        500,
      );
    return ownerJson(ctx, { removed, failed, pending: remaining.count ?? 0 });
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}
