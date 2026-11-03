import type { Metadata } from "next";
import localFont from "next/font/local";
import { ContactProvider } from "./components/contact-provider";
import { properties } from "./lib/properties";
import "./globals.css";

const onest = localFont({ src: "../public/fonts/Onest-variable.ttf", variable: "--font-onest", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  title: "Имя Риелтора — новостройки Уфы",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const contactProperties = properties.map(({ slug, title, complex }) => ({ slug, title, complex }));
  return <html lang="ru" className={onest.variable} data-scroll-behavior="smooth"><body><ContactProvider properties={contactProperties}>{children}</ContactProvider></body></html>;
}
