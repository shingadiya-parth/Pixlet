import { useCallback, useRef, useState } from 'react';

interface MagneticState {
  btnX: number;
  btnY: number;
  labelX: number;
  labelY: number;
  active: boolean;
}

/**
 * Magnetic Button hook: gently pulls the button toward the pointer on fine-pointer
 * desktop devices while shifting the inner label slightly further for tactile depth.
 */
export function useMagnetic(strength = 4.5, labelMultiplier = 1.65) {
  const [state, setState] = useState<MagneticState>({
    btnX: 0,
    btnY: 0,
    labelX: 0,
    labelY: 0,
    active: false,
  });
  const canHoverRef = useRef<boolean | null>(null);

  const isEnabled = () => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (canHoverRef.current === null) {
      canHoverRef.current = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    }
    return canHoverRef.current;
  };

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!isEnabled()) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const bx = Math.max(-strength, Math.min(strength, relX * strength));
      const by = Math.max(-strength, Math.min(strength, relY * strength));
      setState({
        btnX: bx,
        btnY: by,
        labelX: bx * (labelMultiplier - 1),
        labelY: by * (labelMultiplier - 1),
        active: true,
      });
    },
    [labelMultiplier, strength]
  );

  const onPointerLeave = useCallback(() => {
    setState({ btnX: 0, btnY: 0, labelX: 0, labelY: 0, active: false });
  }, []);

  const buttonStyle = {
    transform: `translate3d(${state.btnX.toFixed(2)}px, ${state.btnY.toFixed(2)}px, 0)`,
    transition: state.active
      ? 'transform 90ms ease-out'
      : 'transform 360ms cubic-bezier(0.22, 1.3, 0.36, 1)',
  };

  const labelStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    transform: `translate3d(${state.labelX.toFixed(2)}px, ${state.labelY.toFixed(2)}px, 0)`,
    transition: state.active
      ? 'transform 90ms ease-out'
      : 'transform 360ms cubic-bezier(0.22, 1.3, 0.36, 1)',
  };

  return { onPointerMove, onPointerLeave, buttonStyle, labelStyle };
}
