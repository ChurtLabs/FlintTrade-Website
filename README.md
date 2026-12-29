# FlintTrade-Website

> Next.js + Fumadocs public website, generated documentation, contribution pages, llms files, and read-only docs MCP for [FlintTrade](https://github.com/churtlabs/FlintTrade).

This site moved here from `packages/apps/site` in
[churtlabs/FlintTrade](https://github.com/churtlabs/FlintTrade), with its git
history. FlintTrade itself (the trading software, its docs, the design system
and the terminal) stays in that repository. This one builds the website from it.

## How the site uses FlintTrade

The site reads several things from FlintTrade at build time:

- the repository docs, package READMEs, screenshots and `VERSION`, turned into
  the `/docs` pages, `llms.txt` and the docs MCP index
  (`scripts/generate-content.mjs`)
- brand copy, repository identity and shared CSS from
  `packages/core/design-system` (the `@flinttrade/design-system` dependency)
- the terminal, built into the `/demo-app` demo (`scripts/generate-demo.mjs`)

`scripts/fetch-flinttrade.sh` puts a shallow checkout of FlintTrade at one ref
in `.flinttrade/`, which git ignores. Everything above reads from there.

### Choosing the FlintTrade ref

`FLINTTRADE_REF` picks the ref: a branch, a tag or a full commit SHA. It
defaults to `main`. Set it in CI or in your shell to build against a pinned
FlintTrade commit.

The commit that was actually fetched is recorded at build time. Links from the
docs into FlintTrade, and the `/install.sh` family of redirects, point at that
exact commit.

To work against your own FlintTrade checkout instead, make `.flinttrade` a
symbolic link to it. The fetch step then leaves it alone:

```bash
ln -s ../FlintTrade .flinttrade
```

## Run it locally

You need Node.js >= 22.23.4, git, and network access to GitHub and the npm
registry. The scripts run the pnpm release pinned in `package.json`
(`packageManager`) through `npx`, so you do not need to install pnpm yourself.
The pinned pnpm refuses to run under any other pnpm version.

```bash
sh scripts/site-install.sh
sh scripts/site-pnpm.sh run dev
```

`scripts/site-install.sh` does three things:

1. fetches FlintTrade at `FLINTTRADE_REF` into `.flinttrade/`
2. installs the site's dependencies from `pnpm-lock.yaml` with
   `--frozen-lockfile`
3. installs the terminal and the design system inside `.flinttrade/`, from
   FlintTrade's own frozen lockfile, settings and pnpm pin, for the terminal
   demo

Set `FLINTTRADE_SKIP_DEMO=1` to skip step 3 and the demo build, for example
for docs-only work. The `/demo-app` routes then answer 404.

## Tests

These are the commands CI runs:

```bash
sh scripts/site-install.sh
sh scripts/site-pnpm.sh run typecheck
sh scripts/site-pnpm.sh run test
sh scripts/check-reports.sh
sh scripts/site-build.sh
```

Run one command per line. On Windows, run them from Git Bash or WSL.

Some tests read FlintTrade files (docs, package READMEs, the terminal's mode
copy) from `.flinttrade/`, so run the install first.

## Deployment

The site runs on Cloudflare Workers, on the free plan. `next build` writes every
page into `out/` ahead of time and Cloudflare serves those files.
`wrangler.jsonc` describes the one Worker, `flinttrade`:

- **Pages, scripts, images:** files in `out/`. `scripts/finish-static-site.mts`
  runs after the build. It writes `_headers` and `_redirects`, gives each page
  the list of its own inline scripts for the content security policy, and stops
  the build when a file would not fit the free plan.
- **`/api/*`:** `src/worker/`. The docs MCP, the desktop release lookup and the
  policy violation reports.
- **`/demo-app/*`:** the terminal demo. The Worker opens its page for every
  address inside it.
- **Search:** the build writes `search-index.json` and the browser searches it.

To see the built site as Cloudflare serves it:

```bash
sh scripts/site-build.sh
sh scripts/site-pnpm.sh run start
node scripts/check-site.mjs http://localhost:8787
```

`next dev` serves the pages alone, without the API, the redirects or the demo.

### Going online

CI puts the site online from `main`: on every push, once a day, and when
FlintTrade's docs, terminal or install scripts change (`site-deploy.yml` there
calls this repository's workflow). It needs the Actions secret
`CLOUDFLARE_API_TOKEN`; without it, CI builds and checks the site and stops
there.

### The page that receives problem reports

`reports/` is a second, separate Worker, `flinttrade-reports`. FlintTrade sends
a problem or crash report there when the user agrees to send it. CI puts it
online from `main`, after the site.

- It accepts a report and nothing else. Nothing can be read back from it.
- It does not look at, keep or log who sent a report. Cloudflare's own request
  log is off for this Worker (`invocation_logs`), because it would hold the
  sender's internet address. Keep it off, and keep `traces` off.
- It keeps a report for 90 days, with the date it came in and no time. After
  that, Cloudflare's own database backup still holds it for up to 7 days on the
  free plan, or 30 on a paid one.
- It takes at most 1,000 reports a day.

The reports are in the D1 database `flinttrade-reports`. To read them, open the
database in the Cloudflare dashboard, or sign in with Wrangler and run:

```bash
pnpm exec wrangler d1 execute flinttrade-reports --remote --config reports/wrangler.jsonc \
  --command "SELECT day, report FROM reports ORDER BY day DESC LIMIT 20"
```

`reports/schema.sql` holds the tables. Nothing applies it by itself: after
changing it, run `wrangler d1 execute` with `--file reports/schema.sql`.

### The site's address

The address has one home: `[project] site_url` in FlintTrade's `flint.toml`.
Pages, metadata, install commands and the MCP address all follow it. To move the
site, run `python scripts/apply-site-url.py <new-url>` in FlintTrade and update
the two destinations in `vercel.json` here, which forward the old
`flinttrade.vercel.app` address. A test fails until they agree. A bought domain
also goes into `routes` in `wrangler.jsonc`.

### Environment

All of these are read at build time.

| Variable | Purpose |
| --- | --- |
| `FLINTTRADE_REF` | FlintTrade branch, tag or full commit SHA to build from. Defaults to `main`. Read by the install step. |
| `FLINTTRADE_REPO_ROOT` | Optional path to another FlintTrade checkout, used instead of `.flinttrade/` by the content generator, the demo build and the tests. |
| `FLINTTRADE_SKIP_DEMO` | Set to `1` to skip installing and building the terminal demo. |
| `FLINTTRADE_SITE_URL` | Print this https origin on the pages instead of `flint.toml`'s `site_url`, to try an address before switching to it. |
| `FLINTTRADE_SITE_SOURCE_SHA` | Optional 40-character FlintTrade commit SHA for the `/install.sh` family of redirects and for links into FlintTrade. Defaults to the commit of the fetched checkout. |
| `GITHUB_TOKEN` | Optional. Lifts GitHub's anonymous limit when the build looks up releases for `/download`. |

## Contributing

Contributions are welcome. Read
[CONTRIBUTING.md](https://github.com/churtlabs/FlintTrade/blob/main/CONTRIBUTING.md)
in FlintTrade before opening a pull request. Changes to the docs themselves go
to FlintTrade, under `docs/`.

## Licence

AGPL-3.0-only, the same as FlintTrade. See [LICENSE](LICENSE) for the full text.
[NOTICE](NOTICE) lists the third-party code the site ships, such as three.js,
whose licence is bundled under `public/licenses/`.
Running a modified copy of this site as a network service requires publishing
the modified source.
