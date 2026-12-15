# nicholasjohnson.com

Personal site for [Nicholas Johnson](https://nicholasjohnson.com): software engineer, trainer, and AI enthusiast. Built with [Astro](https://astro.build).

Content includes blog posts, free courses (JavaScript, Ruby, Rails, Node, Mongo, React, and more), and notes on maths and Python for machine learning.

## Workspace

Use Node.js 24 and pnpm 10.34.10 (pinned in package.json). Run these commands from the repository root.

| Command | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install the workspace |
| `pnpm dev` | Serve the main site at http://localhost:4000 |
| `pnpm build` | Build all projects with Nx |
| `pnpm preview` | Build and preview the main site |
| `pnpm nx show projects` | List projects |
| `pnpm nx build site` | Build just the main site into apps/nicholasjohnson.com/dist |
| `pnpm --filter site run deploy --dry-run` | Check the existing build with Wrangler without uploading |
| `pnpm nx deploy site` | Build and publish the main site |

The main Astro app lives in `apps/nicholasjohnson.com`. Its build generates HTML fallbacks
for legacy URLs from `public/_redirects`. It also fetches the Linear Horizon
feed, so its Nx build cache is disabled. Other apps cache their own `dist`
directories. Deployment always runs uncached.

## Add a subdomain

Add a directory containing public files and merge it to `main`. For example,
`apps/notes/index.html` publishes at `https://notes.nicholasjohnson.com/`.
The full folder name `apps/notes.nicholasjohnson.com/` also works. Choose one.
No package, lockfile change, DNS entry or per-site Wrangler config is needed
for a plain HTML site. Everything in that directory is public.

Use one lowercase DNS label of up to 43 characters. The apex directory and
`www` are reserved. The pipeline checks for duplicate names and existing
DNS or Worker ownership before deploying the subdomains. Wrangler attaches
each hostname as a Cloudflare custom domain and provisions DNS and HTTPS.
Renaming or deleting a folder leaves its old Worker and hostname in place.
Remove those separately in Cloudflare when ready.

For an Astro app, run `pnpm new-site notes 4001` and `pnpm nx dev notes`.
Commit the generated app and updated lockfile. A folder with a package.json
must build to `dist/index.html`. Run `pnpm build` followed by
`pnpm deploy:subdomains --dry-run` to check the generated configurations
without contacting the DNS API or publishing.

For reusable components or utilities, create a package under `packages/*`
with a unique package name and exports. Add it to each consuming app with
`pnpm --filter site add '@nj/ui@workspace:*'` (replace the example names).
Nx uses workspace dependencies to order builds.

## Deployment

[GitHub Actions](.github/workflows/deploy.yml) builds the whole workspace
on pushes to main and manual runs on main. After tests and builds succeed,
the deploy step publishes all subdomains, the main site and its www redirect.
Only this step receives the repository secret `CLOUDFLARE_API_TOKEN`.
Give the token Workers Scripts edit access for the account identified by
the repository variable `CLOUDFLARE_ACCOUNT_ID`, plus Workers Routes edit,
Zone read and DNS read for `nicholasjohnson.com`. The DNS check fails closed
if the token cannot read the zone. For local main-site deployments use
`pnpm exec wrangler login`.

The [main Worker](https://nicholasjohnson-com.ancient-forest-5986.workers.dev)
retains its existing name. Keep GitHub Pages available until the apex domain
and www redirect work over HTTPS on Cloudflare.

### Main domain

Both Workers live under `apps/nicholasjohnson.com`. The static Worker serves
`nicholasjohnson.com`. A separate redirect Worker handles only
`www.nicholasjohnson.com` and returns HTTP 301 to the HTTPS apex, preserving
the path and query string. Run `pnpm nx test site` to check redirects and
`pnpm --filter site run deploy:www --dry-run` to validate the redirect Worker.
Use `pnpm deploy:cloudflare` to deploy both locally after DNS onboarding.

Before the first custom domain deployment, compare the Cloudflare zone
against the full Mythic Beasts zone, including mail, verification and other
subdomain records. Keep existing web records during nameserver propagation.
Once Cloudflare is authoritative, replace the conflicting GitHub Pages
records for the apex and www with the two Worker custom domains. Verify
HTTPS on both hosts before retiring GitHub Pages.
