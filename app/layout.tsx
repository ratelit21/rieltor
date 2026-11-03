import type { Metadata } from "next";
import type { CSSProperties } from "react";
import localFont from "next/font/local";
import { ContactProvider } from "./components/contact-provider";
import { properties } from "./lib/properties";
import { withBasePath } from "./lib/paths";
import { entrancePreview } from "./lib/entrance-preview";
import "./globals.css";

const onest = localFont({ src: "../public/fonts/Onest-variable.ttf", variable: "--font-onest", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  title: "Имя Риелтора — новостройки Уфы",
  robots: { index: false, follow: false },
};

const prepareEntrance = `(() => {
  const home = ${JSON.stringify(withBasePath("/"))};
  if (location.pathname.replace(/\\/$/, "") !== home.replace(/\\/$/, "") || location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches || performance.getEntriesByType("navigation")[0]?.type === "back_forward") return;
  const root = document.documentElement;
  root.dataset.entrance = "eligible";
  const cancel = () => { root.dataset.entrance = "rest"; };
  setTimeout(() => {
    if (root.dataset.entrance === "eligible" || root.dataset.entrance === "claimed") cancel();
  }, 8000);
  for (const event of ["pointerdown", "wheel", "keydown"]) {
    window.addEventListener(event, cancel, { once: true, capture: true, passive: true });
  }
  window.addEventListener("pageshow", event => { if (event.persisted) cancel(); });
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const contactProperties = properties.map(({ slug, title, complex }) => ({ slug, title, complex }));
  return <html lang="ru" className={onest.variable} style={{ "--entrance-preview": `url("${entrancePreview}")` } as CSSProperties} data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: prepareEntrance }} /></head><body><ContactProvider properties={contactProperties}>{children}</ContactProvider></body></html>;
}
