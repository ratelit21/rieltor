import type { Metadata } from "next";
import localFont from "next/font/local";
import { ContactProvider } from "./components/contact-provider";
import { properties } from "./lib/properties";
import { withBasePath } from "./lib/paths";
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
  for (const event of ["pointerdown", "wheel", "keydown"]) {
    window.addEventListener(event, cancel, { once: true, capture: true, passive: true });
  }
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const contactProperties = properties.map(({ slug, title, complex }) => ({ slug, title, complex }));
  return <html lang="ru" className={onest.variable} data-scroll-behavior="smooth" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: prepareEntrance }} /></head><body><ContactProvider properties={contactProperties}>{children}</ContactProvider></body></html>;
}
