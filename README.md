# Nithinraj P. — Digital Monolith

Next.js portfolio with a WebGL introduction, engineering case studies and a persistent, owner-managed certificate vault.

## Local development

Use Node 22.12+ and npm. From the project folder in PowerShell, run

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000). The public site works with no credentials. Initially the [gallery](http://localhost:3000/certificates) is empty and [owner login](http://localhost:3000/admin) indicates that setup is required. No browser storage is used as a substitute for Supabase.

Click the monolith to separate its layers. Scroll normally to move the camera. Use the project controls or swipe between case studies. Ctrl+K or Cmd+K opens section search. Sound starts off. The scene loads on demand, caps pixel ratio, and has a CSS fallback. The reduced-motion media query disables the scroll choreography.

## One-time setup

Follow [the vault setup guide](docs/VAULT.md) to create the Supabase owner account, run [the SQL migration](supabase/migrations/202612120001_vault.sql) once and register the owner UUID. Copy [.env.example](.env.example) to `.env.local`. Set the following variables and restart Next.js.

| Variable                      | Purpose                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| NEXT_PUBLIC_SUPABASE_URL      | Supabase project URL                                                                                                              |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase publishable or legacy anon key                                                                                           |
| SUPABASE_SERVICE_ROLE_KEY     | Server-only key for streaming published files from the private bucket. Keep this secret                                           |
| SITE_URL                      | Canonical origin with scheme, for example http://localhost:3000 locally and the real HTTPS origin in production                   |
| NEXT_PUBLIC_FORMSPREE_ID      | Optional public Formspree form ID. Configure the recipient and spam controls in Formspree. Leave blank to use the email link only |

### Publishing a certificate

1. Open `/admin`, sign in and choose **Add credential**.
2. Enter the title, issuer, issue date and category. Add a credential ID, description and verification URL if available.
3. Choose a PDF, JPEG or PNG up to 4 MiB. Images have a 20-megapixel limit. Preview the original carefully for personal information before publishing.
4. Enable **Publish this credential** and save. The UI saves a draft, uploads the file and publishes the record. Alternatively, save a draft and publish later.
5. Open `/certificates` in a separate private window to verify the result. New visits read the database. Reload an already open tab to see changes. There is no source edit or rebuild for future uploads.

Use the row actions to edit, replace, unpublish or remove records. If a storage operation fails, review the notification, reopen the draft or retry pending cleanup. PDF preview depends on browser support. File validation checks structure and type but does not scan for malware. Only upload trusted documents.

## Build and deploy

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:browser
npm.cmd run start
```

The browser suite starts a temporary production server on loopback port 3187 and uses installed Chrome. It writes local screenshots to ignored `.qa/`. It checks anonymous API access and uses intercepted browser requests for the owner UI workflow. The SQL suite runs the real migration in PGlite with local stand-ins for Supabase schemas. Repeat the live checks in the vault guide against the configured project.

For Vercel, import this directory as a Next.js project, use Node 24, set the environment variables in the production environment, and deploy. Use the final HTTPS origin for SITE_URL. For self-hosting, run the production build followed by `npm run start` behind HTTPS with a Node server. Allow multipart requests above 4 MiB including overhead. Keep the vault API uncached. A static export cannot serve the API.

Verify the social preview, email and social links, owner login, upload, preview, download, unpublish and delete on the deployed domain. Retain backups of the private bucket alongside database backups.

## Code map

| Path                                    | Responsibility                                                          |
| --------------------------------------- | ----------------------------------------------------------------------- |
| app/                                    | App Router pages, metadata, global styling, loading and error states    |
| data/                                   | Profile, education, skills, competition result and project content      |
| components/scene/                       | React Three Fiber canvas, procedural pieces, GLSL surface and fallback  |
| components/Story.tsx                    | GSAP ScrollTrigger, entrance animation, local time and opt-in Web Audio |
| components/Projects.tsx and Example.tsx | Project selection and case study examples                               |
| components/vault/                       | Owner dashboard, public gallery and browser requests                    |
| app/api/vault/ and lib/vault/           | Server authorization, Supabase clients, validation and API routes       |
| supabase/migrations/                    | Postgres schema, private bucket, RLS and cleanup triggers               |
| tests/                                  | Validation, policy and browser checks                                   |

## Content provenance

The personal details, skill list and competition result came from the project brief. CTFProof V1 refers to its [public repository](https://github.com/Nithinraj070/CTFProof-v1). The other case studies use local project documentation and code. The cricket example uses four rows from the project's 2026 held-out predictions. The GameMetrics screenshot shows only the statistics panel. The GameChain screenshot shows the interface with Sepolia selected and makes no claim of a live deployment. Unverified repository and demo links and unavailable résumé files are omitted.

The volcanic landscape and metal texture are generated assets. The sculpture is rendered as interactive geometry. The social image is a capture of that composition. Fonts are bundled locally.
