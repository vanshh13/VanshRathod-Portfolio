# VanshRathod Portfolio

Next.js App Router frontend for the VanshRathod portfolio, built with TypeScript,
Tailwind CSS v4, and shadcn/ui. It requires Node.js 20.9 or newer and npm.

The public pages read profile, about, career, skills, and project content from
the backend. Public server-rendered API responses use a 60-second
revalidation interval, and public browser-proxy responses allow a brief
stale-while-revalidate window to reduce repeat database/API work. Project-list
responses omit detail-only media and Markdown; detail pages load those only
when opened. Career and skills use server-rendered initial data with
TanStack Query refresh and stale/error feedback in the browser. When an API is
unavailable because of a network or server error, verified legacy content is
shown where available. Unpublished profiles and empty collections remain
empty. The verified legacy profile/about/project text, project links, and
project skill names have been entered into the confirmed development database
as unpublished records. Publish through the admin API when ready. Resume and legacy project images remain local/static; uploaded profile and
project media use the backend media-asset workflow. No structured career
entries were present in the legacy content. Artwork remains local/static until
creative-work/media APIs exist.

## Local development

1. Install packages:

   ```powershell
   npm install
   ```

2. Set `API_BASE_URL` and `SITE_URL` in the root `.env` file:

   ```env
   API_BASE_URL=http://localhost:5000
   SITE_URL=http://localhost:3000
   ```

   The backend must be running at this address. `SITE_URL` is used for
   canonical URLs, social metadata, `sitemap.xml`, and `robots.txt`. For local
   development, the backend's `FRONTEND_URL` must allow
   `http://localhost:3000`.

3. Start the frontend:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000`.

The `.env` file is local-only and ignored by Git. Do not add credentials or
database connection strings to the frontend configuration.

## Validation and production

```powershell
npm run check
npm run build
npm run start
```

Deploy this project as a Next.js application on Vercel or a compatible
Next.js-enabled host. Set `API_BASE_URL` and `SITE_URL` in the host's
environment settings; use the exact public origin for `SITE_URL` (for example,
`https://your-domain.example`). Set the backend's `FRONTEND_URL` to the exact
deployed frontend origin. Keep the Next.js image optimizer enabled: local
portfolio images and Cloudinary-hosted media are optimized and the hero image
is preloaded. Do not use a static export; public pages use request-time server
rendering with a 60-second revalidation interval for public API responses.
For self-hosted multi-instance deployments, configure a shared Next.js cache
handler; otherwise each instance may maintain its own cache and independently
refresh public data.
