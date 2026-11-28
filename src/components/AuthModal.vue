<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth } from '../composables/useAuth.js';

const props = defineProps({
  open: { type: Boolean, default: false }
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const {
  user,
  isPending,
  isRejected,
  authError,
  verifying,
  clearAuthError,
  signInWithGithub,
  signOut
} = useAuth();

const loading = ref(false);
const localError = ref('');

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      localError.value = '';
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }
);

function close() {
  clearAuthError();
  localError.value = '';
  emit('close');
}

async function handleGithubAuth() {
  localError.value = '';
  clearAuthError();
  loading.value = true;
  try {
    await signInWithGithub();
  } catch (err) {
    localError.value = err.message === 'NOT_CONFIGURED' ? t.value.notConfigured : err.message;
    loading.value = false;
  }
}

async function handleLogout() {
  await signOut();
  close();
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
    aria-labelledby="auth-modal-title"
    @click.self="close"
  >
    <div class="modal-card modal-card--sm">
      <button type="button" class="modal-close" aria-label="Cerrar ventana" @click="close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>

      <div class="modal-header">
        <span class="modal-eyebrow">kuskat labs // github org auth</span>
        <h2 class="modal-title" id="auth-modal-title">{{ t.authTitle }}</h2>
      </div>

      <div
        v-if="localError || authError"
        class="form-feedback is-error"
        role="status"
        aria-live="polite"
      >
        {{ localError || authError }}
      </div>

      <!-- Estado de solicitud pendiente o rechazada para usuario ya autenticado -->
      <div v-if="user && (isPending || isRejected)" class="status-panel">
        <span
          class="status-badge"
          :class="isRejected ? 'status-badge--danger' : 'status-badge--pending'"
        >
          {{ isRejected ? t.rejectedBadge : t.pendingBadge }}
        </span>
        <p class="auth-desc">
          {{ isRejected ? t.rejectedDesc : t.pendingDesc }}
        </p>
        <button type="button" class="btn-secondary status-logout-btn" @click="handleLogout">
          {{ t.logout }}
        </button>
      </div>

      <!-- Acceso único con GitHub -->
      <div v-else class="github-auth-panel">
        <p class="auth-desc">{{ t.authDesc }}</p>

        <button
          type="button"
          class="btn-oauth"
          :disabled="loading || verifying"
          @click="handleGithubAuth"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
          </svg>
          <span>{{ loading || verifying ? t.loading : t.continueWithGithub }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
