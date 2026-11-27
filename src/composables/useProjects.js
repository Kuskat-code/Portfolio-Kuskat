import { ref } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { PROJECTS as FALLBACK_PROJECTS } from '../data/projects.js';

function normalizeProject(row) {
  const descText = typeof row.description === 'string' && row.description
    ? row.description
    : (row.short_summary || '');

  const techFromJoin = Array.isArray(row.project_technologies)
    ? row.project_technologies
        .map(pt => pt.technologies && pt.technologies.name)
        .filter(Boolean)
    : [];

  const year = row.completed_at
    ? String(row.completed_at).slice(0, 4)
    : row.created_at
      ? String(row.created_at).slice(0, 4)
      : (row.year || '');

  return {
    id: row.id,
    slug: row.slug || '',
    title: row.title || 'Proyecto',
    description: typeof row.description === 'object' && row.description !== null
      ? row.description
      : { es: descText, en: descText },
    tech: Array.isArray(row.tech) ? row.tech : techFromJoin,
    links: row.links || {},
    year,
    is_featured: Boolean(row.is_featured)
  };
}

const projects = ref(FALLBACK_PROJECTS.map(normalizeProject));
const loading = ref(false);
let channel = null;

export function useProjects() {
  async function fetchProjects() {
    if (!supabase || !isSupabaseConfigured) {
      projects.value = FALLBACK_PROJECTS.map(normalizeProject);
      return;
    }

    loading.value = true;
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          id, title, slug, short_summary, description, links, is_featured, completed_at, created_at,
          project_technologies ( technologies ( id, name, category, icon_url ) )
        `)
        .eq('status', 'published')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('No se pudo cargar projects desde Supabase, usando respaldo local:', error.message);
        projects.value = FALLBACK_PROJECTS.map(normalizeProject);
        return;
      }

      if (data && data.length > 0) {
        projects.value = data.map(normalizeProject);
      } else {
        projects.value = FALLBACK_PROJECTS.map(normalizeProject);
      }
    } finally {
      loading.value = false;
    }
  }

  function subscribeProjects() {
    if (!supabase || !isSupabaseConfigured || channel) return;

    channel = supabase
      .channel('projects-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        () => {
          fetchProjects();
        }
      )
      .subscribe();
  }

  return {
    projects,
    loading,
    fetchProjects,
    subscribeProjects
  };
}
