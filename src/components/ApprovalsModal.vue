<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../composables/useI18n.js';
import { useAuth, getInitials } from '../composables/useAuth.js';

const props = defineProps({
  open: { type: Boolean, default: false }
});

const emit = defineEmits(['close']);

const { t } = useI18n();
const { pendingRequests, fetchPendingRequests, reviewMember } = useAuth();

const busyId = ref('');
const errorMsg = ref('');

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      errorMsg.value = '';
      document.body.style.overflow = 'hidden';
      await fetchPendingRequests();
    } else {
      document.body.style.overflow = '';
    }
  }
);

function close() {
  emit('close');
}

async function handleDecision(memberId, decision) {
  errorMsg.value = '';
  busyId.value = memberId;
  try {
    await reviewMember(memberId, decision);
  } catch (err) {
    errorMsg.value = err.message || 'Error';
  } finally {
    busyId.value = '';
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
    aria-labelledby="approvals-modal-title"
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
        <span class="modal-eyebrow">admin // team_members</span>
        <h2 class="modal-title" id="approvals-modal-title">{{ t.approvalsTitle }}</h2>
      </div>

      <div v-if="errorMsg" class="form-feedback is-error" role="status">
        {{ errorMsg }}
      </div>

      <p v-if="!pendingRequests.length" class="auth-desc">{{ t.noPending }}</p>

      <div v-else class="approval-list">
        <div v-for="req in pendingRequests" :key="req.id" class="approval-item">
          <div class="approval-user">
            <div class="approval-avatar">
              <img v-if="req.avatar_url" :src="req.avatar_url" :alt="req.name" />
              <span v-else>{{ getInitials(req.name, req.social_links?.email) }}</span>
            </div>
            <div class="approval-meta">
              <div class="approval-name">{{ req.name }}</div>
              <div class="approval-sub">
                <a
                  v-if="req.social_links?.github"
                  :href="req.social_links.github"
                  target="_blank"
                  rel="noopener"
                >{{ req.social_links.github.replace('https://github.com/', '@') }}</a>
                <span v-if="req.social_links?.email"> · {{ req.social_links.email }}</span>
              </div>
            </div>
          </div>

          <div class="approval-actions">
            <button
              type="button"
              class="btn-secondary"
              :disabled="busyId === req.id"
              @click="handleDecision(req.id, 'rejected')"
            >
              {{ t.rejectBtn }}
            </button>
            <button
              type="button"
              class="btn-primary"
              :disabled="busyId === req.id"
              @click="handleDecision(req.id, 'approved')"
            >
              {{ t.approveBtn }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
