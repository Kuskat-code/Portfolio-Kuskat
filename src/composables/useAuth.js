import { ref, computed } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { useTeam } from './useTeam.js';

const MEMBER_FIELDS =
  'id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active, approval_status, is_admin, org_verified, created_at';

const user = ref(null);
const member = ref(null);
const authError = ref('');
const verifying = ref(false);
const pendingRequests = ref([]);
let initialized = false;

export function getInitials(name, email) {
  const source = (name || email || 'KL').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

async function fetchMemberProfile(authUser) {
  if (!supabase || !authUser) return null;

  const { data, error } = await supabase
    .from('team_members')
    .select(MEMBER_FIELDS)
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('No se pudo cargar team_members:', error.message);
    return null;
  }
  return data;
}

async function verifyOrgOnServer(session) {
  const resp = await fetch('/api/verify-org', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`
    },
    body: JSON.stringify({
      provider_token: session.provider_token || ''
    })
  });

  let payload = {};
  try {
    payload = await resp.json();
  } catch {
    payload = {};
  }

  if (!resp.ok) {
    const err = new Error(payload.error || 'No se pudo verificar la organización de GitHub.');
    err.status = resp.status;
    err.code = payload.code || '';
    throw err;
  }

  return payload.member || null;
}

async function fetchPendingRequests() {
  if (!supabase || !member.value?.is_admin) {
    pendingRequests.value = [];
    return [];
  }

  const { data, error } = await supabase
    .from('team_members')
    .select(MEMBER_FIELDS)
    .eq('approval_status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    console.warn('No se pudieron cargar solicitudes pendientes:', error.message);
    return [];
  }

  pendingRequests.value = data || [];
  return pendingRequests.value;
}

async function syncSession(session) {
  user.value = session ? session.user : null;
  if (!user.value) {
    member.value = null;
    pendingRequests.value = [];
    return;
  }

  let profile = await fetchMemberProfile(user.value);

  if (!profile || !profile.org_verified) {
    verifying.value = true;
    try {
      profile = await verifyOrgOnServer(session);
      authError.value = '';
    } catch (err) {
      // En desarrollo local sin vercel dev (/api/verify-org 404) no cerramos sesión si el endpoint no existe
      if (err.status === 404) {
        console.warn('Endpoint /api/verify-org no disponible en este servidor.');
      } else {
        authError.value = err.message;
        await supabase.auth.signOut();
        user.value = null;
        member.value = null;
        pendingRequests.value = [];
        return;
      }
    } finally {
      verifying.value = false;
    }
  }

  member.value = profile;

  if (profile?.is_admin && profile?.approval_status === 'approved') {
    await fetchPendingRequests();
  }
}

export function useAuth() {
  const displayName = computed(() => {
    if (!user.value) return '';
    const meta = user.value.user_metadata || {};
    return (
      (member.value && member.value.name) ||
      meta.full_name ||
      meta.name ||
      meta.user_name ||
      (user.value.email ? user.value.email.split('@')[0] : 'Usuario')
    );
  });

  const avatarUrl = computed(() => {
    if (!user.value) return '';
    return (
      (member.value && member.value.avatar_url) ||
      (user.value.user_metadata && user.value.user_metadata.avatar_url) ||
      ''
    );
  });

  const initials = computed(() =>
    getInitials(displayName.value, user.value ? user.value.email : '')
  );

  const approvalStatus = computed(() => member.value?.approval_status || 'pending');
  const isApproved = computed(() => approvalStatus.value === 'approved');
  const isPending = computed(() => Boolean(user.value) && approvalStatus.value === 'pending');
  const isRejected = computed(() => Boolean(user.value) && approvalStatus.value === 'rejected');
  const isAdmin = computed(() => Boolean(member.value?.is_admin) && isApproved.value);

  function clearAuthError() {
    authError.value = '';
  }

  function initAuth() {
    if (initialized || !supabase) return;
    initialized = true;

    supabase.auth.getSession().then(({ data }) => {
      syncSession(data.session);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session);
    });
  }

  async function signInWithGithub() {
    if (!supabase) throw new Error('NOT_CONFIGURED');
    authError.value = '';
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        scopes: 'read:org',
        redirectTo: window.location.origin
      }
    });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    user.value = null;
    member.value = null;
    pendingRequests.value = [];
  }

  async function saveProfile(payload, avatarFile = null) {
    if (!supabase || !user.value) throw new Error('NOT_CONFIGURED');
    if (!isApproved.value) {
      throw new Error('Tu cuenta aún está pendiente de aprobación.');
    }

    let finalAvatarUrl = payload.avatar_url || '';

    if (avatarFile) {
      const ext = (avatarFile.name.split('.').pop() || 'webp').toLowerCase();
      const filePath = `avatars/${user.value.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('portfolio-assets')
        .upload(filePath, avatarFile, { upsert: true });

      if (uploadError) {
        const err = new Error(uploadError.message);
        err.isStorageError = true;
        throw err;
      }

      const { data: publicData } = supabase.storage
        .from('portfolio-assets')
        .getPublicUrl(filePath);
      finalAvatarUrl = publicData.publicUrl;
    }

    const row = {
      name: payload.name,
      role: payload.role,
      avatar_url: finalAvatarUrl || null,
      brand_color: payload.brand_color,
      bio: payload.bio,
      skills: payload.skills,
      social_links: payload.social_links,
      is_active: payload.is_active
    };

    const { data, error } = await supabase
      .from('team_members')
      .update(row)
      .eq('id', member.value.id)
      .select(MEMBER_FIELDS)
      .single();

    if (error) throw error;

    await supabase.auth.updateUser({
      data: {
        full_name: row.name,
        avatar_url: row.avatar_url
      }
    });

    member.value = data;
    const { fetchTeam } = useTeam();
    await fetchTeam();
    return data;
  }

  async function reviewMember(memberId, decision) {
    if (!supabase || !isAdmin.value) throw new Error('Unauthorized');

    const updates =
      decision === 'approved'
        ? { approval_status: 'approved', is_active: true }
        : { approval_status: 'rejected', is_active: false };

    const { error } = await supabase
      .from('team_members')
      .update(updates)
      .eq('id', memberId);

    if (error) throw error;

    await fetchPendingRequests();
    const { fetchTeam } = useTeam();
    await fetchTeam();
  }

  return {
    user,
    member,
    displayName,
    avatarUrl,
    initials,
    approvalStatus,
    isApproved,
    isPending,
    isRejected,
    isAdmin,
    authError,
    verifying,
    pendingRequests,
    isSupabaseConfigured,
    clearAuthError,
    initAuth,
    signInWithGithub,
    signOut,
    saveProfile,
    fetchPendingRequests,
    reviewMember
  };
}
