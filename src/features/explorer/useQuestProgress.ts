import { useCallback, useEffect, useRef, useState } from "react";

type Quest = { id: string; watch?: string };
function restore(quests: Quest[], key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return quests.filter(q => Array.isArray(saved) && saved.includes(q.id)).map(q => q.id);
  } catch { return []; }
}
export function useQuestProgress(quests: Quest[], key: string) {
  const [done, setDone] = useState(() => restore(quests,key));
  const [queue, setQueue] = useState<string[]>([]);
  const earn = useCallback((id:string) => {
    setDone(prev => prev.includes(id) ? prev : [...prev,id]);
  },[]);
  const previous = useRef(done);
  useEffect(() => {
    const added = done.filter(id => !previous.current.includes(id));
    previous.current = done;
    if (!added.length) return;
    setQueue(q => [...q,...added]);
    try { localStorage.setItem(key, JSON.stringify(done)); } catch { /* Session only */ }
  },[done,key]);
  // Keep outbound-link rewards queued until the visitor comes back.
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  const active = visible ? queue[0] : "";
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setQueue(q => q.slice(1)), 2800);
    return () => clearTimeout(timer);
  },[active]);
  useEffect(() => {
    const cleanups = quests.filter(q => q.watch).map(q => {
      const heading = document.querySelector(q.watch!);
      if (!heading) return () => {};
      let timer:number;
      const observer = new IntersectionObserver(([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= .5) timer = window.setTimeout(() => {
          earn(q.id);
          observer.disconnect();
        },950);
      },{threshold:.5,rootMargin:"-105px 0px 0px"});
      observer.observe(heading);
      return () => { observer.disconnect(); clearTimeout(timer); };
    });
    return () => cleanups.forEach(fn => fn());
  },[earn,quests]);
  return {done, active, earn};
}
