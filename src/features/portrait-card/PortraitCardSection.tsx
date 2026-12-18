import { useEffect, useRef, useState } from "react";
import Lanyard from "../../components/Lanyard";
import Styles from "./PortraitCardSection.module.scss";

export default function PortraitCardSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasFailed || retryCount >= 2) return;
    const timer = window.setTimeout(() => {
      setRetryCount(count => count + 1);
      setHasFailed(false);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [hasFailed, retryCount]);

  const retryLanyard = () => {
    setRetryCount(0);
    setHasFailed(false);
  };

  return (
    <section
      className={`section-shell mx-auto ${Styles.section}`}
      aria-labelledby="portrait-card-title"
    >
      <div className={Styles.copy} data-reveal>
        <p className={`eyebrow ${Styles.eyebrow}`}>
          <span>07</span> AWAY FROM THE SCREEN
        </p>
        <h2 id="portrait-card-title">
          A little more
          <br />
          <span>personal.</span>
        </h2>
        <p>
          Thanks for making it this far. Here’s me away from the screen. Drag the
          card to swing it or click to flip it.
        </p>
      </div>

      <div
        id="lanyard"
        ref={stageRef}
        className={Styles.stage}
        data-portrait-card-stage
        role="group"
        aria-label="Interactive lanyard card displaying Naman’s portrait. Drag to swing it or click to flip it."
      >
        {isNearViewport && !hasFailed && (
          <Lanyard
            key={retryCount}
            frontImage={`${import.meta.env.BASE_URL}1000085534.jpg`}
            imageFit="cover"
            orientation="portrait"
            finish="matte"
            size={0.62}
            strapLength={0.38}
            strapColor="#a878ff"
            metal="graphite"
            gravity={0.75}
            damping={0.6}
            breeze={0}
            intro
            className={Styles.lanyard}
            onError={() => setHasFailed(true)}
          />
        )}
        {hasFailed && retryCount >= 2 && (
          <div className={Styles.fallback} role="status">
            <p>The interactive card couldn’t load.</p>
            <button type="button" onClick={retryLanyard}>Try again</button>
          </div>
        )}
      </div>
    </section>
  );
}
