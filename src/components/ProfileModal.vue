<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth, getInitials } from '../composables/useAuth.js';

const props = defineProps({
  open: { type: Boolean, default: false }
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const { user, member, saveProfile } = useAuth();

const saving = ref(false);
const feedback = ref({ message: '', type: 'info' });
const pendingFile = ref(null);
const filePreviewUrl = ref('');

const form = ref({
  name: '',
  role: '',
  bio: '',
  avatar_url: '',
  brand_color: '#ffffff',
  skillsInput: '',
  github: '',
  linkedin: '',
  portafolio: '',
  email: '',
  is_active: true
});

const parsedSkills = computed(() =>
  form.value.skillsInput
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
);

const previewAvatar = computed(() => filePreviewUrl.value || form.value.avatar_url.trim());
const avatarInitials = computed(() =>
  getInitials(form.value.name, user.value ? user.value.email : '')
);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen && user.value) {
      feedback.value = { message: '', type: 'info' };
      pendingFile.value = null;
      filePreviewUrl.value = '';
      populateForm();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }
);

function populateForm() {
  const u = user.value || {};
  const meta = u.user_metadata || {};
  const m = member.value || {};
  const social = m.social_links || {};

  const defaultGithub = meta.user_name ? `https://github.com/${meta.user_name}` : '';

  form.value = {
    name: m.name || meta.full_name || meta.name || meta.user_name || '',
    role: m.role || '',
    bio: m.bio || '',
    avatar_url: m.avatar_url || meta.avatar_url || '',
    brand_color: /^#[0-9A-Fa-f]{6}$/.test(m.brand_color || '') ? m.brand_color : '#ffffff',
    skillsInput: Array.isArray(m.skills) ? m.skills.join(', ') : '',
    github: social.github || defaultGithub,
    linkedin: social.linkedin || '',
    portafolio: social.portafolio || '',
    email: social.email || u.email || '',
    is_active: m.is_active !== false
  };
}

function handleFileChange(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    feedback.value = { message: t.value.fileTooLarge, type: 'error' };
    e.target.value = '';
    return;
  }
  feedback.value = { message: '', type: 'info' };
  pendingFile.value = file;
  filePreviewUrl.value = URL.createObjectURL(file);
}

function handleUrlInput() {
  pendingFile.value = null;
  filePreviewUrl.value = '';
}

function close() {
  emit('close');
}

async function handleSubmit() {
  feedback.value = { message: '', type: 'info' };
  saving.value = true;

  try {
    const color = /^#[0-9A-Fa-f]{6}$/.test(form.value.brand_color.trim())
      ? form.value.brand_color.trim()
      : '#ffffff';

    const saved = await saveProfile(
      {
        name: form.value.name.trim(),
        role: form.value.role.trim(),
        avatar_url: form.value.avatar_url.trim(),
        brand_color: color,
        bio: form.value.bio.trim(),
        skills: parsedSkills.value,
        social_links: {
          github: form.value.github.trim() || null,
          linkedin: form.value.linkedin.trim() || null,
          portafolio: form.value.portafolio.trim() || null,
          email: form.value.email.trim() || null
        },
        is_active: form.value.is_active
      },
      pendingFile.value
    );

    if (saved && saved.avatar_url) {
      form.value.avatar_url = saved.avatar_url;
    }
    pendingFile.value = null;
    filePreviewUrl.value = '';
    feedback.value = { message: t.value.profileSaved, type: 'success' };
  } catch (err) {
    const msg = err.isStorageError
      ? t.value.storageError + err.message
      : err.message === 'NOT_CONFIGURED'
        ? t.value.notConfigured
        : err.message;
    feedback.value = { message: msg, type: 'error' };
  } finally {
    saving.value = false;
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' && props.open) close();
}

onMounted(() => document.addEventListener('keydown', handleKeydown));
onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <div
    v-if="open"
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="profile-modal-title"
    @click.self="close"
  >
    <div class="modal-card modal-card--lg">
      <button type="button" class="modal-close" aria-label="Cerrar ventana" @click="close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>

      <div class="modal-header">
        <span class="modal-eyebrow">team_members // perfil</span>
        <h2 class="modal-title" id="profile-modal-title">{{ t.editProfile }}</h2>
      </div>

      <div
        v-if="feedback.message"
        class="form-feedback"
        :class="`is-${feedback.type}`"
        role="status"
        aria-live="polite"
      >
        {{ feedback.message }}
      </div>

      <form class="modal-form" @submit.prevent="handleSubmit">
        <div class="profile-avatar-row">
          <div class="profile-avatar-preview">
            <img v-if="previewAvatar" :src="previewAvatar" alt="Vista previa del avatar" />
            <span v-else aria-hidden="true">{{ avatarInitials }}</span>
          </div>
          <div class="profile-avatar-controls">
            <label class="btn-secondary btn-file-label" for="profile-avatar-file">
              subir imagen (storage)
            </label>
            <input
              id="profile-avatar-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml,image/avif"
              hidden
              @change="handleFileChange"
            />
            <input
              v-model="form.avatar_url"
              class="form-input"
              type="url"
              placeholder="https://.../avatars/tu-avatar.webp"
              aria-label="URL del avatar"
              @input="handleUrlInput"
            />
            <span class="form-hint">Máx. 5MB · JPG, PNG, WebP, SVG o AVIF</span>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="profile-name">nombre</label>
            <input
              id="profile-name"
              v-model="form.name"
              class="form-input"
              type="text"
              required
              placeholder="Tu nombre"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-role">rol / especialidad</label>
            <input
              id="profile-role"
              v-model="form.role"
              class="form-input"
              type="text"
              placeholder="Ej. Full-Stack Developer"
            />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="profile-bio">biografía</label>
          <textarea
            id="profile-bio"
            v-model="form.bio"
            class="form-input form-textarea"
            rows="3"
            placeholder="Cuéntanos sobre lo que construyes..."
          ></textarea>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="profile-skills">habilidades (separadas por coma)</label>
            <input
              id="profile-skills"
              v-model="form.skillsInput"
              class="form-input"
              type="text"
              placeholder="TypeScript, Vue, Supabase, Docker"
            />
            <div class="skills-preview">
              <span v-for="skill in parsedSkills" :key="skill" class="skill-tag">{{ skill }}</span>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-brand-color-hex">color de marca (hex)</label>
            <div class="color-input-row">
              <input
                v-model="form.brand_color"
                type="color"
                class="color-picker"
                aria-label="Selector de color"
              />
              <input
                id="profile-brand-color-hex"
                v-model="form.brand_color"
                class="form-input"
                type="text"
                maxlength="7"
                pattern="^#[0-9A-Fa-f]{6}$"
                placeholder="#ffffff"
              />
            </div>
          </div>
        </div>

        <div class="form-section-label">enlaces sociales</div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="profile-github">github</label>
            <input
              id="profile-github"
              v-model="form.github"
              class="form-input"
              type="url"
              placeholder="https://github.com/usuario"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-linkedin">linkedin</label>
            <input
              id="profile-linkedin"
              v-model="form.linkedin"
              class="form-input"
              type="url"
              placeholder="https://linkedin.com/in/usuario"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-portfolio">portafolio</label>
            <input
              id="profile-portfolio"
              v-model="form.portafolio"
              class="form-input"
              type="url"
              placeholder="https://tu-portafolio.dev"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="profile-email">correo público</label>
            <input
              id="profile-email"
              v-model="form.email"
              class="form-input"
              type="email"
              placeholder="contacto@dominio.com"
            />
          </div>
        </div>

        <label class="form-checkbox">
          <input v-model="form.is_active" type="checkbox" />
          <span>Perfil visible en el portafolio público (is_active)</span>
        </label>

        <div class="modal-actions">
          <button type="button" class="btn-secondary" @click="close">{{ t.cancel }}</button>
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? t.saving : t.saveChanges }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
