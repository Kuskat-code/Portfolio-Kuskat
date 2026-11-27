<script setup>
import { onMounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useProjects } from '../composables/useProjects.js';

const { lang, t } = useI18n();
const { projects, fetchProjects, subscribeProjects } = useProjects();

onMounted(() => {
  fetchProjects();
  subscribeProjects();
});
</script>

<template>
  <section class="section" id="projects" aria-labelledby="projects-heading">
    <div class="section-header">
      <span class="section-label" aria-hidden="true">02</span>
      <h2 class="section-title" id="projects-heading">{{ t.projectsHeading }}</h2>
    </div>

    <div class="projects-grid" id="projects-grid" role="list" aria-label="Proyectos del equipo">
      <div v-for="p in projects" :key="p.id" class="project-card">
        <div class="project-header">
          <span class="project-year">{{ p.year }}</span>
          <h3 class="project-title">{{ p.title }}</h3>
        </div>
        <p class="project-desc">{{ p.description[lang] || p.description.es || p.description.en }}</p>
        <div class="project-tech">
          <span v-for="tech in p.tech" :key="tech" class="tech-tag">{{ tech }}</span>
        </div>
        <div class="project-links">
          <a
            v-if="p.links && p.links.github"
            :href="p.links.github"
            target="_blank"
            rel="noopener"
            :aria-label="`${t.codeLink} ${p.title}`"
            class="project-link"
          >{{ t.codeLink }}</a>
          <a
            v-if="p.links && p.links.live"
            :href="p.links.live"
            target="_blank"
            rel="noopener"
            :aria-label="`${t.demoLink} ${p.title}`"
            class="project-link"
          >{{ t.demoLink }}</a>
        </div>
      </div>
    </div>
  </section>
</template>
