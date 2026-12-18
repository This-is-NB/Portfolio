import { useEffect, useRef, useState } from "react";
import Lanyard from "../../components/Lanyard";
import Styles from "./PortraitCardSection.module.scss";

export default function PortraitCardSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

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
        role="img"
        aria-label="Interactive lanyard card displaying Naman’s portrait. Drag to swing it or click to flip it."
      >
        {isNearViewport && (
          <Lanyard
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
          />
        )}
      </div>
    </section>
  );
}
