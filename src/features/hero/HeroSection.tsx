import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowDownRight, ArrowUpRight } from "lucide-react";
import PortraitStage, { type CharacterMotion } from "../../components/PortraitStage";
import Styles from "./HeroSection.module.scss";

gsap.registerPlugin(ScrollTrigger);

const firstName = "Naman";
const lastName = "Bansal";

const openingMotion: CharacterMotion = {
  wave: 0,
  walk: 0,
  run: 0,
  positionX: 0.38,
  yaw: -0.08,
  cameraX: 0.1,
  cameraY: 1.42,
  cameraZ: 4.9,
  targetX: 0,
  targetY: 1.08,
};

const storyMotions: CharacterMotion[] = [
  {
    wave: 0, walk: 1, run: 0, positionX: 0.48, yaw: 0.08,
    cameraX: 0.12, cameraY: 1.5, cameraZ: 3.8, targetX: 0.12, targetY: 1.32,
  },
  {
    wave: 0, walk: 0, run: 1, positionX: -0.82, yaw: 0.38,
    cameraX: -0.12, cameraY: 1.43, cameraZ: 4.8, targetX: -0.12, targetY: 1.08,
  },
  {
    wave: 0, walk: 0, run: 0, positionX: 0.5, yaw: -0.24,
    cameraX: 0.2, cameraY: 1.68, cameraZ: 2.55, targetX: 0.2, targetY: 1.58,
  },
];


function AnimatedName({ name, className }: { name: string; className?: string }) {
  return (
    <span className={className} aria-label={name}>
      {Array.from(name).map((letter, index) => (
        <span
          aria-hidden="true"
          className={Styles.letter}
          key={`${letter}-${index}`}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}

export default function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);
  const activeSceneRef = useRef(0);
  const [activeScene, setActiveScene] = useState(0);
  const motion = useRef<CharacterMotion>({ ...openingMotion });

  useGSAP(
    () => {
      const hero = heroRef.current;
      if (!hero) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (!reduceMotion && document.visibilityState !== "hidden") {
        const timeline = gsap.timeline({ defaults: { ease: "power4.out" } });
        timeline
          .fromTo(
            `.${Styles.eyebrow}`,
            { autoAlpha: 0, y: 20, letterSpacing: "0.35em" },
            { autoAlpha: 1, y: 0, letterSpacing: "0.19em", duration: 0.8 },
          )
          .fromTo(
            `.${Styles.letter}`,
            { yPercent: 120, rotateX: -75, autoAlpha: 0 },
            {
              yPercent: 0,
              rotateX: 0,
              autoAlpha: 1,
              duration: 0.6,
              stagger: { each: 0.025, from: "start" },
            },
            "-=0.4",
          )
          .fromTo(
            `.${Styles.copyLine}`,
            { y: 24, autoAlpha: 0, filter: "blur(8px)" },
            {
              y: 0,
              autoAlpha: 1,
              filter: "blur(0px)",
              duration: 0.8,
              stagger: 0.12,
            },
            "-=0.55",
          )
          .fromTo(
            `.${Styles.actions}`,
            { y: 18, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.7 },
            "-=0.35",
          )
          .fromTo(
            `.${Styles.meta}`,
            { autoAlpha: 0, x: -18 },
            { autoAlpha: 1, x: 0, duration: 0.65 },
            "-=0.25",
          );
        gsap.to(`.${Styles.scrollIndicator}`, {
          x: 12,
          duration: 1,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      const activateScene = (scene: number) => {
        if (activeSceneRef.current === scene) return;
        activeSceneRef.current = scene;
        setActiveScene(scene);
        gsap.killTweensOf(motion.current);
        gsap.to(motion.current, {
          ...(storyMotions[scene - 1] ?? openingMotion),
          duration: reduceMotion ? 0.01 : 1.15,
          ease: "power3.inOut",
          overwrite: "auto",
        });

        gsap.utils
          .toArray<HTMLElement>(`.${Styles.storyBeat}`, hero)
          .forEach((beat, index) => {
            const content = beat.querySelectorAll(
              `.${Styles.sceneKicker}, h3, p, .${Styles.metrics}, a`,
            );
            gsap.killTweensOf(content);
            if (index === scene - 1 && content.length) {
              gsap.fromTo(
                content,
                { autoAlpha: 0, y: reduceMotion ? 0 : 22, filter: "blur(7px)" },
                {
                  autoAlpha: 1,
                  y: 0,
                  filter: "blur(0px)",
                  duration: reduceMotion ? 0.01 : 0.72,
                  ease: "power3.out",
                  stagger: reduceMotion ? 0 : 0.08,
                  overwrite: true,
                },
              );
            } else {
              gsap.set(content, { autoAlpha: 0, y: 0, filter: "blur(0px)" });
            }
          });
      };

      gsap.utils
        .toArray<HTMLElement>(`.${Styles.storyBeat}`, hero)
        .forEach((beat, index) => {
          ScrollTrigger.create({
            trigger: beat,
            start: "top 58%",
            onEnter: () => activateScene(index + 1),
            onEnterBack: () => activateScene(index + 1),
            onLeaveBack: () => {
              if (index === 0) activateScene(0);
            },
          });
        });
    },
    { scope: heroRef },
  );

  return (
    <section
      className={`hero section-shell mx-auto ${Styles.hero} ${Styles.scrollStory}`}
      aria-labelledby="hero-title"
      ref={heroRef}
    >
      <div className={`hero-copy ${Styles.copy}`}>
        <p className={`eyebrow ${Styles.eyebrow}`}>
          <span className="availability-dot" /> SOFTWARE ENGINEER
          <span className="eyebrow-divider">/</span> BENGALURU, INDIA
        </p>
        <h2 id="hero-greeting" className={Styles.title}>
          <AnimatedName name="Hi, I'm" />
          <br />
        </h2>
        <h1 id="hero-title" className={Styles.title}>
          <AnimatedName name={firstName} />
          <br />
          <AnimatedName name={lastName} className={Styles.lastName} />
          <span className={`title-period ${Styles.titlePeriod}`}>.</span>
        </h1>
        <p className={`hero-role ${Styles.copyLine}`}>
          Backend &amp; AI engineer<br />
          building <span>better systems.</span>
        </p>
        <p className={`hero-intro ${Styles.copyLine}`}>
          Software engineer at JPMorgan Chase, turning complex enterprise systems into faster, more reliable experiences. I re-engineered a production workflow from 15–16 hours to 2–3 minutes.
        </p>
        <div className={`hero-actions ${Styles.actions}`}>
          <a className="button button-dark" href="#work">
            Explore my work <ArrowDownRight aria-hidden="true" />
          </a>
          <a className="text-link" href="mailto:namanbansal7274@gmail.com">
            Say hello <ArrowUpRight aria-hidden="true" />
          </a>
          <a className="text-link" href={`${import.meta.env.BASE_URL}resume.pdf`} target="_blank" rel="noreferrer">
            Resume <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <div className={`hero-meta ${Styles.meta}`}>
          <span>NOW AT <strong>JPMORGAN CHASE</strong></span>
          <span className="meta-separator" aria-hidden="true" />
          <span>SCROLL TO EXPLORE <ArrowDown aria-hidden="true" /></span>
        </div>
      </div>
      <PortraitStage motion={motion} activeScene={activeScene} />
      <div className={Styles.story} aria-label="Selected engineering work">
        <article
          className={Styles.storyBeat}
          data-active={activeScene === 1}
          data-layout="left"
        >
          <span className={Styles.sceneKicker}>01 / ENTERPRISE SYSTEMS · DART-SEZ</span>
          <h3>Complex workflows.<br />Built to hold up.</h3>
          <p>
            Led architecture and full-stack delivery of a procurement and SEZ
            compliance platform, connecting approval flows with enterprise systems.
          </p>
          <div className={Styles.metrics}>
            <div><strong>12+</strong><span>backend modules</span></div>
            <div><strong>6+</strong><span>workflow types</span></div>
            <div><strong>5+</strong><span>integrations</span></div>
          </div>
        </article>
        <article
          className={Styles.storyBeat}
          data-active={activeScene === 2}
          data-layout="right"
        >
          <span className={Styles.sceneKicker}>02 / PERFORMANCE ENGINEERING</span>
          <h3>15–16 hours<br />to 2–3 minutes.</h3>
          <p>
            Reworked a production data path with query tuning, bulk operations,
            and asynchronous processing.
          </p>
          <div className={Styles.metrics}>
            <div><strong>15–16 hrs</strong><span>before</span></div>
            <div><strong>2–3 min</strong><span>after</span></div>
          </div>
        </article>
        <article
          className={Styles.storyBeat}
          data-active={activeScene === 3}
          data-layout="left"
        >
          <span className={Styles.sceneKicker}>03 / APPLIED ML &amp; NLP</span>
          <h3>Useful models.<br />Real workflows.</h3>
          <p>
            Built recommendation, resume-matching, and no-code ML tools that
            bring applied machine learning into everyday decisions.
          </p>
          <div className={Styles.metrics}>
            <div><strong>10,000+</strong><span>products ranked</span></div>
            <div><strong>1,000+</strong><span>resumes matched</span></div>
          </div>
          <a className={Styles.storyLink} href="#work">
            Explore selected work <ArrowDownRight aria-hidden="true" />
          </a>
        </article>
      </div>
      <a className={`scroll-cue ${Styles.scrollCue}`} href="#work">
        <span className={Styles.scrollIndicator} /> SCROLL TO EXPLORE
      </a>
    </section>
  );
}
