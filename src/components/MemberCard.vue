<script setup>
import { computed } from 'vue';
import { getInitials } from '../composables/useAuth.js';

const props = defineProps({
  member: { type: Object, required: true },
  lang: { type: String, default: 'es' },
  index: { type: Number, default: 0 },
  accent: { type: String, default: '#ffffff' },
  labels: {
    type: Object,
    default: () => ({
      skills: 'Skills:',
      github: 'GitHub',
      linkedin: 'LinkedIn',
      portfolio: 'Portfolio',
      email: 'Email'
    })
  }
});

const isImageAvatar = computed(() => {
  const a = props.member.avatar;
  return Boolean(a && (a.startsWith('http') || a.startsWith('/') || a.includes('.')));
});

const avatarInitials = computed(() =>
  getInitials(props.member.name, props.member.contact && props.member.contact.email)
);

const roleText = computed(() => {
  const r = props.member.role;
  if (typeof r === 'string') return r;
  return (r && (r[props.lang] || r.es || r.en)) || '';
});

const bioText = computed(() => {
  const b = props.member.bio;
  if (typeof b === 'string') return b;
  return (b && (b[props.lang] || b.es || b.en)) || '';
});

const validLinkedin = computed(() => {
  const url = props.member.contact && props.member.contact.linkedin;
  return url && url !== 'en proceso' ? url : '';
});

// Desfase por tarjeta para que las luces no estén sincronizadas entre sí.
const cardStyle = computed(() => ({
  '--member-color': props.member.color || props.accent,
  '--card-phase': `${props.index * 75}deg`
}));
</script>

<template>
  <article class="member-card fade-in" :style="cardStyle">
    <div class="member-card__lift">
      <!-- Capa trasera: orbes difusos animados por scroll -->
      <div class="member-card__backlight" aria-hidden="true">
        <div class="orb-arm">
          <span class="orb orb--cobalt"></span>
        </div>
        <span class="orb orb--amber"></span>
      </div>

      <!-- Cristal -->
      <div class="member-card__glass">
        <div class="member-card__inner-glow" aria-hidden="true"></div>

        <div class="member-card__content">
          <div class="card-top">
            <div class="avatar">
              <img v-if="isImageAvatar" :src="member.avatar" :alt="member.name" />
              <template v-else>{{ avatarInitials }}</template>
            </div>
            <div>
              <h3 class="card-name">
                {{ member.name }}
                <span class="cursor-blink" aria-hidden="true"></span>
              </h3>
              <p v-if="roleText" class="card-role">{{ roleText }}</p>
            </div>
          </div>

          <p class="card-bio">{{ bioText }}</p>

          <div class="skills-block">
            <div class="skills-prompt">{{ labels.skills }}</div>
            <div class="skills-list">
              <template v-if="member.skills && member.skills.length">
                <span v-for="skill in member.skills" :key="skill" class="skill-tag">{{ skill }}</span>
              </template>
              <span v-else class="skill-tag">—</span>
            </div>
          </div>

          <div class="contact-row">
            <a
              v-if="member.contact && member.contact.github"
              :href="member.contact.github"
              target="_blank"
              rel="noopener"
              :aria-label="`GitHub ${member.name}`"
              class="contact-link"
            >{{ labels.github }}</a>
            <a
              v-if="validLinkedin"
              :href="validLinkedin"
              target="_blank"
              rel="noopener"
              :aria-label="`LinkedIn ${member.name}`"
              class="contact-link"
            >{{ labels.linkedin }}</a>
            <a
              v-if="member.contact && member.contact.portafolio"
              :href="member.contact.portafolio"
              target="_blank"
              rel="noopener"
              :aria-label="`${labels.portfolio} ${member.name}`"
              class="contact-link"
            >{{ labels.portfolio }}</a>
            <a
              v-if="member.contact && member.contact.email"
              :href="`mailto:${member.contact.email}`"
              :aria-label="`Email ${member.name}`"
              class="contact-link"
            >{{ labels.email }}</a>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
/*
  Variables que inyecta useScrollGlow en el contenedor (heredadas):
  --glow-angle (deg, sin unidad) · --glow-sway (-1..1) · --scroll-progress (0..1)
*/
.member-card {
  --glow-opacity: 0.34;
  --inner-opacity: 0.55;
  --edge-opacity: 0.35;
  --glass-border: rgba(255, 255, 255, 0.08);

  position: relative;
  min-width: 0;
  isolation: isolate; /* contiene los z-index negativos del backlight */
  cursor: default;
}

.member-card:hover {
  --glow-opacity: 0.5;
  --inner-opacity: 1;
  --edge-opacity: 0.85;
  --glass-border: rgba(255, 255, 255, 0.16);
}

.member-card__lift {
  position: relative;
  transition: transform 500ms cubic-bezier(0.16, 1, 0.3, 1);
}

.member-card:hover .member-card__lift {
  transform: translateY(-6px);
}

/* ── BACKLIGHT ── */
.member-card__backlight {
  position: absolute;
  inset: -10%;
  z-index: -1;
  pointer-events: none;
  opacity: var(--glow-opacity);
  transition: opacity 500ms ease;
}

.orb-arm {
  position: absolute;
  inset: 0;
  transform: rotate(calc(var(--glow-angle, 0) * 1deg + var(--card-phase, 0deg)));
  will-change: transform;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  will-change: transform;
}

.orb--cobalt {
  width: 62%;
  height: 78%;
  left: 19%;
  top: -22%;
  background: linear-gradient(135deg, #1d4ed8 0%, #6d28d9 100%);
}

.orb--amber {
  width: 48%;
  height: 52%;
  left: 26%;
  bottom: -14%;
  background: radial-gradient(circle at 50% 50%, #c2410c 0%, #d97706 100%);
  transform: translate3d(calc(var(--glow-sway, 0) * 38%), 0, 0);
}

/* ── GLASS ── */
.member-card__glass {
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  padding: 2.25rem;
  background: rgba(12, 12, 14, 0.85);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
  transition: border-color 500ms ease, box-shadow 500ms ease;
}

.member-card:hover .member-card__glass {
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.5);
}

.member-card__glass::after {
  content: '';
  position: absolute;
  inset: 0;
  padding: 1px;
  border-radius: inherit;
  pointer-events: none;
  background:
    radial-gradient(70% 90% at 50% 120%, rgba(251, 146, 60, 0.85), transparent 70%),
    radial-gradient(55% 70% at 0% 105%, rgba(99, 102, 241, 0.7), transparent 70%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: var(--edge-opacity);
  transition: opacity 500ms ease;
}

.member-card__inner-glow {
  position: absolute;
  inset: 0 -10% 0 -10%;
  pointer-events: none;
  background:
    radial-gradient(90% 55% at 50% 118%, rgba(234, 120, 40, 0.16), transparent 70%),
    radial-gradient(60% 50% at 8% 108%, rgba(79, 70, 229, 0.16), transparent 70%);
  opacity: var(--inner-opacity);
  transform: translate3d(calc(var(--glow-sway, 0) * 4%), 0, 0);
  transition: opacity 500ms ease;
  will-change: transform;
}

.member-card__content {
  position: relative;
  z-index: 1;
}

.member-card:hover .avatar {
  transform: scale(1.05);
}

.member-card:hover .cursor-blink {
  opacity: 1;
}

.member-card:hover .skill-tag {
  color: var(--text);
  border-color: var(--border-h);
  background: rgba(255, 255, 255, 0.07);
}

@media (max-width: 768px) {
  .member-card__glass {
    padding: 1.5rem;
  }

  .orb {
    filter: blur(44px);
  }
}

@media (max-width: 480px) {
  .member-card__glass {
    padding: 1.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .orb-arm,
  .orb--amber,
  .member-card__inner-glow {
    will-change: auto;
  }
}
</style>
