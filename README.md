# Nithinraj P. — Digital Monolith

A static Next.js portfolio for GitHub Pages, with an interactive 3D introduction, engineering case studies and a certificate gallery.

## Run locally

Use Node 22.12+ and npm.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000. The site is static and needs no environment variables or backend. The 3D sculpture responds to scrolling and pointer movement. The command palette opens with Ctrl+K or Cmd+K. Sound is optional and off by default.

## GitHub Pages deployment

The GitHub Actions workflow builds the static export and publishes it on pushes to `main`. In the repository settings, set **Pages → Build and deployment → GitHub Actions**. The expected URL is https://nithinraj070.github.io/Nithinraj-Portfolio/.

## Add a certificate

The [certificate catalogue](data/certificates.ts) holds the metadata for the public [certificate gallery](/certificates/). For each new certificate, place the PDF or image in `public/certificates/`, then add an entry in the catalogue. Ask ChatGPT to help prepare the change if useful. Review the document for personal information before committing it. Then push to `main`. GitHub Actions rebuilds the static gallery automatically.

There is no admin login or instant online upload. New certificates require a small source update and GitHub Pages deployment.

## Check and build

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

`next build` exports the complete site to `out/`. The export includes the home page, certificate gallery, four project case studies, social preview, custom 404 page and the WebGL assets.

## Architecture

| Path | Purpose |
| --- | --- |
| `app/` | Static page routes, layout and global styles |
| `components/scene/` | React Three Fiber sculpture, GLSL shader and graceful fallback |
| `components/` | Navigation, animations, case studies and certificate gallery |
| `data/` | Personal profile, skills, projects and certificate catalogue |
| `public/` | Compressed artwork, project images and future certificate files |
| `.github/workflows/pages.yml` | Automated GitHub Pages build and deploy |

The project details are grounded in the provided brief and the available local project documentation. CTFProof links to the verified [CTFProof-v1 repository](https://github.com/Nithinraj070/CTFProof-v1). The other project pages avoid inventing repository links or live demos. The cricket example uses records from the existing 2026 predictions export. The GameMetrics and GameChain interface images are captures of local project builds.

The landscape and material textures are generated artwork. The central sculpture is live WebGL geometry.
