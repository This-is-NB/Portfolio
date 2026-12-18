import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, lazy, useRef, useState } from "react";
import { createPortal } from "react-dom";
import LetterGlitch from "../../components/LetterGlitch";
import GlowCursor from "../../components/GlowCursor";
import ScorpionCursor from "../../components/ScorpionCursor";
import SiteHeader from "../../features/navigation/SiteHeader";
import HeroSection from "../../features/hero/HeroSection";
import PrinciplesSection from "../../features/principles/PrinciplesSection";
import WorkSection from "../../features/work/WorkSection";
import ExperienceSection from "../../features/experience/ExperienceSection";
import AboutSection, { SkillsSection } from "../../features/about/AboutSection";
import RecognitionSection from "../../features/recognition/RecognitionSection";
import ContactSection from "../../features/contact/ContactSection";
import PortraitCardSection from "../../features/portrait-card/PortraitCardSection";
import CareerAssistant from "../../features/career-assistant/CareerAssistant";
import SiteFooter from "../../features/footer/SiteFooter";
import Styles from "./HomePage.module.scss";
import CompanionStyles from "../../features/companion/PortfolioCompanion.module.scss";

const PortfolioCompanion = lazy(() => import("../../features/companion/PortfolioCompanion"));

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const companionLauncher = useRef<HTMLButtonElement>(null);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [assistantRequest, setAssistantRequest] = useState<{ question: string } | null>(null);

  useGSAP(
    () => {
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.visibilityState === "hidden"
      ) {
        return;
      }

      gsap.utils.toArray<HTMLElement>("[data-reveal]", pageRef.current).forEach(
        (element) => {
          gsap.fromTo(
            element,
            { autoAlpha: 0, y: 38, rotateX: -4, transformOrigin: "50% 100%" },
            {
              autoAlpha: 1,
              y: 0,
              rotateX: 0,
              duration: 0.9,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
                once: true,
              },
            },
          );
        },
      );
    },
    { scope: pageRef },
  );

  return (
    <div className={Styles.page} ref={pageRef}>
      <a className={Styles.skipLink} href="#main-content">Skip to main content</a>
      <div className={Styles.background} aria-hidden="true">
        <LetterGlitch
          glitchColors={["#ffffff", "#aaaab3", "#bda1ff"]}
          glitchAmount={0.5}
          speed={1}
          flow={0.5}
          clickEffect="burst"
          baseColor="#ffffff"
          fontSize={8}
          spacing={0.6}
          density={0.5}
          baseOpacity={0.1}
          smooth
          edgeFade={0}
          centerFade={0}
          interactive
          cursorRadius={80}
          intro
          lightMode={false}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <div className={Styles.content}>
        <SiteHeader />
        <main id="top">
          <span id="main-content" tabIndex={-1} />
          <HeroSection />
          <PrinciplesSection />
          <WorkSection onAsk={(question) => setAssistantRequest({ question })} />
          <ExperienceSection />
          <SkillsSection />
          <RecognitionSection />
          <AboutSection />
          <ContactSection />
          <PortraitCardSection />
        </main>
        <SiteFooter />
      </div>
      {createPortal(<>
      <GlowCursor
        color="#b59aff"
        intensity={0.8}
        trailWidth={3}
        linger={1.4}
        glow={0.7}
        clickBurst
        quality="medium"
        theme="dark"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9998,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
        }}
      />
      <ScorpionCursor />
      </>, document.body)}
      <CareerAssistant request={assistantRequest} />
      {createPortal(
        companionOpen ? (
          <Suspense fallback={<div className={CompanionStyles.launcher} role="status">Loading Mini Naman…</div>}>
            <PortfolioCompanion onClose={() => {
              setCompanionOpen(false);
              requestAnimationFrame(() => companionLauncher.current?.focus());
            }} />
          </Suspense>
        ) : (
          <button
            id="summon"
            data-quest="summon"
            ref={companionLauncher}
            className={CompanionStyles.launcher}
            type="button"
            onClick={() => setCompanionOpen(true)}
          >
            <img src={`${import.meta.env.BASE_URL}Naman_Calm/shime1.png`} alt="" />
            Summon Mini Naman
          </button>
        ),
        document.body,
      )}
    </div>
  );
}
