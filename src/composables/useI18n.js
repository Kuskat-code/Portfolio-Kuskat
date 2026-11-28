import { computed } from 'vue';

const TRANSLATIONS = {
  es: {
    docTitle: 'Kuskat Labs',
    metaDesc: 'Equipo de desarrollo. Habilidades reales, código en producción, gente que entrega.',
    navTeam: 'equipo',
    navProjects: 'proyectos',
    navGithub: 'github',
    githubAria: 'Organización de GitHub de Kuskat Labs',
    heroEyebrow: 'Colectivo de ingeniería',
    heroTitleText: 'construimos',
    heroSubtitle:
      'Un colectivo de desarrolladores que construye software con intención. Sin humo, sin palabras de moda — solo código limpio que escala.',
    statMembers: 'miembros',
    statSkills: 'habilidades',
    statProjects: 'proyectos',
    scrollText: 'desplazar',
    teamHeading: 'el equipo',
    projectsHeading: 'proyectos destacados',
    skillsLabel: 'Habilidades:',
    codeLink: 'Código',
    demoLink: 'Demo',
    footerTagline: 'construido con intención & cafeína',
    githubLabel: 'GitHub',
    linkedinLabel: 'LinkedIn',
    portfolioLabel: 'Portafolio',
    emailLabel: 'Correo',
    teamLoading: 'cargando miembros...',
    teamEmpty: 'Aún no hay miembros registrados en Supabase.',
    loginBtn: 'acceso',
    editProfile: 'Editar perfil',
    approvalsMenu: 'Solicitudes',
    approvalStatusMenu: 'Estado de solicitud',
    logout: 'Cerrar sesión',
    authTitle: 'acceso al colectivo',
    authDesc:
      'Exclusivo para miembros de la organización en GitHub. Los ingresos nuevos quedan pendientes de aprobación del equipo.',
    continueWithGithub: 'continuar con github',
    pendingBadge: 'pendiente de aprobación',
    pendingDesc:
      'Tu pertenencia a la organización en GitHub fue verificada. Un administrador del equipo debe aprobar tu perfil antes de aparecer en el portafolio.',
    rejectedBadge: 'solicitud rechazada',
    rejectedDesc:
      'Tu solicitud de acceso al equipo fue rechazada por un administrador.',
    approvalsTitle: 'solicitudes del equipo',
    approveBtn: 'aprobar',
    rejectBtn: 'rechazar',
    noPending: 'No hay solicitudes pendientes en este momento.',
    loading: 'procesando...',
    saving: 'guardando...',
    saveChanges: 'guardar cambios',
    cancel: 'cancelar',
    notConfigured:
      'Supabase aún no está configurado. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env y reinicia el servidor.',
    profileSaved: 'Perfil actualizado correctamente.',
    fileTooLarge: 'La imagen supera el límite de 5MB.',
    storageError: 'Error al subir el avatar a Storage: '
  },
  en: {
    docTitle: 'Kuskat Labs',
    metaDesc: 'Development team. Real skills, code in production, people who deliver.',
    navTeam: 'team',
    navProjects: 'projects',
    navGithub: 'github',
    githubAria: 'Kuskat Labs GitHub Organization',
    heroEyebrow: 'Engineering collective',
    heroTitleText: 'we build',
    heroSubtitle:
      'An engineering collective building software with intention. No fluff, no buzzwords — just clean code that scales.',
    statMembers: 'members',
    statSkills: 'skills',
    statProjects: 'projects',
    scrollText: 'scroll',
    teamHeading: 'the team',
    projectsHeading: 'featured projects',
    skillsLabel: 'Skills:',
    codeLink: 'Code',
    demoLink: 'Demo',
    footerTagline: 'built with intention & caffeine',
    githubLabel: 'GitHub',
    linkedinLabel: 'LinkedIn',
    portfolioLabel: 'Portfolio',
    emailLabel: 'Email',
    teamLoading: 'loading members...',
    teamEmpty: 'No registered members in Supabase yet.',
    loginBtn: 'sign in',
    editProfile: 'Edit profile',
    approvalsMenu: 'Join requests',
    approvalStatusMenu: 'Request status',
    logout: 'Sign out',
    authTitle: 'collective access',
    authDesc:
      'Restricted to members of the GitHub organization. New logins require team admin approval before joining the public roster.',
    continueWithGithub: 'continue with github',
    pendingBadge: 'pending approval',
    pendingDesc:
      'Your GitHub organization membership is verified. A team admin must approve your profile before it appears on the portfolio.',
    rejectedBadge: 'request rejected',
    rejectedDesc:
      'Your request to join the team was rejected by an administrator.',
    approvalsTitle: 'team join requests',
    approveBtn: 'approve',
    rejectBtn: 'reject',
    noPending: 'No pending join requests right now.',
    loading: 'processing...',
    saving: 'saving...',
    saveChanges: 'save changes',
    cancel: 'cancel',
    notConfigured:
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file and restart the dev server.',
    profileSaved: 'Profile updated successfully.',
    fileTooLarge: 'Image exceeds the 5MB limit.',
    storageError: 'Error uploading avatar to Storage: '
  }
};

const browserLang =
  typeof navigator !== 'undefined' ? navigator.language || navigator.userLanguage || 'es' : 'es';
const lang = browserLang.toLowerCase().startsWith('en') ? 'en' : 'es';

export function useI18n() {
  const t = computed(() => TRANSLATIONS[lang]);
  return { lang, t };
}
