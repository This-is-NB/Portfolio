export const rewardEvent = "portfolio:reward";

export function rewardOrigin(element: Element) {
  const section = element.closest<HTMLElement>("section") ?? element;
  const bounds = section.getBoundingClientRect();
  const left = Math.max(bounds.left, 0);
  const right = Math.min(bounds.right, window.innerWidth);
  const top = Math.max(bounds.top, 0);
  const bottom = Math.min(bounds.bottom, window.innerHeight);

  return {
    x: (left < right ? left + right : bounds.left + bounds.right) / 2,
    y: (top < bottom ? top + bottom : bounds.top + bounds.bottom) / 2,
  };
}

export function rewardAction(id: "drag" | "flip" | "chat" | "question" | "followup" | "copy") {
  document.dispatchEvent(new CustomEvent(rewardEvent, { detail: id }));
}
