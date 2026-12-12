# Certificate vault setup

The vault stores certificate metadata in Supabase Postgres and files in the private `vault-certificates` Storage bucket. The portfolio reads published records through `/api/vault/public`; the owner edits records at `/admin` through the server API. A server-only service role key is required for the public file proxy.

## Set up Supabase

1. Create a Supabase project. In **Authentication > Providers**, enable Email and disable public signups unless you intend to create more users. Create the owner account in **Authentication > Users** and confirm its email.
2. Run [`supabase/migrations/202612120001_vault.sql`](../supabase/migrations/202612120001_vault.sql) in the SQL Editor.
3. Copy the owner's UUID from **Authentication > Users** and run this in the SQL Editor, replacing the example UUID:

   ```sql
   insert into public.vault_config (id, owner_id)
   values (true, '00000000-0000-0000-0000-000000000000')
   on conflict (id) do update set owner_id = excluded.owner_id;
   ```

4. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` from **Project Settings > API**. Never prefix the service role key with `NEXT_PUBLIC`, import it into client code, commit `.env.local`, or expose it in browser code. Set `SITE_URL` to the deployed site origin. Restart the app after changing environment variables.
5. Sign in at `/admin` with the owner account. Add a draft certificate, upload its PDF, JPEG or PNG file, then publish it. Publication requires a file in both the API and database constraint.

`/api/vault/public` returns `{configured:false, certificates:[]}` when any required Supabase variable is absent, so the public portfolio can run before setup. No certificate persistence or owner login works until Supabase is configured. The local code cannot verify your live project, Auth account, migration, or RLS without credentials.

## Access and publication

- Supabase Auth validates email and password. The server stores access and refresh tokens in `HttpOnly`, `SameSite=Strict` cookies; browser JavaScript cannot read them. Every owner API request revalidates the user and confirms its UUID is the configured owner.
- The database enforces row level security: anonymous clients can select only published certificates. Only the configured owner can insert, edit, delete, or read drafts.
- The bucket is private and anonymous clients have **no Storage read policy**. A public file request checks current publication through anonymous Postgres RLS, then downloads on the server using the service role key. It returns `Cache-Control: private, no-store`; after unpublishing, even a known object path fails the publication check. Anonymous clients cannot issue Storage signed URLs. The owner could issue a signed URL directly with their Supabase credentials; unpublishing does not revoke a URL they issued earlier.
- Mutating API requests reject cross-origin browser requests. Owner writes use the signed-in user's JWT for RLS. The service role key is confined to the server-only public file proxy and is never returned to the browser.
- Uploads are limited to 4 MiB to fit the Vercel request body limit. The server bounds multipart body reads before parsing, checks extension, declared MIME type, and file signature, decodes images with a 20-megapixel cap, and checks PDF header and end markers. Storage also limits size and MIME. A new file is uploaded to a random path; the old file is queued for removal after the database points to the replacement. Deleted certificate files are also queued for removal. If Storage removal fails, the owner API returns `cleanupWarning` and the private orphan remains in the queue for retry at `/api/vault/cleanup`. Publication checks still prevent public access after deletion or unpublishing.

## API shape

Owner endpoints: `POST /api/vault/login`, `POST /api/vault/logout`, `GET /api/vault/session`, `GET/POST /api/vault/certificates`, `PATCH/DELETE /api/vault/certificates/:id`, `GET /api/vault/certificates/:id/file` for private preview, `POST /api/vault/certificates/:id/file` with multipart field `file`, and `GET/POST /api/vault/cleanup` to check and retry pending file removal.

Public endpoints: `GET /api/vault/public`, `GET /api/vault/public/:id/file`.

Metadata fields are `title`, `issuer`, `category`, `issuedAt` (YYYY-MM-DD), optional `credentialId`, `description`, `credentialUrl`, `tags`, `sortOrder`, and `published`. Categories are Cybersecurity, Programming, Development, Hackathons, Competitions, Courses, and Other achievements. The create response and edit responses include `{certificate}`, list responses include `{certificates}`, and errors include `{error}`.

For deployment, apply the migration and configure the owner before relying on the admin page. Recheck the Supabase bucket remains private and test a draft URL, a published URL, then the same URL immediately after unpublishing against the live project.
