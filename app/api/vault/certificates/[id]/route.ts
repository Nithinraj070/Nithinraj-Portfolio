import { NextRequest } from "next/server";
import { z } from "zod";
import { certificateUpdateSchema } from "@/lib/vault/validation";
import {
  inputToRow,
  jsonError,
  mutationOriginError,
  ownerContext,
  ownerError,
  ownerJson,
  removeVaultObject,
  toCertificate,
  type CertificateRow,
} from "@/lib/vault/server";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, route: RouteContext) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return jsonError("JSON is required", 415);
  if (Number(req.headers.get("content-length") || 0) > 16_384)
    return jsonError("Request is too large", 413);
  const { id } = await route.params;
  if (!z.uuid().safeParse(id).success)
    return jsonError("Invalid certificate ID", 400);
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    let input;
    try {
      input = certificateUpdateSchema.parse(await req.json());
    } catch {
      return ownerError(ctx, "Invalid certificate metadata", 400);
    }
    if (input.published === true) {
      const current = await ctx.db
        .from("vault_certificates")
        .select("file_path")
        .eq("id", id)
        .eq("owner_id", ctx.userId)
        .maybeSingle();
      if (current.error)
        return ownerError(ctx, "Could not check certificate file", 500);
      if (!current.data) return ownerError(ctx, "Certificate not found", 404);
      if (!current.data.file_path)
        return ownerError(ctx, "Upload a file before publishing", 400);
    }
    const { data, error } = await ctx.db
      .from("vault_certificates")
      .update(inputToRow(input))
      .eq("id", id)
      .eq("owner_id", ctx.userId)
      .select("*")
      .maybeSingle();
    if (error) return ownerError(ctx, "Could not update certificate", 500);
    if (!data) return ownerError(ctx, "Certificate not found", 404);
    return ownerJson(ctx, {
      certificate: toCertificate(data as CertificateRow),
    });
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}

export async function DELETE(req: NextRequest, route: RouteContext) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  const { id } = await route.params;
  if (!z.uuid().safeParse(id).success)
    return jsonError("Invalid certificate ID", 400);
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const { data, error } = await ctx.db
      .from("vault_certificates")
      .delete()
      .eq("id", id)
      .eq("owner_id", ctx.userId)
      .select("file_path")
      .maybeSingle();
    if (error) return ownerError(ctx, "Could not delete certificate", 500);
    if (!data) return ownerError(ctx, "Certificate not found", 404);
    const cleaned = data.file_path
      ? await removeVaultObject(ctx, data.file_path)
      : true;
    return ownerJson(
      ctx,
      cleaned
        ? { ok: true }
        : {
            ok: true,
            cleanupWarning:
              "Certificate removed, but its private file cleanup is pending. Retry cleanup from the vault admin page.",
          },
    );
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}
