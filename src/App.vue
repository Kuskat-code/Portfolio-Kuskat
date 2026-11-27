<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from './composables/useI18n.js';
import { useAuth } from './composables/useAuth.js';
import Navbar from './components/Navbar.vue';
import HeroSection from './components/HeroSection.vue';
import TeamSection from './components/TeamSection.vue';
import ProjectsSection from './components/ProjectsSection.vue';
import AuthModal from './components/AuthModal.vue';
import ProfileModal from './components/ProfileModal.vue';

const { t } = useI18n();
const { initAuth } = useAuth();

const authModalOpen = ref(false);
const authInitialMode = ref('login');
const profileModalOpen = ref(false);

function openAuth(mode = 'login') {
  authInitialMode.value = mode;
  authModalOpen.value = true;
}

onMounted(() => {
  document.title = t.value.docTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', t.value.metaDesc);
  initAuth();
});
</script>

<template>
  <Navbar
    @open-auth="openAuth"
    @open-profile="profileModalOpen = true"
  />

  <HeroSection />

  <main>
    <TeamSection />
    <ProjectsSection />
  </main>

  <footer>
    <div class="footer-logo">kuskat<span>labs</span></div>
    <p class="footer-tagline">{{ t.footerTagline }}</p>
  </footer>

  <AuthModal
    :open="authModalOpen"
    :initial-mode="authInitialMode"
    @close="authModalOpen = false"
  />

  <ProfileModal
    :open="profileModalOpen"
    @close="profileModalOpen = false"
  />
</template>
