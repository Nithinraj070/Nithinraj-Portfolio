import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  anonClient,
  BUCKET,
  jsonError,
  serviceClient,
  type CertificateRow,
} from "@/lib/vault/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, route: RouteContext) {
  const { id } = await route.params;
  if (!z.uuid().safeParse(id).success) return jsonError("File not found", 404);
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    return jsonError("File not found", 404);
  try {
    const db = anonClient();
    const { data, error } = await db
      .from("vault_certificates")
      .select("*")
      .eq("id", id)
      .eq("published", true)
      .maybeSingle();
    if (error || !data) return jsonError("File not found", 404);
    const certificate = data as CertificateRow;
    if (
      !certificate.file_path ||
      !certificate.file_mime ||
      !certificate.file_name
    )
      return jsonError("File not found", 404);
    const download = await serviceClient()
      .storage.from(BUCKET)
      .download(certificate.file_path);
    if (download.error || !download.data)
      return jsonError("File not found", 404);
    const safeName = encodeURIComponent(certificate.file_name);
    return new NextResponse(download.data.stream(), {
      headers: {
        "Content-Type": certificate.file_mime,
        "Content-Disposition": `inline; filename*=UTF-8''${safeName}`,
        "Content-Length": String(certificate.file_size),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return jsonError("File not found", 404);
  }
}
