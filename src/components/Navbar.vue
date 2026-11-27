<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth } from '../composables/useAuth.js';

const emit = defineEmits(['open-auth', 'open-profile']);

const { t } = useI18n();
const { user, displayName, avatarUrl, initials, signOut } = useAuth();

const dropdownOpen = ref(false);
const menuWrapperRef = ref(null);

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleDropdown() {
  dropdownOpen.value = !dropdownOpen.value;
}

function handleEditProfile() {
  dropdownOpen.value = false;
  emit('open-profile');
}

async function handleLogout() {
  dropdownOpen.value = false;
  await signOut();
}

function handleOutsideClick(e) {
  if (menuWrapperRef.value && !menuWrapperRef.value.contains(e.target)) {
    dropdownOpen.value = false;
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' && dropdownOpen.value) {
    dropdownOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleOutsideClick);
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleOutsideClick);
  document.removeEventListener('keydown', handleKeydown);
});
</script>

<template>
  <nav role="navigation" aria-label="Navegación principal">
    <div class="nav-logo" id="nav-logo" style="cursor: pointer" @click="scrollToTop">
      <img src="/img/Kuskat.jpeg" alt="Kuskat Labs" class="nav-logo-img" />
    </div>

    <div class="nav-right">
      <ul class="nav-links">
        <li><a href="#team">{{ t.navTeam }}</a></li>
        <li><a href="#projects">{{ t.navProjects }}</a></li>
        <li>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener"
            :aria-label="t.githubAria"
          >{{ t.navGithub }}</a>
        </li>
      </ul>

      <div class="nav-auth">
        <!-- Botones cuando no hay sesión -->
        <div v-if="!user" class="auth-buttons">
          <button
            type="button"
            class="nav-auth-btn nav-auth-btn--ghost"
            @click="emit('open-auth', 'login')"
          >
            {{ t.loginBtn }}
          </button>
          <button
            type="button"
            class="nav-auth-btn nav-auth-btn--solid"
            @click="emit('open-auth', 'register')"
          >
            {{ t.registerBtn }}
          </button>
        </div>

        <!-- Menú de usuario autenticado -->
        <div v-else ref="menuWrapperRef" class="user-menu-wrapper">
          <button
            type="button"
            class="user-avatar-btn"
            aria-label="Menú de usuario"
            :aria-expanded="String(dropdownOpen)"
            aria-haspopup="true"
            @click.stop="toggleDropdown"
          >
            <img
              v-if="avatarUrl"
              :src="avatarUrl"
              :alt="displayName"
              class="user-avatar-img"
            />
            <span v-else class="user-avatar-fallback" aria-hidden="true">
              {{ initials }}
            </span>
          </button>

          <div
            v-if="dropdownOpen"
            class="user-dropdown"
            role="menu"
          >
            <div class="user-dropdown-header">
              <span class="user-dropdown-name">{{ displayName }}</span>
              <span class="user-dropdown-email">{{ user.email }}</span>
            </div>
            <div class="user-dropdown-divider" role="separator"></div>
            <button
              type="button"
              class="user-dropdown-item"
              role="menuitem"
              @click="handleEditProfile"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
              <span>{{ t.editProfile }}</span>
            </button>
            <button
              type="button"
              class="user-dropdown-item user-dropdown-item--danger"
              role="menuitem"
              @click="handleLogout"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>{{ t.logout }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </nav>
</template>
