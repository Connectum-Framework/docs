<script setup lang="ts">
import { useRoute, withBase } from 'vitepress';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import site from '../../data/site.json';
import { fragmentId, releaseTarget, sectionTarget } from '../releaseTarget.ts';

const route = useRoute();
const menu = ref<HTMLDetailsElement>();
const current = ref('');
const message = ref('');
const alternative = ref<{ href: string; label: string }>();
let pending: AbortController | undefined;

function reset() {
    pending?.abort();
    pending = undefined;
    message.value = '';
    alternative.value = undefined;
}

function toggle() {
    // Keep the release root as a valid no-JS link. On opening the menu use
    // the browser URL, including changes to the query or hash after hydration.
    current.value = menu.value?.open ? location.href : '';
    if (!menu.value?.open) reset();
}

function destination(base: string) {
    return current.value ? releaseTarget(new URL(current.value), withBase('/'), base).href : base;
}

function close() {
    if (menu.value) menu.value.open = false;
    reset();
}

function dismiss(event: Event) {
    if (menu.value?.open && !menu.value.contains(event.target as Node)) close();
}

function escape() {
    close();
    menu.value?.querySelector('summary')?.focus();
}

onMounted(() => {
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
});
onBeforeUnmount(() => {
    reset();
    document.removeEventListener('pointerdown', dismiss);
    document.removeEventListener('focusin', dismiss);
});
watch(() => route.path, close);

async function loadPage(url: URL, base: string, signal: AbortSignal) {
    const response = await fetch(url, { signal });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(response.statusText);
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    // A static host with SPA fallback can serve its home page with status 200.
    if (page.querySelector('.NotFound') || (url.pathname !== base && page.querySelector('.VPHome'))) return null;
    return page;
}

async function switchRelease(event: MouseEvent, { base, version }: (typeof site.releases)[number]) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reset();
    const controller = new AbortController();
    pending = controller;
    const url = releaseTarget(new URL(location.href), withBase('/'), base);
    message.value = `Checking ${version}…`;
    try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]);
        const page = await loadPage(url, base, signal);
        if (controller.signal.aborted || !menu.value?.open) return;
        if (!page) {
            const section = sectionTarget(url, base);
            if (section.pathname !== base && !(await loadPage(section, base, signal))) section.pathname = base;
            if (controller.signal.aborted || !menu.value?.open) return;
            message.value = `This page is unavailable in ${version}.`;
            alternative.value = { href: section.href, label: section.pathname === base ? 'Open the home page' : 'Open the section overview' };
        } else if (url.hash && !page.getElementById(fragmentId(url.hash))) {
            message.value = `This section is unavailable in ${version}.`;
            url.hash = '';
            alternative.value = { href: url.href, label: 'Open the page from the top' };
        } else {
            // Each release has its own VitePress router, assets and search index.
            location.assign(url.href);
        }
    } catch {
        if (!controller.signal.aborted) message.value = `Could not load ${version}. Please try again.`;
    } finally {
        if (pending === controller) pending = undefined;
    }
}
</script>

<template>
    <span v-if="site.releases.length === 1" class="release-label" aria-label="Documentation version">{{ site.documentedVersion }}</span>
    <details v-else ref="menu" class="release-switcher" @keydown.esc="escape" @toggle="toggle">
        <summary class="release-label" :aria-label="`Documentation version, ${site.documentedVersion}`">{{ site.documentedVersion }}</summary>
        <div class="release-panel">
            <strong>Documentation version</strong>
            <template v-for="release in site.releases" :key="release.version">
                <span v-if="release.version === site.documentedVersion" aria-current="true">{{ release.version }} · Selected</span>
                <a v-else :href="destination(release.base)" target="_self" @click="switchRelease($event, release)">{{ release.version }}</a>
            </template>
            <p role="status">{{ message }}</p>
            <a v-if="alternative" :href="alternative.href" target="_self">{{ alternative.label }}</a>
        </div>
    </details>
</template>

<style scoped>
.release-label {
    margin-inline: 8px;
    border-radius: 6px;
    padding: 5px 8px;
    background: var(--vp-c-brand-soft);
    color: var(--vp-c-brand-1);
    font-size: 13px;
    font-weight: 600;
    line-height: 22px;
}
summary {
    cursor: pointer;
    list-style: none;
}
summary::-webkit-details-marker {
    display: none;
}
summary::after {
    content: '';
    display: inline-block;
    width: 6px;
    height: 6px;
    margin: 0 2px 3px 8px;
    border-right: 1.5px solid;
    border-bottom: 1.5px solid;
    transform: rotate(45deg);
}
.release-switcher {
    position: relative;
}
.release-panel {
    display: grid;
    position: absolute;
    top: calc(100% + 10px);
    left: 8px;
    z-index: 1;
    width: 232px;
    padding: 12px;
    border: 1px solid var(--vp-c-divider);
    border-radius: 12px;
    background: var(--vp-c-bg-elv);
    box-shadow: var(--vp-shadow-3);
    white-space: normal;
    font-size: 14px;
    line-height: 20px;
}
.release-panel > :not(:empty) {
    padding: 8px;
}
.release-panel a {
    color: var(--vp-c-brand-1);
    border-radius: 6px;
}
.release-panel a:hover {
    background: var(--vp-c-brand-soft);
}
@media (max-width: 767px) {
    .release-panel {
        right: -56px;
        left: auto;
    }
    .release-label {
        margin: 0;
    }
}
</style>
