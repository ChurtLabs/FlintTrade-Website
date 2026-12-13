# FlintTrade-Website

> Next.js + Fumadocs public website, generated documentation, contribution pages, llms files, and read-only docs MCP for [FlintTrade](https://github.com/ChurtLabs/FlintTrade).

This site moved here from `packages/apps/site` in
[ChurtLabs/FlintTrade](https://github.com/ChurtLabs/FlintTrade), with its git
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
defaults to `main`. Set it in the Vercel project, in CI or in your shell to
build against a pinned FlintTrade commit.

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
sh scripts/vercel-install.sh
sh scripts/vercel-pnpm.sh run dev
```

`scripts/vercel-install.sh` does three things:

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
sh scripts/vercel-install.sh
sh scripts/vercel-pnpm.sh run typecheck
sh scripts/vercel-pnpm.sh run test
sh scripts/vercel-build.sh
```

Run one command per line. On Windows, run them from Git Bash or WSL.

Some tests read FlintTrade files (docs, package READMEs, the terminal's mode
copy) from `.flinttrade/`, so run the install first.

## Deployment

### Vercel

`vercel.json` sets the install command (`sh scripts/vercel-install.sh`), the
build command (`sh scripts/vercel-build.sh`) and the `nextjs` framework. The
project's root directory is the repository root.

### Hostinger / VPS Node hosting

This is a Next.js app, not a static export. Shared PHP-only Hostinger hosting
cannot serve it. Use a VPS (or any generic Node host) that can run
`next start`.

Requirements:

- Node.js >= 22.23.4
- git, and network access to GitHub during the install
- a clone of this repository

Build and run from the repository root:

```bash
sh scripts/vercel-install.sh
sh scripts/vercel-build.sh
sh scripts/vercel-pnpm.sh run start
```

`next start` honours `PORT` when the host sets it. The Vercel scripts are plain
shell and do not need Vercel. `@vercel/speed-insights` is a no-op unless the
process is running on Vercel.

### Environment

| Variable | Purpose |
| --- | --- |
| `FLINTTRADE_REF` | FlintTrade branch, tag or full commit SHA to build from. Defaults to `main`. Read by the install step. |
| `FLINTTRADE_REPO_ROOT` | Optional path to another FlintTrade checkout, used instead of `.flinttrade/` by the content generator, the demo build and the tests. |
| `FLINTTRADE_SKIP_DEMO` | Set to `1` to skip installing and building the terminal demo. |
| `FLINTTRADE_SITE_URL` | Public https origin for metadata, install one-liners, and the hosted MCP snippet. Also allow-lists that host on incoming requests. No trailing slash. |
| `NEXT_PUBLIC_SITE_URL` | Accepted alias for the same origin if `FLINTTRADE_SITE_URL` is unset. |
| `FLINTTRADE_SITE_ORIGINS` | Optional comma-separated extra https origins to trust on the request Host and on `/api/csp-report` `Origin` (for example apex and `www` during a cutover). Allow-list only. It is not the fallback origin. |
| `FLINTTRADE_SITE_SOURCE_SHA` | Optional 40-character FlintTrade commit SHA for `/web-install.sh` and sibling redirect routes, and for links into FlintTrade. Without it, the commit of the fetched FlintTrade checkout is used. With neither, those routes answer 503. |
| `FLINTTRADE_SITE_ORIGIN` | Optional extra CSP-report `Origin`. Still accepted when `FLINTTRADE_SITE_URL` is set. Reports are also accepted from loopback, the canonical host, `VERCEL_URL`, and every origin on the configured allow-list. |

Set `FLINTTRADE_SITE_URL` to the custom domain on Hostinger. That host is then
trusted on the request, so MCP and install snippets use it. Add any extra
hostnames (`www`, a temporary Vercel alias) to `FLINTTRADE_SITE_ORIGINS`.
Without those variables, an unknown Host falls back to the current Vercel
production origin. Loopback request hosts are trusted during local `next dev`.

### Docs MCP

`/api/mcp` is a Node route. It will not work on static-only shared hosting.
Keep this app on a Node server if contributors should use the hosted MCP
endpoint.

## Contributing

Contributions are welcome. Read
[CONTRIBUTING.md](https://github.com/ChurtLabs/FlintTrade/blob/main/CONTRIBUTING.md)
in FlintTrade before opening a pull request. Changes to the docs themselves go
to FlintTrade, under `docs/`.

## Licence

AGPL-3.0-only, the same as FlintTrade. See [LICENSE](LICENSE) for the full text.
[NOTICE](NOTICE) lists the third-party code the site ships, such as three.js,
whose licence is bundled under `public/licenses/`.
Running a modified copy of this site as a network service requires publishing
the modified source.
