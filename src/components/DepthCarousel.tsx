import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import gsap from "gsap";
import "./DepthCarousel.css";

export interface DepthCarouselItem {
  label: string;
  content: ReactNode;
}

interface DepthCarouselProps {
  items: DepthCarouselItem[];
  cardWidth?: number;
  cardHeight?: number;
  depth?: number;
  spread?: number;
  tilt?: number;
  perspective?: number;
  visibleCards?: number;
  duration?: number;
  loop?: boolean;
  showControls?: boolean;
  showIndicators?: boolean;
  ariaLabel?: string;
  className?: string;
  onChange?: (index: number, item: DepthCarouselItem) => void;
}

interface DragState {
  startX: number;
  startPosition: number;
  moved: boolean;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export default function DepthCarousel({
  items,
  cardWidth = 440,
  cardHeight = 350,
  depth = 115,
  spread = 30,
  tilt = 12,
  perspective = 1300,
  visibleCards = 3,
  duration = 650,
  loop = true,
  showControls = true,
  showIndicators = true,
  ariaLabel = "Skill categories",
  className = "",
  onChange,
}: DepthCarouselProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const positionRef = useRef(0);
  const activeRef = useRef(0);
  const cardSizeRef = useRef({ width: cardWidth, height: cardHeight });
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const configRef = useRef({
    count: items.length,
    cardWidth,
    cardHeight,
    depth,
    spread,
    tilt,
    visibleCards,
    loop,
    duration,
  });
  const onChangeRef = useRef(onChange);
  const [active, setActive] = useState(0);

  configRef.current = {
    count: items.length,
    cardWidth,
    cardHeight,
    depth,
    spread,
    tilt,
    visibleCards,
    loop,
    duration,
  };
  onChangeRef.current = onChange;

  const layout = useCallback((position: number) => {
    const config = configRef.current;
    const { count } = config;

    if (!count) return;

    for (let index = 0; index < count; index += 1) {
      const card = cardRefs.current[index];
      if (!card) continue;

      let distance = index - position;
      if (config.loop && count > 1) {
        distance = ((distance % count) + count) % count;
        if (distance > count / 2) distance -= count;
      }

      const behind = Math.max(0, distance);
      const absoluteDistance = Math.abs(distance);
      const isVisible = absoluteDistance <= config.visibleCards + 0.5;
      const opacity = isVisible
        ? distance < 0
          ? Math.max(0, 1 + distance)
          : 1
        : 0;
      const offsetX = config.spread * distance;
      const offsetZ = -config.depth * distance;
      const rotationY = config.tilt * clamp(distance, 0, 1);
      const brightness = Math.max(0.35, 1 - behind * 0.17);
      const blur = Math.min(2.5, behind * 0.45);

      card.style.transform =
        "translate(-50%, -50%) " +
        `translateX(${offsetX.toFixed(2)}px) translateZ(${offsetZ.toFixed(2)}px) ` +
        `rotateY(${rotationY.toFixed(2)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.filter = `brightness(${brightness.toFixed(2)}) blur(${blur.toFixed(2)}px)`;
      card.style.zIndex = String(Math.round(2000 - distance * 20));
      card.style.pointerEvents = isVisible && opacity > 0.05 ? "auto" : "none";
    }
  }, []);

  const focusIndex = useCallback(
    (requestedIndex: number, animate = true) => {
      const { count, loop: shouldLoop, duration: transitionDuration } =
        configRef.current;
      if (!count) return;

      const index = shouldLoop
        ? ((requestedIndex % count) + count) % count
        : clamp(requestedIndex, 0, count - 1);
      let delta = index - positionRef.current;

      if (shouldLoop && count > 1) {
        delta = ((delta % count) + count) % count;
        if (delta > count / 2) delta -= count;
      }

      tweenRef.current?.kill();
      const proxy = { position: positionRef.current };
      const shouldAnimate = animate && !reducedMotionRef.current;

      tweenRef.current = gsap.to(proxy, {
        position: positionRef.current + delta,
        duration: shouldAnimate ? transitionDuration / 1000 : 0,
        ease: "power3.out",
        onUpdate: () => {
          positionRef.current = proxy.position;
          layout(proxy.position);
        },
        onComplete: () => {
          if (shouldLoop) {
            positionRef.current =
              ((positionRef.current % count) + count) % count;
          }
          layout(positionRef.current);
        },
      });

      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
        onChangeRef.current?.(index, items[index]);
      }
    },
    [items, layout],
  );

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const resizeObserver = new ResizeObserver(([entry]) => {
      const availableWidth = entry.contentRect.width;
      const config = configRef.current;
      cardSizeRef.current = {
        width: Math.min(config.cardWidth, Math.max(220, availableWidth - 56)),
        height: availableWidth < config.cardWidth ? Math.min(config.cardHeight, 330) : config.cardHeight,
      };
      cardRefs.current.forEach((card) => {
        if (!card) return;
        card.style.width = `${cardSizeRef.current.width}px`;
        card.style.height = `${cardSizeRef.current.height}px`;
      });
      layout(positionRef.current);
    });

    resizeObserver.observe(root);
    return () => resizeObserver.disconnect();
  }, [layout]);

  useEffect(() => {
    layout(positionRef.current);
  }, [items, cardWidth, cardHeight, depth, spread, tilt, visibleCards, layout]);

  useEffect(
    () => () => {
      tweenRef.current?.kill();
    },
    [],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      event.button !== 0 ||
      (event.target instanceof Element && event.target.closest("button"))
    ) {
      return;
    }

    tweenRef.current?.kill();
    dragRef.current = {
      startX: event.clientX,
      startPosition: positionRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const stepWidth = Math.max(
      cardSizeRef.current.width * 0.55,
      40,
    );
    const deltaX = event.clientX - drag.startX;

    if (!drag.moved && Math.abs(deltaX) > 5) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (!drag.moved) return;

    positionRef.current = drag.startPosition - deltaX / stepWidth;
    layout(positionRef.current);
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;

    dragRef.current = null;
    if (!drag.moved) return;

    suppressClickRef.current = true;
    requestAnimationFrame(() => {
      suppressClickRef.current = false;
    });
    focusIndex(Math.round(positionRef.current));
  };

  return (
    <div
      ref={rootRef}
      className={`depth-carousel ${className}`.trim()}
      style={{ "--dc-perspective": `${perspective}px` } as CSSProperties}
      role="group"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          focusIndex(activeRef.current - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          focusIndex(activeRef.current + 1);
        }
      }}
    >
      <div className="depth-carousel__stage">
        {items.map((item, index) => (
          <div
            key={item.label}
            className="depth-carousel__card"
            ref={(element) => {
              cardRefs.current[index] = element;
            }}
            style={{ width: cardWidth, height: cardHeight }}
            aria-roledescription="slide"
            aria-label={`${item.label}, ${index + 1} of ${items.length}`}
            aria-hidden={active !== index}
            onClick={() => {
              if (suppressClickRef.current) return;
              if (activeRef.current !== index) focusIndex(index);
            }}
          >
            <div className="depth-carousel__content">{item.content}</div>
          </div>
        ))}
      </div>

      {showControls && items.length > 1 && (
        <>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--prev"
            aria-label="Previous skill category"
            onClick={() => focusIndex(activeRef.current - 1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--next"
            aria-label="Next skill category"
            onClick={() => focusIndex(activeRef.current + 1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M9 5l7 7-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      )}

      {showIndicators && items.length > 1 && (
        <div
          className="depth-carousel__dots"
          role="group"
          aria-label="Choose a skill category"
        >
          {items.map((item, index) => (
            <button
              key={item.label}
              type="button"
              aria-current={active === index ? "true" : undefined}
              aria-label={`Show ${item.label} skills`}
              className={`depth-carousel__dot${active === index ? " is-active" : ""}`}
              onClick={() => focusIndex(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
