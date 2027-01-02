// Cold load and reload only. The CSS timeline in svet.css runs on its own,
// so the headline and CTA never depend on hydration or on WebGL.
export function prepareHomeIntro(homePath: string) {
  return `(${runHomeIntro.toString()})(${JSON.stringify(homePath)});`;
}

function runHomeIntro(homePath: string) {
  const html = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (location.pathname.replace(/\/$/, "") !== homePath.replace(/\/$/, "") || motion.matches || navigation?.type === "back_forward") return;

  html.dataset.entrance = "running";
  performance.mark("site-entrance-start");
  const events = ["pointerdown", "keydown", "wheel", "click", "pagehide", "popstate"];
  const timer = setTimeout(finish, 2200);
  function finish(event?: Event) {
    clearTimeout(timer);
    // Input before hydration still counts for the hero handoff.
    if (event && ["pointerdown", "keydown", "wheel", "click"].includes(event.type)) html.dataset.entranceInput = "true";
    html.dataset.entrance = "rest";
    performance.mark("site-entrance-end");
    events.forEach(name => removeEventListener(name, finish, true));
    motion.removeEventListener("change", finish);
  }
  events.forEach(name => addEventListener(name, finish, { capture: true, passive: true }));
  motion.addEventListener("change", finish);
}
