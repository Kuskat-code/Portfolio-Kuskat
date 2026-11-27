export const PROJECTS = [
  {
    id: 1,
    title: "Home Lab",
    description: {
      es: "Este proyecto integra una VPN Mesh mediante Tailscale para acceso remoto seguro y tambien utiliza Docker para desplegar servicios, en este caso Open WebUI y Ollama. Esto permite la administración remota por protocolo SSH, la ejecución de modelos de IA locales con una interfaz bonita y amigable además el acceso seguro a recursos de la red doméstica",
      en: "This project integrates a Mesh VPN through Tailscale for secure remote access and also uses Docker to deploy services, in this case Open WebUI and Ollama. This allows remote administration via SSH protocol, the execution of local AI models with a beautiful and friendly interface as well as secure access to home network resources"
    },
    tech: ["Shell", "Debian", "Ollama", "Open WebUI", "Docker"],
    links: {
      github: "https://github.com/Kuskat-code/Home_lab"
    },
    year: "2026"
  }
];
