import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import "./SkillDriftWall.css";
import openJdkLogo from "simple-icons/icons/openjdk.svg";
import pythonLogo from "simple-icons/icons/python.svg";
import cppLogo from "simple-icons/icons/cplusplus.svg";
import javascriptLogo from "simple-icons/icons/javascript.svg";
import typescriptLogo from "simple-icons/icons/typescript.svg";
import reactLogo from "simple-icons/icons/react.svg";
import angularLogo from "simple-icons/icons/angular.svg";
import tanstackLogo from "simple-icons/icons/tanstack.svg";
import htmlLogo from "simple-icons/icons/html5.svg";
import springLogo from "simple-icons/icons/springboot.svg";
import hibernateLogo from "simple-icons/icons/hibernate.svg";
import flaskLogo from "simple-icons/icons/flask.svg";
import mysqlLogo from "simple-icons/icons/mysql.svg";
import postgresqlLogo from "simple-icons/icons/postgresql.svg";
import mongodbLogo from "simple-icons/icons/mongodb.svg";
import jenkinsLogo from "simple-icons/icons/jenkins.svg";
import terraformLogo from "simple-icons/icons/terraform.svg";
import dockerLogo from "simple-icons/icons/docker.svg";
import gitLogo from "simple-icons/icons/git.svg";
import postmanLogo from "simple-icons/icons/postman.svg";
import intellijLogo from "simple-icons/icons/intellijidea.svg";
import junitLogo from "simple-icons/icons/junit5.svg";
import jestLogo from "simple-icons/icons/jest.svg";
import opencvLogo from "simple-icons/icons/opencv.svg";
import yoloLogo from "simple-icons/icons/yolo.svg";
import streamlitLogo from "simple-icons/icons/streamlit.svg";
import celeryLogo from "simple-icons/icons/celery.svg";
import redisLogo from "simple-icons/icons/redis.svg";
import camundaLogo from "simple-icons/icons/camunda.svg";

export interface SkillWallItem {
  name: string;
  category: string;
}

interface SkillDriftWallProps {
  items: SkillWallItem[];
  columns?: number;
  tilt?: number;
  turn?: number;
  speed?: number;
  fade?: number;
  dim?: number;
  parallax?: number;
  depth?: number;
  className?: string;
}

interface ColumnMeta {
  copyHeight: number;
  copies: number;
}

const skillLogos: Record<string, string> = {
  Java: openJdkLogo,
  Python: pythonLogo,
  "C/C++": cppLogo,
  JavaScript: javascriptLogo,
  TypeScript: typescriptLogo,
  React: reactLogo,
  Angular: angularLogo,
  "React Query": tanstackLogo,
  "HTML/CSS": htmlLogo,
  "Spring Boot": springLogo,
  "Spring WebFlux": springLogo,
  Hibernate: hibernateLogo,
  Flask: flaskLogo,
  MySQL: mysqlLogo,
  PostgreSQL: postgresqlLogo,
  "AWS Aurora PostgreSQL": postgresqlLogo,
  MongoDB: mongodbLogo,
  Jenkins: jenkinsLogo,
  Terraform: terraformLogo,
  Docker: dockerLogo,
  Git: gitLogo,
  Postman: postmanLogo,
  IntelliJ: intellijLogo,
  JUnit: junitLogo,
  Jest: jestLogo,
  OpenCV: opencvLogo,
  YOLO: yoloLogo,
  Streamlit: streamlitLogo,
  Celery: celeryLogo,
  "Redis-queue": redisLogo,
  "Camunda BPMN": camundaLogo,
};

const getMonogram = (name: string) =>
  name
    .split(/[\s/&-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const getColumnCount = (width: number) =>
  width < 380 ? 2 : width < 520 ? 3 : width < 1000 ? 4 : 5;

export default function SkillDriftWall({
  items,
  columns: maxColumns = 5,
  tilt = 14,
  turn = -8,
  speed = 54,
  fade = 0.36,
  dim = 0.82,
  parallax = 0.5,
  depth = 90,
  className = "",
}: SkillDriftWallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const offsetsRef = useRef<number[]>([]);
  const velocitiesRef = useRef<number[]>([]);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerOffsetRef = useRef({ x: 0, y: 0 });
  const hoveredColumnRef = useRef(-1);
  const lastTimestampRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 440 });
  const [activeTile, setActiveTile] = useState<string | null>(null);
  const activeTileRef = useRef<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(false);
  const clampedFade = Math.max(0, Math.min(1, fade));
  const clampedDim = Math.max(0, Math.min(1, dim));
  const clampedParallax = Math.max(0, Math.min(1, parallax));
  const safeDepth = Math.max(0, depth);

  const columns = Math.min(maxColumns, getColumnCount(containerSize.width));
  const gap = 10;
  const tileHeight = 82;
  const tileWidth = containerSize.width
    ? Math.max(
        112,
        Math.min(
          200,
          (containerSize.width - (columns - 1) * gap - 24) / columns,
        ),
      )
    : 136;

  const columnItems = useMemo(() => {
    const result: SkillWallItem[][] = Array.from({ length: columns }, () => []);
    items.forEach((item, index) => result[index % columns].push(item));
    return result;
  }, [columns, items]);

  const columnMeta = useMemo<ColumnMeta[]>(() => {
    const unit = tileHeight + gap;
    return columnItems.map((column) => {
      const copyHeight = Math.max(unit, column.length * unit);
      return {
        copyHeight,
        copies: Math.max(
          3,
          Math.ceil((containerSize.height + copyHeight) / copyHeight),
        ),
      };
    });
  }, [columnItems, containerSize.height]);

  const baseVelocities = useMemo(
    () =>
      columnItems.map((_, column) => {
        const variation = ((column * 0.6180339887 + 0.35) % 1) * 2 - 1;
        const alternateDirection = column % 2 === 0 ? 1 : -1;
        return speed * (1 + 0.25 * variation) * alternateDirection;
      }),
    [columnItems, speed],
  );

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = Math.round(entry.contentRect.width);
      const nextHeight = Math.round(entry.contentRect.height);
      setContainerSize((current) =>
        current.width === nextWidth && current.height === nextHeight
          ? current
          : { width: nextWidth, height: nextHeight },
      );
    });

    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "100px" },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);

    setReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!inView || reducedMotion || clampedParallax === 0) {
      pointerTargetRef.current = { x: 0, y: 0 };
      return;
    }

    const updatePointerTarget = (event: PointerEvent) => {
      const root = containerRef.current;
      if (!root) return;

      const bounds = root.getBoundingClientRect();
      const isInside =
        event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY <= bounds.bottom;

      pointerTargetRef.current = isInside
        ? {
            x: (event.clientX - bounds.left) / bounds.width - 0.5,
            y: (event.clientY - bounds.top) / bounds.height - 0.5,
          }
        : { x: 0, y: 0 };
    };

    window.addEventListener("pointermove", updatePointerTarget, { passive: true });
    return () => window.removeEventListener("pointermove", updatePointerTarget);
  }, [clampedParallax, inView, reducedMotion]);

  useEffect(() => {
    offsetsRef.current = columnMeta.map(
      (meta, column) => meta.copyHeight * ((column * 0.37) % 1),
    );
    velocitiesRef.current = columnItems.map(() => 0);
  }, [columnMeta, columnItems]);

  useEffect(() => {
    const setTrackPositions = () => {
      trackRefs.current.forEach((track, column) => {
        if (track) {
          track.style.transform = `translate3d(0, ${-(offsetsRef.current[column] ?? 0)}px, 0)`;
        }
      });
    };

    const applyPlaneTransform = (pointerX: number, pointerY: number) => {
      const plane = planeRef.current;
      if (!plane) return;

      plane.style.transform = `translate(-50%, -50%) rotateX(${tilt + pointerY}deg) rotateY(${turn + pointerX}deg) translateZ(${-safeDepth}px)`;
    };

    if (reducedMotion || !inView) {
      setTrackPositions();
      pointerOffsetRef.current = { x: 0, y: 0 };
      applyPlaneTransform(0, 0);
      return;
    }

    const animate = (timestamp: number) => {
      if (lastTimestampRef.current === null) lastTimestampRef.current = timestamp;
      const deltaTime = Math.min(
        0.05,
        Math.max(0, timestamp - lastTimestampRef.current) / 1000,
      );
      lastTimestampRef.current = timestamp;

      for (let column = 0; column < trackRefs.current.length; column += 1) {
        const meta = columnMeta[column];
        const track = trackRefs.current[column];
        if (!meta || !track) continue;

        const target =
          hoveredColumnRef.current === column ? 0 : (baseVelocities[column] ?? 0);
        const smoothing = 1 - Math.exp(-deltaTime / (target === 0 ? 0.16 : 0.28));
        velocitiesRef.current[column] =
          (velocitiesRef.current[column] ?? 0) +
          (target - (velocitiesRef.current[column] ?? 0)) * smoothing;

        const nextOffset =
          (offsetsRef.current[column] ?? 0) +
          (velocitiesRef.current[column] ?? 0) * deltaTime;
        offsetsRef.current[column] =
          ((nextOffset % meta.copyHeight) + meta.copyHeight) % meta.copyHeight;
        track.style.transform = `translate3d(0, ${-offsetsRef.current[column]}px, 0)`;
      }

      const pointerSmoothing = 1 - Math.exp(-deltaTime / 0.18);
      pointerOffsetRef.current.x +=
        (pointerTargetRef.current.x - pointerOffsetRef.current.x) *
        pointerSmoothing;
      pointerOffsetRef.current.y +=
        (pointerTargetRef.current.y - pointerOffsetRef.current.y) *
        pointerSmoothing;
      const maxParallaxTilt = clampedParallax * 8;
      applyPlaneTransform(
        pointerOffsetRef.current.x * maxParallaxTilt,
        -pointerOffsetRef.current.y * maxParallaxTilt,
      );

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      animationFrameRef.current = null;
      lastTimestampRef.current = null;
    };
  }, [
    baseVelocities,
    clampedParallax,
    columnMeta,
    inView,
    reducedMotion,
    safeDepth,
    tilt,
    turn,
  ]);

  const activateTile = (id: string, column: number) => {
    activeTileRef.current = id;
    hoveredColumnRef.current = column;
    setActiveTile(id);
  };

  const releaseTile = (id: string) => {
    if (activeTileRef.current !== id) return;
    activeTileRef.current = null;
    hoveredColumnRef.current = -1;
    setActiveTile(null);
  };

  const rootStyle = {
    "--dw-tile-width": `${tileWidth}px`,
    "--dw-tile-height": `${tileHeight}px`,
    "--dw-gap": `${gap}px`,
    "--dw-perspective": "1100px",
    "--dw-tilt": `${tilt}deg`,
    "--dw-turn": `${turn}deg`,
    "--dw-depth": `${-safeDepth}px`,
    "--dw-fade-edge": `${(1 - clampedFade) * 100}%`,
    "--dw-dim": clampedDim,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={`skill-drift-wall ${className}`.trim()}
      style={rootStyle}
      role="group"
      aria-label="Moving grid of skills"
      onPointerLeave={() => {
        activeTileRef.current = null;
        hoveredColumnRef.current = -1;
        setActiveTile(null);
      }}
    >
      <ul className="sr-only" aria-label="Skills and categories">
        {items.map((item) => (
          <li key={`${item.category}-${item.name}`}>
            {item.name} — {item.category}
          </li>
        ))}
      </ul>
      <div
        ref={planeRef}
        className="skill-drift-wall__plane"
        aria-hidden="true"
      >
        {columnItems.map((columnItemsForWall, column) => {
          const meta = columnMeta[column];
          if (!meta) return null;

          return (
            <div className="skill-drift-wall__column" key={`column-${column}`}>
              <div
                className="skill-drift-wall__track"
                ref={(element) => {
                  trackRefs.current[column] = element;
                }}
              >
                {Array.from({ length: meta.copies }, (_, copy) =>
                  columnItemsForWall.map((item, index) => {
                    const id = `${column}-${copy}-${index}`;
                    const logo = skillLogos[item.name];
                    return (
                      <div
                        key={id}
                        className={`skill-drift-wall__tile${activeTile === id ? " is-active" : ""}`}
                        onPointerEnter={() => activateTile(id, column)}
                        onPointerLeave={() => releaseTile(id)}
                      >
                        <span className="skill-drift-wall__tile-inner">
                          <span className="skill-drift-wall__logo" aria-hidden="true">
                            {logo ? (
                              <img src={logo} alt="" draggable={false} />
                            ) : (
                              <span>{getMonogram(item.name)}</span>
                            )}
                          </span>
                          <span className="skill-drift-wall__copy">
                            <span className="skill-drift-wall__name">{item.name}</span>
                            <span className="skill-drift-wall__category">
                              {item.category}
                            </span>
                          </span>
                        </span>
                      </div>
                    );
                  }),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
