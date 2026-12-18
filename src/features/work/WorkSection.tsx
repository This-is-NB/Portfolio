import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Pause, Play, X, MessageCircle } from "lucide-react";
import { projects, type Project } from "./data/projects";
import Styles from "./WorkSection.module.scss";

const caseStudies: Record<string, { challenge: string; approach: string; outcome: string }> = {
  workflow: {
    challenge: "Procurement and compliance requests needed configurable approvals and a traceable path across enterprise systems.",
    approach: "Led architecture and full-stack delivery across modular Spring services and React, using Camunda for approval workflows and integrating identity, documents and procurement systems.",
    outcome: "The platform supports 12+ backend modules and workflows for 6+ request types, with audit trails. Details are kept high-level to respect enterprise confidentiality.",
  },
  performance: {
    challenge: "A production data-processing workflow took 15\u201316 hours, making timely processing difficult.",
    approach: "Optimized the data path with query tuning, bulk operations and asynchronous processing.",
    outcome: "The processing time was reduced to 2\u20133 minutes. This describes the data-processing workflow, separate from other export-service improvements.",
  },
  "repository-intelligence": {
    challenge: "Coding agents need relevant context about a repository's structure and conventions to navigate it effectively.",
    approach: "Built a Python and MCP platform that profiles repositories, maps code relationships and assembles layered, task-specific context.",
    outcome: "Internal evaluation runs reported lower token usage and fewer tool calls. Evaluation details and broader reproducibility are not published here.",
  },
};

const cover = (project: Project) => `${import.meta.env.BASE_URL}project-covers/${project.number}.webp`;

export default function WorkSection({ onAsk }: { onAsk: (question: string) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Project | null>(null);
  const [all, setAll] = useState(false);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  function updateRailButtons() {
    const track = rail.current;
    if (!track || all) return;
    setCanScrollLeft(track.scrollLeft > 2);
    setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 2);
  }

  function scrollProjects(direction: -1 | 1) {
    const track = rail.current;
    if (!track) return;
    track.scrollBy({
      left: direction * Math.max(track.clientWidth * 0.82, 280),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(rail.current!);
    function followLink() {
      const match = location.hash.match(/^#(?:case|project)-(.+)$/);
      const item = projects.find(p => p.kind === match?.[1]);
      if (item) setSelected(item);
    }
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", followLink);
    };
  }, []);

  useEffect(() => {
    if (selected) {
      modal.current?.showModal();
      modal.current?.scrollTo(0, 0);
    }
  }, [selected]);

  useEffect(() => {
    if (!visible || paused || selected || all) return;
    const track = rail.current!;
    const timer = window.setInterval(() => {
      if (document.hidden || track.matches(":focus-within") ||
          (matchMedia("(hover:hover)").matches && track.matches(":hover"))) return;
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      const next = Array.from(track.children).find(child =>
        (child as HTMLElement).offsetLeft > track.scrollLeft + 4) as HTMLElement | undefined;
      track.scrollTo({ left: end ? 0 : next?.offsetLeft, behavior: end ? "instant" : "smooth" });
    }, 3800);
    return () => clearInterval(timer);
  }, [visible, paused, selected, all]);

  useEffect(() => {
    if (all) return;
    updateRailButtons();
    window.addEventListener("resize", updateRailButtons);
    return () => window.removeEventListener("resize", updateRailButtons);
  }, [all, visible]);

  function close() {
    setSelected(null);
    if (/^#(case|project)-/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
  }

  const study = selected && caseStudies[selected.kind];
  return (
    <section className="work-section section-shell section-pad mx-auto" id="work" aria-labelledby="work-title">
      <div className={Styles.intro}>
        <div>
          <p className="eyebrow section-kicker"><span>01</span> SELECTED WORK</p>
          <h2 id="work-title">Project timeline<span>.</span></h2>
        </div>
        <div className={Styles.toolbar}>
          <label>
            <select aria-label="Open a project" data-quest="browse" value=""
              onChange={e => setSelected(projects[Number(e.target.value)])}>
              <option value="" disabled>Jump to project</option>
              {projects.map((p,i) => <option key={p.kind} value={i}>{p.number} / {p.name}</option>)}
            </select>
            <ChevronDown aria-hidden="true"/>
          </label>
          <button onClick={() => setAll(!all)} data-quest="browse">{all ? "Timeline" : "Show all " + projects.length}</button>
          {!all && <>
            <button className={Styles.railButton} aria-label="Previous projects" disabled={!canScrollLeft}
              onClick={() => scrollProjects(-1)}>
              <ChevronLeft aria-hidden="true"/>
            </button>
            <button className={Styles.railButton} aria-label="Next projects" disabled={!canScrollRight}
              onClick={() => scrollProjects(1)}>
              <ChevronRight aria-hidden="true"/>
            </button>
          </>}
          {!all && <button aria-label={paused ? "Play timeline" : "Pause timeline"} onClick={() => setPaused(!paused)}>
            {paused ? <Play/> : <Pause/>}
          </button>}
        </div>
      </div>
      <div id="work-browser" ref={rail} className={all ? Styles.grid : Styles.rail}
        onScroll={updateRailButtons} onTouchMove={() => setPaused(true)}>
        {projects.map(p => <button key={p.kind} className={Styles.entry} data-quest="report"
          aria-haspopup="dialog" onClick={() => setSelected(p)}>
          <small>{p.number} / {p.category}</small>
          <span className={Styles.image}><img src={cover(p)} loading="lazy" alt="" width="960" height="640"/></span>
          <strong>{p.name} <ArrowUpRight/></strong>
          <span>{p.summary}</span>
        </button>)}
      </div>
      <dialog className={Styles.modal} ref={modal} aria-labelledby="project-title" onClose={close}
        onClick={event => { if (event.target === event.currentTarget) modal.current?.close(); }}>
        {selected && <article>
          <button className={Styles.dismiss} aria-label="Close project" onClick={() => modal.current?.close()}><X/></button>
          <img src={cover(selected)} alt=""/>
          <div className={Styles.body}>
            <small>{selected.category}</small>
            <h3 id="project-title">{selected.name}</h3>
            <p>{selected.description}</p>
            {selected.status && <p>{selected.status}</p>}
            <div className="tag-list">{selected.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
            {study && <>
              <h4>The challenge</h4><p>{study.challenge}</p>
              <h4>My approach</h4><p>{study.approach}</p>
              <h4>The outcome</h4><p>{study.outcome}</p>
            </>}
            <div className={Styles.links}>
              <button onClick={() => { modal.current?.close(); onAsk(`Tell me about ${selected.name}.`); }}>
                Ask about this project <MessageCircle/>
              </button>
              {selected.links.demo && selected.kind !== "career-assistant" && <a href={selected.links.demo} target="_blank" rel="noreferrer">Demo <ArrowUpRight/></a>}
              {selected.links.source && <a href={selected.links.source} target="_blank" rel="noreferrer">Source <ArrowUpRight/></a>}
              <a href={`#case-${selected.kind}`}>Permalink</a>
            </div>
          </div>
        </article>}
      </dialog>
    </section>
  );
}
