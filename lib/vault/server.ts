import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import type {
  CertificateRecord,
  PublicCertificate,
  CertificateCategory,
} from "./types";

export const BUCKET = "vault-certificates";
const ACCESS_COOKIE = "vault-at";
const REFRESH_COOKIE = "vault-rt";

export interface CertificateRow {
  id: string;
  owner_id: string;
  title: string;
  issuer: string;
  category: CertificateCategory;
  credential_id: string | null;
  issued_at: string;
  description: string | null;
  credential_url: string | null;
  tags: string[];
  sort_order: number;
  published: boolean;
  file_path: string | null;
  file_name: string | null;
  file_mime: string | null;
  file_size: number | null;
  created_at: string;
  updated_at: string;
}

export function toCertificate(row: CertificateRow): CertificateRecord {
  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer,
    category: row.category,
    credentialId: row.credential_id,
    issuedAt: row.issued_at,
    description: row.description,
    credentialUrl: row.credential_url,
    tags: row.tags,
    sortOrder: row.sort_order,
    published: row.published,
    fileName: row.file_name,
    fileMime: row.file_mime,
    fileSize: row.file_size,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPublicCertificate(row: CertificateRow): PublicCertificate {
  return {
    ...toCertificate(row),
    fileUrl: row.file_path ? `/api/vault/public/${row.id}/file` : null,
  };
}

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase URL and anon key are required");
  return { url, key };
}

export function anonClient(): SupabaseClient {
  const { url, key } = config();
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function userClient(accessToken: string): SupabaseClient {
  const { url, key } = config();
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export function serviceClient(): SupabaseClient {
  const { url } = config();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret)
    throw new Error(
      "Supabase service role key is required for public file proxy",
    );
  return createClient(url, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function mutationOriginError(req: NextRequest): NextResponse | null {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  const allowed = new Set([new URL(req.url).origin]);
  if (process.env.SITE_URL) {
    try {
      allowed.add(new URL(process.env.SITE_URL).origin);
    } catch {
      /* invalid config is not an allowed origin */
    }
  }
  if ((origin && !allowed.has(origin)) || site === "cross-site")
    return jsonError("Cross-origin requests are not allowed", 403);
  return null;
}

type CookieTokens = { access: string; refresh: string };

export function setSessionCookies(res: NextResponse, tokens: CookieTokens) {
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(ACCESS_COOKIE, tokens.access, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60,
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refresh, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
}

export async function revokeCurrentSession() {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (!access || !refresh) return;
  try {
    const auth = anonClient();
    const established = await auth.auth.setSession({
      access_token: access,
      refresh_token: refresh,
    });
    if (!established.error) await auth.auth.signOut({ scope: "local" });
  } catch {
    // Cookies are cleared even if the provider is unavailable.
  }
}

export interface OwnerContext {
  userId: string;
  email: string | undefined;
  db: SupabaseClient;
  refreshed: CookieTokens | null;
}

export async function ownerContext(): Promise<OwnerContext | null> {
  const jar = await cookies();
  let access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (!refresh) return null;
  const auth = anonClient();
  let userResult = access ? await auth.auth.getUser(access) : null;
  let refreshed: CookieTokens | null = null;
  if (!userResult || userResult.error || !userResult.data.user) {
    const result = await auth.auth.refreshSession({ refresh_token: refresh });
    if (result.error || !result.data.session) return null;
    access = result.data.session.access_token;
    refreshed = { access, refresh: result.data.session.refresh_token };
    userResult = await auth.auth.getUser(access);
  }
  const user = userResult?.data.user;
  if (!user || !access) return null;
  const db = userClient(access);
  const { data, error } = await db
    .from("vault_config")
    .select("owner_id")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error || !data) return null;
  return { userId: user.id, email: user.email, db, refreshed };
}

export function ownerJson(
  ctx: OwnerContext,
  data: unknown,
  status = 200,
): NextResponse {
  const res = NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
  if (ctx.refreshed) setSessionCookies(res, ctx.refreshed);
  return res;
}

export function ownerError(
  ctx: OwnerContext,
  message: string,
  status: number,
): NextResponse {
  const res = jsonError(message, status);
  if (ctx.refreshed) setSessionCookies(res, ctx.refreshed);
  return res;
}

export async function queueVaultCleanup(ctx: OwnerContext, path: string) {
  const { error } = await ctx.db
    .from("vault_cleanup_queue")
    .upsert(
      { path, owner_id: ctx.userId },
      { onConflict: "path", ignoreDuplicates: true },
    );
  if (error)
    console.error("Could not queue vault object cleanup", error.message);
}

export async function removeVaultObject(
  ctx: OwnerContext,
  path: string,
): Promise<boolean> {
  const removed = await ctx.db.storage.from(BUCKET).remove([path]);
  if (removed.error) {
    console.error("Vault object cleanup failed", removed.error.message);
    return false;
  }
  const dequeued = await ctx.db
    .from("vault_cleanup_queue")
    .delete()
    .eq("path", path)
    .eq("owner_id", ctx.userId);
  if (dequeued.error) {
    console.error("Vault cleanup queue update failed", dequeued.error.message);
    return false;
  }
  return true;
}

export function inputToRow(input: Record<string, unknown>) {
  const fields: Record<string, unknown> = {};
  const keys: Record<string, string> = {
    title: "title",
    issuer: "issuer",
    category: "category",
    credentialId: "credential_id",
    issuedAt: "issued_at",
    description: "description",
    credentialUrl: "credential_url",
    tags: "tags",
    sortOrder: "sort_order",
    published: "published",
  };
  for (const [key, column] of Object.entries(keys))
    if (Object.hasOwn(input, key)) fields[column] = input[key];
  return fields;
}
