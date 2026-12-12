import { withMermaid } from 'vitepress-plugin-mermaid';
import { enConfig } from './config/en.js';
import { mermaidConfig } from './config/mermaid.js';
import { sharedConfig } from './config/shared.js';

export default withMermaid({
    ...sharedConfig,
    ...enConfig,
    lang: 'en',
    // VitePress preview reads outDir from config, whereas build accepts it on the CLI.
    outDir: process.argv[2] === 'preview' && process.argv.includes('--drafts') ? '.vitepress/preview-dist' : undefined,
    themeConfig: {
        ...sharedConfig.themeConfig,
        ...enConfig.themeConfig,
        logoLink: sharedConfig.base ?? '/',
        editLink: sharedConfig.base && sharedConfig.base !== '/' ? undefined : enConfig.themeConfig?.editLink,
    },
    mermaid: mermaidConfig,
});
