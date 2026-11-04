// Runs before the catalogue markup is painted; regular navigation stays unchanged.
export function prepareCatalogueReload(cataloguePath: string) {
  return `(() => {
  const html = document.documentElement;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (location.pathname.replace(/\\/$/, "") !== ${JSON.stringify(cataloguePath.replace(/\/$/, ""))} || document.readyState !== "loading" || navigation?.type !== "reload" || !matchMedia("(max-width: 700px)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.animate) return;
  html.dataset.catalogueReload = "pending";
  const release = () => {
    if (html.dataset.catalogueReload === "pending") html.dataset.catalogueReload = "released";
  };
  // If the client cannot start, the server-rendered catalogue remains accessible.
  const fallback = setTimeout(release, 2000);
  addEventListener("pagehide", () => { clearTimeout(fallback); release(); }, { once: true });
})();`;
}
