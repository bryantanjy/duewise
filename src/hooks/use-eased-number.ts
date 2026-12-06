import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export function useEasedNumber(target: number) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    if (reducedMotion) {
      current.current = target;
      const frame = requestAnimationFrame(() => setVisible(target));
      return () => cancelAnimationFrame(frame);
    }
    if (current.current === target) return;
    const from = current.current;
    let startedAt: number | undefined;
    let frame: number;
    function step(now: number) {
      startedAt ??= now;
      const progress = Math.min(1, (now - startedAt) / 360);
      const eased = 1 - (1 - progress) ** 3;
      current.current = Math.round(from + (target - from) * eased);
      setVisible(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reducedMotion]);

  return reducedMotion ? target : visible;
}
