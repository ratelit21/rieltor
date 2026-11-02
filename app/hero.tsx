import Image from "next/image";
import { withBasePath } from "./lib/paths";
import { ArrowRight } from "lucide-react";
import { ContactButton } from "./components/contact-link";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy"><h1 id="hero-title"><span>Разберём новостройки.</span><span>Выберем вашу квартиру.</span></h1><p>Сравню ЖК под ваш бюджет.<br className="desktop-break" /> Объясню планировки и условия покупки.</p><ContactButton>Обсудить подбор <ArrowRight /></ContactButton></div>
      <div className="hero-portrait"><Image src={withBasePath("/images/hero-portrait.webp")} alt="Иллюстративный портрет риелтора с прямым взглядом" width={475} height={385} sizes="(max-width: 700px) 100vw, 550px" loading="eager" fetchPriority="high" /><span className="media-label">Портрет — иллюстрация</span></div>
    </section>
  );
}
