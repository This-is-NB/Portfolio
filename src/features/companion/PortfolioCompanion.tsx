import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Shimeji, clamp, floor, rightEdge, frames, sprite, tickMs } from "./shimeji";
import Styles from "./PortfolioCompanion.module.scss";

type Grab = {
  id: number;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  sampleX: number;
  sampleY: number;
  sampleTime: number;
  moved: boolean;
};

export default function PortfolioCompanion({ onClose }: { onClose: () => void }) {
  const actor = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const body = useRef(new Shimeji());
  const grab = useRef<Grab | null>(null);
  const image = useRef<HTMLImageElement>(null);

  function placeActor() {
    const {x,y,direction,frame} = body.current;
    if (actor.current) actor.current.style.transform = `translate3d(${x}px,${y}px,0)`;
    if (image.current) {
      if (image.current.getAttribute("src") !== sprite(frame)) image.current.src = sprite(frame);
      image.current.style.transform = `scaleX(${-direction})`;
    }
  }

  function recall(still: boolean) {
    grab.current = null;
    body.current.recall(still);
    placeActor();
  }

  useEffect(() => {
    for (const frame of frames) new Image().src = sprite(frame);
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    function reset() {
      setReduceMotion(preference.matches);
      recall(preference.matches);
    }
    reset();
    preference.addEventListener("change", reset);
    window.addEventListener("resize", reset);
    return () => {
      preference.removeEventListener("change", reset);
      window.removeEventListener("resize", reset);
    };
  }, []);

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = window.setInterval(() => {
      if (grab.current || document.hidden) return;
      body.current.step();
      placeActor();
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion]);

  function pickUp(event: PointerEvent<HTMLButtonElement>) {
    if (paused || reduceMotion || event.button !== 0 || grab.current) return;
    const { x, y } = body.current;
    grab.current = {
      id: event.pointerId, offsetX: event.clientX - x, offsetY: event.clientY - y,
      startX: event.clientX, startY: event.clientY,
      sampleX: event.clientX, sampleY: event.clientY, sampleTime: performance.now(),
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const held = grab.current;
    if (!held || held.id !== event.pointerId) return;
    held.moved ||= Math.hypot(event.clientX - held.startX, event.clientY - held.startY) > 5;
    if (!held.moved) return;
    const now = performance.now();
    const pet = body.current;
    pet.x = clamp(event.clientX - held.offsetX, 0, rightEdge());
    pet.y = clamp(event.clientY - held.offsetY, Math.min(70, floor()), floor());
    const elapsed = (now - held.sampleTime) / 1000;
    if (elapsed >= 0.016) {
      pet.vx = clamp((event.clientX - held.sampleX) / elapsed, -680, 680);
      pet.vy = clamp((event.clientY - held.sampleY) / elapsed, -680, 680);
      held.sampleTime = now;
      held.sampleX = event.clientX;
      held.sampleY = event.clientY;
    }
    pet.frame = pet.vx > 0 ? 5 : 6;
    placeActor();
  }

  function drop(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const held = grab.current;
    if (!held || held.id !== event.pointerId) return;
    grab.current = null;
    const pet = body.current;
    if (held.moved) {
      if (cancelled || performance.now() - held.sampleTime > 100) pet.vx = pet.vy = 0;
      pet.vx *= tickMs / 1000;
      pet.vy *= tickMs / 1000;
      pet.start("fall");
    } else if (!cancelled) {
      body.current.jump();
    }
  }

  return (
    <div className={Styles.layer}>
      <button
        className={Styles.actor}
        ref={actor}
        type="button"
        aria-label="Make Mini Naman jump"
        disabled={paused || reduceMotion}
        onClick={(event) => { if (event.detail === 0) body.current.jump(); }}
        onPointerDown={pickUp}
        onPointerMove={move}
        onPointerUp={event => drop(event)}
        onPointerCancel={event => drop(event, true)}
        onLostPointerCapture={event => drop(event, true)}
      >
        <img ref={image} src={sprite(1)} alt="" draggable={false} />
      </button>
      <div className={Styles.controls} role="group" aria-label="Mini Naman controls">
        <span>Mini Naman</span>
        <button type="button" disabled={reduceMotion} aria-label={paused ? "Resume Mini Naman" : "Pause Mini Naman"} onClick={() => setPaused(!paused)}>
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Recall Mini Naman" onClick={() => recall(paused || reduceMotion)}><RotateCcw aria-hidden="true" /></button>
        <button type="button" aria-label="Hide Mini Naman" onClick={onClose}><X aria-hidden="true" /></button>
      </div>
    </div>
  );
}
