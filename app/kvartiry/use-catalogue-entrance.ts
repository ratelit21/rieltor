"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { animate } from "motion/mini";
import { stagger } from "motion";
import { sectionNavigationReady } from "../lib/section-navigation";

let seen = false;

export function useCatalogueEntrance(panel: RefObject<HTMLDetailsElement | null>, enabled: boolean) {
  const [reloadReady, setReloadReady] = useState(false);
  useLayoutEffect(() => {
    if (!enabled || seen) return;
    const root = panel.current?.closest<HTMLElement>(".catalogue-page");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || motion.matches || typeof Element.prototype.animate !== "function") return;
    const mobile = matchMedia("(max-width: 700px)").matches;
    const key = `catalogue-entrance:${mobile ? "mobile-v2" : "v1"}:${location.pathname.replace(/\/$/, "")}`;
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const navigationType = navigation?.type;
    if (navigationType === "back_forward") return;
    try { if (navigationType !== "reload" && sessionStorage.getItem(key)) { seen = true; return; } } catch { /* Storage can be unavailable in private browsing. */ }
    const mobileReload = mobile && navigation?.type === "reload"
      && new URL(navigation.name).pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "");
    if (mobileReload && !reloadReady) {
      let disposed = false;
      let frame = 0;
      const settle = () => {
        void document.fonts.ready.then(() => {
          if (disposed) return;
          frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => { if (!disposed) setReloadReady(true); });
          });
        });
      };
      if (document.readyState === "complete") settle();
      else window.addEventListener("pageshow", settle, { once: true });
      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        window.removeEventListener("pageshow", settle);
      };
    }
    if (mobileReload && document.documentElement.dataset.catalogueReload !== "pending") return;

    const items = Array.from(root.querySelectorAll<HTMLElement>(".page-heading, .filter-panel, .results-caption, .catalogue-list > *, .empty-state"))
      .filter(item => {
        const rect = item.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
    if (!items.length) return;
    const styles = items.map(item => ({ opacity: item.style.opacity, transform: item.style.transform }));

    // Adapted from https://examples.motion.dev/js/stagger (Motion, MIT).
    const animation = animate(items, { opacity: [0, 1], transform: ["translateY(20px)", "translateY(0px)"] }, {
      delay: stagger(0.055), duration: 0.38, ease: [0.22, 1, 0.36, 1], autoplay: false,
    });
    animation.time = 0;
    root.dataset.catalogueEntrance = "pending";
    let disposed = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      animation.cancel();
      items.forEach((item, index) => {
        item.style.opacity = styles[index].opacity;
        item.style.transform = styles[index].transform;
      });
      delete root.dataset.catalogueEntrance;
      if (mobileReload) delete document.documentElement.dataset.catalogueReload;
      motion.removeEventListener("change", finish);
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("wheel", finish, true);
      window.removeEventListener("keydown", finish, true);
      window.removeEventListener("pagehide", finish);
    };
    const start = () => {
      if (disposed || finished) return;
      seen = true;
      try { sessionStorage.setItem(key, "1"); } catch { /* The in-memory flag still prevents repeats. */ }
      root.dataset.catalogueEntrance = "running";
      if (mobileReload) delete document.documentElement.dataset.catalogueReload;
      animation.play();
      void animation.then(finish);
    };
    // Safari must release its page snapshot before the content animation starts.
    void sectionNavigationReady(mobile).then(() => {
      if (navigationType === "reload") requestAnimationFrame(start);
      else start();
    });
    motion.addEventListener("change", finish);
    window.addEventListener("pointerdown", finish, { capture: true, passive: true });
    window.addEventListener("wheel", finish, { capture: true, passive: true });
    window.addEventListener("keydown", finish, true);
    window.addEventListener("pagehide", finish);
    return () => {
      disposed = true;
      finish();
    };
  }, [enabled, panel, reloadReady]);
}
