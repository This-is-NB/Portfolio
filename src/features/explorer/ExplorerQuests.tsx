import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { rewardEvent, rewardOrigin } from "./rewardAction";
import { Award, CheckCircle2, Circle, Sparkles, X } from "lucide-react";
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
  const {done, active, earn, flights, collect} = useQuestProgress(quests, "naman-portfolio-explorer-v1", true);
  const dialog = useRef<HTMLDialogElement>(null);
  const trackerRef = useRef<HTMLButtonElement>(null);
  const flightElements = useRef(new Map<number, HTMLSpanElement>());
  const animations = useRef(new Map<number, Animation>());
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
    const target = trackerRef.current?.querySelector(`.${S.progress}`)?.getBoundingClientRect();
    if (!target) {
      flights.forEach(flight => collect(flight.token));
      return;
    }

    flights.forEach(flight => {
      if (animations.current.has(flight.token)) return;
      const element = flightElements.current.get(flight.token);
      if (!element) {
        collect(flight.token);
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        collect(flight.token);
        return;
      }

      const destinationX = target.left + target.width / 2;
      const destinationY = target.top + target.height / 2;
      const deltaX = destinationX - flight.origin.x;
      const deltaY = destinationY - flight.origin.y;
      try {
        const animation = element.animate([
          { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
          {
            transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.18)`,
            opacity: .9,
          },
        ], {
          duration: 720,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "forwards",
        });
        const finishFlight = () => {
          animation.onfinish = null;
          animation.oncancel = null;
          animations.current.delete(flight.token);
          flightElements.current.delete(flight.token);
          collect(flight.token);
        };
        animations.current.set(flight.token, animation);
        animation.onfinish = finishFlight;
        animation.oncancel = finishFlight;
      } catch {
        collect(flight.token);
      }
    });
  }, [collect, flights]);

  useEffect(() => () => {
    animations.current.forEach(animation => {
      animation.onfinish = null;
      animation.oncancel = null;
      animation.cancel();
    });
    animations.current.clear();
    flightElements.current.clear();
  }, []);

  useEffect(() => {
    function onAction(event: Event) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      const id = link ? linkQuest(link) : event.target.closest<HTMLElement>("[data-quest]")?.dataset.quest;
      if (event.target instanceof HTMLSelectElement && event.type !== "change") return;
      if (id && quests.some(q => q.id === id)) {
        const source = link ?? event.target.closest<HTMLElement>("[data-quest]") ?? event.target;
        earn(id, rewardOrigin(source));
      }
    }
    const onReward = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      const quest = quests.find(item => item.id === id);
      const source = (quest?.watch && document.querySelector(quest.watch))
        ?? (quest?.target && document.getElementById(quest.target));
      earn(id, source ? rewardOrigin(source) : undefined);
    };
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
    }} ref={trackerRef}>
      <span>Lv {level} <span className={S.label}>{rank}</span> · {xp} XP<i className={S.progress}><b style={{width: progress*100+"%"}} /></i></span>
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
    {createPortal(<>
      <div className={S.flights} aria-hidden="true">
        {flights.map(flight => {
          const item = quests.find(q => q.id === flight.id);
          return <span
            key={flight.token}
            className={S.flight}
            ref={element => {
              if (element) flightElements.current.set(flight.token, element);
              else flightElements.current.delete(flight.token);
            }}
            style={{ left: flight.origin.x, top: flight.origin.y }}
          ><Sparkles />+{item?.xp ?? 0} XP</span>;
        })}
      </div>
      <div role="status" className={S.notice}>{reward && <div key={active}>
      <Award/><span><small>Quest complete · +{reward.xp} XP</small>{reward.title}
        {reward.badge && <small>Badge earned · {reward.badge}</small>}
        {levelAt(after) !== levelAt(after-reward.xp) && <small>Level up · {levelAt(after)} · {levels[levelAt(after)-1][1]}</small>}
      </span>
      </div>}</div>
    </>, document.body)}
  </>;
}
