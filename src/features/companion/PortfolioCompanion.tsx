import { Suspense, useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import {
  PortraitErrorBoundary,
  PortraitModel,
  type CharacterMotion,
  type LookState,
} from "../../components/PortraitStage";
import Styles from "./PortfolioCompanion.module.scss";

const SIZE = 112;
const FLOOR_GAP = 62;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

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
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const markReady = useCallback(() => setReady(true), []);
  const look = useRef<LookState>({ x: 0, y: 0, rotation: 0, dragging: false });
  const motion = useRef<CharacterMotion>({
    wave: 0, walk: 0, run: 0, positionX: 0, yaw: 0,
    cameraX: 0, cameraY: 1.45, cameraZ: 5.6, targetX: 0, targetY: 1.45,
  });
  const body = useRef({
    x: 24, y: 0, vx: 0, vy: 0, direction: 1, airborne: false,
    waveUntil: 0, walkAt: 0, stopAt: 0,
  });
  const grab = useRef<Grab | null>(null);
  const floor = () => Math.max(0, window.innerHeight - SIZE - FLOOR_GAP);
  const rightEdge = () => Math.max(0, window.innerWidth - SIZE);

  function placeActor() {
    const { x, y } = body.current;
    if (actor.current) actor.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  function recall() {
    grab.current = null;
    Object.assign(body.current, {
      x: Math.min(24, rightEdge()), y: floor(), vx: 0, vy: 0, direction: 1,
      airborne: false, waveUntil: 0, walkAt: performance.now() + 1500, stopAt: 0,
    });
    placeActor();
  }

  useEffect(() => {
    recall();
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreference = () => {
      setReduceMotion(preference.matches);
      recall();
    };
    preference.addEventListener("change", onPreference);
    window.addEventListener("resize", recall);
    return () => {
      preference.removeEventListener("change", onPreference);
      window.removeEventListener("resize", recall);
    };
  }, []);

  useEffect(() => {
    if (!ready || failed || paused || reduceMotion) return;
    let frame = 0;
    let previous = performance.now();

    function tick(now: number) {
      const dt = Math.min((now - previous) / 1000, 0.035);
      previous = now;
      const pet = body.current;
      const maxX = rightEdge();
      const waving = now < pet.waveUntil;
      let walking = false;

      if (!grab.current && pet.airborne) {
        pet.vy += 1350 * dt;
        pet.x = clamp(pet.x + pet.vx * dt, 0, maxX);
        if (pet.x === 0 || pet.x === maxX) pet.vx *= -0.35;
        pet.y += pet.vy * dt;
        if (pet.y < 0) {
          pet.y = 0;
          pet.vy = Math.abs(pet.vy) * 0.25;
        }
        if (pet.y >= floor()) {
          pet.y = floor();
          pet.airborne = false;
          pet.walkAt = now + 1800;
        }
      } else if (!grab.current && !waving) {
        if (now >= pet.walkAt) {
          pet.stopAt = now + 950 + Math.random() * 1300;
          pet.walkAt = pet.stopAt + 2200 + Math.random() * 3200;
        }
        walking = now < pet.stopAt;
        if (walking) {
          pet.x = clamp(pet.x + pet.direction * 47 * dt, 0, maxX);
          if (pet.x === 0) pet.direction = 1;
          else if (pet.x === maxX) pet.direction = -1;
        }
      }

      const blend = Math.min(1, dt * 12);
      const pose = motion.current;
      pose.wave += ((waving && !grab.current ? 1 : 0) - pose.wave) * blend;
      pose.walk += ((walking ? 1 : 0) - pose.walk) * blend;
      pose.yaw = walking ? pet.direction * Math.PI / 2 : 0;
      placeActor();
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, paused, reduceMotion, failed]);

  function wave() {
    if (!paused && !reduceMotion) body.current.waveUntil = performance.now() + 1450;
  }

  function pickUp(event: PointerEvent<HTMLButtonElement>) {
    if (!ready || failed || paused || reduceMotion || event.button !== 0 || grab.current) return;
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
    pet.y = clamp(event.clientY - held.offsetY, 0, floor());
    const elapsed = (now - held.sampleTime) / 1000;
    if (elapsed >= 0.016) {
      pet.vx = clamp((event.clientX - held.sampleX) / elapsed, -680, 680);
      pet.vy = clamp((event.clientY - held.sampleY) / elapsed, -680, 680);
      held.sampleTime = now;
      held.sampleX = event.clientX;
      held.sampleY = event.clientY;
    }
    placeActor();
  }

  function drop(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const held = grab.current;
    if (!held || held.id !== event.pointerId) return;
    grab.current = null;
    const pet = body.current;
    if (held.moved) {
      if (cancelled || performance.now() - held.sampleTime > 100) pet.vx = pet.vy = 0;
      pet.airborne = true;
      pet.stopAt = 0;
    } else if (!cancelled) {
      wave();
    }
  }

  return (
    <div className={Styles.layer}>
      <button
        className={Styles.actor}
        ref={actor}
        type="button"
        aria-label="Make Mini Naman wave"
        disabled={!ready || failed || paused || reduceMotion}
        onClick={(event) => { if (event.detail === 0) wave(); }}
        onPointerDown={pickUp}
        onPointerMove={move}
        onPointerUp={event => drop(event)}
        onPointerCancel={event => drop(event, true)}
        onLostPointerCapture={event => drop(event, true)}
      >
        {failed ? (
          <img src={`${import.meta.env.BASE_URL}naman-avatar.png`} alt="" />
        ) : (
          <PortraitErrorBoundary onError={() => setFailed(true)}>
            <Canvas
              aria-hidden="true"
              dpr={[1, 1.5]}
              frameloop={paused || reduceMotion ? "demand" : "always"}
              camera={{ position: [0, 1.45, 5.6], fov: 34 }}
              gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
              fallback={<img src={`${import.meta.env.BASE_URL}naman-avatar.png`} alt="" />}
            >
              <hemisphereLight args={[0xffeaf0, 0x26121e, 2.3]} />
              <directionalLight position={[-3.5, 5, 4]} intensity={1.4} />
              <Suspense fallback={null}>
                <PortraitModel look={look} motion={motion} onLoaded={markReady} onGreet={wave} />
              </Suspense>
            </Canvas>
          </PortraitErrorBoundary>
        )}
      </button>
      <div className={Styles.controls} role="group" aria-label="Mini Naman controls">
        <span>{failed ? "3D unavailable" : ready || reduceMotion ? "Mini Naman" : "Loading Mini Naman…"}</span>
        <button type="button" disabled={!ready || failed || reduceMotion} aria-label={paused ? "Resume Mini Naman" : "Pause Mini Naman"} onClick={() => setPaused(!paused)}>
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </button>
        <button type="button" disabled={!ready || failed} aria-label="Recall Mini Naman" onClick={recall}><RotateCcw aria-hidden="true" /></button>
        <button type="button" aria-label="Hide Mini Naman" onClick={onClose}><X aria-hidden="true" /></button>
      </div>
    </div>
  );
}
