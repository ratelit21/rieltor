// Runs before the catalogue markup is painted; regular navigation stays unchanged.
export function prepareCatalogueReload(cataloguePath: string) {
  return `(() => {
  const html = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const navigation = performance.getEntriesByType("navigation")[0];
  if (location.pathname.replace(/\\/$/, "") !== ${JSON.stringify(cataloguePath.replace(/\/$/, ""))} || document.readyState !== "loading" || navigation?.type !== "reload" || motion.matches || !Element.prototype.animate) return;
  const previousRestoration = history.scrollRestoration;
  history.scrollRestoration = "manual";
  scrollTo({ top: 0, left: 0, behavior: "instant" });
  html.dataset.catalogueReload = "pending";
  let released = false;
  const observer = new MutationObserver(() => {
    const state = html.dataset.catalogueReload;
    if (state !== "pending" && state !== "running") release();
  });
  const release = () => {
    if (released) return;
    released = true;
    if (html.dataset.catalogueReload === "pending") html.dataset.catalogueReload = "released";
    history.scrollRestoration = previousRestoration;
    observer.disconnect();
    removeEventListener("error", release, true);
    removeEventListener("unhandledrejection", release);
    removeEventListener("pagehide", release);
    document.removeEventListener("pointerdown", release, true);
    document.removeEventListener("keydown", release, true);
    document.removeEventListener("wheel", release, true);
    motion.removeEventListener("change", release);
  };
  observer.observe(html, { attributes: true, attributeFilter: ["data-catalogue-reload"] });
  // Loading time must not cancel the entrance; errors and user input reveal the SSR fallback.
  addEventListener("error", release, { capture: true, once: true });
  addEventListener("unhandledrejection", release, { once: true });
  addEventListener("pagehide", release, { once: true });
  document.addEventListener("pointerdown", release, { capture: true, passive: true });
  document.addEventListener("keydown", release, true);
  document.addEventListener("wheel", release, { capture: true, passive: true });
  motion.addEventListener("change", release, { once: true });
})();`;
}
