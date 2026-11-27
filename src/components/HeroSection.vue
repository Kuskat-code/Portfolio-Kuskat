<script setup>
import { computed } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useTeam } from '../composables/useTeam.js';
import { useProjects } from '../composables/useProjects.js';

const { t } = useI18n();
const { members, allSkills } = useTeam();
const { projects } = useProjects();

const memberCount = computed(() => members.value.length);
const projectCount = computed(() => projects.value.length);
const skillCount = computed(() => allSkills.value.length);
</script>

<template>
  <header class="hero" role="banner">
    <div class="hero-glow" aria-hidden="true"></div>

    <p class="hero-eyebrow">{{ t.heroEyebrow }}</p>

    <h1 class="hero-title">
      {{ t.heroTitleText }}
      <span class="line-accent">kuskat labs</span>
    </h1>

    <p class="hero-subtitle">{{ t.heroSubtitle }}</p>

    <div class="hero-stats" role="list" aria-label="Estadísticas del equipo">
      <div class="stat" role="listitem">
        <div class="stat-number">{{ memberCount }}</div>
        <div class="stat-label">{{ t.statMembers }}</div>
      </div>
      <div class="stat" role="listitem">
        <div class="stat-number">{{ skillCount }}</div>
        <div class="stat-label">{{ t.statSkills }}</div>
      </div>
      <div class="stat" role="listitem">
        <div class="stat-number">{{ projectCount }}</div>
        <div class="stat-label">{{ t.statProjects }}</div>
      </div>
    </div>

    <a href="#team" class="hero-scroll" aria-label="Desplazarse al equipo">
      <span class="scroll-text">{{ t.scrollText }}</span>
      <div class="scroll-line"></div>
    </a>
  </header>
</template>
