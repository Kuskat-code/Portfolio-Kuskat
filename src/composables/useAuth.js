import { ref, computed } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { useTeam } from './useTeam.js';

const user = ref(null);
const member = ref(null);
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
    .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('No se pudo cargar team_members:', error.message);
    return null;
  }
  return data;
}

async function ensureMemberProfile(authUser) {
  if (!supabase || !authUser) return null;
  const meta = authUser.user_metadata || {};
  const name =
    meta.full_name ||
    meta.name ||
    meta.user_name ||
    (authUser.email ? authUser.email.split('@')[0] : 'Developer');
  const githubUrl = meta.user_name ? `https://github.com/${meta.user_name}` : null;

  const { data, error } = await supabase
    .from('team_members')
    .upsert(
      {
        auth_user_id: authUser.id,
        name,
        role: 'Developer',
        avatar_url: meta.avatar_url || null,
        social_links: {
          github: githubUrl,
          email: authUser.email || null
        },
        is_active: true
      },
      { onConflict: 'auth_user_id' }
    )
    .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, is_active')
    .single();

  if (error) {
    console.warn('No se pudo inicializar team_members:', error.message);
    return null;
  }
  return data;
}

async function syncSession(session) {
  user.value = session ? session.user : null;
  if (!user.value) {
    member.value = null;
    return;
  }

  let profile = await fetchMemberProfile(user.value);
  if (!profile) {
    profile = await ensureMemberProfile(user.value);
    if (profile) {
      const { fetchTeam } = useTeam();
      await fetchTeam();
    }
  }
  member.value = profile;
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

  async function signIn(email, password) {
    if (!supabase) throw new Error('NOT_CONFIGURED');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await syncSession(data.session);
    return data;
  }

  async function signUp(fullName, email, password) {
    if (!supabase) throw new Error('NOT_CONFIGURED');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });
    if (error) throw error;
    if (data.session) {
      await syncSession(data.session);
    }
    return data;
  }

  async function signInWithGithub() {
    if (!supabase) throw new Error('NOT_CONFIGURED');
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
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
    await syncSession(null);
  }

  async function saveProfile(payload, avatarFile = null) {
    if (!supabase || !user.value) throw new Error('NOT_CONFIGURED');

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
      auth_user_id: user.value.id,
      name: payload.name,
      role: payload.role,
      avatar_url: finalAvatarUrl || null,
      brand_color: payload.brand_color,
      bio: payload.bio,
      skills: payload.skills,
      social_links: payload.social_links,
      is_active: payload.is_active
    };

    let savedMember = null;
    if (member.value && member.value.id) {
      const { data, error } = await supabase
        .from('team_members')
        .update(row)
        .eq('id', member.value.id)
        .select()
        .single();
      if (error) throw error;
      savedMember = data;
    } else {
      const { data, error } = await supabase
        .from('team_members')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      savedMember = data;
    }

    await supabase.auth.updateUser({
      data: {
        full_name: row.name,
        avatar_url: row.avatar_url
      }
    });

    member.value = savedMember;
    const { fetchTeam } = useTeam();
    await fetchTeam();
    return savedMember;
  }

  return {
    user,
    member,
    displayName,
    avatarUrl,
    initials,
    isSupabaseConfigured,
    initAuth,
    signIn,
    signUp,
    signInWithGithub,
    signOut,
    saveProfile
  };
}
