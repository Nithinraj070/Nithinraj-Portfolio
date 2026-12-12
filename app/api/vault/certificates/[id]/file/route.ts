import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  BUCKET,
  jsonError,
  mutationOriginError,
  ownerContext,
  ownerError,
  ownerJson,
  queueVaultCleanup,
  removeVaultObject,
  setSessionCookies,
  toCertificate,
  type CertificateRow,
} from "@/lib/vault/server";
import {
  MAX_FILE_BYTES,
  validateCertificateFile,
} from "@/lib/vault/validation";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };

async function boundedFormData(req: NextRequest): Promise<FormData> {
  if (!req.body) throw new Error("Upload body is required");
  const maxRequestBytes = MAX_FILE_BYTES + 1_048_576;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxRequestBytes) {
        await reader.cancel();
        throw new Error("File is too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new Request(req.url, {
    method: "POST",
    headers: { "content-type": req.headers.get("content-type") || "" },
    body,
  }).formData();
}

export async function GET(_req: NextRequest, route: RouteContext) {
  const { id } = await route.params;
  if (!z.uuid().safeParse(id).success) return jsonError("File not found", 404);
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const { data, error } = await ctx.db
      .from("vault_certificates")
      .select("file_path,file_name,file_mime,file_size")
      .eq("id", id)
      .eq("owner_id", ctx.userId)
      .maybeSingle();
    if (
      error ||
      !data?.file_path ||
      !data.file_name ||
      !data.file_mime ||
      !data.file_size
    )
      return ownerError(ctx, "File not found", 404);
    const download = await ctx.db.storage.from(BUCKET).download(data.file_path);
    if (download.error || !download.data)
      return ownerError(ctx, "File not found", 404);
    const res = new NextResponse(download.data.stream(), {
      headers: {
        "Content-Type": data.file_mime,
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(data.file_name)}`,
        "Content-Length": String(data.file_size),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
    if (ctx.refreshed) setSessionCookies(res, ctx.refreshed);
    return res;
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}

export async function POST(req: NextRequest, route: RouteContext) {
  const originError = mutationOriginError(req);
  if (originError) return originError;
  const { id } = await route.params;
  if (!z.uuid().safeParse(id).success)
    return jsonError("Invalid certificate ID", 400);
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data"))
    return jsonError("Multipart file upload is required", 415);
  if (
    Number(req.headers.get("content-length") || 0) >
    MAX_FILE_BYTES + 1_048_576
  )
    return jsonError("File is too large", 413);
  try {
    const ctx = await ownerContext();
    if (!ctx) return jsonError("Authentication required", 401);
    const existing = await ctx.db
      .from("vault_certificates")
      .select("*")
      .eq("id", id)
      .eq("owner_id", ctx.userId)
      .maybeSingle();
    if (existing.error)
      return ownerError(ctx, "Could not load certificate", 500);
    if (!existing.data) return ownerError(ctx, "Certificate not found", 404);
    let file;
    try {
      const form = await boundedFormData(req);
      const entry = form.get("file");
      if (!(entry instanceof File))
        return ownerError(ctx, "File is required", 400);
      file = await validateCertificateFile(entry);
    } catch (error) {
      return ownerError(
        ctx,
        error instanceof Error ? error.message : "Invalid file",
        400,
      );
    }
    const path = `${ctx.userId}/${id}/${randomUUID()}.${file.extension}`;
    const upload = await ctx.db.storage.from(BUCKET).upload(path, file.bytes, {
      contentType: file.mime,
      upsert: false,
      cacheControl: "0",
    });
    if (upload.error) return ownerError(ctx, "Could not upload file", 500);
    const updated = await ctx.db
      .from("vault_certificates")
      .update({
        file_path: path,
        file_name: file.name,
        file_mime: file.mime,
        file_size: file.bytes.length,
      })
      .eq("id", id)
      .eq("owner_id", ctx.userId)
      .select("*")
      .maybeSingle();
    if (updated.error || !updated.data) {
      await queueVaultCleanup(ctx, path);
      await removeVaultObject(ctx, path);
      return ownerError(ctx, "Could not save file metadata", 500);
    }
    const oldPath = (existing.data as CertificateRow).file_path;
    let cleaned = true;
    if (oldPath) {
      cleaned = await removeVaultObject(ctx, oldPath);
    }
    return ownerJson(
      ctx,
      cleaned
        ? { certificate: toCertificate(updated.data as CertificateRow) }
        : {
            certificate: toCertificate(updated.data as CertificateRow),
            cleanupWarning:
              "New file saved, but old private file cleanup is pending. Retry cleanup from the vault admin page.",
          },
    );
  } catch {
    return jsonError("Vault service is unavailable", 503);
  }
}
