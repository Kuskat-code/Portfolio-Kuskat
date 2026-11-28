import { ref, computed } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

function normalizeMember(row) {
  const roleText = typeof row.role === 'string' ? row.role : '';
  const bioText = typeof row.bio === 'string' ? row.bio : '';

  return {
    id: row.id,
    auth_user_id: row.auth_user_id || null,
    name: row.name || 'Developer',
    role: typeof row.role === 'object' && row.role !== null
      ? row.role
      : { es: roleText, en: roleText },
    avatar: row.avatar_url || row.avatar || '',
    color: row.brand_color || row.color || '#ffffff',
    bio: typeof row.bio === 'object' && row.bio !== null
      ? row.bio
      : { es: bioText, en: bioText },
    skills: Array.isArray(row.skills) ? row.skills.filter(Boolean) : [],
    contact: row.social_links || row.contact || {}
  };
}

const members = ref([]);
const loading = ref(false);
const usingFallback = ref(!isSupabaseConfigured);
let channel = null;

export function useTeam() {
  async function fetchTeam() {
    if (!supabase || !isSupabaseConfigured) {
      members.value = [];
      usingFallback.value = true;
      return;
    }

    loading.value = true;
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('id, auth_user_id, name, role, avatar_url, brand_color, bio, skills, social_links, display_order, is_active, approval_status, created_at')
        .eq('is_active', true)
        .eq('approval_status', 'approved')
        .order('display_order', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('No se pudo cargar team_members desde Supabase:', error.message);
        members.value = [];
        usingFallback.value = true;
        return;
      }

      members.value = (data || []).map(normalizeMember);
      usingFallback.value = false;
    } finally {
      loading.value = false;
    }
  }

  function subscribeTeam() {
    if (!supabase || !isSupabaseConfigured || channel) return;

    channel = supabase
      .channel('team-members-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_members' },
        () => {
          fetchTeam();
        }
      )
      .subscribe();
  }

  const allSkills = computed(() => {
    const skillSet = new Set();
    members.value.forEach(m => {
      m.skills.forEach(s => {
        if (s && s.trim()) skillSet.add(s.trim());
      });
    });
    return Array.from(skillSet).sort((a, b) => a.localeCompare(b));
  });

  return {
    members,
    loading,
    usingFallback,
    allSkills,
    fetchTeam,
    subscribeTeam
  };
}
