import { onMounted, onBeforeUnmount } from 'vue';

/**
 * Vincula el scroll de la página a variables CSS del contenedor indicado.
 *
 * Variables escritas directamente en `el.style` (sin refs reactivos → cero re-renders de Vue):
 *   --scroll-y         px de scroll suavizados (sin unidad)
 *   --scroll-progress  0..1 del recorrido total de la página
 *   --glow-angle       grados de rotación acumulados (sin unidad)
 *   --glow-sway        -1..1, oscilación senoidal para desplazamientos laterales
 *
 * Rendimiento:
 *  - Listener de scroll pasivo + un único requestAnimationFrame activo a la vez.
 *  - Interpolación (lerp) para un movimiento orgánico; el loop se detiene al estabilizarse.
 *  - IntersectionObserver pausa el loop cuando el contenedor no está en pantalla.
 *  - Respeta `prefers-reduced-motion` (valores estáticos).
 */
export function useScrollGlow(targetRef, options = {}) {
  const {
    smoothing = 0.085,       // 0..1, menor = más suave/lento
    angleSpeed = 0.1,        // grados de rotación por px de scroll
    swayFrequency = 0.0035   // radianes por px de scroll
  } = options;

  let el = null;
  let rafId = 0;
  let current = 0;
  let target = 0;
  let visible = true;
  let maxScroll = 1;
  let intersectionObserver = null;
  let resizeObserver = null;
  let reduceMotion = false;

  function write(y) {
    el.style.setProperty('--scroll-y', y.toFixed(1));
    el.style.setProperty('--scroll-progress', Math.min(1, y / maxScroll).toFixed(4));
    el.style.setProperty('--glow-angle', (y * angleSpeed).toFixed(2));
    el.style.setProperty('--glow-sway', Math.sin(y * swayFrequency).toFixed(3));
  }

  function frame() {
    current += (target - current) * smoothing;
    if (Math.abs(target - current) < 0.05) current = target;

    write(current);

    rafId = current !== target && visible ? requestAnimationFrame(frame) : 0;
  }

  function request() {
    if (!rafId && visible) rafId = requestAnimationFrame(frame);
  }

  function onScroll() {
    target = window.scrollY;
    if (reduceMotion) {
      current = target;
      write(current);
      return;
    }
    request();
  }

  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  onMounted(() => {
    el = targetRef.value;
    if (!el) return;

    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    measure();
    current = target = window.scrollY;
    write(current);

    window.addEventListener('scroll', onScroll, { passive: true });

    resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(document.documentElement);

    intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        target = window.scrollY;
        request();
      }
    }, { rootMargin: '200px 0px' });
    intersectionObserver.observe(el);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll);
    if (rafId) cancelAnimationFrame(rafId);
    if (resizeObserver) resizeObserver.disconnect();
    if (intersectionObserver) intersectionObserver.disconnect();
  });
}
