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
    loginBtn: 'login',
    registerBtn: 'registro',
    editProfile: 'Editar perfil',
    logout: 'Cerrar sesión',
    authTitle: 'acceso al colectivo',
    tabLogin: 'iniciar sesión',
    tabRegister: 'registrarse',
    loginSubmit: 'iniciar sesión',
    registerSubmit: 'crear cuenta',
    continueWithGithub: 'continuar con github',
    orDivider: 'o',
    loading: 'procesando...',
    saving: 'guardando...',
    saveChanges: 'guardar cambios',
    cancel: 'cancelar',
    notConfigured:
      'Supabase aún no está configurado. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env y reinicia el servidor.',
    passwordMismatch: 'Las contraseñas no coinciden.',
    loginSuccess: 'Sesión iniciada correctamente.',
    registerSuccess:
      'Cuenta creada. Revisa tu correo para confirmar tu cuenta si es necesario.',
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
    loginBtn: 'login',
    registerBtn: 'sign up',
    editProfile: 'Edit profile',
    logout: 'Sign out',
    authTitle: 'collective access',
    tabLogin: 'sign in',
    tabRegister: 'sign up',
    loginSubmit: 'sign in',
    registerSubmit: 'create account',
    continueWithGithub: 'continue with github',
    orDivider: 'or',
    loading: 'processing...',
    saving: 'saving...',
    saveChanges: 'save changes',
    cancel: 'cancel',
    notConfigured:
      'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file and restart the dev server.',
    passwordMismatch: 'Passwords do not match.',
    loginSuccess: 'Signed in successfully.',
    registerSuccess:
      'Account created. Check your email to confirm your account if required.',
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
