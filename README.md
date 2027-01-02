# FlintTrade-Website

The public website for [FlintTrade](https://github.com/churtlabs/FlintTrade):
the home page, downloads, documentation, and a read-only documentation server
for AI tools. Next.js and Fumadocs write every page ahead of time; Cloudflare
serves them.

## What comes from FlintTrade

The text of the documentation lives in the FlintTrade repository, not here.
`scripts/fetch-flinttrade.sh` puts a copy of FlintTrade in `.flinttrade/`, and
`scripts/generate-content.mjs` turns it into:

- a page for every Markdown file under `docs/`, and for the main files in the
  root, such as `CONTRIBUTING.md`
- the tables of what works today and which brokers connect
- the logo, the pictures and the version number
- `llms.txt`, `llms-full.txt` and the index that AI tools search

A link in the documentation that leads nowhere stops the build.

## Run it locally

You need Node.js 22.23.4 or later and git. The scripts run the pnpm release
named in `package.json`, so you do not install pnpm yourself.

```bash
sh scripts/site-install.sh
sh scripts/site-pnpm.sh run dev
```

To build from your own FlintTrade checkout, link to it before the install:

```bash
ln -s ../FlintTrade .flinttrade
```

## Check a change

CI runs the same commands. Run them one at a time; on Windows, use Git Bash or
WSL.

```bash
sh scripts/site-pnpm.sh run typecheck
sh scripts/site-pnpm.sh run test
sh scripts/check-reports.sh
sh scripts/site-build.sh
```

`next dev` serves the pages without the redirects or `/api`. To see the built
site as Cloudflare serves it, and ask it for every page:

```bash
sh scripts/site-pnpm.sh run start
node scripts/check-site.mjs http://localhost:8787
```

## Settings

Both are read at build time, and both are optional.

| Variable | What it does |
| --- | --- |
| `FLINTTRADE_REF` | The FlintTrade branch, tag or full commit to build from. The default is `main`. |
| `GITHUB_TOKEN` | Raises GitHub's limit when the build looks up the latest release. |

The site's address is `homepage` in `package.json`. To move the site, change it
there, in the two redirects in `vercel.json` (which forward an older address),
and add a domain of your own under `routes` in `wrangler.jsonc`.

## Going online

CI puts the site online from `main`: on every push, once a day, and when
FlintTrade's documentation changes. It needs the Actions secret
`CLOUDFLARE_API_TOKEN`. Without it, CI builds and checks the site and stops
there.

`wrangler.jsonc` describes the Worker. Files in `out/` are served as they are;
only `/api/*` runs code, from `src/worker/`. After the build,
`scripts/finish-static-site.mts` writes the headers and redirects, lists each
page's own scripts for the content security policy, and stops the build if a
file is too large for Cloudflare's free plan.

## Problem reports

`reports/` is a second, separate Worker. FlintTrade sends a problem report there
when the user agrees to send it.

- It accepts reports and nothing else. Nothing can be read back from it.
- It does not look at, keep or log who sent a report. Keep `invocation_logs` and
  `traces` off: Cloudflare's own log would hold the sender's internet address.
- It keeps a report for 90 days, with the date and no time. Cloudflare's backup
  of the database holds it for up to 7 more days on the free plan, or 30 on a
  paid one.
- It takes at most 1,000 reports a day.

To read the reports, sign in with Wrangler and run:

```bash
npx wrangler d1 execute flinttrade-reports --remote --config reports/wrangler.jsonc \
  --command "SELECT day, report FROM reports ORDER BY day DESC LIMIT 20"
```

`reports/schema.sql` holds the tables. After changing it, apply it yourself with
`wrangler d1 execute` and `--file reports/schema.sql`.

## Contributing

Read [CONTRIBUTING.md](https://github.com/churtlabs/FlintTrade/blob/main/CONTRIBUTING.md)
in FlintTrade first. Changes to the documentation go to FlintTrade, under
`docs/`.

## Licence

AGPL-3.0-only, the same as FlintTrade. See [LICENSE](LICENSE). If you run a
changed copy of this site for others, you must publish your changes.
