import { NextResponse } from "next/server";
import {
  anonClient,
  toPublicCertificate,
  type CertificateRow,
} from "@/lib/vault/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json(
      { configured: false, certificates: [] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const { data, error } = await anonClient()
      .from("vault_certificates")
      .select("*")
      .eq("published", true)
      .order("sort_order")
      .order("issued_at", { ascending: false });
    if (error)
      return NextResponse.json(
        { error: "Could not load certificates" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    return NextResponse.json(
      {
        configured: true,
        certificates: (data as CertificateRow[]).map(toPublicCertificate),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Vault service is unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
