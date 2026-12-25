export const getPrefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
