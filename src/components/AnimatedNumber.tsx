import { useEffect, useRef, useState } from "react";

export function AnimatedNumber({
  value,
  format,
  duration = 850,
  animateOnMount = true,
}: {
  value: number;
  format: (value: number) => string;
  duration?: number;
  animateOnMount?: boolean;
}) {
  const previousRef = useRef(animateOnMount ? 0 : value);
  const [display, setDisplay] = useState(animateOnMount ? 0 : value);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = previousRef.current;
    const to = value;
    previousRef.current = value;

    if (reducedMotion || from === to) {
      setDisplay(to);
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(from + (to - from) * eased);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(to);
      }
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration]);

  return <>{format(display)}</>;
}
