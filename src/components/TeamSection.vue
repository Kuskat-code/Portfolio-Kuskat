<script setup>
import { computed, ref, onMounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useTeam } from '../composables/useTeam.js';
import { useScrollGlow } from '../composables/useScrollGlow.js';
import MemberCard from './MemberCard.vue';

const { lang, t } = useI18n();
const { members, loading, allSkills, fetchTeam, subscribeTeam } = useTeam();

const gridRef = ref(null);
useScrollGlow(gridRef);

const NEUTRAL_COLORS = [
  '#ffffff',
  '#e4e4e7',
  '#a1a1aa',
  '#71717a',
  '#e4e4e7',
  '#ffffff'
];

const cardLabels = computed(() => ({
  skills: t.value.skillsLabel,
  github: t.value.githubLabel,
  linkedin: t.value.linkedinLabel,
  portfolio: t.value.portfolioLabel,
  email: t.value.emailLabel
}));

onMounted(() => {
  fetchTeam();
  subscribeTeam();
});
</script>

<template>
  <section class="section" id="team" aria-labelledby="team-heading">
    <div class="section-header">
      <span class="section-label" aria-hidden="true">01</span>
      <h2 class="section-title" id="team-heading">{{ t.teamHeading }}</h2>
    </div>

    <!-- Skills Carousel -->
    <div
      v-if="allSkills.length"
      class="skills-carousel"
      id="skills-carousel"
      role="region"
      aria-label="Carrusel de habilidades"
    >
      <div class="skills-carousel-track">
        <div class="skills-carousel-group">
          <span v-for="skill in allSkills" :key="skill" class="skill-carousel-item">
            {{ skill }}
          </span>
        </div>
        <div class="skills-carousel-group" aria-hidden="true">
          <span v-for="skill in allSkills" :key="`dup-${skill}`" class="skill-carousel-item">
            {{ skill }}
          </span>
        </div>
      </div>
    </div>

    <!-- Estado vacío / carga -->
    <p v-if="loading && !members.length" class="team-status">{{ t.teamLoading }}</p>
    <p v-else-if="!loading && !members.length" class="team-status">{{ t.teamEmpty }}</p>

    <!-- Members Grid (useScrollGlow escribe las variables CSS en este contenedor) -->
    <div ref="gridRef" class="members-grid" id="members-grid" role="list" aria-label="Miembros del equipo">
      <MemberCard
        v-for="(m, index) in members"
        :key="m.id"
        :member="m"
        :lang="lang"
        :index="index"
        :accent="NEUTRAL_COLORS[index % NEUTRAL_COLORS.length]"
        :labels="cardLabels"
      />
    </div>
  </section>
</template>

<style scoped>
.team-status {
  font-family: var(--ff-mono);
  font-size: 0.85rem;
  color: var(--text-3);
  text-align: center;
  padding: 2.5rem 1rem;
  border: 1px dashed var(--border);
  border-radius: 12px;
}
</style>
