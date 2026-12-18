import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Braces, Code2, Database, Cloud, Network, ShieldCheck, BrainCircuit, PanelsTopLeft, Coffee, Boxes, GitBranch, Terminal, Globe, Cpu, TestTube2, Server, Workflow } from "lucide-react";
import Styles from "./AboutSection.module.scss";

const skillGroups = [
  {
    name: "LANGUAGES",
    skills: ["Java", "Python", "C/C++", "JavaScript", "TypeScript", "SQL"],
  },
  {
    name: "FRONTEND",
    skills: ["JavaScript", "TypeScript", "React", "Angular", "React Query", "Zustand", "HTML/CSS"],
  },
  {
    name: "BACKEND",
    skills: ["Spring Boot", "Spring WebFlux", "FastAPI", "REST APIs", "WebClient", "Flux", "CompletableFuture", "JDBC", "Hibernate", "Hibernate Envers", "Camunda BPMN", "Flask"],
  },
  {
    name: "DATABASES",
    skills: ["MySQL", "PostgreSQL", "AWS Aurora PostgreSQL", "MongoDB"],
  },
  {
    name: "CLOUD & DEVOPS",
    skills: ["AWS EC2", "S3", "Lambda", "RDS", "Jenkins", "Terraform", "Docker", "CI/CD", "Git", "Postman", "IntelliJ"],
  },
  {
    name: "ARCHITECTURE & ENGINEERING",
    skills: ["Microservices", "Hexagonal architecture", "Workflow automation", "RBAC", "Audit trails", "Schema management", "API integration", "Async programming", "Code reviews"],
  },
  {
    name: "TESTING",
    skills: ["JUnit", "Mockito", "Jest"],
  },
  {
    name: "ML & SPECIALIZED",
    skills: ["Agentic AI", "RAG", "Computer vision", "NLP", "OpenCV", "YOLO", "CNN", "Tesseract OCR", "Cosine similarity", "PyQt5", "PyQtWebEngine", "PyCaret", "Streamlit", "AutoVIZ", "AWS Transcribe", "Redis-queue", "Celery", "Socket programming"],
  },
];

const skillIcons = [Braces, PanelsTopLeft, Code2, Database, Cloud, Network, ShieldCheck, BrainCircuit];
const getSkillIcon = (skill: string) => {
  const value = skill.toLowerCase();
  if (value.includes("java")) return Coffee;
  if (value.includes("python") || value.includes("ai") || value.includes("ml") || value.includes("rag") || value.includes("vision") || value.includes("nlp") || value.includes("opencv") || value.includes("yolo") || value.includes("cnn") || value.includes("ocr")) return BrainCircuit;
  if (value.includes("mysql") || value.includes("postgres") || value.includes("mongo") || value.includes("aurora") || value.includes("sql") || value.includes("jdbc") || value.includes("hibernate") || value.includes("redis")) return Database;
  if (value.includes("aws") || value.includes("cloud") || value.includes("s3") || value.includes("lambda") || value.includes("rds") || value.includes("terraform")) return Cloud;
  if (value.includes("docker") || value.includes("container")) return Boxes;
  if (value.includes("git") || value.includes("ci/cd") || value.includes("jenkins")) return GitBranch;
  if (value.includes("spring") || value.includes("api") || value.includes("webflux") || value.includes("webclient") || value.includes("fastapi") || value.includes("flask") || value.includes("rest")) return Server;
  if (value.includes("react") || value.includes("angular") || value.includes("html") || value.includes("css") || value.includes("frontend") || value.includes("zustand") || value.includes("query")) return PanelsTopLeft;
  if (value.includes("microservice") || value.includes("architecture") || value.includes("workflow") || value.includes("camunda") || value.includes("bpmn") || value.includes("automation")) return Workflow;
  if (value.includes("test") || value.includes("junit") || value.includes("mockito") || value.includes("jest")) return TestTube2;
  if (value.includes("security") || value.includes("rbac") || value.includes("audit")) return ShieldCheck;
  if (value.includes("socket") || value.includes("celery") || value.includes("queue") || value.includes("streamlit") || value.includes("pyqt") || value.includes("transcribe")) return Cpu;
  if (value.includes("c/c++") || value.includes("javascript") || value.includes("typescript") || value.includes("python") || value.includes("code")) return Terminal;
  if (value.includes("postman") || value.includes("intellij")) return Globe;
  return Code2;
};
const skillEvidence = [
  { label: "See the performance project", href: "#project-performance" },
  { label: "See the workflow platform", href: "#project-workflow" },
  { label: "See the workflow platform", href: "#project-workflow" },
  { label: "See the performance project", href: "#project-performance" },
  { label: "Explore my experience", href: "#experience" },
  { label: "See the workflow platform", href: "#project-workflow" },
  { label: "Explore my experience", href: "#experience" },
  { label: "See repository intelligence", href: "#project-repository-intelligence" },
];

const skillDescriptions = [
  "The languages behind the ideas, from quick prototypes to production systems.",
  "Interfaces built to make complex workflows feel clear and intuitive.",
  "Services and APIs that keep demanding applications moving.",
  "Storing, querying, and shaping the data applications depend on.",
  "The infrastructure and delivery tools that take software into the world.",
  "Patterns and practices for systems designed to evolve.",
  "A thoughtful safety net for reliable, maintainable code.",
  "Exploring intelligent systems, visual computing, and useful automation.",
];

const radarAxes = ["Backend", "Frontend", "AI / ML", "Cloud", "Databases", "Architecture"];
const radarSkillGroups = [2, 1, 7, 4, 3, 5];
const profiles = [
  { name: "Full stack", focus: [0, 1, 3, 4, 5], description: "Building connected experiences from interface to infrastructure." },
  { name: "Backend", focus: [0, 3, 4, 5], description: "Designing services, workflows, and systems that scale." },
  { name: "AI / ML", focus: [2, 0, 4], description: "Applying intelligent tools to practical, real-world problems." },
];
const radarPoint = (index: number, radius: number) => {
  const angle = (Math.PI * 2 * index) / radarAxes.length - Math.PI / 2;
  return [200 + Math.cos(angle) * radius, 200 + Math.sin(angle) * radius];
};
const radarPolygon = (radius: number) => radarAxes.map((_, index) => radarPoint(index, radius).join(",")).join(" ");

export default function AboutSection() {
  return (
    <section
      className={`about-section section-shell section-pad mx-auto ${Styles.section}`}
      id="about"
      aria-labelledby="about-title"
    >
      <div className={Styles.aboutCard}>
      <div className={`about-intro ${Styles.intro}`} data-reveal>
        <p className="eyebrow section-kicker"><span>05</span> A LITTLE ABOUT ME</p>
        <h2 id="about-title">Curious by nature.<br /><span>Engineer by craft.</span></h2>
        <p>
          I’m a software engineer in Bengaluru with 3+ years of experience building
          enterprise full-stack systems. I enjoy taking messy, time-consuming
          problems and turning them into clear, maintainable software, from
          workflow platforms and backend performance to useful developer tools.
        </p>
        <p>
          I care about thoughtful architecture, measurable outcomes, and making
          complex systems easier for the people who depend on them.
        </p>
        <a
          className={`text-link ${Styles.resumeLink}`}
          href={`${import.meta.env.BASE_URL}resume.pdf`}
          target="_blank"
          rel="noreferrer"
        >
          View my resume <ArrowDownToLine aria-hidden="true" />
        </a>
        <a className="text-link" href="https://www.linkedin.com/in/namanbansa1" target="_blank" rel="noreferrer">
          Connect on LinkedIn <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <div className={`about-details ${Styles.details}`} data-reveal>
        <div className="education-block">
          <p className="eyebrow detail-label">EDUCATION / 01</p>
          <div className="education-item">
            <h3>Thapar Institute of Engineering &amp; Technology</h3>
            <p>B.E. Electronics Instrumentation &amp; Control Engineering <span>·</span> 2019–2023 <span>·</span> CGPA 8.14</p>
          </div>
          <div className={Styles.earlierEducation}>
            <p>S.D. Public School, Narwana <span>·</span> Class XII, 75.67% (2018–2019)</p>
            <p>Maharaja Agarsain Public School, New Delhi <span>·</span> Class X, 8.8 CGPA (2016–2017)</p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

export function SkillsSection() {
  const [activeSkill, setActiveSkill] = useState(0);
  const [activeProfile, setActiveProfile] = useState(0);
  const profile = profiles[activeProfile];
  const [activeField, setActiveField] = useState(0);
  const fieldSkills = skillGroups[radarSkillGroups[activeField]];
  const selected = skillGroups[activeSkill];
  return (
    <section id="skills" className={`section-shell mx-auto ${Styles.skills}`} aria-label="Skills and player stats">
        <div className={Styles.skillsHeading}>
          <div>
            <p className="eyebrow detail-label">03 / SKILL TREE</p>
            <h3>Built for <span>the challenge.</span></h3>
          </div>
          <p>Explore the disciplines, tools, and real work behind the craft.</p>
        </div>
        <div className={Styles.skillTree}>
          <div className={Styles.treeHeader}><span>CAPABILITY INDEX</span><span>SELECT A DISCIPLINE TO EXPLORE </span></div>
          <div className={Styles.treeDetail} id="skill-detail" aria-live="polite">
            <div className={Styles.treeDetailIntro}>
              <p className={Styles.treeDetailLabel}>DISCIPLINE / {String(activeSkill + 1).padStart(2, "0")}</p>
              <h4>{selected.name}</h4>
              <p>{skillDescriptions[activeSkill]}</p>
              <a href={skillEvidence[activeSkill].href}>{skillEvidence[activeSkill].label} <ArrowUpRight aria-hidden="true" /></a>
            </div>
            <div className={Styles.treeInventory}>
              <div className={Styles.inventoryHeader}><span>SKILL INVENTORY</span><span>{selected.skills.length} ITEMS</span></div>
              <ul>{selected.skills.map((skill, index) => {
                const Icon = getSkillIcon(skill);
                return <li key={skill}><Icon aria-hidden="true" /><span>{String(index + 1).padStart(2, "0")}</span>{skill}</li>;
              })}</ul>
            </div>
          </div>
          <div className={Styles.treeGrid} aria-label="Skill disciplines">
            {skillGroups.map((group, index) => {
              const Icon = skillIcons[index];
              return <button type="button" key={group.name} className={`${Styles.treeNode} ${activeSkill === index ? Styles.treeNodeActive : ""}`}
                aria-pressed={activeSkill === index} data-quest="skills" aria-controls="skill-detail" onClick={() => setActiveSkill(index)}>
                <span className={Styles.treeNodeTop}><Icon aria-hidden="true" /><span>{String(index + 1).padStart(2, "0")}</span></span>
                <strong>{group.name}</strong>
                <span className={Styles.treePreview}>{group.skills.slice(0, 3).join(" \u00b7 ")}</span>
                <span className={Styles.treeCount}>{group.skills.length} SKILLS <ArrowUpRight aria-hidden="true" /></span>
              </button>;
            })}
          </div>
        </div>
        <div className={Styles.playerStats} id="player-stats">
          <div className={Styles.statsHeading}><div><p className="eyebrow detail-label">PLAYER STATS / 001</p><h3>Choose your <span>perspective.</span></h3></div><p>A different way to explore the skills behind the work.</p></div>
        <div className={Styles.radarCard}>
          <div className={Styles.radarHeader}>
            <div className={Styles.playerIdentity}>
              <img src={`${import.meta.env.BASE_URL}naman-avatar.png`} alt="" />
              <div><span>CHARACTER PROFILE / 001</span><strong>NAMAN BANSAL</strong></div>
            </div>
            <span className={Styles.radarStatus}><i /> PROFILE ONLINE</span>
          </div>
          <div className={Styles.radarContent}>
            <div className={Styles.radarIntro}>
              <p className={Styles.radarEyebrow}>SELECT YOUR VIEW</p>
              <h4>One engineer.<br /><span>Many capabilities.</span></h4>
              <p>Explore the different disciplines I bring to the table.</p>
              <div className={Styles.profileButtons} aria-label="Engineering profiles">
                {profiles.map((item, index) => <button type="button" key={item.name}
                  data-quest="stats" aria-pressed={activeProfile === index} onClick={() => { setActiveProfile(index); setActiveField(item.focus[0]); }}>{item.name}</button>)}
              </div>
              <div className={Styles.profileInfo} aria-live="polite"><span>ACTIVE PROFILE</span><strong>{profile.name}</strong><p>{profile.description}</p></div>
              <div className={Styles.fieldDetails} aria-live="polite">
                <span>FIELD / {radarAxes[activeField].toUpperCase()}</span>
                <p>{skillDescriptions[radarSkillGroups[activeField]]}</p>
                <ul>{fieldSkills.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
              </div>
            </div>
            <div className={Styles.radarVisual}>
              <svg viewBox="0 0 400 400" role="img" aria-label={`${profile.name} profile highlights ${profile.focus.map(index => radarAxes[index]).join(", ")}. Select a field below to see its technologies.`}>
                {[45, 90, 135].map(radius => <polygon key={radius} points={radarPolygon(radius)} className={Styles.radarGrid} />)}
                {radarAxes.map((axis, index) => {
                  const [x, y] = radarPoint(index, 135);
                  return <line key={axis} x1="200" y1="200" x2={x} y2={y} className={Styles.radarGrid} />;
                })}
                <polygon key={profile.name} points={radarAxes.map((_, index) => radarPoint(index, profile.focus.includes(index) ? 125 : 55).join(",")).join(" ")} className={Styles.radarShape} />
                {radarAxes.map((axis, index) => {
                  const [x, y] = radarPoint(index, profile.focus.includes(index) ? 125 : 55);
                  const [lx, ly] = radarPoint(index, 171);
                  const focused = profile.focus.includes(index);
                  return <g key={axis}>
                    <circle cx={x} cy={y} r={activeField === index ? 7 : focused ? 5 : 3} className={focused ? Styles.radarNodeActive : Styles.radarNode} />
                    <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className={focused ? Styles.radarLabelActive : Styles.radarLabel}>{axis}</text>
                  </g>;
                })}
                <circle cx="200" cy="200" r="4" className={Styles.radarNodeActive} />
              </svg>
              <div className={Styles.fieldButtons} aria-label="Explore skills by field">
                {radarAxes.map((axis, index) => <button type="button" key={axis}
                  data-quest="stats" aria-pressed={activeField === index} onClick={() => setActiveField(index)}>{axis}</button>)}
              </div>
              <p>Shape highlights the selected profile's focus areas, not proficiency scores.</p>
            </div>
          </div>
        </div>
        </div>

    </section>
  );
}
