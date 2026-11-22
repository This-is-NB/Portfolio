import { useEffect, useRef } from "react";
import { createScorpionCursor } from "./ScorpionEngine";
import Styles from "./ScorpionCursor.module.scss";

export default function ScorpionCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMode = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (reducedMotion.matches || !pointerMode.matches) return;
    return createScorpionCursor(canvas);
  }, []);

  return <canvas aria-hidden="true" className={Styles.canvas} ref={canvasRef} />;
}
