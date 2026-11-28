<script setup>
import { ref, watch, onMounted } from 'vue';
import { useI18n } from './composables/useI18n.js';
import { useAuth } from './composables/useAuth.js';
import Navbar from './components/Navbar.vue';
import HeroSection from './components/HeroSection.vue';
import TeamSection from './components/TeamSection.vue';
import ProjectsSection from './components/ProjectsSection.vue';
import AuthModal from './components/AuthModal.vue';
import ProfileModal from './components/ProfileModal.vue';
import ApprovalsModal from './components/ApprovalsModal.vue';

const { t } = useI18n();
const { initAuth, authError, isPending, isRejected } = useAuth();

const authModalOpen = ref(false);
const profileModalOpen = ref(false);
const approvalsModalOpen = ref(false);

watch(authError, (err) => {
  if (err) authModalOpen.value = true;
});

watch([isPending, isRejected], ([pending, rejected]) => {
  if (pending || rejected) {
    profileModalOpen.value = false;
    authModalOpen.value = true;
  }
});

onMounted(() => {
  document.title = t.value.docTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', t.value.metaDesc);
  initAuth();
});
</script>

<template>
  <Navbar
    @open-auth="authModalOpen = true"
    @open-profile="profileModalOpen = true"
    @open-approvals="approvalsModalOpen = true"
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
    @close="authModalOpen = false"
  />

  <ProfileModal
    :open="profileModalOpen"
    @close="profileModalOpen = false"
  />

  <ApprovalsModal
    :open="approvalsModalOpen"
    @close="approvalsModalOpen = false"
  />
</template>
