import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Swords, Database, Brain, Cloud, Code, Network, Shield } from "lucide-react";
import { projects } from "../../features/work/data/projects";
import { Tracker, useQuests } from "./Quests";
import "./realm.scss";

const abilities = [
  ["Backend", Code, "Java 21 · Spring Boot · Camunda", 0],
  ["AI agents", Brain, "Python · MCP · Tree-sitter", 2],
  ["Databases", Database, "PostgreSQL · SQL · JDBC", 1],
  ["Cloud", Cloud, "AWS · Docker · Jenkins", 10],
  ["Frontend", Network, "React · TypeScript · GSAP", 5],
  ["Vision", Shield, "OpenCV · CNN · YOLO", 11],
] as const;
const honors = [
  ["2023", "JPMC Gremmy", "Fastest and most successful project go-live"],
  ["2023", "AWS DeepRacer", "Second in India · represented JPMC at AWS Global Summit"],
  ["2022", "Walmart Converge", "Top three finalist with ML Made Easy"],
  ["2022", "Code for Good", "Winning team lead · JPMorgan Chase"],
];
const sections = ["Projects","Abilities","Journey","Titles","Connect"];
const resume = import.meta.env.BASE_URL+"resume.pdf";

export default function Realm() {
  const {done,active,earn} = useQuests();
  const [index,setIndex] = useState(0);
  const [expanded,setExpanded] = useState(false);
  const [skill,setSkill] = useState(0);
  const project = projects[index];
  function choose(i:number) {
    if (i !== index) earn("switch");
    setIndex(i);
    setExpanded(false);
  }
  return <div className="realm">
    <header>
      <a className="sigil" href="#gate" aria-label="Home">NB</a>
      <nav>{sections.map(s => <a key={s} href={"#"+s.toLowerCase()}>{s}</a>)}</nav>
      <Tracker done={done} active={active}/>
      <a className="classic" href={import.meta.env.BASE_URL}>Classic ↗</a>
    </header>
    <main>
      <section id="gate">
        <div className="gateArt"/>
        <div className="heroText">
          <small>[ Player identified ]</small>
          <h1 data-watch>Naman<br/>Bansal<em>.</em></h1>
          <strong>Software Engineer II</strong>
          <p>I build enterprise software and AI tools at JPMorgan Chase in Bengaluru.</p>
          <div className="actions"><a href="#projects">Explore projects <Swords/></a><a href={resume}>Résumé <ArrowUpRight/></a></div>
        </div>
      </section>
      <section id="projects">
        <small>01 / Dungeon archives</small>
        <h2 data-watch>Projects</h2>
        <div className="atlas">
          <div className="scene" key={index} style={{backgroundPosition:["33.7% 22.8%","76.3% 47.7%","33.7% 47.7%","76.3% 22.8%"][index%4],filter:"hue-rotate("+Math.floor(index/4)*24+"deg)"}}/>
          <div className="report" aria-live="polite">
            <small>{project.number} / {projects.length} · {project.category}</small>
            <h3>{project.name}</h3>
            <p>{expanded ? project.description : project.summary}</p>
            {expanded && <><small>{project.tags.join(" · ")}</small><p>{project.status}</p>
              {Object.entries(project.links).map(([label,url]) => <a key={label} href={url}>{label} ↗ </a>)}</>}
            <button aria-expanded={expanded} onClick={() => {setExpanded(!expanded); earn("inspect");}}>{expanded ? "Close report −" : "Open report +"}</button>
          </div>
        </div>
        <div className="controls">
          <button aria-label="Previous project" onClick={() => choose((index+projects.length-1)%projects.length)}><ArrowLeft/></button>
          <select aria-label="Choose project" value={index} onChange={e => choose(Number(e.target.value))}>{projects.map((p,i) => <option key={p.kind} value={i}>{p.number} · {p.name}</option>)}</select>
          <button aria-label="Next project" onClick={() => choose((index+1)%projects.length)}><ArrowRight/></button>
        </div>
      </section>
      <section id="abilities">
        <small>02 / Player stats</small>
        <h2>Ability codex</h2>
        <div className="codex">
          <div className="wheel">{abilities.map(([name,Icon],i) =>
            <button key={name} aria-pressed={skill===i} onClick={() => {setSkill(i); earn("skill");}}
              style={{left:50+38*Math.sin(i*Math.PI/3)+"%",top:50-38*Math.cos(i*Math.PI/3)+"%"}}>
              <Icon/>{name}
            </button>)}</div>
          <div aria-live="polite"><small>Selected ability</small><h3>{abilities[skill][0]}</h3>
            <p>{abilities[skill][2]}</p>
            <a href="#projects" onClick={() => choose(abilities[skill][3])}>Explore {projects[abilities[skill][3]].name} ↗</a>
          </div>
        </div>
      </section>
      <section id="journey">
        <small>03 / Evolution</small>
        <h2 data-watch>Career journey</h2>
        <div className="history">
          <div className="portrait"/>
          <div>{[
            ["2026 – Present","Software Engineer II","I lead technical delivery for DART-SEZ at JPMorgan Chase and build tools for coding agents and sprint planning."],
            ["2023 – 2025","Intern → Software Engineer I","At JPMorgan Chase, I cut a 15–16 hour processing job to 2–3 minutes."],
            ["2021 – 2022","Applied ML internships","I worked on computer vision at LinuxWorld and product recommendations and résumé matching at ProductizeTech."],
            ["2019 – 2023","Thapar Institute","B.E. in Electronics Instrumentation & Control Engineering · CGPA 8.14"],
          ].map(([year,title,copy]) => <article key={year}><small>{year}</small><h4>{title}</h4><p>{copy}</p></article>)}</div>
        </div>
      </section>
      <section id="titles">
        <small>04 / Recognition</small>
        <h2 data-watch>Hall of titles</h2>
        <div className="honors">{honors.map(([year,name,detail],i) => <article key={name}>
          <div style={{backgroundPosition:(i%2 ? "35.5%" : "7.7%")+" "+(i<2 ? "27%" : "66.7%")}}/>
          <small>{year}</small><h4>{name}</h4><p>{detail}</p>
        </article>)}</div>
      </section>
      <section id="connect">
        <small>05 / Transmission channel open</small>
        <h2 data-watch>Let’s connect</h2>
        <div className="actions">
          <a href="mailto:namanbansal7274@gmail.com">Email <ArrowUpRight/></a>
          <a href="https://www.linkedin.com/in/namanbansa1">LinkedIn ↗</a>
          <a href="https://github.com/This-is-NB">GitHub ↗</a>
          <a href={resume}>Résumé ↗</a>
        </div>
      </section>
    </main>
  </div>;
}
