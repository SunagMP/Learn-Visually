import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A shared animation clock for the lesson stage. Every diagram derives its
 * animation from `t` (seconds of "animation time"), so pause, replay and
 * playback speed work the same way across all visuals.
 */
export interface Clock {
  /** animation time in seconds (already scaled by speed) */
  t: number;
  playing: boolean;
  speed: number;
  restart: () => void;
}

const Ctx = createContext<Clock>({ t: 1e6, playing: false, speed: 1, restart: () => {} });

export const useClock = () => useContext(Ctx);

export function ClockProvider({
  playing,
  speed,
  resetKey,
  onRestart,
  children,
}: {
  playing: boolean;
  speed: number;
  resetKey: string | number;
  onRestart?: () => void;
  children: ReactNode;
}) {
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    tRef.current = 0;
    setT(0);
  }, [resetKey]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // cap the step so returning to a hidden tab doesn't jump far ahead,
      // but stay accurate when the browser throttles frames (2–30 fps)
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      tRef.current += dt * speedRef.current;
      setT(tRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const restart = () => {
    tRef.current = 0;
    setT(0);
    onRestart?.();
  };

  return <Ctx.Provider value={{ t, playing, speed, restart }}>{children}</Ctx.Provider>;
}

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
