import { useCallback, useEffect, useRef, useState } from "react";
import { rewardOrigin } from "./rewardAction";

type Quest = { id: string; watch?: string };
type Point = { x: number; y: number };
type RewardFlight = { id: string; token: number; origin: Point };

function restore(quests: Quest[], key: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "[]");
    return quests.filter(q => Array.isArray(saved) && saved.includes(q.id)).map(q => q.id);
  } catch { return []; }
}
export function useQuestProgress(quests: Quest[], key: string, animateRewards = false) {
  const [done, setDone] = useState(() => restore(quests,key));
  const [queue, setQueue] = useState<string[]>([]);
  const [flights, setFlights] = useState<RewardFlight[]>([]);
  const completed = useRef(new Set(done));
  const pending = useRef(new Set<string>());
  const nextToken = useRef(0);
  const flightByToken = useRef(new Map<number, RewardFlight>());
  const earn = useCallback((id: string, origin?: Point) => {
    if (completed.current.has(id) || pending.current.has(id)) return;
    if (!animateRewards) {
      completed.current.add(id);
      setDone(prev => [...prev, id]);
      return;
    }

    pending.current.add(id);
    const flight = {
      id,
      token: ++nextToken.current,
      origin: origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    };
    flightByToken.current.set(flight.token, flight);
    setFlights(prev => [...prev, flight]);
  }, [animateRewards]);
  const collect = useCallback((token: number) => {
    const flight = flightByToken.current.get(token);
    if (!flight) return;
    flightByToken.current.delete(token);
    pending.current.delete(flight.id);
    completed.current.add(flight.id);
    setDone(prev => prev.includes(flight.id) ? prev : [...prev, flight.id]);
    setFlights(prev => prev.filter(item => item.token !== token));
  }, []);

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
          earn(q.id, rewardOrigin(heading));
          observer.disconnect();
        },950);
      },{threshold:.5,rootMargin:"-105px 0px 0px"});
      observer.observe(heading);
      return () => { observer.disconnect(); clearTimeout(timer); };
    });
    return () => cleanups.forEach(fn => fn());
  },[earn,quests]);
  return {done, active, earn, flights, collect};
}
