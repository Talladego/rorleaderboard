# RoR Leaderboard (standalone)

Standalone app extracted from `rorplanner3/public/leaderboard.html`, built with the same dev platform as RoR Planner 3 (Vite 7 + Tailwind 4 via PostCSS).

## Quick start

```powershell
# from this folder
npm install
npm run dev
# Then open http://localhost:3002/
```

The page is fully static and uses the public GraphQL API at `https://production-api.waremu.com/graphql/`.

The app is served from the root path (`/`). The legacy route `/leaderboard.html` will redirect to `/`.

## Build

```powershell
npm run build
npm run preview
# Then open http://localhost:4173/
```

## Notes

- Icons: The page loads career icons from `https://killboard.returnofreckoning.com/...` with a fallback to `/icons/careers/...`. If you want offline/local icons, copy the careers PNGs from `rorplanner3/public/icons/careers/` into `public/icons/careers/` here (same filenames).
- Port: Dev server is on port 3002 to avoid clashing with RoR Planner 3 (3001). Adjust in `vite.config.ts` if you prefer.
- This project intentionally has no React/TypeScript source; Vite is used to serve/build the static public assets so it stays consistent with the main project’s toolchain.

## Deploy to Cloudflare Pages

Production deploys via the Cloudflare Pages Git integration from `main`.

- In the Cloudflare dashboard, connect this repository. Build command: `npm run build`. Output directory: `dist`.
- Every push to the default branch auto-deploys. The site serves from `/` (index.html). The legacy `/leaderboard.html` path redirects to `/`.

After the first deploy, the site is available at `https://<project>.pages.dev/` (root). `https://<project>.pages.dev/leaderboard.html` redirects to root.
