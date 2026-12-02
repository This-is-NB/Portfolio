import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import CircularCarousel from "../../components/CircularCarousel";
import ProjectArtwork from "./ProjectArtwork";
import { projects } from "./data/projects";
import Styles from "./WorkSection.module.scss";

export default function WorkSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeProject = projects[activeIndex];
  const carouselItems = projects.map((project) => ({
    alt: `${project.name}: ${project.summary}`,
    title: project.name,
    subtitle: project.category,
    content: (
      <div className={Styles.carouselArtwork}>
        <ProjectArtwork kind={project.kind} />
        <div className={Styles.carouselCardTitle}>{project.name}</div>
      </div>
    ),
  }));

  return (
    <section
      className={`work-section section-shell section-pad mx-auto ${Styles.section}`}
      id="work"
      aria-labelledby="work-title"
    >
      <div className={`section-heading ${Styles.heading}`} data-reveal>
        <div>
          <p className="eyebrow section-kicker"><span>01</span> SELECTED WORK</p>
          <h2 id="work-title">A few things<br /><span>built to matter.</span></h2>
        </div>
        <p className="section-aside">
          A tour through the systems, tools, and experiments I have made useful.
          Each one started with a real problem to solve.
        </p>
      </div>
      <div className={Styles.showcase} data-reveal>
        <div className={Styles.carouselFrame}>
          <CircularCarousel
            items={carouselItems}
            preset="cylinder"
            intro="rise"
            cardWidth={360}
            aspectRatio={1.25}
            minFit={0.76}
            gap={18}
            curve={0}
            tilt={-3}
            perspective={900}
            autoplay="drift"
            speed={5}
            momentum={0.7}
            snap
            pauseOnHover
            parallax={0.35}
            stretch={0.35}
            depthFade={0.62}
            fadeColor="#0d0b0f"
            innerShade={0.62}
            cornerRadius={18}
            captions={false}
            onChange={setActiveIndex}
          />
        </div>
        <article className={Styles.projectDetail} aria-live="polite">
          <div className={Styles.detailTopline}>
            <span>{activeProject.number} / {activeProject.category}</span>
            {activeProject.status && <span className={Styles.status}>{activeProject.status}</span>}
          </div>
          <h3>{activeProject.name}</h3>
          <p className={Styles.detailSummary}>{activeProject.summary}</p>
          <p className={Styles.detailDescription}>{activeProject.description}</p>
          <div className="tag-list">
            {activeProject.tags.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
          {(activeProject.links.demo || activeProject.links.source) && (
            <div className={Styles.projectLinks}>
              {activeProject.links.demo && (
                <a href={activeProject.links.demo} target="_blank" rel="noreferrer">
                  Demo <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              {activeProject.links.source && (
                <a href={activeProject.links.source} target="_blank" rel="noreferrer">
                  View source <ArrowUpRight aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </article>
      </div>
      <a className={Styles.allWork} href="mailto:namanbansal7274@gmail.com">
        Want a link or more context? Get in touch <ArrowUpRight aria-hidden="true" />
      </a>
    </section>
  );
}
