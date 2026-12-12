<p align="center">
<a href="https://connectum.dev">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://connectum.dev/assets/splash-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://connectum.dev/assets/splash.png">
  <img alt="Connectum — Proto-first gRPC/ConnectRPC framework for TypeScript" src="https://connectum.dev/assets/splash.png" width="600">
</picture>
</a>
</p>

# Connectum Documentation

English VitePress documentation for Connectum. The site source lives in `en/`; the API
reference under `en/api/` is generated from the framework repository's JSDoc.

## Development

Use Node.js 22, as in this repository's CI, and the pnpm version pinned in
`package.json` (`11.0.4`). Clone the documentation repository and enter its root:

```bash
git clone https://github.com/Connectum-Framework/docs.git
cd docs
pnpm install --frozen-lockfile
pnpm docs:dev
```

If you already cloned the repository, start at `pnpm install` from its root.
Open the local URL printed by VitePress; the default development port is `5173`,
but VitePress may select another port when it is occupied. Stop the server with
Ctrl+C before running the build commands in the same terminal.

## Build

```bash
pnpm docs:validate
pnpm docs:build
pnpm docs:validate:built
pnpm docs:preview
```

Run these commands from the repository root after installing dependencies.
`docs:validate` checks authored pages and links. After a successful build,
`docs:validate:built` checks the generated page map, links, sitemap, and LLM
outputs. Open the preview URL printed by VitePress and stop it with Ctrl+C.

### Documentation releases

`pnpm docs:build` assembles the current site and every registered archive in
`.vitepress/dist`. The current release uses the root URL. Each older minor
line has a stable prefix such as `/v/1.3/`. Follow the
[release checklist](en/contributing/documentation-style.md#documented-version-and-release-checklist)
before merging a new line. Use full history for both repositories. Set
`CONNECTUM_FRAMEWORK_ROOT` to the framework checkout to check release tags and
TypeDoc source lines as CI does. Without it the local build only pins links.

To try a draft, use a checkout whose HEAD is the approved current line. Fetch
the draft into the same repository and the matching framework commit into the
framework checkout. Set `DRAFT_LINE` to the proposed minor line (for example
`1.4.x`), `DOCS_SHA` and `FRAMEWORK_SHA` to their full commit hashes.

```bash
CONNECTUM_FRAMEWORK_ROOT=../connectum pnpm docs:build:preview "$DRAFT_LINE" "$DOCS_SHA" "$FRAMEWORK_SHA"
node scripts/validate-anchors.mjs --preview
pnpm docs:preview --drafts --port 4186
```

This builds the draft at the root and the current HEAD under its archive
prefix. The preview lives in `.vitepress/preview-dist`. The Pages workflow
uploads only `.vitepress/dist`. Stop the server after testing.

Run the browser checks from a second terminal with `PLAYWRIGHT_MODULE` pointing
to a local Playwright module with Chromium installed. Use the actual preview URL.

```bash
node scripts/check-releases-browser.mjs --preview --url http://127.0.0.1:4186
```

Omit `--preview` when testing the public build. The browser check reads the
release list from `/releases.json` on the server under test. It exercises
the search UI. A matching entry in VitePress's page map alone does not
establish that a reader can find the symbol.

Navigation and compatibility routes have their own checks:

```bash
pnpm guide:test
pnpm navigation:typecheck
pnpm docs:routes:check
```

When changing a compatibility destination, update `.vitepress/data/site.json`
and run `pnpm docs:routes`. Keep the canonical article in Guides; the generated
transition page preserves links without maintaining another copy of its prose.

The runnable unit and integration examples are checked against the built
framework revision recorded by the scaffold generator:

```bash
pnpm --dir .vitepress/catalog/example install --frozen-lockfile
CONNECTUM_FRAMEWORK_ROOT=../connectum pnpm testing-guides:verify
```

This check generates a default scaffold, links its dependencies to that target,
runs protobuf generation, typechecks, then executes the exact TypeScript
snippets from the Testing guides. It uses a temporary local gRPC listener and
does not require a broker or change the application's lockfile.

After changing navigation, check the links already published in every framework
package README against the built site, including fragments:

```bash
pnpm docs:check:package-readmes --framework-root ../connectum
```

The check also resolves relative files and requests external URLs, so it needs
network access. It writes `.tmp/package-readme-links.json` and fails on unresolved
targets. After deployment, repeat with `--site-url https://connectum.dev` to
check the served pages as well. Preserve published links through compatibility
routes rather than requiring a package release just to replace a URL.

For browser regressions, point `PLAYWRIGHT_MODULE` to an installed Playwright
`index.mjs` and use an already running preview. These checks use Chrome and
start no server; the accepted-demo check also needs `unzip` to inspect the
project downloaded by Builder.

```bash
node scripts/check-navigation-browser.mjs --url http://127.0.0.1:4185 --output .tmp/navigation-browser
node scripts/check-quickstart-browser.mjs --url http://127.0.0.1:4185 --output .tmp/quickstart-browser
node scripts/check-accepted-demos-browser.mjs --url http://127.0.0.1:4185 --output .tmp/accepted-demos-browser
```

The checks save screenshots, accessibility snapshots and JSON reports. Inspect
the screenshots alongside the assertions before accepting a navigation change.

## Check code examples

The framework repository runs the examples from this site and from its package
READMEs as an isolated consumer of the packed packages. With the framework,
documentation, and examples repositories checked out side by side, run from the
framework root after `pnpm build`:

```bash
pnpm docs:check --docs ../docs --examples ../examples
```

The check needs network access, installs its consumer projects at run time, and
is not part of CI.

## Structure

```
docs/
├── .vitepress/          # VitePress configuration
│   ├── config.ts        # Site configuration
│   └── config/          # Config modules (en, shared)
├── en/                  # English documentation (primary)
│   ├── index.md         # Landing page
│   ├── guide/           # User guide (progressive)
│   │   └── production/  # Production deployment
│   ├── packages/        # Compatibility routes into canonical Guides
│   ├── api/             # Auto-generated API Reference (TypeDoc)
│   ├── reference/       # Compatibility routes into Guides and generated API
│   ├── migration/       # Migration & changelog
│   └── contributing/    # Contributor guides and ADRs
├── public/              # Static assets (assets/, CNAME, robots.txt)
└── package.json         # VitePress dependency
```

## Links

- [Main Repository](https://github.com/Connectum-Framework/connectum) -- Framework source code
- [Examples](https://github.com/Connectum-Framework/examples) -- Usage examples
