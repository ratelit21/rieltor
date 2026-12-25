import Image from "next/image";
import { ArrowRight, MessageCircle } from "lucide-react";
import { withBasePath } from "./lib/paths";
import { ContactButton } from "./components/contact-link";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">Помогу выбрать квартиру в новостройке Уфы</h1>
        <p className="hero-lead">Сравним ЖК, планировки и условия покупки. Спокойно, понятно, вместе.</p>
        <div className="hero-actions"><ContactButton className="button hero-contact">Связаться <MessageCircle aria-hidden="true" /></ContactButton><a className="button button-light hero-catalogue-link" href="#apartments">Смотреть квартиры <ArrowRight aria-hidden="true" /></a></div>
      </div>
      <figure className="hero-portrait">
        <Image src={withBasePath("/images/facade-evening.webp")} alt="Фасад с балконами и растениями в тёплом вечернем свете" width={1320} height={953} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 45vw, 475px" loading="eager" fetchPriority="high" />
        <figcaption>Архитектура · Копенгаген</figcaption>
      </figure>
      <div className="hero-introduction">
        <p className="hero-person"><strong>Имя Риелтора</strong><span>Личный риелтор · Уфа</span></p>
        <p>Разбираю варианты вместе с вами — от первого вопроса до выбора квартиры.</p>
      </div>
    </section>
  );
}
