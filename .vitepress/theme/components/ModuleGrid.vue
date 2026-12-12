<script setup lang="ts">
import { withBase } from 'vitepress';
import { computed } from 'vue';
import { type ModuleCategory, moduleCategories, publicModules } from '../../data/modules.ts';

const props = withDefaults(
    defineProps<{
        categories?: readonly ModuleCategory[];
        showApi?: boolean;
    }>(),
    {
        categories: () => moduleCategories,
        showApi: true,
    },
);

// biome-ignore lint/correctness/noUnusedVariables: the Vue template iterates these groups; vue-tsc checks it.
const groups = computed(() =>
    props.categories.map((category) => ({
        category,
        modules: publicModules.filter((module) => module.category === category),
    })),
);
</script>

<template>
    <div class="module-groups">
        <section v-for="group in groups" :key="group.category" class="module-group">
            <h2>{{ group.category }}</h2>
            <div class="module-grid">
                <article v-for="module in group.modules" :key="module.slug" class="module-card">
                    <p class="module-card__eyebrow">{{ module.category }}</p>
                    <h3><a :href="withBase(module.guide)">{{ module.name }}</a></h3>
                    <p>{{ module.summary }}</p>
                    <p class="module-card__symbols">{{ module.entryPoints.join(' · ') }}</p>
                    <div class="module-card__links">
                        <a :href="withBase(module.guide)">Guide</a>
                        <a v-if="showApi" :href="withBase(module.api)">API</a>
                    </div>
                </article>
            </div>
        </section>
    </div>
</template>
