import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ContactProvider } from "./components/contact-provider";
import { properties } from "./lib/properties";
import { withBasePath } from "./lib/paths";
import { prepareCatalogueReload } from "./lib/catalogue-reload";
import { prepareHomeEntrance } from "./lib/image-reveal";
import "./globals.css";

const onest = localFont({ src: "../public/fonts/Onest-variable.ttf", variable: "--font-onest", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  title: "Имя Риелтора — новостройки Уфы",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const prepareEntrance = prepareHomeEntrance(withBasePath("/"));
const prepareCatalogue = prepareCatalogueReload(withBasePath("/kvartiry"));

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const contactProperties = properties.map(({ slug, title, complex }) => ({ slug, title, complex }));
  return <html lang="ru" className={onest.variable} suppressHydrationWarning><head><link rel="describedby" href={withBasePath("/images/hero-light/THIRD_PARTY_NOTICES.txt")} /><script dangerouslySetInnerHTML={{ __html: prepareEntrance }} /><script dangerouslySetInnerHTML={{ __html: prepareCatalogue }} /></head><body><ContactProvider properties={contactProperties}>{children}</ContactProvider></body></html>;
}
