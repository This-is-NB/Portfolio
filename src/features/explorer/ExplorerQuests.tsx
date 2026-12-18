import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { rewardEvent } from "./rewardAction";
import { Award, CheckCircle2, Circle, X } from "lucide-react";
import { useQuestProgress } from "./useQuestProgress";
import S from "./ExplorerQuests.module.scss";

const quests = [
  { id: "work", title: "Explore selected work", watch: "#work-title", xp: 100 },
  { id: "browse", title: "Show all projects or jump to one", target: "work-browser", xp: 50 },
  { id: "report", title: "Open a project breakdown", target: "work-browser", xp: 75, badge: "Investigator" },
  { id: "experience", title: "Trace the career timeline", watch: "#experience-title", xp: 100 },
  { id: "about", title: "Meet the engineer", watch: "#about-title", xp: 100 },
  { id: "skills", title: "Select a skill group", xp: 50 },
  { id: "stats", title: "Try a player profile or field", target: "player-stats", xp: 75, badge: "Analyst" },
  { id: "recognition", title: "Discover the milestones", watch: "#recognition h2", xp: 100 },
  { id: "contact", title: "Reach the contact section", watch: "#contact-title", xp: 50, badge: "Connector" },
  { id: "chat", title: "Open the AI assistant", target: "open-chat", xp: 25 },
  { id: "question", title: "Ask the AI a question", target: "open-chat", xp: 100, badge: "Curious mind" },
  { id: "followup", title: "Ask a second question in the same chat", target: "open-chat", xp: 75 },
  { id: "summon", title: "Summon Mini Naman", xp: 50, badge: "Sidekick" },
  { id: "flip", title: "Tap the lanyard card to flip it", target: "lanyard", xp: 75 },
  { id: "drag", title: "Drag the lanyard card", target: "lanyard", xp: 100, badge: "In motion" },
  { id: "resume", title: "Open my resume", target: "about", xp: 75 },
  { id: "linkedin", title: "Visit my LinkedIn profile", target: "contact", xp: 75, badge: "Networker" },
  { id: "github", title: "Visit my GitHub profile", target: "contact", xp: 50 },
  { id: "email", title: "Start an email conversation", target: "contact", xp: 75 },
  { id: "copy", title: "Copy my email address", target: "contact", xp: 25 },
  { id: "source", title: "Open the Source link on a project", target: "project-browser", xp: 50, badge: "Code reader" },
];
const total = (ids: string[]) => quests.reduce((n,q) => n + (ids.includes(q.id) ? q.xp : 0), 0);
const max = total(quests.map(q => q.id));
const levels = [
  [0, "Visitor"], [100, "Scout"], [200, "Explorer"], [400, "Specialist"],
  [700, "Pathfinder"], [950, "Navigator"], [1200, "Expert"], [max, "Legend"],
] as const;
const levelAt = (xp: number) => levels.filter(([threshold]) => xp >= threshold).length;

function linkQuest(link: HTMLAnchorElement) {
  if (link.pathname.endsWith("/resume.pdf")) return "resume";
  if (link.hostname === "www.linkedin.com") return "linkedin";
  if (link.hostname === "github.com") return link.closest("#work") ? "source" : "github";
  if (link.protocol === "mailto:" || link.hostname === "mail.google.com") return "email";
}

export default function ExplorerQuests({closeMenu}: {closeMenu: () => void}) {
  const {done, active, earn} = useQuestProgress(quests, "naman-portfolio-explorer-v1");
  const dialog = useRef<HTMLDialogElement>(null);
  const [completed, setCompleted] = useState(false);
  const xp = total(done);
  const level = levelAt(xp);
  const [start, rank] = levels[level - 1];
  const next = levels[level]?.[0];
  const progress = next ? (xp - start) / (next - start) : 1;
  const shown = quests.filter(q => done.includes(q.id) === completed);
  const badges = quests.filter(q => q.badge && done.includes(q.id));
  const reward = quests.find(q => q.id === active);
  const after = total(done.slice(0,done.indexOf(active)+1));

  useEffect(() => {
    function onAction(event: Event) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      const id = link ? linkQuest(link) : event.target.closest<HTMLElement>("[data-quest]")?.dataset.quest;
      if (event.target instanceof HTMLSelectElement && event.type !== "change") return;
      if (id && quests.some(q => q.id === id)) earn(id);
    }
    const onReward = (event: Event) => earn((event as CustomEvent<string>).detail);
    document.addEventListener(rewardEvent, onReward);
    document.addEventListener("click", onAction);
    document.addEventListener("change", onAction);
    return () => {
      document.removeEventListener(rewardEvent, onReward);
      document.removeEventListener("click", onAction);
      document.removeEventListener("change", onAction);
    };
  }, [earn]);

  return <>
    <button className={S.tracker} aria-haspopup="dialog" onClick={() => {
      closeMenu();
      setCompleted(done.length === quests.length);
      dialog.current?.showModal();
    }}>
      <span>Lv {level} <span className={S.label}>{rank}</span> · {xp} XP<i><b style={{width: progress*100+"%"}} /></i></span>
      <span><Award aria-label="Badges"/>{badges.length}<span className={S.label}> badges</span></span>
      <span>Quests {done.length}/{quests.length}</span>
    </button>
    <dialog className={S.log} ref={dialog} aria-labelledby="quest-title">
      <button className={S.close} aria-label="Close quest log" onClick={() => dialog.current?.close()}><X/></button>
      <small>Level {level} · {rank} · {xp} XP</small>
      <h2 id="quest-title">Quest log</h2>
      <p>{next ? (next-xp)+" XP to level "+(level+1)+" · "+levels[level][1] : "All quests complete · Maximum level"}</p>
      <div className={S.meter} aria-hidden="true">{levels.map(([threshold,name]) =>
        <i key={name} className={xp >= threshold ? S.lit : undefined}/>)}</div>
      <div className={S.tabs}>
        <button aria-pressed={!completed} onClick={() => setCompleted(false)}>Pending · {quests.length-done.length}</button>
        <button aria-pressed={completed} onClick={() => setCompleted(true)}>Completed · {done.length}</button>
      </div>
      <div key={String(completed)} className={S.list}>
        {!shown.length && <p>{completed ? "Complete a quest to see it here." : "You've completed every quest!"}</p>}
        {shown.map(q => {
          const destination = q.target ?? q.id;
          const launch = destination === "open-chat" || destination === "summon";
          const content = <>
            {completed ? <CheckCircle2 aria-label="Completed"/> : <Circle aria-label="Pending"/>}
            <span>{q.title}{q.badge && <small>{completed ? "Earned" : "Unlock"} · {q.badge}</small>}</span>
            <strong>{completed ? "" : "+"}{q.xp} XP</strong>
          </>;
          if (completed) return <div key={q.id} className={S.done}>{content}</div>;
          return <a key={q.id} href={"#"+destination} onClick={event => {
            dialog.current?.close();
            if (launch) {
              event.preventDefault();
              document.getElementById(destination)?.click();
            }
          }}>{content}</a>;
        })}
      </div>
    </dialog>
    {createPortal(<div role="status" className={S.notice}>{reward && <div key={active}>
      <Award/><span><small>Quest complete · +{reward.xp} XP</small>{reward.title}
        {reward.badge && <small>Badge earned · {reward.badge}</small>}
        {levelAt(after) !== levelAt(after-reward.xp) && <small>Level up · {levelAt(after)} · {levels[levelAt(after)-1][1]}</small>}
      </span>
    </div>}</div>, document.body)}
  </>;
}
