import gsap from "gsap";

/*!
 * Adapted from Codrops RapidLayersAnimation, Revealer.createTimeline().
 * Copyright (c) 2009 - 2020 Codrops (https://tympanus.net/codrops)
 * https://github.com/codrops/RapidLayersAnimation/blob/master/src/js/revealer.js
 * Fullscreen layers and the final content reveal, adapted to the site's materials.
 *
 * MIT License
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
type EntranceEasing = { panels: string; exit: string };

// Sample the original GSAP curves on the server; the browser needs no animation bundle.
function nativeEasing(name: string) {
  const ease = gsap.parseEase(name);
  return `linear(${Array.from({ length: 129 }, (_, index) => Number(ease(index / 128).toFixed(6))).join(",")})`;
}

export function prepareHomeEntrance(homePath: string) {
  const easing: EntranceEasing = {
    panels: nativeEasing("power2.inOut"),
    exit: nativeEasing("expo.inOut"),
  };
  return `(${runHomeEntrance.toString()})(${JSON.stringify(homePath)},${JSON.stringify(easing)});`;
}

// Self-contained so it can run in the document head, before React or fonts load.
function runHomeEntrance(homePath: string, curves: EntranceEasing) {
  const html = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (location.pathname.replace(/\/$/, "") !== homePath.replace(/\/$/, "") || motion.matches || navigation?.type === "back_forward" || !Element.prototype.animate) return;

  html.dataset.entrance = "pending";
  let scene: HTMLElement | null = null;
  let observer: MutationObserver | undefined;
  let preparing = false;
  let finished = false;
  let deadline = 0;
  const animations: Animation[] = [];

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(deadline);
    if (html.dataset.entrance === "running") performance.mark("site-entrance-end");
    html.dataset.entrance = "rest";
    observer?.disconnect();
    animations.forEach(animation => animation.cancel());
    motion.removeEventListener("change", finish);
    window.removeEventListener("pagehide", finish);
    window.removeEventListener("popstate", finish);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("load", onLoad);
    document.removeEventListener("click", onNavigate, true);
    document.removeEventListener("pointerdown", finish, true);
    document.removeEventListener("focusin", finish, true);
  }
  function onKey(event: KeyboardEvent) { if (event.key === "Escape" || event.key === "Tab" || event.key === "Enter" || event.key === " ") finish(); }
  function onLoad() { if (!preparing) finish(); }
  function onNavigate(event: MouseEvent) {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (link && (link.pathname !== location.pathname || link.hash || link.classList.contains("brand"))) finish();
  }

  function animate(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    const animation = element.animate(frames, options);
    animations.push(animation);
    return animation;
  }

  async function findScene() {
    if (finished || preparing) return;
    scene = document.querySelector<HTMLElement>("[data-home-entrance]");
    const layers = Array.from(scene?.querySelectorAll<HTMLElement>(".entrance-layer") ?? []);
    const base = scene?.querySelector<HTMLElement>(".entrance-base");
    if (!scene?.querySelector(".page-canvas") || !base || layers.length !== 3) return;
    preparing = true;
    observer?.disconnect();

    try {
      const style = getComputedStyle(scene);
      await Promise.all(["--entrance-interior", "--entrance-realtor"].map(property => {
        const image = new Image();
        image.src = style.getPropertyValue(property).trim().slice(4, -1).trim().replace(/^["']|["']$/g, "");
        return image.decode();
      }));
      if (finished || !scene.isConnected || motion.matches) { finish(); return; }
      // The document timeline can still be zero before the first rendered frame.
      // Start from a real frame timestamp so none of the opening passes are skipped.
      const start = await new Promise<number>(resolve => requestAnimationFrame(resolve));
      if (finished || !scene.isConnected || motion.matches) { finish(); return; }
      clearTimeout(deadline);

      const unit = matchMedia("(max-width: 700px)").matches ? 330 : 370;
      const halfway = 1.3 * unit;
      const supportsLinear = CSS.supports("animation-timing-function", curves.panels);
      const panelsEase = supportsLinear ? curves.panels : "cubic-bezier(.65,0,.35,1)";
      const exitEase = supportsLinear ? curves.exit : "cubic-bezier(.87,0,.13,1)";

      layers.forEach((layer, index) => {
        const image = layer.querySelector<HTMLElement>(".entrance-layer-image")!;
        const options: KeyframeAnimationOptions = { duration: unit, delay: .15 * index * unit, easing: panelsEase, fill: "both" };
        animate(layer, [{ transform: "translate3d(0,101%,0)" }, { transform: "translate3d(0,0,0)" }], options);
        animate(image, [{ transform: "translate3d(0,-101%,0)" }, { transform: "translate3d(0,0,0)" }], options);
      });

      [...layers.slice(0, -1), base].forEach(element => {
        animate(element, [{ opacity: 1 }, { opacity: 0 }], { delay: halfway, duration: 1, fill: "forwards" });
      });
      const last = layers[layers.length - 1];
      const lastImage = last.querySelector<HTMLElement>(".entrance-layer-image")!;
      const exitOptions: KeyframeAnimationOptions = { delay: halfway, duration: unit, easing: exitEase, fill: "forwards" };
      animate(last, [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,-101%,0)" }], exitOptions);
      animate(lastImage, [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,101%,0)" }], exitOptions);

      // The visible panels supply the cinematic entrance. Never hide, translate
      // or delay page content/CTA underneath; the real model loads independently.

      // One clock for all layers and items. Web Animations leave React's DOM attributes intact.
      animations.forEach(animation => { animation.startTime = start; });
      html.dataset.entrance = "running";
      performance.mark("site-entrance-start");
      Promise.all(animations.map(animation => animation.finished)).then(finish, finish);
    } catch { finish(); }
  }

  motion.addEventListener("change", finish);
  window.addEventListener("pagehide", finish);
  window.addEventListener("popstate", finish);
  window.addEventListener("keydown", onKey);
  window.addEventListener("load", onLoad, { once: true });
  document.addEventListener("click", onNavigate, true);
  document.addEventListener("pointerdown", finish, { capture: true, once: true });
  document.addEventListener("focusin", finish, { capture: true, once: true });
  // Late images never trigger a surprise after the page is already usable.
  deadline = window.setTimeout(finish, 850);
  observer = new MutationObserver(findScene);
  observer.observe(document, { childList: true, subtree: true });
  void findScene();
}
