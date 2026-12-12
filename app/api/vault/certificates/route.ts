import { NextRequest } from "next/server";
import { certificateCreateSchema } from "@/lib/vault/validation";
import {
  inputToRow,
  jsonError,
  mutationOriginError,
  ownerContext,
  ownerError,
  ownerJson,
  toCertificate,
  type CertificateRow,
} from "@/lib/vault/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const { data, error } = await ctx.db
      .from("vault_certificates")
      .select("*")
      .order("sort_order")
      .order("issued_at", { ascending: false });
    if (error) return ownerError(ctx, "Could not load certificates", 500);
    return ownerJson(ctx, {
      certificates: (data as CertificateRow[]).map(toCertificate),
    });
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}

export async function POST(req: NextRequest) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return jsonError("JSON is required", 415);
  if (Number(req.headers.get("content-length") || 0) > 16_384)
    return jsonError("Request is too large", 413);
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    let input;
    try {
      input = certificateCreateSchema.parse(await req.json());
    } catch {
      return ownerError(ctx, "Invalid certificate metadata", 400);
    }
    if (input.published)
      return ownerError(ctx, "Upload a file before publishing", 400);
    const { data, error } = await ctx.db
      .from("vault_certificates")
      .insert({ ...inputToRow(input), owner_id: ctx.userId })
      .select("*")
      .single();
    if (error || !data)
      return ownerError(ctx, "Could not create certificate", 500);
    return ownerJson(
      ctx,
      { certificate: toCertificate(data as CertificateRow) },
      201,
    );
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}
