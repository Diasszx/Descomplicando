import confetti from 'canvas-confetti';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Dispara confete leve e celebrativo ao concluir sessão, subir de nível ou bater meta.
 * Respeita automaticamente `prefers-reduced-motion` e degrada silenciosamente em ambientes sem canvas (ex.: testes).
 */
export function triggerCelebrationConfetti(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return;
  }

  try {
    const common = {
      particleCount: 40,
      spread: 62,
      startVelocity: 36,
      scalar: 0.9,
      ticks: 160,
      disableForReducedMotion: true,
      zIndex: 60,
    };

    void confetti({
      ...common,
      angle: 60,
      origin: { x: 0.12, y: 0.68 },
    });

    window.setTimeout(() => {
      void confetti({
        ...common,
        angle: 120,
        origin: { x: 0.88, y: 0.68 },
      });
    }, 180);
  } catch {
    // Ambientes headless/jsdom sem suporte completo a Canvas 2D ignoram silenciosamente
  }
}
