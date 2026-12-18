export const rewardEvent = "portfolio:reward";

export function rewardAction(id: "drag" | "flip" | "chat" | "question" | "followup" | "copy") {
  document.dispatchEvent(new CustomEvent(rewardEvent, { detail: id }));
}
