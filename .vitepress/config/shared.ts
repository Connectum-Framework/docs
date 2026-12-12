import { tasklist } from '@mdit/plugin-tasklist';
import { defineConfig, type HeadConfig } from 'vitepress';
import llmstxt, { copyOrDownloadAsMarkdownButtons } from 'vitepress-plugin-llms';
import { documentationRedirects, findRedirect } from '../data/redirects.ts';
import site from '../data/site.json' with { type: 'json' };
import { pmContainerPlugin } from '../plugins/pmContainer.js';
import { runtimeContainerPlugin } from '../plugins/runtimeContainer.js';
import { DEFAULT_PACKAGE_MANAGER, PACKAGE_MANAGER_STORAGE_KEY, PACKAGE_MANAGERS } from '../theme/packageManager.js';
import { DEFAULT_RUNTIME, RUNTIME_STORAGE_KEY, RUNTIMES } from '../theme/runtime.js';

/**
 * Applies the stored selection before the first paint, the same way VitePress restores
 * the dark-mode class -- otherwise a reader who picked Bun would see a flash of Node
 * content. A query parameter wins over the stored value so a link can carry the choice,
 * and is then persisted so it survives navigation.
 *
 * Both switchers get the same treatment from one generator: the runtime (what executes
 * the code) and the package manager (what installs it) are independent selections.
 */
const restoreSelection = (param: string, attribute: string, key: string, values: readonly string[], fallback: string) =>
    `;(() => {
  var VALUES = ${JSON.stringify(values)}
  try {
    var fromUrl = new URLSearchParams(location.search).get('${param}')
    var shared = VALUES.indexOf(fromUrl) !== -1 ? fromUrl : null
    var stored = shared || localStorage.getItem('${key}')
    document.documentElement.dataset.${attribute} = VALUES.indexOf(stored) !== -1 ? stored : '${fallback}'
    if (shared) localStorage.setItem('${key}', shared)
  } catch (e) {
    document.documentElement.dataset.${attribute} = '${fallback}'
  }
})()`;

const restoreRuntimeScript = restoreSelection('runtime', 'runtime', RUNTIME_STORAGE_KEY, RUNTIMES, DEFAULT_RUNTIME);

const restorePackageManagerScript = restoreSelection('pm', 'pm', PACKAGE_MANAGER_STORAGE_KEY, PACKAGE_MANAGERS, DEFAULT_PACKAGE_MANAGER);

const release = site.releases.find(({ version }) => version === site.documentedVersion);
if (!release) throw new Error(`Unknown documentation release ${site.documentedVersion}`);
const { base } = release;

export const sharedConfig = defineConfig({
    base,
    title: 'Connectum',
    description: 'gRPC and ConnectRPC framework for TypeScript',
    head: [
        /* Favicons, generated from public/assets/favicon.svg by scripts/generate-favicons.mjs.
           The SVG is listed first for browsers that take it; the 32px PNG is the fallback,
           and /favicon.ico answers the unprompted request every browser still makes. */
        ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
        ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
        ['link', { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' }],
        ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
        ['link', { rel: 'manifest', href: '/site.webmanifest' }],
        ['meta', { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' }],
        ['meta', { name: 'theme-color', content: '#1b1b1f', media: '(prefers-color-scheme: dark)' }],
        ['meta', { property: 'og:type', content: 'website' }],
        ['meta', { property: 'og:image', content: 'https://connectum.dev/assets/splash.png' }],
        ['meta', { property: 'og:site_name', content: 'Connectum' }],
        ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
        ['meta', { name: 'twitter:image', content: 'https://connectum.dev/assets/splash.png' }],
        ['script', { id: 'restore-runtime' }, restoreRuntimeScript],
        ['script', { id: 'restore-pm' }, restorePackageManagerScript],
    ],
    themeConfig: {
        logo: { src: '/assets/connectum-wordmark-animated.svg?v=2', alt: 'Connectum' },
        siteTitle: false,
        socialLinks: [{ icon: 'github', link: 'https://github.com/Connectum-Framework/connectum' }],
        search: {
            provider: 'local',
            options: {
                detailedView: true,
                locales: {},
                _render(source, env, md) {
                    if (env.relativePath === 'en/index.md') return '';
                    const html = md.render(source, env);
                    return env.frontmatter?.search === false ? '' : html;
                },
            },
        },
        footer: {
            message: `<a href="${base}en/migration/">Migration</a> · <a href="${base}en/contributing/">Contributing</a> · <a href="https://github.com/Connectum-Framework/examples">Examples</a> · Released under the Apache License 2.0. · <a href="${base}llms.txt">llms.txt</a> · <a href="${base}llms-full.txt">llms-full.txt</a>`,
            copyright: 'Copyright <a href="https://highload.zone" target="_blank">Highload.Zone</a>',
        },
    },
    markdown: {
        lineNumbers: true,
        config(md) {
            md.use(tasklist, { disabled: true, label: true });
            md.use(copyOrDownloadAsMarkdownButtons);
            md.use(runtimeContainerPlugin);
            md.use(pmContainerPlugin);
        },
    },
    srcExclude: ['**/api/_media/**', 'README.md', '.tmp/**', '.vitepress/preview-dist/**'],
    ignoreDeadLinks: [/localhost/, /_media/],
    cleanUrls: true,
    sitemap: {
        hostname: 'https://connectum.dev',
        transformItems: (items) => items
            .filter(({ url }) => url !== 'en/' && !findRedirect(`/${url}`))
            .map((item) => ({ ...item, url: base + item.url })),
    },
    transformPageData(page) {
        const redirect = findRedirect(`/${page.relativePath.replace(/\.md$/, '').replace(/\/index$/, '/')}`);
        if (redirect) page.frontmatter.search = false;
    },
    transformHead({ page, title, description, head: existingHead }) {
        const route = `/${page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`;
        const redirect = findRedirect(route);
        // A compatibility page identifies its destination, just like its canonical link.
        const canonical = existingHead.find(([tag, attributes]) => tag === 'link' && attributes.rel === 'canonical')?.[1].href;
        const home = route === '/' || route === '/en/';
        const destination = home ? '/' : redirect ? redirect.to.split('#')[0] : route;
        const url = new URL(canonical ?? base + destination.slice(1), 'https://connectum.dev').href;
        const head: HeadConfig[] = [
            ['meta', { property: 'og:title', content: title }],
            ['meta', { property: 'og:description', content: description }],
            ['meta', { property: 'og:url', content: url }],
        ];
        if (!canonical && (redirect || home)) head.push(['link', { rel: 'canonical', href: url }]);
        if (redirect || base !== '/') head.push(['meta', { name: 'robots', content: 'noindex,follow' }]);
        return head;
    },
    vite: {
        plugins: [
            llmstxt({
                ignoreFiles: ['index.md', 'README.md', ...documentationRedirects.map(({ from }) => `${from.replace(/^\//, '')}${from.endsWith('/') ? 'index' : ''}.md`)],
            }),
        ],
        optimizeDeps: {
            /* The theme registers the ELK layout engine on the Mermaid it imports, and
               `vitepress-plugin-mermaid` renders through the Mermaid *it* imports. On a
               cold dev cache those are two different modules -- the pre-bundled dependency
               the theme gets, and the raw `mermaid.core.mjs` that the plugin's own `.ts`
               entry pulls in before Mermaid has been pre-bundled -- so the registration
               lands on the copy that never renders and diagrams fall back to dagre with
               nothing in the console.

               Declaring both up front means the dependency exists in one form from the
               first request. `resolve.dedupe` does not help: these are not two versions
               but two forms of one. Excluding them is not an option either -- Mermaid's
               dependency tree contains CommonJS, which the browser cannot load unbundled,
               and diagrams then fail to render at all. */
            include: ['mermaid', '@mermaid-js/layout-elk'],
        },
        build: {
            chunkSizeWarningLimit: 3000,
            rollupOptions: {
                output: {
                    manualChunks(id) {
                        /* The descriptor registered by the theme loads ELK dynamically.
                           Keep its renderer separate so pages load it when a diagram needs
                           it. Let Rollup split the remaining Mermaid modules at their own
                           dynamic imports instead of grouping every diagram into one chunk. */
                        if (id.includes('elkjs') || /layout-elk\/dist\/chunks\/.*\/render-/.test(id)) return 'mermaid-layout-elk';
                    },
                },
            },
        },
    },
});
