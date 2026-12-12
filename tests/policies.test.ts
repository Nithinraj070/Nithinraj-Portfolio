import { PGlite } from "@electric-sql/pglite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("migration enforces owner, non-owner and anonymous visibility in local PostgreSQL", async () => {
  const pg = new PGlite();
  const owner = "00000000-0000-4000-8000-000000000001",
    outsider = "00000000-0000-4000-8000-000000000002";
  const count = async (table: string) =>
    (await pg.query<{ n: number }>("select count(*)::int as n from " + table))
      .rows[0].n;
  const as = async (id?: string) =>
    pg.exec(
      "reset role; set test.uid='" +
        (id || "") +
        "'; set role " +
        (id ? "authenticated" : "anon"),
    );
  try {
    // Stand-ins for the Supabase schemas, grants and per-request user context.
    await pg.exec(`
 create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}'),('${outsider}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text, name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to anon,authenticated;
 grant select,insert,update,delete on storage.objects to anon,authenticated;
 `);
    await pg.exec(
      readFileSync("supabase/migrations/202612120001_vault.sql", "utf8"),
    );
    await pg.exec(
      "insert into vault_config(owner_id) values ('" + owner + "')",
    );
    const insert =
      "insert into vault_certificates(title,issuer,issued_at,category) values ('Test','Issuer','2026-01-01','Programming')";
    const file =
      "insert into storage.objects values ('vault-certificates','" +
      owner +
      "/test.png')";
    await as(owner);
    await pg.exec(insert);
    await assert.rejects(
      pg.exec("update vault_certificates set published=true"),
      /check constraint/,
    );
    await pg.exec(file);
    assert.equal(await count("vault_certificates"), 1);
    assert.equal(await count("storage.objects"), 1);
    await assert.rejects(
      pg.exec(file.replace(owner, outsider)),
      /row-level security/,
    );
    await as();
    assert.equal(await count("vault_certificates"), 0);
    assert.equal(await count("storage.objects"), 0);
    await assert.rejects(pg.exec(insert), /permission denied/);
    await as(outsider);
    assert.equal(await count("vault_config"), 0);
    assert.equal(await count("vault_certificates"), 0);
    await assert.rejects(pg.exec(insert), /row-level security/);
    await assert.rejects(pg.exec(file), /row-level security/);
    await as(owner);
    await pg.exec(
      "update vault_certificates set file_path='" +
        owner +
        "/test.png',file_mime='image/png',file_name='test.png',file_size=80,published=true",
    );
    await as();
    assert.equal(await count("vault_certificates"), 1);
    assert.equal(await count("storage.objects"), 0);
    await as(outsider);
    assert.equal(await count("vault_certificates"), 1);
    await pg.exec(
      "delete from vault_certificates; delete from storage.objects",
    );
    await as(owner);
    assert.equal(await count("vault_certificates"), 1);
    assert.equal(await count("storage.objects"), 1);
    await pg.exec("update vault_certificates set published=false");
    await as();
    assert.equal(await count("vault_certificates"), 0);
    await as(owner);
    await pg.exec("delete from vault_certificates");
    assert.equal(await count("vault_cleanup_queue"), 1);
  } finally {
    await pg.close();
  }
});
