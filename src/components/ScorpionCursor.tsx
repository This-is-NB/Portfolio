import { useEffect, useRef, useState } from "react";
import { createScorpionCursor } from "./ScorpionEngine";
import Styles from "./ScorpionCursor.module.scss";

export default function ScorpionCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [portraitVisible, setPortraitVisible] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMode = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (reducedMotion.matches || !pointerMode.matches) return;
    return createScorpionCursor(canvas);
  }, []);

  useEffect(() => {
    const stage = document.querySelector("[data-portrait-card-stage]");
    if (!stage) return;

    const observer = new IntersectionObserver(
      ([entry]) => setPortraitVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <canvas
      aria-hidden="true"
      className={`${Styles.canvas} ${portraitVisible ? Styles.canvasHidden : ""}`}
      ref={canvasRef}
    />
  );
}
