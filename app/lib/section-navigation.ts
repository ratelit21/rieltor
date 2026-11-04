type SectionNavigation = {
  pathname: string;
  hash: string;
  resolve: () => void;
  timeout?: number;
};

let pending: SectionNavigation | undefined;
let activeTransition: ViewTransition | undefined;

export function sectionNavigationReady(waitForFinish = false) {
  const milestone = waitForFinish ? activeTransition?.finished : activeTransition?.ready;
  return milestone?.catch(() => {}) ?? Promise.resolve();
}

export function cancelSectionNavigation() {
  activeTransition?.skipTransition();
  activeTransition = undefined;
  window.clearTimeout(pending?.timeout);
  pending?.resolve();
  pending = undefined;
  delete document.documentElement.dataset.sectionTransition;
}

export function startSectionNavigation(href: string, navigate: () => void) {
  cancelSectionNavigation();
  const [pathname, fragment = ""] = href.split("#");
  const navigation: SectionNavigation = { pathname, hash: fragment ? `#${fragment}` : "", resolve: () => {} };
  pending = navigation;

  const update = () => new Promise<void>(resolve => {
    if (pending !== navigation) { resolve(); return; }
    navigation.resolve = resolve;
    // A slow or failed request must never leave the browser's captured frame locked.
    navigation.timeout = window.setTimeout(() => {
      if (pending === navigation) activeTransition?.skipTransition();
      resolve();
    }, 3000);
    navigate();
  });

  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    void update();
    return;
  }

  document.documentElement.dataset.sectionTransition = "running";
  const transition = document.startViewTransition(update);
  activeTransition = transition;
  const clear = () => {
    if (activeTransition !== transition) return;
    activeTransition = undefined;
    delete document.documentElement.dataset.sectionTransition;
  };
  void transition.ready.catch(() => {});
  void transition.finished.then(clear, clear);
}

export function completeSectionNavigation(pathname: string, canvas: HTMLElement | null) {
  const navigation = pending;
  if (!navigation || navigation.pathname !== pathname || navigation.hash !== window.location.hash || !canvas?.getClientRects().length) return false;
  const main = canvas.querySelector(pathname === "/" ? ".home-page" : ".catalogue-page");
  if (!main) return false;

  const section = navigation.hash ? canvas.querySelector<HTMLElement>(navigation.hash) : null;
  if (navigation.hash && !section) return false;
  if (section) {
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    if (Math.abs(section.getBoundingClientRect().top - offset) > 1) section.scrollIntoView({ block: "start", behavior: "instant" });
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  // Resolve only after this route's DOM and final scroll position have been committed.
  // The browser captures the destination now, without exposing the intermediate layout.
  window.clearTimeout(navigation.timeout);
  pending = undefined;
  navigation.resolve();
  return true;
}
