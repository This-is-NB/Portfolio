import { useRef } from "react";
import { useQuestProgress } from "../../features/explorer/useQuestProgress";
import { Award, Check, ScrollText, Sparkles, X } from "lucide-react";

const quests = [
  { id:"arrival", target:"gate", title:"Enter the portal", xp:25 },
  { id:"archive", target:"projects", title:"Visit the project archive", xp:50 },
  { id:"inspect", target:"projects", title:"Open a project report", xp:100, badge:"Investigator" },
  { id:"switch", target:"projects", title:"Switch projects", xp:50 },
  { id:"skill", target:"abilities", title:"Select an ability", xp:75, badge:"Spellcaster" },
  { id:"history", target:"journey", title:"Read the career timeline", xp:50 },
  { id:"honors", target:"titles", title:"Visit the Hall of Titles", xp:50 },
  { id:"exit", target:"connect", title:"Reach the contact portal", xp:100, badge:"Gatekeeper" },
];
const key = "nb-realm-v1";
const rank = (xp:number) => xp >= 500 ? "Legend" : xp >= 300 ? "Knight" : xp >= 100 ? "Scout" : "Traveler";
const total = (ids:string[]) => quests.reduce((n,q) => n + (ids.includes(q.id) ? q.xp : 0),0);

const triggers = quests.map(q => ({
  id: q.id,
  watch: ["inspect","switch","skill"].includes(q.id) ? undefined : "#"+q.target+" [data-watch]",
}));

export function useQuests() {
  return useQuestProgress(triggers, key);
}

export function Tracker({done,active}: Pick<ReturnType<typeof useQuests>,"done"|"active">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const xp = total(done);
  const reward = quests.find(q => q.id === active);
  const after = total(done.slice(0,done.indexOf(active)+1));
  const badges = quests.filter(q => q.badge && done.includes(q.id));
  return <>
    <button className="tracker" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
      <span>{rank(xp)} · {xp} XP<progress max="500" value={xp}/></span>
      <Award/>{badges.length} badges <ScrollText/> Quests {done.length}/{quests.length}
    </button>
    <dialog ref={dialog} aria-label="Quest log">
      <button className="closeLog" aria-label="Close quests" onClick={() => dialog.current?.close()}><X/></button>
      <small>{rank(xp)} · {xp} / 500 XP</small>
      <h2>Quest log</h2>
      <p>Pause at each destination or use its controls. Collect three badges and reach 500 XP for Legend.</p>
      {quests.map(q => <a key={q.id} href={"#"+q.target} onClick={() => dialog.current?.close()}>
        {done.includes(q.id) ? <Check aria-label="Completed"/> : <Sparkles/>}
        <span>{q.title}{q.badge && <small>{q.badge} badge</small>}</span>
        <b>{done.includes(q.id) ? "✓" : "+"}{q.xp} XP</b>
      </a>)}
    </dialog>
    <div role="status" className="notice">{reward && <div key={active}>
      <Award/><span><small>Quest complete · +{reward.xp} XP</small>{reward.title}
      {reward.badge && <small>Badge unlocked · {reward.badge}</small>}
      {rank(after) !== rank(after-reward.xp) && <small>Rank up · {rank(after)}</small>}</span>
    </div>}</div>
  </>;
}
