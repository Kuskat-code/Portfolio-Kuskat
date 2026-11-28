<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth } from '../composables/useAuth.js';

const emit = defineEmits(['open-auth', 'open-profile', 'open-approvals']);

const { t } = useI18n();
const {
  user,
  displayName,
  avatarUrl,
  initials,
  isApproved,
  isAdmin,
  pendingRequests,
  signOut
} = useAuth();

const dropdownOpen = ref(false);
const mobileNavOpen = ref(false);
const menuWrapperRef = ref(null);
const navRef = ref(null);

function scrollToTop() {
  mobileNavOpen.value = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleDropdown() {
  mobileNavOpen.value = false;
  dropdownOpen.value = !dropdownOpen.value;
}

function toggleMobileNav() {
  dropdownOpen.value = false;
  mobileNavOpen.value = !mobileNavOpen.value;
}

function closeMobileNav() {
  mobileNavOpen.value = false;
}

function handleOpenAuth() {
  mobileNavOpen.value = false;
  emit('open-auth');
}

function handleEditProfile() {
  dropdownOpen.value = false;
  emit('open-profile');
}

function handleOpenApprovals() {
  dropdownOpen.value = false;
  emit('open-approvals');
}

async function handleLogout() {
  dropdownOpen.value = false;
  await signOut();
}

function handleOutsideClick(e) {
  if (menuWrapperRef.value && !menuWrapperRef.value.contains(e.target)) {
    dropdownOpen.value = false;
  }
  if (navRef.value && !navRef.value.contains(e.target)) {
    mobileNavOpen.value = false;
  }
}

function handleKeydown(e) {
  if (e.key !== 'Escape') return;
  if (dropdownOpen.value) dropdownOpen.value = false;
  if (mobileNavOpen.value) mobileNavOpen.value = false;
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
  <nav ref="navRef" role="navigation" aria-label="Navegación principal">
    <div class="nav-logo" id="nav-logo" style="cursor: pointer" @click="scrollToTop">
      <img src="/img/Kuskat.jpeg" alt="Kuskat Labs" class="nav-logo-img" />
    </div>

    <div class="nav-right">
      <ul
        id="primary-nav-links"
        class="nav-links"
        :class="{ 'is-open': mobileNavOpen }"
      >
        <li><a href="#team" @click="closeMobileNav">{{ t.navTeam }}</a></li>
        <li><a href="#projects" @click="closeMobileNav">{{ t.navProjects }}</a></li>
        <li>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener"
            :aria-label="t.githubAria"
            @click="closeMobileNav"
          >{{ t.navGithub }}</a>
        </li>
      </ul>

      <div class="nav-auth">
        <!-- Botón único de acceso con GitHub cuando no hay sesión -->
        <div v-if="!user" class="auth-buttons">
          <button
            type="button"
            class="nav-auth-btn nav-auth-btn--solid nav-auth-btn--github"
            @click="handleOpenAuth"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>{{ t.loginBtn }}</span>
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
              v-if="isApproved"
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
              v-else
              type="button"
              class="user-dropdown-item"
              role="menuitem"
              @click="dropdownOpen = false; emit('open-auth')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>{{ t.approvalStatusMenu }}</span>
            </button>

            <button
              v-if="isAdmin"
              type="button"
              class="user-dropdown-item"
              role="menuitem"
              @click="handleOpenApprovals"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="8.5" cy="7" r="4"></circle>
                <polyline points="17 11 19 13 23 9"></polyline>
              </svg>
              <span>{{ t.approvalsMenu }}</span>
              <span v-if="pendingRequests.length" class="nav-badge">{{ pendingRequests.length }}</span>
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

      <!-- Botón hamburguesa solo en pantallas pequeñas -->
      <button
        type="button"
        class="nav-menu-toggle"
        aria-label="Abrir menú de navegación"
        aria-controls="primary-nav-links"
        :aria-expanded="String(mobileNavOpen)"
        @click.stop="toggleMobileNav"
      >
        <svg v-if="!mobileNavOpen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
          <line x1="4" y1="7" x2="20" y2="7"></line>
          <line x1="4" y1="12" x2="20" y2="12"></line>
          <line x1="4" y1="17" x2="20" y2="17"></line>
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  </nav>
</template>
