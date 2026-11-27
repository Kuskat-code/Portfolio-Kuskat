<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth } from '../composables/useAuth.js';

const props = defineProps({
  open: { type: Boolean, default: false },
  initialMode: { type: String, default: 'login' }
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const { signIn, signUp, signInWithGithub } = useAuth();

const mode = ref('login');
const loading = ref(false);
const feedback = ref({ message: '', type: 'info' });

const loginEmail = ref('');
const loginPassword = ref('');

const registerName = ref('');
const registerEmail = ref('');
const registerPassword = ref('');
const registerConfirm = ref('');

watch(
  () => [props.open, props.initialMode],
  ([isOpen, nextMode]) => {
    if (isOpen) {
      mode.value = nextMode || 'login';
      feedback.value = { message: '', type: 'info' };
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }
);

function switchTab(nextMode) {
  mode.value = nextMode;
  feedback.value = { message: '', type: 'info' };
}

function close() {
  emit('close');
}

async function handleLogin() {
  feedback.value = { message: '', type: 'info' };
  loading.value = true;
  try {
    await signIn(loginEmail.value.trim(), loginPassword.value);
    feedback.value = { message: t.value.loginSuccess, type: 'success' };
    setTimeout(close, 400);
  } catch (err) {
    const msg = err.message === 'NOT_CONFIGURED' ? t.value.notConfigured : err.message;
    feedback.value = { message: msg, type: 'error' };
  } finally {
    loading.value = false;
  }
}

async function handleRegister() {
  feedback.value = { message: '', type: 'info' };
  if (registerPassword.value !== registerConfirm.value) {
    feedback.value = { message: t.value.passwordMismatch, type: 'error' };
    return;
  }

  loading.value = true;
  try {
    const data = await signUp(
      registerName.value.trim(),
      registerEmail.value.trim(),
      registerPassword.value
    );
    feedback.value = { message: t.value.registerSuccess, type: 'success' };
    if (data.session) {
      setTimeout(close, 400);
    }
  } catch (err) {
    const msg = err.message === 'NOT_CONFIGURED' ? t.value.notConfigured : err.message;
    feedback.value = { message: msg, type: 'error' };
  } finally {
    loading.value = false;
  }
}

async function handleGithubAuth() {
  feedback.value = { message: '', type: 'info' };
  loading.value = true;
  try {
    await signInWithGithub();
  } catch (err) {
    const msg = err.message === 'NOT_CONFIGURED' ? t.value.notConfigured : err.message;
    feedback.value = { message: msg, type: 'error' };
    loading.value = false;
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
        <span class="modal-eyebrow">kuskat labs // auth</span>
        <h2 class="modal-title" id="auth-modal-title">{{ t.authTitle }}</h2>
      </div>

      <div class="auth-tabs" role="tablist" aria-label="Modo de autenticación">
        <button
          type="button"
          class="auth-tab"
          :class="{ 'is-active': mode === 'login' }"
          role="tab"
          :aria-selected="String(mode === 'login')"
          @click="switchTab('login')"
        >
          {{ t.tabLogin }}
        </button>
        <button
          type="button"
          class="auth-tab"
          :class="{ 'is-active': mode === 'register' }"
          role="tab"
          :aria-selected="String(mode === 'register')"
          @click="switchTab('register')"
        >
          {{ t.tabRegister }}
        </button>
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

      <button
        type="button"
        class="btn-oauth"
        :disabled="loading"
        @click="handleGithubAuth"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
        </svg>
        <span>{{ t.continueWithGithub }}</span>
      </button>

      <div class="auth-divider" aria-hidden="true">
        <span>{{ t.orDivider }}</span>
      </div>

      <!-- Login Form -->
      <form v-if="mode === 'login'" class="modal-form" @submit.prevent="handleLogin">
        <div class="form-group">
          <label class="form-label" for="login-email">correo electrónico</label>
          <input
            id="login-email"
            v-model="loginEmail"
            class="form-input"
            type="email"
            autocomplete="email"
            placeholder="dev@kuskatlabs.com"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label" for="login-password">contraseña</label>
          <input
            id="login-password"
            v-model="loginPassword"
            class="form-input"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            minlength="6"
          />
        </div>
        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? t.loading : t.loginSubmit }}
        </button>
      </form>

      <!-- Register Form -->
      <form v-else class="modal-form" @submit.prevent="handleRegister">
        <div class="form-group">
          <label class="form-label" for="register-name">nombre completo</label>
          <input
            id="register-name"
            v-model="registerName"
            class="form-input"
            type="text"
            autocomplete="name"
            placeholder="Tu nombre"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label" for="register-email">correo electrónico</label>
          <input
            id="register-email"
            v-model="registerEmail"
            class="form-input"
            type="email"
            autocomplete="email"
            placeholder="dev@kuskatlabs.com"
            required
          />
        </div>
        <div class="form-group">
          <label class="form-label" for="register-password">contraseña</label>
          <input
            id="register-password"
            v-model="registerPassword"
            class="form-input"
            type="password"
            autocomplete="new-password"
            placeholder="mínimo 6 caracteres"
            required
            minlength="6"
          />
        </div>
        <div class="form-group">
          <label class="form-label" for="register-confirm">confirmar contraseña</label>
          <input
            id="register-confirm"
            v-model="registerConfirm"
            class="form-input"
            type="password"
            autocomplete="new-password"
            placeholder="repite tu contraseña"
            required
            minlength="6"
          />
        </div>
        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? t.loading : t.registerSubmit }}
        </button>
      </form>
    </div>
  </div>
</template>
