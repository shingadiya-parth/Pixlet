import type { NavigateFunction, NavigateOptions } from 'react-router-dom';

type ViewTransitionDocument = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

/**
 * Shared Element Transition helper using the native View Transitions API
 * with instant fallback when unsupported or under prefers-reduced-motion.
 */
export function navigateWithTransition(
  navigate: NavigateFunction,
  to: string,
  options?: NavigateOptions
) {
  if (typeof document === 'undefined') {
    navigate(to, options);
    return;
  }
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDocument;

  if (!prefersReduced && typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(() => {
      navigate(to, options);
    });
    return;
  }
  navigate(to, options);
}
