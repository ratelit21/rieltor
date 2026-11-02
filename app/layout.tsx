import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const onest = localFont({ src: "../public/fonts/Onest-variable.ttf", variable: "--font-onest", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  title: "Имя Риелтора — новостройки Уфы",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru" className={onest.variable} data-scroll-behavior="smooth"><body>{children}</body></html>;
}
